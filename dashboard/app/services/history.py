"""Minute totals. Never sum container counters into machine totals."""

import sqlite3
import time
from contextlib import closing

from app.config import settings

RANGES = {"1h": (3600, 60), "24h": (86400, 1800), "7d": (604800, 14400)}
METRICS = (
    "rx",
    "tx",
    "read",
    "write",
    "requests",
    "success",
    "redirects",
    "errors",
    "failures",
    "unknown",
)
SUMS = ",".join(f"sum({key}) AS {key}" for key in METRICS)


def database():
    db = sqlite3.connect(settings.analytics_db, timeout=8)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA journal_mode=WAL")
    db.execute(f"""CREATE TABLE IF NOT EXISTS samples (
        host TEXT, minute INTEGER, kind TEXT, name TEXT, project TEXT,
        {",".join(key + " INTEGER" for key in METRICS)}, duration REAL, peak REAL,
        PRIMARY KEY(host, minute, kind, name, project)) WITHOUT ROWID""")
    db.execute("""CREATE TABLE IF NOT EXISTS resources (
        host TEXT, minute INTEGER, cpu REAL, ram REAL, count INTEGER,
        PRIMARY KEY(host, minute)) WITHOUT ROWID""")
    db.execute("""CREATE TABLE IF NOT EXISTS battery (
        host TEXT, minute INTEGER, percent_sum REAL, samples INTEGER,
        PRIMARY KEY(host, minute)) WITHOUT ROWID""")
    db.execute("""CREATE TABLE IF NOT EXISTS drain (
        host TEXT, minute INTEGER, watts_sum REAL, samples INTEGER,
        PRIMARY KEY(host, minute)) WITHOUT ROWID""")
    return db


def delta(current, previous, key):
    if current.get(key) is None or previous.get(key) is None:
        return None
    return max(0, current[key] - previous[key])


def rows(host, data, prev):
    dt = data["at"] - prev["at"]
    before = {n["name"]: n for n in prev["networks"]}
    totals = {}
    for n in data["networks"]:
        name = n["name"]
        if name not in before:
            continue
        values = {
            "rx": delta(n, before[name], "bytes_recv"),
            "tx": delta(n, before[name], "bytes_sent"),
        }
        yield "interface", name, "", values, dt
        if name in data["uplinks"]:
            for key, value in values.items():
                totals[key] = totals.get(key, 0) + value
    for key in ("read", "write"):
        totals[key] = delta(data["io"], prev["io"], key + "_bytes")
    yield "host", host, "", totals, dt
    current, old = data["accounting"], prev["accounting"]
    elapsed = current.get("at", 0) - old.get("at", 0)
    if not 0 < elapsed < 60:
        return
    containers = {c["id"]: c for c in old.get("containers", [])}
    for c in current.get("containers", []):
        last = containers.get(c["id"], {})
        values = {
            k: delta(c, last, key)
            for k, key in zip(METRICS, ("rx_bytes", "tx_bytes", "read", "write"))
        }
        yield "container", c["name"], c["project"], values, elapsed
    for name, log in current.get("logs", {}).items():
        last = old.get("logs", {}).get(name, {})
        values = {k: delta(log, last, k) for k in METRICS[4:]}
        yield "proxy", name, log["project"], values, elapsed


