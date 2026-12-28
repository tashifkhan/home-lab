"""One snapshot or one password-confirmed signal per forced SSH session."""

import json
import os
import platform
import plistlib
import signal
import socket
import subprocess
import sys
import time
from pathlib import Path

# Standalone installations may vendor the platform wheel next to this script.
if __name__ == "__main__":
    sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))

import psutil as ps

PROTECTED = {"sshd", "systemd", "launchd", "sudo", "tailscaled", "login", "init"}


def eligible(p):
    return (
        p.pid > 1
        and p.pid != os.getpid()
        and p.uids().real != 0
        and p.uids().effective != 0
        and p.name() not in PROTECTED
    )


def processes():
    rows = []
    attrs = [
        "pid",
        "ppid",
        "name",
        "username",
        "status",
        "create_time",
        "cpu_times",
        "memory_info",
        "num_threads",
        "nice",
    ]
    for p in ps.process_iter():
        try:
            info = p.as_dict(attrs)
            mem = info.pop("memory_info")
            cpu = info.pop("cpu_times")
            try:
                allowed = eligible(p)
            except ps.Error:
                allowed = False
            rows.append(
                dict(
                    info,
                    rss=mem.rss if mem else None,
                    vms=mem.vms if mem else None,
                    seconds=cpu.user + cpu.system if cpu else None,
                    allowed=allowed and bool(info["create_time"]),
                )
            )
        except ps.Error:
            continue
    return rows


def listeners():
    partial = os.geteuid() != 0
    try:
        connections = ps.net_connections("inet")
    except ps.AccessDenied:
        connections = []
        for p in ps.process_iter():
            try:
                connections.extend(
                    c._asdict() | {"pid": p.pid} for c in p.net_connections("inet")
                )
            except ps.Error:
                continue
    ports = []
    for c in connections:
        row = c if isinstance(c, dict) else c._asdict()
        address = row["laddr"]
        if (
            not address
            or row["raddr"]
            or row["status"] not in (ps.CONN_LISTEN, ps.CONN_NONE)
        ):
            continue
        ports.append(
            {
                "pid": row["pid"],
                "address": address.ip,
                "port": address.port,
                "protocol": "TCP" if row["status"] == ps.CONN_LISTEN else "UDP",
            }
        )
    return ports, partial


def linux_drain(root=Path("/sys/class/power_supply")):
    watts = 0.0
    batteries = list(root.glob("BAT*"))
    if not batteries:
        return None
    for bat in batteries:
        try:
            status = (bat / "status").read_text().strip()
            if status in ("Full", "Charging", "Not charging"):
                continue
            if status != "Discharging":
                return None
            if (bat / "power_now").exists():
                watts += abs(int((bat / "power_now").read_text())) / 1e6
            else:
                current = int((bat / "current_now").read_text())
                voltage = int((bat / "voltage_now").read_text())
                watts += abs(current * voltage) / 1e12
        except (OSError, ValueError):
            return None
    return round(watts, 2)


def mac_battery():
    try:
        raw = subprocess.check_output(
            ["/usr/sbin/ioreg", "-arc", "AppleSmartBattery"], timeout=3
        )
        props = plistlib.loads(raw)[0]
        battery = {}
        for name, key, divisor in (
            ("temperature", "Temperature", 100),
            ("virtual_temperature", "VirtualTemperature", 100),
            ("voltage", "Voltage", 1000),
            ("cycles", "CycleCount", 1),
        ):
            if isinstance(props.get(key), (float, int)):
                battery[name] = round(props[key] / divisor, 2)
        if props.get("MaxCapacity"):
            battery["percent"] = 100 * props["CurrentCapacity"] / props["MaxCapacity"]
        battery["power_plugged"] = props.get("ExternalConnected")
        battery["charging"] = props.get("IsCharging")
        current = props.get("InstantAmperage", props.get("Amperage"))
        if isinstance(current, int) and "voltage" in battery:
            # IOKit sometimes serializes negative milliamps as uint64.
            if current >= 2**63:
                current -= 2**64
            battery["watts"] = round(max(0, -current) * battery["voltage"] / 1000, 2)
        return battery
    except (
        OSError,
        subprocess.SubprocessError,
        ValueError,
        KeyError,
        IndexError,
        plistlib.InvalidFileException,
    ):
        return {}


def battery_temperatures(battery):
    """Battery temperature sensors exposed by macOS without elevated access."""
    rows = []
    for name, key, label in (
        ("battery", "temperature", "AppleSmartBattery"),
        ("battery-gauge", "virtual_temperature", "AppleSmartBattery gauge"),
    ):
        value = (battery or {}).get(key)
        if isinstance(value, (int, float)):
            rows.append(
                dict(
                    sensor=name,
                    label=label,
                    current=value,
                    high=None,
                    critical=None,
                )
            )
    return rows


