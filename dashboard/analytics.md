# Analytics collection and rollout plan

## What to measure

| Question | Where to look | Data source |
| --- | --- | --- |
| Which machines are up? | Machines carousel, Show all grid and Tailscale inventory | Successful snapshots, symbols and status with the existing Tailscale API |
| Which process is using the CPU? | Processes, sorted by CPU or RSS | Two samples of CPU time per PID and start time |
| Which process owns a port? | Ports, filtered by port or bind address | TCP listeners and bound UDP sockets visible to the monitor account |
| How much traffic did the host transfer? | Usage, Network | Changes in received and sent bytes on the selected interfaces |
| Which project accounts for it? | Projects, then Containers | Docker Engine network and block I/O counters grouped by Compose label |
| Which proxy is returning errors? | Requests, then select a log | HTTP status counts per proxy access log |
| Did a resource spike line up with traffic? | Usage, switch between CPU, memory, network and disk I/O | Same time buckets for all charts |

## 1. Run the dashboard

Set a private dashboard password and a random JWT secret of at least 32 characters in
`.env`. The API rejects the example credentials. Changing the JWT secret signs existing users out.
Start with `uv run main.py` or `docker compose up -d --build` in this directory.
Open `/analytics`. The first sample establishes a baseline. Check again after ten seconds.

Run one dashboard worker. Its FastAPI lifespan task samples each machine every ten
seconds, even with all browsers closed. The live view checks for data every five
seconds. Pause freezes automatic browser updates. The collector keeps running.
SQLite stores minute totals on the `analytics-data` volume in Compose or in
`analytics.sqlite3` locally. It keeps about eight days. Live charts hold the most
recent 180 samples in memory. Process names and socket lists stay out of SQLite.

In Docker, the local row sees the dashboard's namespaces. Some kernel counters,
including RAM and CPU, can describe the host while the process list only shows the
container. Enroll the physical host over SSH and set `ANALYTICS_LOCAL=false` to
remove that row. Local collection is always read only.

## 2. Enroll each Linux or macOS machine

Use a dedicated SSH key and a non-root account. The monitor needs Python 3.10+
and psutil. On Linux with python3-venv installed, run these commands from this
directory on the machine you want to monitor.

```sh
sudo install -d -m 755 /opt/arr-monitor
sudo install -m 644 agents/monitor.py agents/accounting.py /opt/arr-monitor/
sudo /usr/bin/python3 -m venv /opt/arr-monitor/venv
sudo /opt/arr-monitor/venv/bin/python -m pip install psutil==7.2.2
```

For macOS read-only use, install the scripts and venv under the login user's home
directory and substitute absolute paths below. Only enable sudo control with a
root-owned interpreter, libraries, script and parent directories.

On the dashboard machine create a new key in the ignored directory. Keep the
private key on that machine. Use a separate directory if a key already exists.

```sh
mkdir -p .analytics
chmod 700 .analytics
ssh-keygen -t ed25519 -N '' -f .analytics/id_ed25519
```

Add the following single line to the monitor account's `~/.ssh/authorized_keys`,
replacing the public key. Keep the forced command and restrictions intact.

```text
restrict,command="/opt/arr-monitor/venv/bin/python -I /opt/arr-monitor/monitor.py ssh" ssh-ed25519 REPLACE_WITH_PUBLIC_KEY
```

Copy the host's verified SSH public key from its console into
`.analytics/known_hosts` in OpenSSH format, for example
`100.x.y.z ssh-ed25519 PUBLIC_HOST_KEY`. Use `[host]:port` for a nonstandard port.
Compose mounts the directory read only. For a native dashboard set
`ANALYTICS_SSH_DIR` to the absolute directory path.

Copy the example `ANALYTICS_HOSTS` and `ANALYTICS_INTERFACES` values from
`.env.example` and replace the addresses, usernames and interface names.
Use the Tailscale IPv4 address to match a device to its inventory entry.
Restart the dashboard. Compare CPU, memory and interface counters with the host.
Verify the remote reader independently with the following command.

```sh
printf '%s\n' '{"op":"snapshot"}' | ssh -o IdentitiesOnly=yes -o UserKnownHostsFile=.analytics/known_hosts -i .analytics/id_ed25519 monitor@100.x.y.z analytics
```

## 3. Add Docker and proxy counters

The optional accounting service runs on the Docker host. Only this service needs
the Docker socket. Access to that socket is equivalent to host administrator access.
Keep the scripts root-owned. The service only reads the container list and stats.
It writes an atomic JSON snapshot every ten seconds. Give the SSH account read
access through a dedicated group, here called `arrmetrics`.

```sh
sudo groupadd -f arrmetrics
sudo usermod -aG arrmetrics monitor
sudo install -d -o root -g arrmetrics -m 2750 /var/lib/arr-monitor
sudo install -m 644 agents/arr-accounting.service /etc/systemd/system/
sudo install -m 600 agents/accounting.env.example /etc/arr-accounting.env
sudoedit /etc/arr-accounting.env
sudo systemctl daemon-reload
sudo systemctl enable --now arr-accounting.service
```

Set `PROXY_LOGS` to the host-side glob for active Nginx Proxy Manager access
logs. Use unique filenames. Leave it empty for Docker only. Set `DOCKER_SOCKET=`
for logs only. The parser accepts Nginx combined and Nginx Proxy Manager lines.
The first read starts at EOF. It tracks inodes and byte offsets across restarts,
and starts at byte zero after rotation or detected truncation. Requests arriving
between the last poll and rotation can be missed. Check the Unparsed column if
the proxy uses a custom format. The service saves counts and offsets, excluding
request paths, headers and client addresses.