def record(host, data, prev):
    now = int(time.time())
    minute = now - now % 60

    def values():
        for kind, name, project, metrics, duration in rows(host, data, prev):
            peak = (
                (metrics["rx"] + metrics["tx"]) / duration
                if metrics.get("rx") is not None and metrics.get("tx") is not None
                else None
            )
            yield (
                host,
                minute,
                kind,
                name,
                project,
                *(metrics.get(k) for k in METRICS),
                duration,
                peak,
            )

    updates = ",".join(
        f"{k}=coalesce({k}+excluded.{k},{k},excluded.{k})"
        for k in (*METRICS, "duration")
    )
    with closing(database()) as db, db:
        db.executemany(
            f"""INSERT INTO samples VALUES ({",".join("?" for _ in range(7 + len(METRICS)))})
            ON CONFLICT DO UPDATE SET {updates},peak=max(coalesce(peak,0),coalesce(excluded.peak,0))""",
            values(),
        )
        cores = [c for c in data.get("cores", []) if c is not None]
        if cores:
            db.execute(
                """INSERT INTO resources VALUES (?,?,?,?,1)
                ON CONFLICT DO UPDATE SET cpu=cpu+excluded.cpu, ram=ram+excluded.ram, count=count+1""",
                (host, minute, sum(cores) / len(cores), data["memory"]["percent"]),
            )
        battery = data.get("battery")
        percent = battery.get("percent") if isinstance(battery, dict) else None
        if isinstance(percent, (int, float)) and not isinstance(percent, bool):
            db.execute(
                """INSERT INTO battery VALUES (?,?,?,1)
                ON CONFLICT(host,minute) DO UPDATE SET
                percent_sum=percent_sum+excluded.percent_sum, samples=samples+1""",
                (host, minute, float(percent)),
            )
        watts = battery.get("watts") if isinstance(battery, dict) else None
        if type(watts) in (int, float) and 0 <= watts < 1000:
            db.execute(
                """INSERT INTO drain VALUES (?,?,?,1)
                ON CONFLICT(host,minute) DO UPDATE SET
                watts_sum=watts_sum+excluded.watts_sum, samples=samples+1""",
                (host, minute, watts),
            )
        if now % 3600 < 15:
            db.execute("DELETE FROM drain WHERE host=? AND minute<?", (host, now - 8 * 86400))
            db.execute(
                "DELETE FROM resources WHERE host=? AND minute<?",
                (host, now - 8 * 86400),
            )
            db.execute(
                "DELETE FROM battery WHERE host=? AND minute<?",
                (host, now - 8 * 86400),
            )
            db.execute(
                "DELETE FROM samples WHERE host=? AND minute<?", (host, now - 8 * 86400)
            )


def query(host, period, kind, name):
    window, step = RANGES[period]
    end = int(time.time()) // step * step
    start = end + step - window
    source = settings.analytics_proxy_source.get(host, host)
    params = (host, start)
    where = "FROM samples WHERE host=? AND minute>=?"
    if source != host:
        params = (host, start, source, start)
        # One reverse proxy can serve unrelated hosts. Filter before grouping
        # so the totals, project rows and drill-down bars share the same scope.
        projects = settings.analytics_proxy_projects.get(host)
        restriction = ""
        if projects is not None:
            restriction = (
                " AND project IN (" + ",".join("?" for _ in projects) + ")"
                if projects
                else " AND 0"
            )
            params += tuple(projects)
        where = f"""FROM samples WHERE ((host=? AND minute>=? AND kind!='proxy')
                    OR (host=? AND minute>=? AND kind='proxy'{restriction}))"""
    with closing(database()) as db:
        breakdown = [
            dict(r)
            for r in db.execute(
                f"SELECT kind,name,project,{SUMS},sum(duration) duration,max(peak) peak {where} GROUP BY kind,name,project",
                params,
            )
        ]
        projects = [
            dict(r)
            for r in db.execute(
                f"SELECT 'project' kind,project name,{SUMS} {where} AND kind IN ('container','proxy') GROUP BY project",
                params,
            )
        ]
        if kind == "project":
            where += " AND kind IN ('container','proxy') AND project=?"
            params += (name,)
        elif kind == "host":
            where += " AND kind IN ('host','proxy')"
        else:
            where += " AND kind=? AND name=?"
            params += (kind, name)
        series = [
            dict(r)
            for r in db.execute(
                f"SELECT minute/{step}*{step} AS at,{SUMS} {where} GROUP BY 1 ORDER BY 1",
                params,
            )
        ]
        if kind == "host":
            resources = {
                r["at"]: dict(r)
                for r in db.execute(
                    f"""SELECT minute/{step}*{step} AS at, sum(cpu)/sum(count) cpu, sum(ram)/sum(count) ram
                    FROM resources WHERE host=? AND minute>=? GROUP BY 1""",
                    (host, start),
                )
            }
            battery = {
                r["at"]: r["battery"]
                for r in db.execute(
                    f"""SELECT minute/{step}*{step} AS at,
                    sum(percent_sum)/sum(samples) AS battery
                    FROM battery WHERE host=? AND minute>=? GROUP BY 1""",
                    (host, start),
                )
            }
            drain = dict(db.execute(
                f"""SELECT minute/{step}*{step}, sum(watts_sum)/sum(samples)
                    FROM drain WHERE host=? AND minute>=? GROUP BY 1""",
                (host, start),
            ))
            for row in series:
                if row["at"] in drain:
                    row["watts"] = round(drain[row["at"]], 2)
                row.update(resources.get(row["at"], {}))
                if row["at"] in battery:
                    row["battery"] = round(battery[row["at"]], 1)
    return {
        "start": start,
        "end": end,
        "step": step,
        "breakdown": breakdown + projects,
        "series": series,
    }
