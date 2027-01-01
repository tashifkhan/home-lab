/* The fun layer for git.taf.sh: ember in the corner, kaomoji faces, the
   landing page's repo cards, a tab-title pout and a Konami easter egg.
   Bump ?v= in templates/footer.tmpl when this file changes. */
(() => {
  const root = document.documentElement;
  const asset = (window.config && window.config.assetUrlPrefix) || "/assets";
  const EMBER = `${asset}/img/ember.svg?v=1`;
  const BED_KEY = "crt-ember-bed";
  const calm = () =>
    root.hasAttribute("data-reduce-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = {
    get(key) {
      try { return localStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
      try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, value); } catch {}
    },
  };

  const FACES = ["(˶ᵔ ᵕ ᵔ˶)", "(˶˃ ᵕ ˂˶)", "(•̀ᴗ•́)و", "(っ˘ω˘ς)", "( ˘▽˘)っ♨", "(ง •̀_•́)ง", "ʕ•ᴥ•ʔ", "(=^･ω･^=)", "(⌐■_■)", "(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧"];
  const LINES = [
    "hi, i'm ember. i keep the forge warm (˶ᵔ ᵕ ᵔ˶)",
    "git push --force? not on my watch (ง •̀_•́)ง",
    "the github mirrors sync every hour. i count them (っ˘ω˘ς)",
    "psst, the round button bottom-right changes the whole theme",
    "try the meow theme. it has paw prints ( ˘▽˘)っ♨",
    "↑ ↑ ↓ ↓ ← → ← → b a",
    "self-hosted in delhi, served warm",
    "how many branches is too many? asking for relayroom (・_・;)",
    "the cats run this place. i just keep it warm",
  ];

  const poke = (node) => {
    node.classList.remove("is-poked");
    void node.offsetWidth;
    node.classList.add("is-poked");
  };

  // Click any [data-kaomoji] to roll a new face.
  document.addEventListener("click", (event) => {
    const kao = event.target.closest("[data-kaomoji]");
    if (kao) {
      const now = kao.textContent.trim();
      const next = FACES.filter((f) => f !== now);
      kao.textContent = next[Math.floor(Math.random() * next.length)];
    }
    const big = event.target.closest("[data-ember-poke]");
    if (big) {
      poke(big);
      const face = document.querySelector(".crt-hero [data-kaomoji]");
      if (face) face.click();
    }
  });

  // ── ember in the corner ──
  function mountEmber() {
    if (document.querySelector(".crt-home, .crt-lost")) return; // the page already has a big one
    if (store.get(BED_KEY) === "1") return;

    const wrap = document.createElement("div");
    wrap.className = "crt-ember";
    wrap.innerHTML = `
      <div class="crt-ember__bubble" role="status" hidden>
        <span class="crt-ember__line"></span>
        <button type="button" class="crt-ember__bed">send ember to bed</button>
      </div>
      <button type="button" class="crt-ember__sprite" aria-label="Talk to ember">
        <img src="${EMBER}" width="44" height="49" alt="">
      </button>`;
    document.body.append(wrap);

    const bubble = wrap.querySelector(".crt-ember__bubble");
    const line = wrap.querySelector(".crt-ember__line");
    let index = Math.floor(Math.random() * LINES.length);
    let timer;

    wrap.querySelector(".crt-ember__sprite").addEventListener("click", () => {
      index = (index + 1) % LINES.length;
      line.textContent = LINES[index];
      bubble.hidden = false;
      if (!calm()) poke(wrap);
      clearTimeout(timer);
      timer = setTimeout(() => { bubble.hidden = true; }, 6000);
    });

    wrap.querySelector(".crt-ember__bed").addEventListener("click", () => {
      store.set(BED_KEY, "1");
      line.textContent = "ok, night night (っ˘ω˘ς) clear site data to wake me";
      setTimeout(() => wrap.remove(), 1800);
    });
  }

  // ── landing: the repos ──
  const ago = (iso) => {
    const s = Math.max(1, (Date.now() - new Date(iso).getTime()) / 1000);
    const steps = [[60, "s"], [60, "m"], [24, "h"], [7, "d"], [4.35, "w"], [12, "mo"], [Infinity, "y"]];
    let value = s;
    for (const [size, unit] of steps) {
      if (value < size) return `${Math.floor(value)}${unit} ago`;
      value /= size;
    }
    return "";
  };

  // GitHub's language colors, for the dot on each card.
  const LANGS = {
    Go: "#00add8", TypeScript: "#3178c6", JavaScript: "#f1e05a", Python: "#3572a5", Kotlin: "#a97bff",
    Java: "#b07219", Rust: "#dea584", Astro: "#ff5a03", Svelte: "#ff3e00", Vue: "#41b883", HTML: "#e34c26",
    CSS: "#663399", Shell: "#89e051", Swift: "#f05138", Dart: "#00b4ab", C: "#555555", "C++": "#f34b7d",
  };

  function repoCard(tpl, repo) {
    const card = tpl.content.firstElementChild.cloneNode(true);
    const $ = (name) => card.querySelector(`.crt-repo__${name}`);
    $("icon").src = repo.avatar_url || repo.owner.avatar_url;
    $("owner").textContent = repo.owner.login;
    const link = $("name").firstElementChild;
    link.href = repo.html_url;
    link.textContent = repo.name;
    $("desc").textContent = repo.description || "no description, just vibes";
    $("when").textContent = `updated ${ago(repo.updated_at)}`;
    $("when").title = new Date(repo.updated_at).toLocaleString();
    if (repo.archived || repo.private) {
      $("state").textContent = repo.archived ? "archived" : "private";
      $("state").hidden = false;
    }
    if (repo.language) {
      $("lang").querySelector("i").style.background = LANGS[repo.language] || "var(--accent)";
      $("lang").querySelector("b").textContent = repo.language;
      $("lang").hidden = false;
    }
    if (repo.release_counter) {
      $("rel").href = `${repo.html_url}/releases`;
      $("rel").querySelector("span").textContent = `${repo.release_counter} release${repo.release_counter === 1 ? "" : "s"}`;
      $("rel").hidden = false;
    }
    if (/^https?:\/\//.test(repo.website)) {
      $("site").href = repo.website;
      $("site").setAttribute("aria-label", `Open the ${repo.name} site`);
      $("site").hidden = false;
    }
    $("clone").dataset.copy = `git clone ${repo.clone_url}`;
    $("clone").setAttribute("aria-label", `Copy the git clone command for ${repo.name}`);
    return card;
  }

  async function fillRepos() {
    const list = document.getElementById("crt-repos");
    const tpl = document.getElementById("crt-repo-tpl");
    if (!list || !tpl) return;
    const sub = (window.config && window.config.appSubUrl) || "";
    const note = (text) => {
      const li = document.createElement("li");
      li.className = "crt-repos__note";
      li.textContent = text;
      list.replaceChildren(li);
    };
    try {
      const all = [];
      for (let page = 1, total = 1; all.length < total; page++) {
        const res = await fetch(`${sub}/api/v1/repos/search?sort=updated&order=desc&limit=50&page=${page}`, {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error(`repo search: ${res.status}`);
        const { data: batch = [] } = await res.json();
        if (!batch.length) break;
        all.push(...batch);
        total = Number(res.headers.get("X-Total-Count")) || 0;
      }
      // Org .profile repos only hold the org page README. Archived ones go last.
      const data = all
        .filter((repo) => !repo.name.startsWith("."))
        .sort((a, b) => a.archived - b.archived);
      if (!data.length) return note("nothing public yet (・_・;)");
      list.replaceChildren(...data.map((repo) => repoCard(tpl, repo)));
      const count = document.getElementById("crt-repos-count");
      if (count) count.textContent = `all ${data.length} repos`;
    } catch {
      note("couldn't reach the api (╥﹏╥)");
    } finally {
      list.removeAttribute("aria-busy");
    }
  }

  // ── tab title pouts while you're away ──
  let title = document.title;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      title = document.title;
      document.title = "(｡•́︿•̀｡) come back";
    } else {
      document.title = title;
    }
  });

  // ── ↑↑↓↓←→←→BA ──
  const CODE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let pos = 0;
  document.addEventListener("keydown", (event) => {
    if (event.target.closest("input, textarea, [contenteditable]")) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    pos = key === CODE[pos] ? pos + 1 : key === CODE[0] ? 1 : 0;
    if (pos < CODE.length) return;
    pos = 0;
    if (calm()) return;
    const rain = document.createElement("div");
    rain.className = "crt-rain";
    rain.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 46; i++) {
      const drop = i % 3 === 0 ? document.createElement("img") : document.createElement("span");
      if (drop.tagName === "IMG") drop.src = EMBER;
      else drop.textContent = FACES[i % FACES.length];
      drop.style.left = `${Math.random() * 100}vw`;
      drop.style.animationDuration = `${1.8 + Math.random() * 2.2}s`;
      drop.style.animationDelay = `${Math.random() * 1.2}s`;
      rain.append(drop);
    }
    document.body.append(rain);
    setTimeout(() => rain.remove(), 5600);
  });

  // ── repo icons without an avatar ──
  // Forgejo shows a book icon for repos without their own avatar. Use the
  // owner's avatar instead (/<owner>.png redirects to it), and fall back to
  // two letters on a hue hashed from the repo name if that fails to load.
  function monograms(scope = document) {
    scope.querySelectorAll(".flex-list > .flex-item > .flex-item-leading:not(:has(> img, > .crt-mono, > .crt-owner))").forEach((lead) => {
      if (!lead.querySelector("svg")) return;
      const item = lead.parentElement;
      // The title holds an owner link and a repo link on explore, only the
      // repo link on profiles and org pages. Take the one shaped /owner/repo.
      const link = [...item.querySelectorAll(".flex-item-title a[href]")]
        .find((a) => a.getAttribute("href").split("/").filter(Boolean).length === 2);
      if (!link) return;
      const [owner, repo] = link.getAttribute("href").split("/").filter(Boolean);
      const sub = (window.config && window.config.appSubUrl) || "";

      const img = document.createElement("img");
      img.className = "crt-owner";
      img.alt = "";
      img.width = img.height = 34;
      img.src = `${sub}/${owner}.png`;
      img.addEventListener("error", () => img.replaceWith(monogram(owner, repo)), { once: true });
      lead.prepend(img);
    });
  }

  function monogram(owner, repo) {
    const name = repo.replace(/^[.\-_]+/, "");
    const parts = name.split(/[-_.\s]+/).filter(Boolean);
    const letters = (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase() || "?";
    let hash = 0;
    for (const ch of `${owner}/${repo}`) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    const tile = document.createElement("span");
    tile.className = "crt-mono";
    tile.setAttribute("aria-hidden", "true");
    tile.style.setProperty("--mono-hue", String(hash % 360));
    tile.textContent = letters;
    return tile;
  }

  // ── meow ──
  const MEOWS = ["meow!", "mrrp?", "nya~", "prrrr", "meow meow", "=^･ω･^=", "mew"];
  document.addEventListener("click", (event) => {
    const cat = event.target.closest("[data-meow]");
    if (!cat) return;
    const box = cat.getBoundingClientRect();
    const pop = document.createElement("span");
    pop.className = "crt-meow";
    pop.textContent = MEOWS[Math.floor(Math.random() * MEOWS.length)];
    pop.style.left = `${event.clientX || box.left + box.width / 2}px`;
    pop.style.top = `${event.clientY || box.top + 20}px`;
    document.body.append(pop);
    setTimeout(() => pop.remove(), 950);
  });

  // ── empty profile → point at the orgs ──
  // Guests see no repos on a profile whose own repos are all private. If the
  // sidebar lists organizations, show them where the list would be.
  function emptyProfile() {
    const page = document.querySelector(".page-content.user.profile");
    if (!page || !/tab=repositories|^$/.test(location.search.replace(/^\?/, ""))) return;
    const list = page.querySelector(".flex-list");
    const empty = list && list.querySelector(":scope > div:not([class]):only-child");
    const orgs = [...page.querySelectorAll('li > a[data-tooltip-content] > img.avatar')].map((img) => img.parentElement);
    if (!empty || !orgs.length) return;
    const box = document.createElement("div");
    box.className = "crt-orgs-hint";
    box.innerHTML = `<p><b>Nothing public here yet.</b> The work lives in these orgs:</p><div class="crt-orgs-hint__grid"></div>`;
    const grid = box.querySelector(".crt-orgs-hint__grid");
    for (const a of orgs) {
      const card = document.createElement("a");
      card.href = a.getAttribute("href");
      // Keep the sidebar's own URL: Forgejo 404s on avatar sizes it didn't render.
      const img = a.querySelector("img").cloneNode();
      img.loading = "eager";
      img.width = img.height = 40;
      const name = document.createElement("span");
      name.textContent = a.querySelector("img").title || a.dataset.tooltipContent;
      const slug = document.createElement("small");
      slug.textContent = a.getAttribute("href").replace(/^\//, "");
      card.append(img, name, slug);
      grid.append(card);
    }
    empty.replaceWith(box);
  }

  // ── landing: latest blog posts ──
  // tashif.codes serves its RSS with Access-Control-Allow-Origin: *. The
  // template ships three posts as a fallback; this swaps in the live ones.
  async function fillPosts() {
    const list = document.getElementById("crt-posts");
    if (!list) return;
    try {
      const res = await fetch("https://tashif.codes/blog/rss.xml");
      const xml = new DOMParser().parseFromString(await res.text(), "application/xml");
      const items = [...xml.querySelectorAll("item")].slice(0, 4);
      if (!items.length) return;
      const month = new Intl.DateTimeFormat("en", { month: "short", year: "numeric" });
      list.textContent = "";
      for (const item of items) {
        const a = document.createElement("a");
        a.href = item.querySelector("link")?.textContent?.trim() || "https://tashif.codes/blog";
        a.rel = "noopener";
        const time = document.createElement("time");
        const date = new Date(item.querySelector("pubDate")?.textContent || "");
        if (!Number.isNaN(date.getTime())) {
          time.dateTime = date.toISOString();
          time.textContent = month.format(date);
        }
        const title = document.createElement("b");
        title.textContent = item.querySelector("title")?.textContent?.trim() || "untitled";
        a.append(time, title);
        const li = document.createElement("li");
        li.append(a);
        list.append(li);
      }
    } catch {
      // Keep the fallback posts already in the page.
    }
  }

  // ── landing: Delhi clock ──
  function delhiClock() {
    const nodes = document.querySelectorAll("[data-delhi-clock]");
    if (!nodes.length) return;
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
    const tick = () => {
      const now = fmt.format(new Date());
      const h = Number(now.slice(0, 2));
      const mood = h < 6 ? " (probably asleep)" : h < 10 ? " (coffee first)" : h >= 23 ? " (still shipping)" : "";
      nodes.forEach((node) => { node.textContent = now + mood; });
    };
    tick();
    setInterval(tick, 30000);
  }

  // ── copy buttons ──
  document.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-copy]");
    if (!btn) return;
    const label = btn.querySelector("span");
    if (label) btn.dataset.label ??= label.textContent;
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.classList.add("is-done");
      if (label) label.textContent = "copied ฅ^•ﻌ•^ฅ";
    } catch {
      if (label) label.textContent = "press ⌘C";
    }
    setTimeout(() => {
      btn.classList.remove("is-done");
      if (label) label.textContent = btn.dataset.label;
    }, 1800);
  });

  // ── org pages with only private repos ──
  // .profile repos are hidden by CSS. On an org page where that leaves
  // nothing a guest can see, say why instead of showing an empty list.
  function privateNote() {
    const page = document.querySelector(".page-content.organization");
    const list = page && page.querySelector(".flex-list");
    if (!list || list.querySelector(".crt-private-note")) return;
    const items = [...list.children].filter((el) => el.classList.contains("flex-item"));
    const visible = items.filter((el) => getComputedStyle(el).display !== "none");
    if (!items.length || visible.length) return;
    const note = document.createElement("div");
    note.className = "crt-private-note";
    note.innerHTML = `<span class="crt-private-note__kao" aria-hidden="true">(•̀ᴗ•́)و</span><b>The code here is private.</b><span>These repos mirror GitHub every hour. The README above says what they are.</span>`;
    list.prepend(note);
  }

  // ── dashboard greeting by time of day ──
  function greet() {
    const node = document.querySelector("[data-greeting]");
    if (!node) return;
    const h = new Date().getHours();
    node.textContent =
      h < 5 ? "up late? the cats are too" :
      h < 12 ? "good morning" :
      h < 17 ? "good afternoon" :
      h < 22 ? "good evening" : "late night shipping";
  }

  const start = () => {
    mountEmber();
    fillRepos();
    monograms();
    greet();
    emptyProfile();
    fillPosts();
    delhiClock();
    privateNote();
    // Forgejo swaps list contents in place for search and paging.
    let queued = false;
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; monograms(); });
    }).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