Map each log basename to a Compose project in `PROXY_PROJECTS`. Unmapped logs
appear under Unassigned. Direct traffic that bypasses the proxy has no HTTP count.
One proxy log serving several projects cannot distinguish them. Give each project
its own access log for attribution. Restart the service after configuration changes.
Make one normal request through the proxy and verify the counter after two polls.

For a Mac running Colima, the same worker can run under the login user. Set
`DOCKER_SOCKET` to the Unix socket path reported by `docker context inspect`.
Set `ANALYTICS_COUNTERS` to the same absolute writable JSON path in both
the worker and monitor environments. Run `python3 agents/accounting.py` under
launchd or in the foreground. A Linux host with systemd uses the unit above.

To count HTTP requests from an application that writes JSON access logs to
stdout without a reverse proxy, map its Docker container name to a project
with `DOCKER_HTTP_LOGS='{"relayroom_admin":"relayroom"}'` on the accounting
agent. The worker reads Docker's multiplexed log stream for complete seconds
and counts status codes once. Restart the agent after changing the mapping.
The worker keeps the previous cursor in `counters.json`, so restarting
catches up to five minutes without double-counting.

macOS has no psutil temperature sensors; the monitor reports the built-in
battery temperature and virtual gauge temperature from `AppleSmartBattery`
without elevated access. The dashboard shows battery percentage, power state,
time left, cycles and voltage on machines that expose a battery.

## 4. Verify totals

The one-hour, 24-hour and seven-day views use one-minute, 30-minute and four-hour
buckets. The current bucket is partial. Each bar uses the interval ending at its
sample time. Select a bar to read its values. CPU, RAM and battery charge show
averages. Battery charge also reports the drain or gain rate per hour and the
battery tile keeps a short recent trend line.
The interface table also shows the OS's cumulative counters. Live rates use
bytes per second. Peak and average bandwidth combine both directions in Mbit/s.

Choose the interfaces that cross the boundary you care about. Defaults include
names starting with eth, en or wl. Explicitly select a single uplink if the machine
has bridges, a VPN, link aggregation or multiple routes. Host traffic includes LAN
transfers. Measuring ISP usage requires counters on the router's WAN interface.
A transfer between two monitored machines appears at both endpoints.

Compare one known transfer with the increase on the chosen interface. Project
totals include internal container traffic. The dashboard keeps them separate from
host totals. Containers sharing a network namespace can lack individual counters.
Container names group history across replacements. Counter resets contribute no
negative traffic. A reboot, dashboard restart, long collection gap or newly observed
container needs a new baseline. Missing samples cannot be recovered. A dash means
there was no measurement. The sampled duration refers to host coverage.

## 5. Enable process controls selectively

Serve the dashboard over HTTPS only. Set `ANALYTICS_ORIGIN` to the exact HTTPS
origin without a trailing slash. Set `control` to true only for SSH machines where
the login account already has password-based sudo access. Keep the monitor
account read only elsewhere. The target must permit sudo for `/usr/bin/true` and
the root-owned monitor's signal command. The check rejects passwordless validation.
Do not grant blanket interpreter access to enable this feature.

Use a trusted reverse proxy and disable request-body logging. The browser sends
the password to the dashboard over HTTPS. The dashboard forwards it over pinned
SSH on stdin. Both processes handle the password in memory. Neither saves it.
Each action requires the password again. The server limits attempts to five per
machine per minute, checks the session and origin, and requires a recent matching
PID and creation time. The host checks the identity again before sending SIGTERM
or SIGKILL. PID 1, root processes and selected system daemons are protected.
A port action stops its owning process and can interrupt other connections.
A supervisor may restart it. Verify with a disposable user process before
using controls on services.

For machines whose login account uses locked passwords and passwordless sudo
(Oracle Free and rah.clinic), keep the monitoring key read-only and add a
second, encrypted private key in `.analytics` referenced by `signal_key`. The
host runs a dedicated forced-command `arrsignal` account whose key is restricted
to the dashboard's Tailscale IP. Unlocking the key happens in the dashboard with
the fresh password, and the remote forced command only accepts one validated
signal request. Plain keys are rejected. On these hosts the monitoring account
does not receive the password. Test both wrong-password rejection and a
successful signal against a disposable process before enabling `control`.

## Checks and rollback

Run `uv run python -m unittest discover -s tests -v` and
`cd web && bun run typecheck && bun run build`. For a read-only rollback, set every
`control` to false and restart the dashboard. Remove the forced key from the
host to revoke access. Stop the optional service with
`sudo systemctl disable --now arr-accounting.service`. Keep the data volume
if you need the history.

## Split proxy and application hosts

Set `PROXY_MAPPED_ONLY=1` on a shared proxy to read only log files listed in
`PROXY_PROJECTS`. Set `ANALYTICS_PROXY_SOURCE` in the dashboard environment to
associate a machine with its proxy host, as shown in `.env.example`. The machine
uses the proxy's request counts and its own CPU, network and Docker samples.
The same request appears in both machine views. Count it once.

For a standalone Python install without a venv, install the matching psutil wheel
in a `lib` directory beside the monitor script. Use the `read` argument in place
of `ssh` in the forced command to disable all process actions on that key.

When multiple machines use the same proxy, set `ANALYTICS_PROXY_PROJECTS`
to a JSON object keyed by dashboard machine name. List the project names
from the proxy worker's `PROXY_PROJECTS` mapping for each machine. An empty
list excludes all forwarded logs. An omitted machine receives every mapped
log from its selected proxy. The proxy's own view keeps the combined counts.
This only changes attribution. Everyone signed in to the dashboard can still
view all enrolled hosts.