def snapshot():
    disks = []
    for part in ps.disk_partitions():
        try:
            disks.append(
                dict(
                    device=part.device,
                    mount=part.mountpoint,
                    fs=part.fstype,
                    **ps.disk_usage(part.mountpoint)._asdict(),
                )
            )
        except OSError:
            continue
    net = ps.net_io_counters(pernic=True)
    interfaces = ps.net_if_stats()
    addresses = ps.net_if_addrs()
    networks = [
        dict(
            name=name,
            up=interfaces[name].isup if name in interfaces else None,
            addresses=", ".join(
                a.address
                for a in addresses.get(name, [])
                if a.family in (socket.AF_INET, socket.AF_INET6)
            ),
            **stats._asdict(),
        )
        for name, stats in net.items()
    ]
    io = ps.disk_io_counters()
    power = ps.sensors_battery()
    battery = power._asdict() if power else {}
    if sys.platform == "darwin":
        battery.update(mac_battery())
    elif battery and sys.platform.startswith("linux"):
        battery["watts"] = linux_drain()
    temps = getattr(ps, "sensors_temperatures", dict)()
    temperatures = [
        dict(sensor=k, **t._asdict())
        for k, values in temps.items()
        for t in values
        if t.current is not None
    ]
    if sys.platform == "darwin":
        temperatures.extend(battery_temperatures(battery))
    ports, partial = listeners()
    rows = processes()
    accounting = {}
    try:
        counters = Path(
            os.getenv("ANALYTICS_COUNTERS", "/var/lib/arr-monitor/counters.json")
        )
        accounting = json.loads(counters.read_text())
        if abs(time.time() - accounting["at"]) > 45:
            accounting = {"issues": ["Host accounting stopped reporting"]}
    except (OSError, ValueError, KeyError):
        accounting = {"issues": ["Docker and proxy counters unavailable"]}
    return {
        "accounting": accounting,
        "host": platform.node(),
        "system": f"{platform.system()} {platform.release()} · {platform.machine()}",
        "boot": ps.boot_time(),
        "load": os.getloadavg(),
        "memory": ps.virtual_memory()._asdict(),
        "swap": ps.swap_memory()._asdict(),
        "disks": disks,
        "networks": networks,
        "io": io._asdict() if io else {},
        "battery": battery or None,
        "temperatures": temperatures,
        "ports": ports,
        "partial": partial,
        "processes": rows,
        "times": [c._asdict() for c in ps.cpu_times(percpu=True)],
        "at": time.time(),
    }


def send(pid, started, sig):
    if sig not in ("TERM", "KILL") or pid <= 1:
        return False
    p = ps.Process(pid)
    if p.create_time() != started or not eligible(p):
        return False
    # psutil checks for PID reuse again immediately before signalling.
    p.send_signal(getattr(signal, "SIG" + sig))
    return True


def authorize(action):
    password = sys.stdin.buffer.readline(1026)
    if not password.strip() or not password.endswith(b"\n") or len(password) > 1025:
        return False
    sudo = ["/usr/bin/sudo", "-k", "-S", "-p", "monitor-password"]
    # Reject NOPASSWD rules. Never reuse a cached sudo timestamp.
    check = subprocess.run(
        [*sudo, "/usr/bin/true"],
        check=False,
        input=password,
        capture_output=True,
        timeout=10,
    )
    if check.returncode or b"monitor-password" not in check.stderr:
        return False
    result = subprocess.run(
        [
            *sudo,
            sys.executable,
            "-I",
            os.path.realpath(__file__),
            "signal",
            str(int(action["pid"])),
            str(float(action["started"])),
            action["signal"],
        ],
        check=False,
        input=password,
        capture_output=True,
        timeout=10,
    )
    return result.returncode == 0


def signal_request(request):
    if request.get("op") != "stop" or type(request.get("pid")) is not int:
        return False
    try:
        return send(request["pid"], request.get("started"), request.get("signal"))
    except ps.Error:
        return False


if __name__ == "__main__":
    if sys.argv[1:] == ["signal-request"] and os.geteuid() == 0:
        print(
            json.dumps(
                {"sent": signal_request(json.loads(sys.stdin.buffer.readline(4096)))}
            )
        )
    elif sys.argv[1:] in (["ssh"], ["read"]):
        request = json.loads(sys.stdin.buffer.readline(4096))
        if request == {"op": "snapshot"}:
            print(json.dumps(snapshot(), allow_nan=False))
        elif (
            sys.argv[1] == "ssh"
            and request["op"] == "stop"
            and request["signal"] in ("TERM", "KILL")
        ):
            print(json.dumps({"sent": authorize(request)}))
    elif len(sys.argv) == 5 and sys.argv[1] == "signal" and os.geteuid() == 0:
        sys.exit(0 if send(int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]) else 1)
