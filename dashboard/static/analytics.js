(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (value) =>
    String(value ?? "—").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const fmt = (n) =>
    n == null ? "—" : Number(n).toLocaleString(undefined, { maximumFractionDigits: 1 });
  function bytes(n) {
    if (n == null) return "—";
    const i = Math.min(5, Math.floor(Math.log2(Math.max(n, 1)) / 10));
    return fmt(n / 1024 ** i) + " " + ["B", "KiB", "MiB", "GiB", "TiB", "PiB"][i];
  }
  const pct = (n) => (n == null ? "—" : fmt(n) + "%");
  const rate = (n) => (n == null ? "—" : bytes(n) + "/s");
  const age = (seconds) =>
    seconds == null
      ? "—"
      : seconds >= 86400
        ? Math.floor(seconds / 86400) + "d " + Math.floor((seconds % 86400) / 3600) + "h"
        : seconds >= 3600
          ? Math.floor(seconds / 3600) + "h " + Math.floor((seconds % 3600) / 60) + "m"
          : Math.floor(seconds / 60) + "m " + Math.floor(seconds % 60) + "s";
  const colors = ["var(--accent)", "var(--mint)", "var(--blue)", "var(--md-error)"];
  const titles = {
    cpu: "CPU",
    ram: "Memory",
    rx: "Downloaded",
    tx: "Uploaded",
    read: "Disk read",
    write: "Disk write",
    success: "2xx",
    redirects: "3xx",
    errors: "4xx",
    failures: "5xx",
  };
  let machine = "",
    tab = "Processes",
    sort = "cpu",
    desc = true,
    paused = false,
    timer,
    generation = 0;
  let live,
    ledger,
    scope = { kind: "host", name: "" },
    target,
    visible = [];
  const dialog = $("stop");
  const tabs = [
    "Processes",
    "Ports",
    "Projects",
    "Containers",
    "Requests",
    "Network",
    "Storage",
    "Sensors",
  ];
  $("tabs").innerHTML = tabs.map((t) => "<button>" + t + "</button>").join("");
  const status = (h) =>
    h.online
      ? '<span class="up">● Online</span>'
      : '<span class="down">● ' + (h.monitored ? "Unavailable" : "Offline") + "</span>";

  function renderLive() {
    const data = live.data;
    $("fleet").innerHTML = live.fleet
      .filter((h) => h.monitored)
      .map(
        (h) =>
          '<button data-host="' +
          esc(h.name) +
          '" aria-pressed="' +
          (h.name === machine) +
          '"><b>' +
          esc(h.name) +
          "</b><small>" +
          status(h) +
          (h.online ? " · CPU " + pct(h.cpu) + " · RAM " + pct(h.ram) : "") +
          "</small></button>",
      )
      .join("");
    const other = live.fleet.filter((h) => !h.monitored);
    $("inventory").hidden = !other.length && !live.warning;
    $("inventory").querySelector("summary").textContent =
      "Tailscale · " + other.length + " devices without metrics";
    $("inventory").querySelector("div").innerHTML =
      other
        .map(
          (h) => "<p>" + status(h) + " · " + esc([h.name, h.os, h.address, h.last].join(" · ")) + "</p>",
        )
        .join("") + esc(live.warning || "");
    $("metrics").hidden = !data;
    $("stamp").textContent = data
      ? (paused ? "Paused" : "Sampled") + " · " + new Date(data.at * 1000).toLocaleTimeString()
      : "No live metrics. Check the host connection.";
    if (!data) return;
    const point = live.history.at(-1),
      mem = data.memory;
    $("identity").textContent = [
      data.host,
      data.system,
      data.times.length + " cores",
      "Up " + age(data.at - data.boot),
      "Load 1/5/15 min " + data.load.map(fmt).join(" / "),
    ].join(" · ");
    const tiles = [
      ["CPU", "cpu", pct, data.processes.length + " processes"],
      ["Memory", "ram", pct, bytes(mem.total - mem.available) + " / " + bytes(mem.total)],
      ["Download", "bytes_recv", rate, "Selected interfaces"],
      ["Upload", "bytes_sent", rate, "Selected interfaces"],
      ["Disk read", "read_bytes", rate, bytes(data.io.read_bytes) + " total"],
      ["Disk write", "write_bytes", rate, bytes(data.io.write_bytes) + " total"],
    ];
    $("tiles").innerHTML = tiles
      .map(([label, key, format, note], i) => {
        const values = live.history.map((p) => p[key]);
        const max = i < 2 ? 100 : Math.max(1, ...values.filter((v) => v != null));
        const points = values
          .map((v, j) =>
            v == null ? "" : (100 * j) / Math.max(1, values.length - 1) + "," + (32 - (31 * v) / max),
          )
          .join(" ");
        return (
          "<article>" +
          label +
          "<b>" +
          format(point[key]) +
          "</b><small>" +
          note +
          '</small><svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 100 34"><polyline fill="none" stroke="' +
          colors[i % 3] +
          '" stroke-width="2" vector-effect="non-scaling-stroke" points="' +
          points +
          '"/></svg></article>'
        );
      })
      .join("");
    $("summary").textContent =
      "Per-core CPU and memory · " +
      bytes(mem.available) +
      " available · Swap " +
      bytes(data.swap.used) +
      " / " +
      bytes(data.swap.total);
    $("cores").innerHTML = data.cores
      .map(
        (v, i) =>
          "<div>CPU " +
          i +
          '<meter min="0" max="100" value="' +
          (v ?? 0) +
          '"></meter>' +
          pct(v) +
          "</div>",
      )
      .join("");
    $("details").textContent =
      ["free", "cached", "buffers", "active", "inactive", "wired", "shared"]
        .filter((k) => k in mem)
        .map((k) => k + " " + bytes(mem[k]))
        .join(" · ") +
      (data.battery
        ? " · Battery " +
          pct(data.battery.percent) +
          (data.battery.power_plugged ? " charging" : " on battery")
        : "");
    if (data.storage_error)
      $("problem").textContent = "Cannot write history. Check database permissions.";
  }

  function chart() {
    const keys = $("metric").value.split(","),
      http = keys[0] === "success",
      resource = keys.length === 1,
      format = resource ? pct : http ? fmt : bytes;
    $("scope").hidden = scope.kind === "host";
    $("scope").textContent = scope.name + " ×";
    const { start, end, step, series, breakdown } = ledger;
    const timeline = [];
    const date = (t) =>
      new Date(t * 1000).toLocaleString(undefined, {
        ...(step >= 1800 ? { month: "short", day: "numeric" } : {}),
        hour: "2-digit",
        minute: "2-digit",
      });
    for (let t = start; t <= end; t += step) timeline.push(series.find((p) => p.at === t) || { at: t });
    const total = (k) =>
      series.some((p) => p[k] != null) ? series.reduce((s, p) => s + (p[k] || 0), 0) : null;
    const max = resource
      ? 100
      : Math.max(1, ...series.map((p) => keys.reduce((s, k) => s + (p[k] || 0), 0)));
    const describe = (p) =>
      date(p.at) + " · " + keys.map((k) => titles[k] + " " + format(p[k])).join(" · ");
    const sum = http
      ? total("requests")
      : keys.some((k) => total(k) != null)
        ? keys.reduce((s, k) => s + (total(k) || 0), 0)
        : null;
    const readings = series.map((r) => r[keys[0]]).filter((v) => v != null);
    const legend = resource
      ? '<span style="--series:var(--accent)">' +
        titles[keys[0]] +
        " · Highest bucket average<b>" +
        pct(readings.length ? Math.max(...readings) : null) +
        "</b></span>"
      : keys
          .map(
            (k, i) =>
              '<span style="--series:' +
              colors[i] +
              '">' +
              titles[k] +
              "<b>" +
              format(total(k)) +
              "</b></span>",
          )
          .join("");
    const bars = timeline
      .map(
        (p, j) =>
          '<button data-index="' +
          j +
          '" aria-label="' +
          esc(describe(p)) +
          '">' +
          keys
            .map(
              (k, i) =>
                '<i style="--series:' + colors[i] + ";height:" + ((p[k] || 0) * 100) / max + '%"></i>',
            )
            .join("") +
          "</button>",
      )
      .join("");
    $("chart").innerHTML =
      '<div class="legend"><div>' +
      (resource ? "Average of buckets" : http ? "Requests" : "Total transferred") +
      "<b>" +
      format(resource && readings.length ? sum / readings.length : sum) +
      "</b></div>" +
      legend +
      (keys[0] === "rx" && total("requests") != null
        ? "<div>Requests<b>" + fmt(total("requests")) + "</b></div>"
        : "") +
      '</div><div class="bars">' +
      bars +
      '</div><div class="line spread axis"><span>' +
      date(start) +
      "</span><span>" +
      age(step) +
      " buckets</span><span>" +
      date(end) +
      "</span></div><output></output>";
    const output = $("chart").querySelector("output");
    output.textContent =
      sum == null ? "No samples for this metric in this range." : describe(timeline.at(-1));
    function inspect(e) {
      const b = e.target.closest("button");
      if (b) output.textContent = describe(timeline[+b.dataset.index]);
    }
    $("chart").onpointerover = inspect;
    $("chart").onfocusin = inspect;
    $("chart").onclick = inspect;
    const host = breakdown.find((r) => r.kind === "host"),
      d = live.data;
    $("coverage").textContent = [
      "Host sampled " + age(host?.duration),
      "Interfaces " + (d?.uplinks.join(", ") || "unavailable"),
      "Host peak " + (host?.peak != null ? fmt((host.peak * 8) / 1e6) + " Mbit/s" : "—"),
      "Host average " +
        (host?.duration && host.rx != null
          ? fmt(((host.rx + host.tx) * 8) / host.duration / 1e6) + " Mbit/s"
          : "—"),
      ...(d?.accounting.issues || []),
    ].join(" · ");
  }

  const traffic = [
    ["rx", "Download", bytes],
    ["tx", "Upload", bytes],
  ];
  const io = [
    ["read", "Read", bytes],
    ["write", "Write", bytes],
  ];
  const requests = [
    ["requests", "Requests", fmt],
    ["success", "2xx", fmt],
    ["redirects", "3xx", fmt],
    ["errors", "4xx", fmt],
    ["failures", "5xx", fmt],
  ];
  const columns = {
    Processes: [
      ["pid", "PID"],
      ["name", "Process"],
      ["cpu", "CPU", pct],
      ["rss", "RSS", bytes],
      ["stop", "Action"],
      ["username", "User"],
      ["status", "State"],
      ["ppid", "Parent"],
      ["nice", "Nice"],
      ["num_threads", "Threads"],
      ["age", "Age", age],
      ["vms", "Virtual", bytes],
      ["seconds", "CPU time", age],
    ],
    Ports: [
      ["port", "Port"],
      ["protocol", "Protocol"],
      ["address", "Local bind"],
      ["name", "Process"],
      ["pid", "PID"],
      ["stop", "Action"],
      ["username", "User"],
    ],
    Projects: [["name", "Compose project"], ["running", "Running"], ...traffic, ...io, ...requests],
    Containers: [
      ["name", "Container"],
      ["project", "Project"],
      ["cpu", "CPU", pct],
      ["rss", "RAM", bytes],
      ...traffic,
      ...io,
      ["limit", "Limit", bytes],
      ["pids", "PIDs"],
      ["ports", "Published ports"],
      ["status", "Status"],
      ["service", "Service"],
      ["image", "Image"],
    ],
    Requests: [["name", "Proxy log"], ["project", "Project"], ...requests, ["unknown", "Unparsed", fmt]],
    Network: [
      ["name", "Interface"],
      ["up", "Up"],
      ["bytes_recv_rate", "Down/s", rate],
      ["bytes_sent_rate", "Up/s", rate],
      ...traffic,
      ["bytes_recv", "RX total", bytes],
      ["bytes_sent", "TX total", bytes],
      ["packets_recv", "RX packets", fmt],
      ["packets_sent", "TX packets", fmt],
      ["errin", "RX errors"],
      ["errout", "TX errors"],
      ["dropin", "RX drops"],
      ["dropout", "TX drops"],
      ["addresses", "Addresses"],
    ],
    Storage: [
      ["mount", "Mount"],
      ["percent", "Used", pct],
      ["used", "Used space", bytes],
      ["free", "Free", bytes],
      ["total", "Capacity", bytes],
      ["device", "Device"],
      ["fs", "Format"],
    ],
    Sensors: [
      ["sensor", "Sensor"],
      ["label", "Location"],
      ["current", "Current °C"],
      ["high", "High °C"],
      ["critical", "Critical °C"],
    ],
  };
  const kinds = {
    Projects: "project",
    Containers: "container",
    Requests: "proxy",
    Network: "interface",
  };
  function table() {
    const d = live.data,
      stats = d?.accounting,
      containers = stats?.containers || [];
    const kind = (k) => ledger.breakdown.filter((row) => row.kind === k);
    function merge(k, current) {
      const rows = new Map(kind(k).map((r) => [r.name, r]));
      for (const r of current) rows.set(r.name, { ...rows.get(r.name), ...r });
      return [...rows.values()];
    }
    const processes = new Map(d?.processes.map((p) => [p.pid, p]));
    const projects = [...new Set(containers.map((c) => c.project))].map((name) => ({
      name,
      running: containers.filter((c) => c.project === name).length,
    }));
    const rows = {
      Processes: d?.processes || [],
      Ports: d?.ports.map((port) => ({ ...processes.get(port.pid), ...port })) || [],
      Projects: merge("project", projects),
      Containers: merge("container", containers),
      Requests: kind("proxy"),
      Network: merge("interface", d?.networks || []),
      Storage: d?.disks || [],
      Sensors: d?.temperatures || [],
    }[tab];
    const permission = live.control
      ? "Stop affects every socket owned by the process."
      : "Read only. Control requires an enrolled SSH machine and HTTPS.";
    const hints = {
      Processes: "CPU per core can exceed 100%. RSS is resident memory. " + permission,
      Ports:
        "TCP listeners and bound UDP sockets. " +
        (d?.partial ? "Permissions may hide sockets and owners. " : "") +
        permission,
      Projects:
        "Select a project to chart it. Docker traffic includes internal transfers. Request counts use proxy log mappings.",
      Containers:
        "Select a container for range totals. CPU and RAM are live. Shared network namespaces may lack separate counters.",
      Requests: "Select a log for HTTP status counts. Only configured proxy traffic is counted.",
      Network:
        "Select an interface to chart it. RX and TX totals are OS counters since interface startup.",
      Sensors: "Temperature readings depend on host sensor support.",
      Storage: "Mounted filesystems can share the same physical space.",
    };
    $("hint").textContent = hints[tab];
    const cols = columns[tab].filter(
      ([k]) => k !== "stop" || (live.control && location.protocol === "https:"),
    );
    const filter = $("filter").value.trim().toLowerCase();
    visible = rows.filter((r) =>
      cols.some(([key]) =>
        String(r[key] ?? "")
          .toLowerCase()
          .includes(filter),
      ),
    );
    visible.sort((a, b) => {
      const x = a[sort],
        y = b[sort];
      if (x == null || y == null) return (x == null) - (y == null);
      return (
        (desc ? -1 : 1) *
        (typeof x === "number"
          ? x - y
          : String(x).localeCompare(String(y), undefined, { numeric: true }))
      );
    });
    $("count").textContent = visible.length + " of " + rows.length + " rows";
    for (const b of $("tabs").children) b.setAttribute("aria-pressed", b.textContent === tab);
    const max = Math.max(1, ...visible.map((r) => Number(r[sort]) || 0));
    const head = cols
      .map(
        ([k, label]) =>
          '<th><button data-sort="' +
          k +
          '" ' +
          (k === "stop" ? "disabled" : "") +
          ">" +
          label +
          (sort === k ? (desc ? " ↓" : " ↑") : "") +
          "</button></th>",
      )
      .join("");
    const thead = document.querySelector("#explore thead");
    if (thead.innerHTML !== "<tr>" + head + "</tr>") thead.innerHTML = "<tr>" + head + "</tr>";
    document.querySelector("#explore tbody").innerHTML =
      visible
        .map(
          (r, i) =>
            "<tr>" +
            cols
              .map(([k, , format]) => {
                const value = r[k];
                if (k === "stop")
                  return (
                    "<td>" +
                    (r.allowed ? '<button class="danger" data-stop="' + i + '">Stop</button>' : "—") +
                    "</td>"
                  );
                if (k === "name" && kinds[tab])
                  return '<td><button data-drill="' + i + '">' + esc(value) + "</button></td>";
                const rank =
                  k === sort && typeof value === "number" && value > 0 && k !== "pid" && k !== "port";
                return (
                  "<td" +
                  (rank ? ' class="rank" style="--width:' + (value * 100) / max + '%"' : "") +
                  ">" +
                  esc(format ? format(value) : value) +
                  "</td>"
                );
              })
              .join("") +
            "</tr>",
        )
        .join("") ||
      '<tr><td colspan="' +
        cols.length +
        '">' +
        (filter ? "No matches." : "No readings available.") +
        "</td></tr>";
  }

  async function api(path, options = {}) {
    const res = await fetch("/api/analytics" + path, { cache: "no-store", ...options });
    if (res.status === 401) {
      location.replace("/login?next=/analytics");
      throw Error("Session expired.");
    }
    const body = await res.json();
    if (!res.ok) throw Error(typeof body.detail === "string" ? body.detail : "Unable to read metrics.");
    return body;
  }
  async function load() {
    const id = ++generation;
    clearTimeout(timer);
    try {
      const next = await api("?" + new URLSearchParams({ machine }));
      if (id !== generation) return;
      live = next;
      machine = live.selected || "";
      $("problem").textContent = "";
      renderLive();
      $("ledger").hidden = $("explore").hidden = !machine;
      if (!machine) return;
      const result = await api(
        "/history?" + new URLSearchParams({ machine, period: $("period").value, ...scope }),
      );
      if (id !== generation) return;
      ledger = result;
      chart();
      table();
    } catch (e) {
      if (id === generation) {
        $("problem").textContent = e.message;
        $("stamp").textContent = "Refresh failed";
        $("ledger").hidden = $("explore").hidden = true;
      }
    } finally {
      if (id === generation && !paused && !document.hidden && !dialog.open)
        timer = setTimeout(load, 5000);
    }
  }
  $("pause").onclick = () => {
    paused = !paused;
    $("pause").textContent = paused ? "Resume live view" : "Pause live view";
    if (paused) {
      clearTimeout(timer);
      $("stamp").textContent = "Paused";
    } else load();
  };
  $("refresh").onclick = load;
  $("fleet").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    machine = b.dataset.host;
    scope = { kind: "host", name: "" };
    $("metrics").hidden = $("ledger").hidden = $("explore").hidden = true;
    load();
  };
  $("period").onchange = load;
  $("metric").onchange = () => {
    if ($("metric").selectedIndex >= 3 && scope.kind !== "host") {
      scope = { kind: "host", name: "" };
      load();
    } else chart();
  };
  $("scope").onclick = () => {
    scope = { kind: "host", name: "" };
    load();
  };
  $("tabs").onclick = (e) => {
    if (!e.target.closest("button")) return;
    tab = e.target.textContent;
    sort = ["cpu", "port", "rx", "rx", "requests", "rx", "percent", "current"][tabs.indexOf(tab)];
    desc = tab !== "Ports";
    $("filter").value = "";
    document.querySelector("#explore .scroll").scrollTo(0, 0);
    table();
  };
  $("filter").oninput = table;
  document.querySelector("#explore table").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const { sort: key, drill, stop } = b.dataset;
    if (key) {
      desc = sort === key ? !desc : true;
      sort = key;
      table();
    }
    if (drill != null) {
      scope = { kind: kinds[tab], name: visible[drill].name };
      $("metric").selectedIndex = tab === "Requests" ? 2 : 0;
      $("ledger").scrollIntoView({ block: "center" });
      load();
    }
    if (stop != null) {
      const row = visible[stop];
      target = { machine, pid: row.pid, started: row.create_time };
      $("target").textContent =
        machine +
        " · " +
        row.name +
        " · PID " +
        row.pid +
        " · " +
        row.username +
        (row.port ? " · " + row.protocol + " " + row.address + ":" + row.port : "");
      clearTimeout(timer);
      $("denied").textContent = "";
      dialog.showModal();
      $("password").focus();
    }
  };
  $("cancel").onclick = () => dialog.close();
  dialog.onclose = () => {
    $("confirm").reset();
    target = null;
    load();
  };
  $("confirm").onsubmit = async (e) => {
    e.preventDefault();
    if (!target || $("submitStop").disabled) return;
    const body = JSON.stringify({ ...target, signal: $("signal").value, password: $("password").value });
    $("password").value = "";
    $("submitStop").disabled = $("cancel").disabled = true;
    dialog.oncancel = (event) => event.preventDefault();
    try {
      await api("/stop", { method: "POST", headers: { "Content-Type": "application/json" }, body });
      dialog.close();
      window.m3Snackbar?.("Signal sent");
    } catch (err) {
      $("denied").textContent = err.message;
    } finally {
      $("submitStop").disabled = $("cancel").disabled = false;
      dialog.oncancel = null;
    }
  };
  document.addEventListener("visibilitychange", () => {
    clearTimeout(timer);
    if (!document.hidden && !paused && !dialog.open) load();
  });
  load();
})();
