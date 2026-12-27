"""Optional host-side Docker and reverse proxy sampler. No listening socket."""

import glob
import http.client
import json
import os
import re
import socket
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

OUTPUT = Path(os.getenv("ANALYTICS_COUNTERS", "/var/lib/arr-monitor/counters.json"))
SOCKET = os.getenv("DOCKER_SOCKET", "/var/run/docker.sock")
LOGS = os.getenv("PROXY_LOGS", "")
MAPPED_ONLY = os.getenv("PROXY_MAPPED_ONLY") == "1"
PROJECTS = json.loads(os.getenv("PROXY_PROJECTS", "{}"))


class Engine(http.client.HTTPConnection):
    def connect(self):
        self.sock = socket.socket(socket.AF_UNIX)
        self.sock.settimeout(4)
        self.sock.connect(SOCKET)


def get(path):
    client = Engine("localhost")
    try:
        client.request("GET", path)
        response = client.getresponse()
        if response.status != 200:
            raise OSError(response.status)
        return json.load(response)
    finally:
        client.close()


def container(item):
    cid = item["Id"]
    labels = item.get("Labels") or {}
    row = {
        "id": cid,
        "name": item["Names"][0].lstrip("/"),
        "image": item["Image"],
        "project": labels.get("com.docker.compose.project", "Standalone"),
        "service": labels.get("com.docker.compose.service"),
        "status": item["Status"],
        "ports": ", ".join(
            str(p["PublicPort"]) + " → " + str(p["PrivatePort"]) + "/" + p["Type"]
            for p in item.get("Ports", [])
            if "PublicPort" in p
        ),
    }
    try:
        stats = get(f"/containers/{cid}/stats?stream=false&one-shot=true")
        memory = stats["memory_stats"]
        io = stats.get("blkio_stats", {}).get("io_service_bytes_recursive") or []
        row.update(
            cpu_ns=stats["cpu_stats"]["cpu_usage"]["total_usage"],
            rss=memory.get("usage"),
            limit=memory.get("limit"),
            pids=stats.get("pids_stats", {}).get("current"),
        )
        for key in ("rx_bytes", "tx_bytes"):
            if stats.get("networks"):
                row[key] = sum(n[key] for n in stats["networks"].values())
        for op in ("read", "write"):
            if io:
                row[op] = sum(v["value"] for v in io if v["op"].lower() == op)
    except (OSError, KeyError, ValueError, http.client.HTTPException):
        row["error"] = True
    return row


# Nginx combined and Nginx Proxy Manager's "[date] ... 200 ... - GET https host ..." format.
COMBINED = re.compile(rb'"[A-Z]+ [^"]*" (\d{3}) (\d+|-)')
NPM = re.compile(rb"^\[[^]]+\]\s+(?:\S+\s+)?(\d{3})\s+\S+\s+-\s+[A-Z]+\s+\S+\s+(\S+)")


def scan(path, previous):
    with open(path, "rb") as stream:
        stat = os.fstat(stream.fileno())
        state = (
            previous.copy()
            if previous
            else {
                "offset": stat.st_size,
                "requests": 0,
                "errors": 0,
                "failures": 0,
                "redirects": 0,
                "success": 0,
                "unknown": 0,
            }
        )
        if previous and (
            state["inode"] != stat.st_ino or stat.st_size < state["offset"]
        ):
            state["offset"] = 0
        state.update(
            inode=stat.st_ino, project=PROJECTS.get(Path(path).name, "Unassigned")
        )
        stream.seek(state["offset"])
        for line in stream:
            if not line.endswith(b"\n"):
                break
            state["offset"] += len(line)
            npm = NPM.search(line)
            match = npm or COMBINED.search(line)
            if not match:
                state["unknown"] += 1
                continue
            code = int(match[1])
            state["requests"] += 1
            key = {2: "success", 3: "redirects", 4: "errors", 5: "failures"}.get(
                code // 100
            )
            if key:
                state[key] += 1
        return state


def collect(previous):
    issues = []
    containers = []
    if SOCKET:
        try:
            with ThreadPoolExecutor(6) as pool:
                containers = list(pool.map(container, get("/containers/json")))
            if any(c.get("error") for c in containers):
                issues.append("Some Docker stats unavailable")
        except (OSError, ValueError, http.client.HTTPException):
            issues.append("Docker Engine unavailable")
    logs = previous.get("logs", {}).copy()
    paths = glob.glob(LOGS) if LOGS else []
    if MAPPED_ONLY:
        paths = [p for p in paths if Path(p).name in PROJECTS]
        logs = {k: v for k, v in logs.items() if k in PROJECTS}
    if LOGS and not paths:
        issues.append("No matching proxy logs")
    for path in paths:
        name = Path(path).name
        try:
            logs[name] = scan(path, logs.get(name))
        except OSError:
            issues.append("Cannot read " + name)
    return {
        "at": time.time(),
        "containers": containers,
        "logs": logs,
        "issues": issues,
        "docker": bool(SOCKET),
        "proxy": bool(paths),
    }


def main():
    OUTPUT.parent.mkdir(exist_ok=True, parents=True)
    state = json.loads(OUTPUT.read_text()) if OUTPUT.exists() else {}
    while True:
        start = time.monotonic()
        state = collect(state)
        tmp = OUTPUT.with_suffix(".tmp")
        tmp.write_text(json.dumps(state))
        tmp.chmod(0o640)
        tmp.replace(OUTPUT)
        time.sleep(max(1, 10 - (time.monotonic() - start)))


if __name__ == "__main__":
    main()
