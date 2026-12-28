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
  const age = (seconds) => {
    if (seconds == null) return "—";
    seconds = Math.max(0, Math.round(seconds));
    if (seconds >= 86400)
      return Math.floor(seconds / 86400) + "d " + Math.floor((seconds % 86400) / 3600) + "h";
    if (seconds >= 3600)
      return Math.floor(seconds / 3600) + "h " + Math.floor((seconds % 3600) / 60) + "m";
    if (seconds >= 60) return Math.floor(seconds / 60) + "m " + Math.floor(seconds % 60) + "s";
    return seconds + "s";
  };
  const clock = (seconds) => {
    if (seconds == null) return "—";
    seconds = Math.max(0, Math.round(seconds));
    const h = Math.floor(seconds / 3600),
      m = Math.round((seconds % 3600) / 60);
    return h ? h + "h " + m + "m" : m + "m";
  };
  const bucket = (seconds) =>
    seconds >= 3600
      ? Math.round(seconds / 3600) + "h"
      : seconds >= 60
        ? Math.round(seconds / 60) + "m"
        : seconds + "s";
  const temp = (v) =>
    v == null || Number.isNaN(Number(v)) ? "—" : Number(v).toFixed(1) + " °C";
  const SENSOR_NAMES = {
    battery: "Battery",
    "battery-gauge": "Battery gauge",
    acpitz: "ACPI thermal",
    coretemp: "CPU package",
    k10temp: "CPU",
    nvme: "NVMe drive",
    iwlwifi_1: "Wi-Fi",
    cpu_thermal: "CPU thermal",
  };
  const sensorName = (v) =>
    SENSOR_NAMES[v] ||
    String(v ?? "—")
      .replace(/[_-]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  const sensorLocation = (v) =>
    String(v ?? "—")
      .replace(/^AppleSmartBattery gauge$/, "Smart battery gauge")
      .replace(/^AppleSmartBattery$/, "Smart battery");

  const PATHS = {
    pause: '<line x1="8" y1="5" x2="8" y2="19"/><line x1="16" y1="5" x2="16" y2="19"/>',
    play: '<polygon points="7 5 19 12 7 19" fill="currentColor" stroke="none"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    chevron: '<polyline points="6 9 12 15 18 9"/>',
    battery: '<rect x="2" y="7" width="17" height="10" rx="2.5"/><line x1="22" y1="11" x2="22" y2="13"/>',
    bolt: '<polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2" fill="currentColor" stroke="none"/>',
    processes:
      '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3.6" cy="6" r="1"/><circle cx="3.6" cy="12" r="1"/><circle cx="3.6" cy="18" r="1"/>',
    ports:
      '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v6.5M12 14.5V21"/>',
    projects: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    containers:
      '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>',
    requests:
      '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18"/>',
    network: '<path d="M7 4v14M3 14l4 4 4-4M17 20V6M13 10l4-4 4 4"/>',
    storage:
      '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    sensors: '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/>',
    server:
      '<rect x="3" y="3" width="18" height="5" rx="1.5"/><rect x="3" y="9.5" width="18" height="5" rx="1.5"/><rect x="3" y="16" width="18" height="5" rx="1.5"/><circle cx="7" cy="5.5" r=".9" fill="currentColor" stroke="none"/><circle cx="7" cy="12" r=".9" fill="currentColor" stroke="none"/><circle cx="7" cy="18.5" r=".9" fill="currentColor" stroke="none"/>',
    laptop:
      '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M2 19h20"/><path d="M9.5 19h5"/>',
    globe:
      '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18"/>',
    cloud: '<path d="M18 10h-1.3A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
    health:
      '<path d="M20.4 5.6a5.2 5.2 0 0 0-7.4 0L12 6.6l-1-1a5.2 5.2 0 0 0-7.4 7.4l1 1L12 21l7.4-7 1-1a5.2 5.2 0 0 0 0-7.4z"/><polyline points="4.5 12.5 8.2 12.5 10 9.5 12.3 15.5 14.2 12.5 19.5 12.5"/>',
    phone:
      '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><line x1="10.5" y1="18.5" x2="13.5" y2="18.5"/>',
  };
  const icon = (name) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (PATHS[name] || "") +
    "</svg>";

  /* ── custom MD3 select, built on the native select ───────── */
  const selectSync = new Map();
  function syncSelect(select) {
    selectSync.get(select)?.();
  }
  function enhanceSelect(select) {
    const wrap = select.closest(".an-select");
    if (!wrap || wrap.dataset.enhanced) return;
    wrap.dataset.enhanced = "1";
    wrap.classList.add("is-enhanced");
    wrap.querySelector(".an-select__chevron")?.remove();
    const label = wrap.querySelector(".an-select__label")?.textContent || select.getAttribute("aria-label") || "Select";
    select.classList.add("an-select__native");
    select.tabIndex = -1;
    select.setAttribute("aria-hidden", "true");
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "an-select__trigger m3-state";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.innerHTML = '<span class="an-select__value"></span>' + icon("chevron");
    wrap.appendChild(trigger);
    const menu = document.createElement("div");
    menu.className = "an-menu";
    menu.id = "select-menu-" + select.id;
    menu.setAttribute("role", "listbox");
    menu.hidden = true;
    (select.closest("dialog") || document.body).appendChild(menu);
    let open = false,
      active = -1,
      signature = "",
      typed = "",
      typedAt = 0;
    const valueEl = trigger.querySelector(".an-select__value");

    function optionEls() {
      return [...menu.querySelectorAll('[role="option"]')];
    }
    function buildOptions() {
      const next = [...select.options].map((o) => o.value + "|" + o.textContent).join("\u0001");
      if (next === signature) return;
      signature = next;
      menu.innerHTML = select.options.length
        ? [...select.options]
            .map(
              (o, i) =>
                '<div class="an-menu__option" role="option" id="' +
                menu.id +
                "-" +
                i +
                '" data-index="' +
                i +
                '"><span>' +
                esc(o.textContent) +
                "</span>" +
                icon("check") +
                "</div>",
            )
            .join("")
        : '<div class="an-menu__empty">No options</div>';
    }
    function refresh() {
      const idx = select.selectedIndex;
      valueEl.textContent = select.options[idx]?.textContent || "—";
      trigger.setAttribute("aria-label", label + ": " + valueEl.textContent);
      for (const el of optionEls())
        el.setAttribute("aria-selected", String(Number(el.dataset.index) === idx));
    }
    function markActive(scroll) {
      const els = optionEls();
      if (!els.length) return;
      active = Math.max(0, Math.min(els.length - 1, active));
      els.forEach((el, i) => el.classList.toggle("is-active", i === active));
      trigger.setAttribute("aria-activedescendant", els[active].id);
      if (scroll) els[active].scrollIntoView({ block: "nearest" });
    }
    function position() {
      const r = wrap.getBoundingClientRect();
      menu.style.minWidth = Math.max(140, Math.round(r.width)) + "px";
      menu.style.maxWidth = "min(320px, calc(100vw - 16px))";
      const mw = menu.offsetWidth,
        mh = menu.offsetHeight;
      const left = Math.max(8, Math.min(r.left, innerWidth - mw - 8));
      let top = r.bottom + 6;
      if (top + mh > innerHeight - 8) top = Math.max(8, r.top - mh - 6);
      menu.style.left = Math.round(left) + "px";
      menu.style.top = Math.round(top) + "px";
    }
    function openMenu(index) {
      if (!select.options.length) return;
      buildOptions();
      refresh();
      menu.hidden = false;
      open = true;
      wrap.classList.add("is-open");
      trigger.setAttribute("aria-expanded", "true");
      active = index == null ? Math.max(0, select.selectedIndex) : index;
      position();
      markActive(true);
      requestAnimationFrame(() => {
        if (open) position();
      });
    }
    function closeMenu(focusTrigger) {
      if (!open) return;
      open = false;
      menu.hidden = true;
      wrap.classList.remove("is-open");
      trigger.setAttribute("aria-expanded", "false");
      trigger.removeAttribute("aria-activedescendant");
      if (focusTrigger) trigger.focus();
    }
    function choose(index) {
      if (index < 0 || index >= select.options.length) return;
      const changed = select.selectedIndex !== index;
      select.selectedIndex = index;
      refresh();
      closeMenu(true);
      if (changed) select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function typeahead(key) {
      const now = performance.now();
      typed = now - typedAt > 700 ? key.toLowerCase() : typed + key.toLowerCase();
      typedAt = now;
      const opts = [...select.options];
      for (let step = 0; step < opts.length; step++) {
        const i = (Math.max(0, active) + step) % opts.length;
        if (opts[i].textContent.toLowerCase().startsWith(typed)) {
          active = i;
          markActive(true);
          return;
        }
      }
    }
    function onPointerDown(e) {
      if (open && !wrap.contains(e.target) && !menu.contains(e.target)) closeMenu(false);
    }
    function onResize() {
      closeMenu(false);
    }
    function onScroll(e) {
      if (!open || menu.contains(e.target)) return;
      closeMenu(false);
    }
    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      if (open) closeMenu(true);
      else openMenu(select.selectedIndex);
    });
    trigger.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!open) openMenu(select.selectedIndex);
        active = Math.max(
          0,
          Math.min(select.options.length - 1, active + (e.key === "ArrowDown" ? 1 : -1)),
        );
        markActive(true);
      } else if ((e.key === "Home" || e.key === "End") && open) {
        e.preventDefault();
        active = e.key === "Home" ? 0 : select.options.length - 1;
        markActive(true);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (open) choose(active);
        else openMenu(select.selectedIndex);
      } else if (e.key === "Escape") {
        if (open) {
          e.preventDefault();
          closeMenu(true);
        }
      } else if (e.key === "Tab") {
        closeMenu(false);
      } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (!open) openMenu(select.selectedIndex);
        typeahead(e.key);
      }
    });
    menu.addEventListener("mousedown", (e) => e.preventDefault());
    menu.addEventListener("pointermove", (e) => {
      const el = e.target.closest('[role="option"]');
      if (!el) return;
      const i = Number(el.dataset.index);
      if (i !== active) {
        active = i;
        markActive(false);
      }
    });
    menu.addEventListener("click", (e) => {
      const el = e.target.closest('[role="option"]');
      if (el) choose(Number(el.dataset.index));
    });
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, true);
    select.addEventListener("change", refresh);
    selectSync.set(select, () => {
      refresh();
      if (open) {
        buildOptions();
        position();
      }
    });
    refresh();
  }

  const colors = [
    "var(--md-primary)",
    "var(--md-tertiary)",
    "var(--md-info)",
    "var(--md-rose)",
    "var(--md-secondary)",
    "var(--md-ok)",
  ];
  const statusColors = {
    success: "var(--md-ok)",
    redirects: "var(--md-info)",
    errors: "var(--md-primary)",
    failures: "var(--md-error)",
  };
  const seriesColor = (key, i) => statusColors[key] || colors[i % colors.length];
  function setStamp(text, loading = false) {
    const stamp = $("stamp");
    if (!stamp) return;
    stamp.classList.toggle("is-loading", loading);
    const label = $("stampText");
    if (label) label.textContent = text;
    else stamp.textContent = text;
  }
  const titles = {
    cpu: "CPU",
    ram: "Memory",
    battery: "Battery charge",
    rx: "Downloaded",
    tx: "Uploaded",
    read: "Disk read",
    write: "Disk write",
    success: "2xx",
    redirects: "3xx",
    errors: "4xx",
    failures: "5xx",
  };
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
  const tabIcons = {
    Processes: "processes",
    Ports: "ports",
    Projects: "projects",
    Containers: "containers",
    Requests: "requests",
    Network: "network",
    Storage: "storage",
    Sensors: "sensors",
  };
  const tabDefaults = ["cpu", "port", "rx", "rx", "requests", "rx", "percent", "current"];
  const primaryColumn = {
    Processes: "name",
    Ports: "port",
    Projects: "name",
    Containers: "name",
    Requests: "name",
    Network: "name",
    Storage: "mount",
    Sensors: "sensor",
  };
  let machine = "",
    tab = "Processes",
    sort = "cpu",
    desc = true,
    paused = false,
    timer,
    generation = 0,
    live,
    ledger,
    scope = { kind: "host", name: "" },
    target,
    visible = [],
    fleetOrder = [],
    fleetRenderedMachine = "",
    fleetAllOpen = false,
    fleetCenterTimer,
    fleetResizeTimer;
  const dialog = $("stop");
  const mobileQuery = window.matchMedia("(max-width: 700px)");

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
  const keep = (cols, names) =>
    cols.map(([key, label, format]) => [key, label, format, !names.includes(key)]);
  const columns = {
    Processes: keep(
      [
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
      ["pid", "name", "cpu", "rss", "stop", "username"],
    ),
    Ports: keep(
      [
        ["port", "Port"],
        ["protocol", "Protocol"],
        ["address", "Local bind"],
        ["name", "Process"],
        ["pid", "PID"],
        ["stop", "Action"],
        ["username", "User"],
      ],
      ["port", "address", "name", "stop"],
    ),
    Projects: keep(
      [["name", "Compose project"], ["running", "Running"], ...traffic, ...io, ...requests],
      ["name", "running", "rx", "tx", "requests", "errors"],
    ),
    Containers: keep(
      [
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
      ["name", "project", "cpu", "rss", "rx", "tx"],
    ),
    Requests: keep(
      [
        ["name", "Proxy log"],
        ["project", "Project"],
        ...requests,
        ["unknown", "Unparsed", fmt],
      ],
      ["name", "project", "requests", "success", "errors", "failures"],
    ),
    Network: keep(
      [
        ["name", "Interface"],
        ["up", "Up", (v) => (v == null ? "—" : v ? "Up" : "Down")],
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
      ["name", "up", "bytes_recv_rate", "bytes_sent_rate", "bytes_recv", "bytes_sent"],
    ),
    Storage: keep(
      [
        ["mount", "Mount"],
        ["percent", "Used", pct],
        ["used", "Used space", bytes],
        ["free", "Free", bytes],
        ["total", "Capacity", bytes],
        ["device", "Device"],
        ["fs", "Format"],
      ],
      ["mount", "percent", "used", "free", "total"],
    ),
    Sensors: [
      ["sensor", "Sensor", sensorName],
      ["label", "Location", sensorLocation],
      ["current", "Current", temp],
      ["high", "High", temp],
      ["critical", "Critical", temp],
    ],
  };
  const kinds = {
    Projects: "project",
    Containers: "container",
    Requests: "proxy",
    Network: "interface",
  };

  function batteryState(b) {
    if (b.charging) return "Charging";
    if (b.power_plugged) return "Plugged in";
    return "On battery";
  }
  function batteryNote(b) {
    const parts = [batteryState(b)];
    if (!b.power_plugged && b.secsleft != null && b.secsleft > 0) parts.push(clock(b.secsleft) + " left");
    if (b.temperature != null) parts.push(fmt(b.temperature) + " °C");
    if (b.voltage != null) parts.push(fmt(b.voltage) + " V");
    if (b.cycles != null) parts.push(fmt(b.cycles) + " cycles");
    return parts.join(" · ");
  }
  function batteryColor(value) {
    if (value <= 20) return "var(--md-error)";
    if (value <= 40) return "var(--md-primary)";
    return "var(--md-ok)";
  }

  function renderPause() {
    const button = $("pause");
    button.setAttribute("aria-pressed", String(paused));
    button.setAttribute("aria-label", paused ? "Resume live view" : "Pause live view");
    button.innerHTML = icon(paused ? "play" : "pause") + "<span>" + (paused ? "Resume" : "Pause") + "</span>";
  }

  function renderTabs() {
    $("tabs").innerHTML = tabs
      .map(
        (t) =>
          '<button type="button" role="tab" class="an-tab m3-state" id="tab-' +
          t.toLowerCase() +
          '" data-tab="' +
          t +
          '" aria-selected="' +
          (t === tab) +
          '" tabindex="' +
          (t === tab ? "0" : "-1") +
          '">' +
          icon(tabIcons[t]) +
          "<span>" +
          t +
          "</span></button>",
      )
      .join("");
  }
  function updateTabs(scroll) {
    for (const b of $("tabs").children) {
      const on = b.dataset.tab === tab;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && scroll) {
        const parent = $("tabs");
        const left = b.offsetLeft - (parent.clientWidth - b.offsetWidth) / 2;
        parent.scrollTo({
          left: Math.max(0, left),
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        });
      }
    }
  }

  function machineStyle(h) {
    const text = ((h.name || "") + " " + (h.system || h.os || "")).toLowerCase();
    if (/macbook|darwin|mac os|apple|ios/.test(text))
      return { icon: "laptop", tone: "tertiary", shape: "shape-1" };
    if (/oracle/.test(text)) return { icon: "cloud", tone: "oracle", shape: "shape-3" };
    if (/rah|clinic|health/.test(text)) return { icon: "health", tone: "clinic", shape: "shape-2" };
    if (/proxy|vps|edge/.test(text)) return { icon: "globe", tone: "secondary", shape: "shape-2" };
    if (/pixel|galaxy|iphone|android|phone/.test(text))
      return { icon: "phone", tone: "neutral", shape: "shape-1" };
    if (/home|server|linux|host/.test(text)) return { icon: "server", tone: "primary", shape: "shape-0" };
    return { icon: "server", tone: "neutral", shape: "shape-0" };
  }
  function machineSymbol(h, extra = "") {
    const style = machineStyle(h);
    return (
      '<span class="machine-symbol machine-symbol--' +
      style.tone +
      " " +
      style.shape +
      (extra ? " " + extra : "") +
      '" aria-hidden="true">' +
      icon(style.icon) +
      "</span>"
    );
  }
  function fleetAria(h, selected) {
    const b = h.battery;
    return (
      h.name +
      ", " +
      (h.online ? "online" : "unavailable") +
      ", CPU " +
      pct(h.cpu) +
      ", memory " +
      pct(h.ram) +
      (b && b.percent != null ? ", battery " + pct(b.percent) : "") +
      (selected ? ", selected" : "")
    );
  }
  function fleetCardInner(h) {
    const b = h.battery;
    const batteryOk = b && b.percent != null;
    const cpuAmount = h.online ? Math.max(0, Math.min(100, Number(h.cpu) || 0)) : 0;
    const ramAmount = h.online ? Math.max(0, Math.min(100, Number(h.ram) || 0)) : 0;
    const cores = h.cores ? h.cores + " cores" : "";
    const statusText = h.online ? "Online" : "Unavailable";
    const system = (h.system || "").split(" ")[0];
    const firstPill = batteryOk
      ? '<span class="fleet-pill" title="' +
        esc(batteryNote(b)) +
        '">' +
        icon(b.charging || b.power_plugged ? "bolt" : "battery") +
        pct(b.percent) +
        "</span>"
      : system
        ? '<span class="fleet-pill">' + esc(system) + "</span>"
        : "";
    const secondPill = cores ? '<span class="fleet-pill">' + esc(cores) + "</span>" : "";
    const metric = (label, value, amount, tone) =>
      '<span class="fleet-metric" style="--tone:' +
      tone +
      '"><span class="fleet-metric__label">' +
      label +
      "</span><b>" +
      (h.online ? pct(value) : "—") +
      '</b><span class="fleet-metric__bar"><i style="width:' +
      amount +
      '%"></i></span></span>';
    return (
      '<span class="fleet-card__head">' +
      machineSymbol(h) +
      '<span class="fleet-card__title"><b>' +
      esc(h.name) +
      '</b><span class="fleet-card__status"><span class="dot ' +
      (h.online ? "up" : "down") +
      '"></span>' +
      statusText +
      (cores ? " · " + esc(cores) : "") +
      "</span></span></span>" +
      '<span class="fleet-card__metrics">' +
      metric("CPU", h.cpu, cpuAmount, "var(--md-primary)") +
      metric("RAM", h.ram, ramAmount, "var(--md-info)") +
      "</span>" +
      '<span class="fleet-card__foot">' +
      firstPill +
      secondPill +
      "</span>"
    );
  }
  function fleetCardHTML(h, selected) {
    return (
      '<button type="button" class="fleet-card m3-state' +
      (selected ? " is-selected" : "") +
      '" data-host="' +
      esc(h.name) +
      '" aria-pressed="' +
      selected +
      '" aria-label="' +
      esc(fleetAria(h, selected)) +
      '">' +
      fleetCardInner(h) +
      "</button>"
    );
  }
  function fleetDotsHTML(monitored) {
    return monitored
      .map(
        (h) =>
          '<button type="button" class="fleet-dot" data-dot="' +
          esc(h.name) +
          '" aria-label="Select ' +
          esc(h.name) +
          '"' +
          (h.name === machine ? ' aria-current="true"' : "") +
          "></button>",
      )
      .join("");
  }
  function updateFleetAllState() {
    const many = fleetOrder.length > 1;
    $("fleetAll").setAttribute("aria-expanded", String(fleetAllOpen));
    $("fleetAll").textContent = fleetAllOpen ? "Show carousel" : "Show all";
    $("fleet").hidden = fleetAllOpen;
    $("fleetAllGrid").hidden = !fleetAllOpen;
    $("fleetDots").hidden = fleetAllOpen || !many;
    $("fleetPrev").hidden = $("fleetNext").hidden = fleetAllOpen || !many;
    $("fleetPrev").disabled = $("fleetNext").disabled = !many;
    $("fleetAll").hidden = !many;
  }
  function centerFleetCard(name, smooth) {
    clearTimeout(fleetCenterTimer);
    const move = (animate) => {
      const container = $("fleet");
      if (!container || container.hidden) return;
      const card = [...container.children].find((c) => c.dataset.host === name);
      if (!card) return;
      const max = Math.max(0, container.scrollWidth - container.clientWidth);
      const target = Math.max(
        0,
        Math.min(max, card.offsetLeft - (container.clientWidth - card.offsetWidth) / 2),
      );
      if (Math.abs(container.scrollLeft - target) <= 1) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      container.scrollTo({ left: target, behavior: animate && !reduce ? "smooth" : "auto" });
    };
    move(smooth);
    if (smooth) fleetCenterTimer = setTimeout(() => move(false), 400);
  }
  function syncFleetCards(monitored) {
    for (const wrap of [$("fleet"), $("fleetAllGrid")]) {
      for (const card of wrap.children) {
        const h = monitored.find((x) => x.name === card.dataset.host);
        if (!h) continue;
        const selected = h.name === machine;
        card.classList.toggle("is-selected", selected);
        card.setAttribute("aria-pressed", String(selected));
        card.setAttribute("aria-label", fleetAria(h, selected));
        card.innerHTML = fleetCardInner(h);
      }
    }
  }
  function renderFleet() {
    const monitored = live.fleet.filter((h) => h.monitored);
    const names = monitored.map((h) => h.name);
    const rosterChanged = names.join("\u0001") !== fleetOrder.join("\u0001");
    const selectionChanged = fleetRenderedMachine !== machine;
    $("fleetCount").textContent = String(monitored.length);
    if (rosterChanged) {
      fleetOrder = names;
      $("fleet").innerHTML = monitored.map((h) => fleetCardHTML(h, h.name === machine)).join("");
      $("fleetAllGrid").innerHTML = monitored.map((h) => fleetCardHTML(h, h.name === machine)).join("");
      $("fleetDots").innerHTML = fleetDotsHTML(monitored);
    } else {
      syncFleetCards(monitored);
      for (const dot of $("fleetDots").children) {
        if (dot.dataset.dot === machine) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      }
    }
    if (monitored.length <= 1) fleetAllOpen = false;
    fleetRenderedMachine = machine;
    updateFleetAllState();
    if (rosterChanged) requestAnimationFrame(() => centerFleetCard(machine, false));
    else if (selectionChanged) centerFleetCard(machine, true);
  }
  function selectMachine(name) {
    if (!live || !fleetOrder.includes(name) || name === machine) return;
    machine = name;
    scope = { kind: "host", name: "" };
    renderFleet();
    load({ detail: true });
  }
  function stepMachine(delta) {
    if (fleetOrder.length < 2) return;
    const current = Math.max(0, fleetOrder.indexOf(machine));
    selectMachine(fleetOrder[(current + delta + fleetOrder.length) % fleetOrder.length]);
  }
  function setFleetAll(open) {
    fleetAllOpen = open;
    updateFleetAllState();
    if (!open) requestAnimationFrame(() => centerFleetCard(machine, true));
  }

  function renderLive() {
    const data = live.data;
    renderFleet();
    const other = live.fleet.filter((h) => !h.monitored);
    $("inventory").hidden = !other.length && !live.warning;
    $("inventory").querySelector("summary").textContent =
      "Other Tailscale devices · " + other.length;
    $("inventory").querySelector("div").innerHTML =
      other
        .map(
          (h) =>
            '<div class="inventory-row">' +
            machineSymbol({ name: h.name, os: h.os }, "machine-symbol--sm") +
            "<span><b>" +
            esc(h.name) +
            "</b><small>" +
            esc([h.online ? "Online" : "Offline", h.os, h.address, h.last].filter(Boolean).join(" · ")) +
            "</small></span></div>",
        )
        .join("") + (live.warning ? '<p class="hint">' + esc(live.warning) + "</p>" : "");
    $("fleetSection").hidden = false;
    $("anLoading").hidden = true;
    $("metrics").hidden = !data;
    setStamp(
      data
        ? (paused ? "Paused" : "Live") + " · sampled " + new Date(data.at * 1000).toLocaleTimeString()
        : "No live metrics. Check the host connection.",
    );
    if (!data) return;
    const point = live.history.at(-1) || {},
      mem = data.memory || {},
      b = data.battery && data.battery.percent != null ? data.battery : null;
    const bits = [
      data.host,
      data.system,
      data.times.length + " cores",
      "Up " + age(data.at - data.boot),
      "Load " + data.load.map(fmt).join(" / "),
    ];
    if (b) bits.push("Battery " + pct(b.percent) + " · " + batteryState(b));
    const hostSymbol = machineStyle({ name: machine || data.host, system: data.system });
    $("identity").innerHTML =
      '<span class="identity__host"><span class="machine-symbol machine-symbol--sm machine-symbol--' +
      hostSymbol.tone +
      " " +
      hostSymbol.shape +
      '" aria-hidden="true">' +
      icon(hostSymbol.icon) +
      "</span><strong>" +
      esc(data.host) +
      "</strong></span>" +
      bits
        .slice(1)
        .map((t) => "<span>" + esc(t) + "</span>")
        .join("");
    const tiles = [
      ["CPU", "cpu", pct, data.processes.length + " processes", 100],
      ["Memory", "ram", pct, bytes(mem.total - mem.available) + " / " + bytes(mem.total), 100],
      ["Download", "bytes_recv", rate, "Selected interfaces", null],
      ["Upload", "bytes_sent", rate, "Selected interfaces", null],
      ["Disk read", "read_bytes", rate, bytes(data.io?.read_bytes) + " total", null],
      ["Disk write", "write_bytes", rate, bytes(data.io?.write_bytes) + " total", null],
    ];
    let tilesHtml = tiles
      .map(([label, key, format, note, fixedMax], i) => {
        const values = live.history.map((p) => p[key]);
        const max = fixedMax || Math.max(1, ...values.filter((v) => v != null));
        const points = values
          .map((v, j) =>
            v == null
              ? ""
              : (100 * j) / Math.max(1, values.length - 1) + "," + (32 - (31 * v) / max),
          )
          .join(" ");
        const tone = colors[i % colors.length];
        return (
          '<article class="tile" style="--tone:' +
          tone +
          '"><span class="tile__label">' +
          label +
          '</span><b class="tile__value">' +
          format(point[key]) +
          '</b><span class="tile__note">' +
          esc(note) +
          '</span><svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="' +
          tone +
          '" stroke-width="2" vector-effect="non-scaling-stroke" points="' +
          points +
          '"/></svg></article>'
        );
      })
      .join("");
    if (b) {
      const value = Math.max(0, Math.min(100, Number(b.percent) || 0));
      const batteryHistory = live.history.map((p) =>
        typeof p.battery === "number" ? p.battery : null,
      );
      const batteryPoints = batteryHistory
        .map((v, j) =>
          v == null
            ? ""
            : (100 * j) / Math.max(1, batteryHistory.length - 1) + "," + (32 - (31 * v) / 100),
        )
        .filter(Boolean)
        .join(" ");
      const batterySpark =
        batteryPoints && batteryHistory.filter((v) => v != null).length > 1
          ? '<svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="' +
            (b.charging ? "var(--accent)" : "var(--mint)") +
            '" stroke-width="2" vector-effect="non-scaling-stroke" points="' +
            batteryPoints +
            '"/></svg>'
          : "";
      tilesHtml +=
        '<article class="tile tile--battery' +
        (b.charging ? " is-charging" : "") +
        '" style="--tone:' +
        (b.charging ? "var(--md-primary)" : "var(--md-tertiary)") +
        '"><span class="tile__label">' +
        icon(b.charging || b.power_plugged ? "bolt" : "battery") +
        "Battery</span><b class=\"tile__value\">" +
        pct(b.percent) +
        '</b><div class="battery-meter" role="img" aria-label="Battery ' +
        pct(b.percent) +
        '"><span style="width:' +
        value +
        '%;background:' +
        batteryColor(value) +
        '"></span></div><span class="tile__note">' +
        esc(batteryNote(b)) +
        "</span>" +
        batterySpark +
        "</article>";
    }
    $("tiles").innerHTML = tilesHtml;
    $("summary").textContent =
      "Per-core CPU, memory & power · " +
      bytes(mem.available) +
      " available · Swap " +
      bytes((data.swap || {}).used) +
      " / " +
      bytes((data.swap || {}).total);
    $("cores").innerHTML = (data.cores || [])
      .map(
        (v, i) =>
          '<div class="core"><span class="core__label">CPU ' +
          i +
          '</span><meter min="0" max="100" value="' +
          (v ?? 0) +
          '"></meter><span class="core__value">' +
          pct(v) +
          "</span></div>",
      )
      .join("");
    const memKeys = ["used", "free", "cached", "buffers", "active", "inactive", "wired", "shared"];
    const memRows = memKeys
      .filter((k) => k in mem)
      .map((k) => "<div><dt>" + esc(k) + "</dt><dd>" + bytes(mem[k]) + "</dd></div>")
      .join("");
    const powerRows = b
      ? [
          ["Charge", pct(b.percent)],
          ["State", batteryState(b)],
          ["Time left", !b.power_plugged && b.secsleft > 0 ? clock(b.secsleft) : "—"],
          ["Temperature", b.temperature != null ? fmt(b.temperature) + " °C" : "—"],
          ["Voltage", b.voltage != null ? fmt(b.voltage) + " V" : "—"],
          ["Cycles", b.cycles != null ? fmt(b.cycles) : "—"],
        ]
          .map(([k, v]) => "<div><dt>" + k + "</dt><dd>" + esc(v) + "</dd></div>")
          .join("")
      : "";
    $("details").innerHTML =
      (memRows ? '<section class="detail-card"><h3>Memory</h3><dl>' + memRows + "</dl></section>" : "") +
      (powerRows ? '<section class="detail-card"><h3>Power</h3><dl>' + powerRows + "</dl></section>" : "");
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
    const date = (t) =>
      new Date(t * 1000).toLocaleString(undefined, {
        ...(step >= 1800 ? { month: "short", day: "numeric" } : {}),
        hour: "2-digit",
        minute: "2-digit",
      });
    const full = [];
    for (let t = start; t <= end; t += step)
      full.push(series.find((p) => p.at === t) || { at: t });
    const first = full.findIndex((p) => keys.some((k) => p[k] != null));
    const hasData = first >= 0;
    const timeline = hasData && first > 0 ? full.slice(first) : full;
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
    const batteryPoints = keys[0] === "battery" ? series.filter((p) => p.battery != null) : [];
    let batteryRate = null;
    if (batteryPoints.length > 1) {
      const delta = batteryPoints.at(-1).battery - batteryPoints[0].battery;
      const hours = (batteryPoints.at(-1).at - batteryPoints[0].at) / 3600;
      if (hours > 0) batteryRate = { drain: delta <= 0, value: Math.abs(delta / hours) };
    }
    const legend = resource
      ? '<span style="--series:var(--accent)">' +
        titles[keys[0]] +
        " · highest bucket<b>" +
        pct(readings.length ? Math.max(...readings) : null) +
        "</b></span>"
      : keys
          .map(
            (k, i) =>
              '<span style="--series:' +
              seriesColor(k, i) +
              '">' +
              titles[k] +
              "<b>" +
              format(total(k)) +
              "</b></span>",
          )
          .join("");
    const bars = hasData
      ? timeline
          .map(
            (p, j) =>
              '<button type="button" data-index="' +
              j +
              '" aria-label="' +
              esc(describe(p)) +
              '">' +
              keys
                .map((k, i) => {
                  const height = ((p[k] || 0) * 100) / max;
                  return (
                    '<i style="--series:' +
                    seriesColor(k, i) +
                    ";height:" +
                    height +
                    '%"' +
                    (height > 0 ? ' class="has-value"' : "") +
                    "></i>"
                  );
                })
                .join("") +
              "</button>",
          )
          .join("")
      : "";
    const started = hasData ? timeline[0].at : start;
    const emptyText =
      keys[0] === "battery"
        ? "No battery readings for this host yet."
        : "No samples for this metric in this range.";
    $("chart").innerHTML =
      '<div class="legend"><div>' +
      (resource
        ? keys[0] === "battery"
          ? "Average charge"
          : "Average of buckets"
        : http
          ? "Requests"
          : "Total transferred") +
      "<b>" +
      format(resource && readings.length ? sum / readings.length : sum) +
      "</b></div>" +
      legend +
      (batteryRate
        ? "<div>" +
          (batteryRate.drain ? "Drain" : "Gain") +
          "<b>" +
          fmt(batteryRate.value) +
          "%/h</b></div>"
        : "") +
      (keys[0] === "rx" && total("requests") != null
        ? "<div>Requests<b>" + fmt(total("requests")) + "</b></div>"
        : "") +
      "</div>" +
      (hasData
        ? '<div class="bars" role="group" aria-label="Time buckets">' + bars + "</div>"
        : '<div class="chart-empty">' + emptyText + "</div>") +
      '<div class="line spread axis"><span>' +
      date(started) +
      "</span><span>" +
      bucket(step) +
      " buckets</span><span>" +
      date(end) +
      "</span></div><output></output>";
    const output = $("chart").querySelector("output");
    output.textContent = sum == null || !hasData ? emptyText : describe(timeline.at(-1));
    function inspect(e) {
      const button = e.target.closest(".bars button");
      if (!button) return;
      for (const el of $("chart").querySelectorAll(".bars button"))
        el.classList.toggle("is-active", el === button);
      output.textContent = describe(timeline[+button.dataset.index]);
    }
    $("chart").onpointerover = inspect;
    $("chart").onfocusin = inspect;
    $("chart").onclick = inspect;
    const host = breakdown.find((r) => r.kind === "host"),
      d = live.data;
    const parts = [
      "Host sampled " + age(host?.duration),
      "Interfaces " + (d?.uplinks?.join(", ") || "unavailable"),
      "Host peak " + (host?.peak != null ? fmt((host.peak * 8) / 1e6) + " Mbit/s" : "—"),
      "Host average " +
        (host?.duration && host.rx != null
          ? fmt(((host.rx + host.tx) * 8) / host.duration / 1e6) + " Mbit/s"
          : "—"),
      ...(d?.accounting?.issues || []),
    ];
    if (hasData && first > 0) parts.push("History starts " + date(full[first].at));
    $("coverage").textContent = parts.join(" · ");
  }

  function emptyMessage() {
    const messages = {
      Processes: ["No processes", "This machine did not return a process list."],
      Ports: ["No listening ports", "No TCP listeners or bound UDP sockets were reported."],
      Projects: ["No projects yet", "Compose containers and mapped proxy logs appear here."],
      Containers: ["No containers", "No Docker containers were reported by the accounting agent."],
      Requests: [
        "No request counters yet",
        "Configure proxy logs or a Docker gateway log mapping for this host. Counters appear after the next sample.",
      ],
      Network: ["No interfaces", "This machine did not return network interface counters."],
      Storage: ["No filesystems", "No mounted filesystems were reported."],
      Sensors: ["No temperature sensors", "This host does not report temperature sensors to the monitor account."],
    };
    return messages[tab] || ["No readings yet", "Wait for the next sample or choose another machine or time range."];
  }

  function table() {
    const d = live.data,
      stats = d?.accounting,
      containers = stats?.containers || [];
    const kind = (k) => (ledger?.breakdown || []).filter((row) => row.kind === k);
    function merge(k, current) {
      const rows = new Map(kind(k).map((r) => [r.name, r]));
      for (const r of current) rows.set(r.name, { ...rows.get(r.name), ...r });
      return [...rows.values()];
    }
    const processes = new Map((d?.processes || []).map((p) => [p.pid, p]));
    const projects = [...new Set(containers.map((c) => c.project))].map((name) => ({
      name,
      running: containers.filter((c) => c.project === name).length,
    }));
    const rows =
      {
        Processes: d?.processes || [],
        Ports: (d?.ports || []).map((port) => ({ ...processes.get(port.pid), ...port })),
        Projects: merge("project", projects),
        Containers: merge("container", containers),
        Requests: kind("proxy"),
        Network: merge("interface", d?.networks || []),
        Storage: d?.disks || [],
        Sensors: d?.temperatures || [],
      }[tab] || [];
    const permission = live.control
      ? "Stop affects every socket owned by the process."
      : "Read only. Control needs an enrolled SSH machine, HTTPS and a configured credential.";
    const hints = {
      Processes: "CPU per core can exceed 100%. RSS is resident memory. " + permission,
      Ports:
        "TCP listeners and bound UDP sockets. " +
        (d?.partial ? "Permissions may hide sockets and owners. " : "") +
        permission,
      Projects:
        "Select a project to chart it. Docker traffic includes internal transfers. Request counts use proxy and gateway log mappings.",
      Containers:
        "Select a container for range totals. CPU and RAM are live. Shared network namespaces may lack separate counters.",
      Requests: "Select a log for HTTP status counts. Proxy and gateway logs count each request once.",
      Network: "Select an interface to chart it. RX and TX totals are OS counters since interface startup.",
      Sensors: "Temperatures reported by this host. Macs expose battery sensors.",
      Storage: "Mounted filesystems can share the same physical space.",
    };
    $("hint").textContent = hints[tab] || "";
    let cols = columns[tab].filter(
      ([k]) => k !== "stop" || (live.control && location.protocol === "https:"),
    );
    if (tab === "Sensors") {
      const hasHigh = rows.some((r) => r.high != null);
      const hasCritical = rows.some((r) => r.critical != null);
      cols = cols.filter(
        ([k]) => (k !== "high" || hasHigh) && (k !== "critical" || hasCritical),
      );
    }
    const idx = tabs.indexOf(tab);
    const sortCols = cols.filter(
      ([k, , , wide]) => k !== "stop" && !(mobileQuery.matches && wide),
    );
    if (!sortCols.some(([k]) => k === sort)) {
      sort = sortCols.some(([k]) => k === tabDefaults[idx]) ? tabDefaults[idx] : sortCols[0]?.[0] || sort;
    }
    const sortEl = $("sort");
    const signature = sortCols.map(([k]) => k).join(",");
    if (sortEl.dataset.signature !== signature) {
      sortEl.dataset.signature = signature;
      sortEl.innerHTML = sortCols
        .map(([k, label]) => '<option value="' + k + '">' + esc(label) + "</option>")
        .join("");
    }
    sortEl.value = sort;
    syncSelect(sortEl);
    $("sortDir").textContent = desc ? "↓" : "↑";
    $("sortDir").setAttribute("aria-label", desc ? "Sort descending" : "Sort ascending");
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
    $("count").innerHTML =
      '<span class="an-count__full">' +
      visible.length +
      " of " +
      rows.length +
      ' rows</span><span class="an-count__short">' +
      visible.length +
      " / " +
      rows.length +
      "</span>";
    const max = Math.max(1, ...visible.map((r) => Number(r[sort]) || 0));
    const head = cols
      .map(
        ([k, label, , wide]) =>
          "<th" +
          (wide ? ' class="col-wide"' : "") +
          '><button type="button" data-sort="' +
          k +
          '" ' +
          (k === "stop" ? "disabled" : "") +
          ">" +
          esc(label) +
          (sort === k ? (desc ? " ↓" : " ↑") : "") +
          "</button></th>",
      )
      .join("");
    const thead = document.querySelector("#explore thead");
    if (thead.innerHTML !== "<tr>" + head + "</tr>") thead.innerHTML = "<tr>" + head + "</tr>";
    const body = document.querySelector("#explore tbody");
    if (!visible.length) {
      const [title, detail] = filter
        ? ["No matches", "Try a shorter filter or clear the search."]
        : emptyMessage();
      body.innerHTML = "";
      $("emptyTitle").textContent = title;
      $("emptyText").textContent = detail;
      $("empty").hidden = false;
      $("tableWrap").hidden = true;
      return;
    }
    $("empty").hidden = true;
    $("tableWrap").hidden = false;
    const primary = primaryColumn[tab];
    body.innerHTML = visible
      .map(
        (r, i) =>
          "<tr>" +
          cols
            .map(([k, label, format, wide]) => {
              const value = r[k];
              const rank =
                k === sort &&
                typeof value === "number" &&
                value > 0 &&
                k !== "pid" &&
                k !== "port";
              const classes = [
                "col-" + k,
                k === primary ? "col-primary" : "",
                wide ? "col-wide" : "",
                rank ? "rank" : "",
              ]
                .filter(Boolean)
                .join(" ");
              let cell;
              if (k === "stop") {
                cell = r.allowed
                  ? '<button type="button" class="an-btn an-btn--danger an-btn--sm m3-state" data-stop="' +
                    i +
                    '">Stop</button>'
                  : '<span class="muted">—</span>';
              } else if (k === "name" && kinds[tab]) {
                cell = '<button type="button" class="cell-link" data-drill="' + i + '">' + esc(value) + "</button>";
              } else {
                cell = esc(format ? format(value) : value);
              }
              return (
                '<td class="' +
                classes +
                '" data-label="' +
                esc(label) +
                '"' +
                (rank ? ' style="--width:' + (value * 100) / max + '%"' : "") +
                ">" +
                cell +
                "</td>"
              );
            })
            .join("") +
          "</tr>",
      )
      .join("");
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

  function setBusy(on, detail = false) {
    const refresh = $("refresh");
    if (on) {
      document.documentElement.classList.add("is-refreshing");
      refresh.classList.add("is-busy");
      refresh.disabled = true;
      refresh.setAttribute("aria-busy", "true");
      if (detail) {
        $("metrics").hidden = $("ledger").hidden = $("explore").hidden = true;
        $("detailLoading").hidden = false;
      }
    } else {
      document.documentElement.classList.remove("is-refreshing");
      refresh.classList.remove("is-busy");
      refresh.disabled = false;
      refresh.removeAttribute("aria-busy");
      $("detailLoading").hidden = true;
    }
  }

  async function load({ user = false, detail = false } = {}) {
    const id = ++generation;
    clearTimeout(timer);
    const initial = !live;
    if (detail) {
      setBusy(true, true);
      setStamp("Reading machine…", true);
    } else if (user && !initial) {
      setBusy(true);
      setStamp("Refreshing…", true);
    } else if (initial) {
      setStamp("Reading machines…", true);
    }
    try {
      const next = await api("?" + new URLSearchParams({ machine }));
      if (id !== generation) return;
      live = next;
      machine = live.selected || "";
      $("problem").textContent = "";
      renderLive();
      $("anLoading").hidden = true;
      $("detailLoading").hidden = true;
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
        $("anLoading").hidden = true;
        $("detailLoading").hidden = true;
        $("problem").textContent = e.message;
        setStamp("Refresh failed");
        $("ledger").hidden = $("explore").hidden = true;
        if (live) $("fleetSection").hidden = false;
      }
    } finally {
      if (id === generation) {
        if (detail || (user && !initial)) setBusy(false);
        if (!paused && !document.hidden && !dialog.open) timer = setTimeout(load, 5000);
      }
    }
  }

  document.querySelectorAll("select").forEach(enhanceSelect);
  renderPause();
  renderTabs();

  $("pause").onclick = () => {
    paused = !paused;
    renderPause();
    if (paused) {
      clearTimeout(timer);
      setStamp("Paused");
    } else load({ user: true });
  };
  $("refresh").onclick = () => load({ user: true });
  $("fleetSection").onclick = (e) => {
    const card = e.target.closest(".fleet-card");
    if (card) {
      selectMachine(card.dataset.host);
      return;
    }
    const dot = e.target.closest(".fleet-dot");
    if (dot) selectMachine(dot.dataset.dot);
  };
  $("fleetPrev").onclick = () => stepMachine(-1);
  $("fleetNext").onclick = () => stepMachine(1);
  $("fleetAll").onclick = () => setFleetAll(!fleetAllOpen);
  $("fleet").addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    const cards = [...$("fleet").children];
    const current = cards.indexOf(document.activeElement.closest?.(".fleet-card"));
    if (current < 0) return;
    e.preventDefault();
    let next = current;
    if (e.key === "ArrowLeft") next = (current - 1 + cards.length) % cards.length;
    else if (e.key === "ArrowRight") next = (current + 1) % cards.length;
    else if (e.key === "Home") next = 0;
    else next = cards.length - 1;
    cards[next].focus({ preventScroll: true });
    centerFleetCard(cards[next].dataset.host, true);
  });
  window.addEventListener("resize", () => {
    clearTimeout(fleetResizeTimer);
    fleetResizeTimer = setTimeout(() => {
      if (live && !fleetAllOpen) centerFleetCard(machine, false);
    }, 150);
  });
  $("period").onchange = () => load({ user: true });
  $("metric").onchange = () => {
    if ($("metric").selectedIndex >= 3 && scope.kind !== "host") {
      scope = { kind: "host", name: "" };
      load({ user: true });
    } else if (ledger) chart();
  };
  $("scope").onclick = () => {
    scope = { kind: "host", name: "" };
    load({ user: true });
  };
  $("tabs").onclick = (e) => {
    const b = e.target.closest(".an-tab");
    if (!b) return;
    tab = b.dataset.tab;
    sort = tabDefaults[tabs.indexOf(tab)];
    desc = tab !== "Ports";
    $("filter").value = "";
    $("tableWrap").scrollTo(0, 0);
    updateTabs(true);
    if (ledger) table();
  };
  $("tabs").addEventListener("keydown", (e) => {
    const cur = e.target.closest(".an-tab");
    if (!cur || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const list = [...$("tabs").children];
    let i = list.indexOf(cur);
    if (e.key === "ArrowLeft") i = (i - 1 + list.length) % list.length;
    else if (e.key === "ArrowRight") i = (i + 1) % list.length;
    else if (e.key === "Home") i = 0;
    else i = list.length - 1;
    list[i].focus();
    list[i].click();
  });
  $("filter").oninput = () => {
    if (ledger) table();
  };
  $("sort").onchange = () => {
    sort = $("sort").value;
    desc = true;
    if (ledger) table();
  };
  $("sortDir").onclick = () => {
    desc = !desc;
    if (ledger) table();
  };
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
      scope = { kind: kinds[tab], name: visible[+drill].name };
      $("metric").selectedIndex = tab === "Requests" ? 2 : 0;
      syncSelect($("metric"));
      $("ledger").scrollIntoView({ block: "center" });
      load({ user: true });
    }
    if (stop != null) {
      const row = visible[+stop];
      target = { machine, pid: row.pid, started: row.create_time };
      $("target").textContent =
        machine +
        " · " +
        (row.name || "process") +
        " · PID " +
        row.pid +
        (row.username ? " · " + row.username : "") +
        (row.port ? " · " + row.protocol + " " + row.address + ":" + row.port : "");
      clearTimeout(timer);
      $("denied").textContent = "";
      $("signal").value = "TERM";
      syncSelect($("signal"));
      dialog.showModal();
      $("password").focus();
    }
  };
  $("closeStop").onclick = () => dialog.close();
  $("cancel").onclick = () => dialog.close();
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.onclose = () => {
    $("confirm").reset();
    syncSelect($("signal"));
    target = null;
    load();
  };
  $("confirm").onsubmit = async (e) => {
    e.preventDefault();
    if (!target || $("submitStop").disabled) return;
    const body = JSON.stringify({
      ...target,
      signal: $("signal").value,
      password: $("password").value,
    });
    $("password").value = "";
    $("submitStop").disabled = $("cancel").disabled = $("closeStop").disabled = true;
    $("submitStop").classList.add("is-busy");
    const stopLabel = $("submitStop").querySelector(".an-btn__text");
    if (stopLabel) stopLabel.textContent = "Stopping…";
    dialog.oncancel = (event) => event.preventDefault();
    try {
      await api("/stop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      dialog.close();
      window.m3Snackbar?.("Signal sent");
    } catch (err) {
      $("denied").textContent = err.message;
    } finally {
      $("submitStop").disabled = $("cancel").disabled = $("closeStop").disabled = false;
      $("submitStop").classList.remove("is-busy");
      if (stopLabel) stopLabel.textContent = "Stop process";
      dialog.oncancel = null;
    }
  };
  document.addEventListener("visibilitychange", () => {
    clearTimeout(timer);
    if (!document.hidden && !paused && !dialog.open) load();
  });
  mobileQuery.addEventListener?.("change", () => {
    if (ledger) table();
  });
  load();
})();
