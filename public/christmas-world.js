/* "Christmas" site theme: a snowy Christmas Eve, and a small game that lives on top of the page.
 * Snow falls over moonlit hills; your pointer is a warm breath that blows the flakes aside, and clicking an empty spot
 * throws a puff of snow. Five presents are hidden across the site (a couple per page, wherever you scroll): open all
 * five and Santa's sleigh crosses the moon. Click the little tree in the corner to switch its lights on and off.
 * A bunch of little Santas hop around at random, on the snow and on top of the page's boxes; click one to send it
 * flying. Switching the tree lights off sends them home, so there is always a way to stop the movement.
 * All art is original SVG/canvas drawn in code; no audio, no libraries. Decorative layers are aria-hidden and
 * pointer-events: none, and clicks are hit-tested so real links and buttons always work. Admin is excluded.
 * Progress (which presents are open, tree lights) is kept in localStorage only. */
(() => {
  "use strict";
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isOn = () => root.dataset.siteTheme === "christmas";
  const isAdmin = () => location.pathname === "/admin" || location.pathname.startsWith("/admin/");
  const en = () => /[?&]lang=en/.test(location.search) || root.lang === "en";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mk = (cls, parent, tag) => { const e = document.createElement(tag || "div"); e.className = cls; if (parent) parent.appendChild(e); return e; };
  const uri = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const INTERACTIVE = "a, button, input, textarea, select, label, summary, [role='button'], [role='tab'], [contenteditable], .music-player, .xw-tree, .xw-gift";
  const GIFTS = 5, PER_PAGE = 2, KEY = "xw-gifts", LIT = "xw-lit";
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  };
  let xmas = null;

  // ---------- original art, generated in code ----------
  function hillTile(color, peaks, h) {
    let d = `M0 ${h}`;
    for (let i = 0; i <= peaks; i++) { const x = (i / peaks) * 1200, y = h * (0.25 + 0.35 * ((i * 37) % 7) / 7); d += ` Q${(x - 600 / peaks).toFixed(0)} ${(y - h * 0.18).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)}`; }
    d += ` L1200 ${h} Z`;
    let pines = "";
    for (let i = 0; i < peaks * 3; i++) { const x = 30 + i * (1140 / (peaks * 3)), s = 14 + ((i * 13) % 9); pines += `<path d='M${x} ${h - 8 - s * 2.4} l${s} ${s * 2.4} h-${s * 2} z' fill='${color}' opacity='.85'/>`; }
    return uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 ${h}' preserveAspectRatio='none'><path d='${d}' fill='${color}'/>${pines}</svg>`);
  }
  const TREE = lit => uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 92 120'><rect x='40' y='98' width='12' height='16' fill='#6b4428'/><rect x='30' y='110' width='32' height='8' rx='2' fill='#b3202a'/><path d='M46 10 L76 52 L62 52 L84 86 L58 86 L86 102 L6 102 L34 86 L8 86 L30 52 L16 52 Z' fill='#1f7a45'/><path d='M46 10 L60 30 L46 30 Z' fill='#3fa35c' opacity='.7'/>${[[30, 60, "#ff5a5a"], [58, 66, "#ffd36b"], [40, 82, "#6fd3ff"], [66, 92, "#ff5a5a"], [24, 94, "#8cf08c"], [50, 48, "#ff9be8"], [46, 96, "#ffd36b"]].map(([x, y, c]) => `<circle cx='${x}' cy='${y}' r='4' fill='${lit ? c : "#3c5a48"}'/>`).join("")}<path d='M46 2 l3 7 h7 l-6 4 2 7 -6 -4 -6 4 2 -7 -6 -4 h7 z' fill='${lit ? "#ffd36b" : "#8a7a4a"}'/></svg>`);
  const GIFT_ART = [["#b3202a", "#ffd36b"], ["#1d5c38", "#f6f9ff"], ["#2b5fa8", "#ff9a9a"], ["#ffd36b", "#b3202a"], ["#7a3fb0", "#8cf08c"]]
    .map(([box, ribbon]) => uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 44 44'><rect x='4' y='16' width='36' height='26' rx='3' fill='${box}'/><rect x='2' y='11' width='40' height='9' rx='2' fill='${box}' stroke='rgba(0,0,0,.25)'/><rect x='19' y='11' width='6' height='31' fill='${ribbon}'/><path d='M22 11 C14 0 6 6 14 11 Z M22 11 C30 0 38 6 30 11 Z' fill='${ribbon}'/></svg>`));
  const SLEIGH = uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 80'><g fill='#1a1410'><path d='M150 46 h60 q14 0 18 -14 l4 2 q-4 20 -22 20 h-64 z'/><path d='M156 30 h44 l-4 16 h-40 z'/><path d='M150 58 h70 q10 0 12 -8' stroke='#1a1410' stroke-width='3' fill='none'/><circle cx='176' cy='22' r='7'/><path d='M168 30 q8 -6 16 0 z'/><path d='M20 40 q20 -10 40 -2 l8 -14 4 2 -6 14 q10 4 8 14 h-6 l-4 -8 -24 2 -6 8 h-6 l4 -10 q-12 -2 -12 -6 z'/><path d='M66 24 l-6 -10 m6 10 l4 -12 m-4 12 l8 -6' stroke='#1a1410' stroke-width='2.5'/><path d='M82 40 q20 -10 40 -2 l8 -14 4 2 -6 14 q10 4 8 14 h-6 l-4 -8 -24 2 -6 8 h-6 l4 -10 q-12 -2 -12 -6 z'/><path d='M128 24 l-6 -10 m6 10 l4 -12 m-4 12 l8 -6' stroke='#1a1410' stroke-width='2.5'/></g><path d='M70 44 L150 50' stroke='#1a1410' stroke-width='1.5'/><circle cx='132' cy='30' r='2.5' fill='#ff3b3b'/></svg>`);

  // One little Santa, seen from the front. `up` is the mid-air pose: arms thrown up, legs apart.
  const SANTA = (skin, up) => uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 76'>`
    + (up ? `<path d='M24 58 L15 68 M40 58 L49 68' stroke='#b3202a' stroke-width='10' stroke-linecap='round'/><ellipse cx='13' cy='70' rx='8' ry='5' fill='#1c1a22'/><ellipse cx='51' cy='70' rx='8' ry='5' fill='#1c1a22'/><path d='M17 42 L8 27 M47 42 L56 27' stroke='#c8242f' stroke-width='9' stroke-linecap='round'/><circle cx='7' cy='23' r='5' fill='#1d5c38'/><circle cx='57' cy='23' r='5' fill='#1d5c38'/>`
      : `<path d='M25 58 V68 M39 58 V68' stroke='#b3202a' stroke-width='10'/><ellipse cx='23' cy='71' rx='9' ry='5' fill='#1c1a22'/><ellipse cx='41' cy='71' rx='9' ry='5' fill='#1c1a22'/><path d='M17 43 L9 54 M47 43 L55 54' stroke='#c8242f' stroke-width='9' stroke-linecap='round'/><circle cx='8' cy='57' r='5' fill='#1d5c38'/><circle cx='56' cy='57' r='5' fill='#1d5c38'/>`)
    + `<ellipse cx='32' cy='50' rx='19' ry='16' fill='#d62b37'/><path d='M29 36 h6 v30 h-6 z' fill='#fff'/><path d='M13.5 52 h37 v6 h-37 z' fill='#1c1a22'/><rect x='27' y='50.5' width='10' height='9' rx='2' fill='#ffd36b'/>`
    + `<circle cx='32' cy='27' r='13' fill='${skin}'/><path d='M18 27 Q20 48 32 48 Q44 48 46 27 Q40 33 32 31 Q24 33 18 27 Z' fill='#fff'/><circle cx='27' cy='25' r='1.9' fill='#2a1c18'/><circle cx='37' cy='25' r='1.9' fill='#2a1c18'/><circle cx='32' cy='29' r='2.6' fill='#e8837a'/>${up ? "<ellipse cx='32' cy='37' rx='3.5' ry='3' fill='#7d1018'/>" : "<path d='M28 36 q4 3.5 8 0' stroke='#7d1018' stroke-width='1.8' fill='none' stroke-linecap='round'/>"}`
    + `<path d='M19 18 Q24 1 42 4 Q52 6 53 16 Q47 11 43 12 L45 18 Z' fill='#d62b37'/><rect x='16' y='15' width='32' height='7' rx='3.5' fill='#fff'/><circle cx='53' cy='18' r='4.5' fill='#fff'/></svg>`);
  const SKINS = ["#ffd9bd", "#e8b48c", "#b97a50", "#7d4c30"];
  const STANDS = ".section, .page-intro, .article, .project-card, .portfolio-card, .friend-card, .blog-card, .timeline-content, .discord-status-card"; // boxes a Santa may land on

  // Hops are timed arcs between two standing spots. A spot is the snow at the bottom of the screen or the top edge of a
  // box on the page, measured live, so a standing Santa stays on its box while the page scrolls.
  function makeSantas() {
    const layer = mk("xw-santas", document.body); layer.setAttribute("aria-hidden", "true");
    const rnd = (a, b) => a + Math.random() * (b - a);
    const TOP = 150; // keeps a Santa standing on a box clear of the sticky header
    const list = [];
    let boxes = [], scanAt = 0, on = false;
    const count = () => (innerWidth < 700 ? 5 : 9);
    const floorSpot = x => ({ box: null, off: clamp(x, 30, Math.max(30, innerWidth - 30)) });
    function at(spot) {
      if (!spot.box) return { x: clamp(spot.off, 30, Math.max(30, innerWidth - 30)), y: innerHeight - 8, ok: true };
      const r = spot.box.getBoundingClientRect();
      return { x: r.left + spot.off * r.width, y: r.top + 3, ok: spot.box.isConnected && r.width > 0 && r.top > TOP && r.top < innerHeight - 10 };
    }
    function scan() {
      boxes = [...document.querySelectorAll(STANDS)].filter(b => { const r = b.getBoundingClientRect(); return r.width > 120 && r.height > 60 && r.top > TOP && r.top < innerHeight - 60; });
    }
    function pick(x) {
      const reach = Math.min(420, innerWidth * 0.6);
      if (boxes.length && Math.random() < 0.55) {
        const box = boxes[Math.floor(Math.random() * boxes.length)], r = box.getBoundingClientRect();
        const lo = Math.max(r.left + 24, x - reach, 30), hi = Math.min(r.right - 24, x + reach, innerWidth - 30);
        if (hi > lo) return { box, off: (rnd(lo, hi) - r.left) / r.width };
      }
      return floorSpot(rnd(Math.max(30, x - reach), Math.min(innerWidth - 30, x + reach)));
    }
    function pose(s, up) { if (s.up !== up) { s.up = up; s.art.style.backgroundImage = up ? s.airArt : s.standArt; } }
    function jump(s, big) {
      s.to = pick(s.x);
      const end = at(s.to);
      s.x0 = s.x; s.y0 = s.y; s.t = 0; s.air = true;
      s.h = big ? rnd(240, 340) : rnd(50, 190);
      s.h = Math.max(30, Math.min(s.h, Math.min(s.y0, end.y) - 90)); // stay on screen
      s.dur = clamp(0.42 + Math.sqrt(s.h + Math.abs(end.y - s.y0) * 0.5) / 22, 0.5, 1.5);
      s.spin = big ? (Math.random() < 0.5 ? -720 : 720) : Math.random() < 0.18 ? (end.x < s.x ? -360 : 360) : 0;
      s.lean = clamp((end.x - s.x) / 18, -16, 16);
      pose(s, true);
    }
    function add() {
      const el = mk("xw-santa", layer), art = mk("xw-santa-art", el);
      const skin = SKINS[list.length % SKINS.length], size = rnd(0.8, 1.2) * (innerWidth < 700 ? 0.8 : 1);
      const s = { el, art, size, standArt: SANTA(skin, false), airArt: SANTA(skin, true), spot: floorSpot(rnd(30, innerWidth - 30)), wait: rnd(0, 1.5), rest: 0, t: 0, air: false };
      const p = at(s.spot); s.x = p.x; s.y = p.y;
      el.style.width = `${64 * size}px`; el.style.height = `${76 * size}px`;
      pose(s, false); list.push(s); paint(s, 1, 1, 0);
    }
    function paint(s, sx, sy, rot) {
      s.el.style.transform = `translate(${(s.x - 32 * s.size).toFixed(1)}px, ${(s.y - 76 * s.size).toFixed(1)}px)`;
      s.art.style.transform = `rotate(${rot.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    }
    function step(dt) {
      if (!on) return;
      while (list.length < count()) add();
      while (list.length > count()) list.pop().el.remove();
      scanAt -= dt; if (scanAt <= 0) { scanAt = 0.6; scan(); }
      for (const s of list) {
        if (s.air) {
          s.t += dt / s.dur;
          let end = at(s.to);
          if (!end.ok) { s.to = floorSpot(end.x); end = at(s.to); } // its box scrolled away: land on the snow
          const p = Math.min(1, s.t);
          s.x = s.x0 + (end.x - s.x0) * p;
          s.y = s.y0 + (end.y - s.y0) * p - s.h * 4 * p * (1 - p);
          if (p >= 1) { s.air = false; s.spot = s.to; s.rest = 0; s.wait = Math.random() < 0.6 ? rnd(0.12, 0.5) : rnd(0.8, 2.6); pose(s, false); paint(s, 1.18, 0.8, 0); }
          else { const ease = p * p * (3 - 2 * p); paint(s, 0.96, 1.05, s.spin ? s.spin * ease : s.lean * Math.sin(p * Math.PI)); }
          continue;
        }
        const here = at(s.spot);
        if (!here.ok) { s.x = clamp(here.x, 30, innerWidth - 30); s.y = clamp(here.y, TOP, innerHeight - 8); jump(s, false); continue; }
        s.x = here.x; s.y = here.y; s.rest += dt;
        // squash on landing, crouch just before the next jump
        const land = Math.max(0, 1 - s.rest / 0.16), crouch = Math.max(0, 1 - (s.wait - s.rest) / 0.14), q = Math.min(1, Math.max(land, crouch));
        paint(s, 1 + 0.18 * q, 1 - 0.2 * q, 0);
        if (s.rest >= s.wait) jump(s, false);
      }
    }
    return {
      step,
      show(v) { on = v; layer.hidden = !v; if (v) { while (list.length < count()) add(); } },
      resize() { for (const s of list) if (!s.air) { const p = at(s.spot); s.x = p.x; s.y = p.y; paint(s, 1, 1, 0); } },
      // Clicking a Santa: the layer itself never takes clicks, so test by position.
      poke(x, y) {
        if (!on) return null;
        const s = list.find(v => Math.abs(x - v.x) < 30 * v.size && y < v.y + 4 && y > v.y - 78 * v.size);
        if (!s) return null;
        const say = mk("xw-ho", layer); say.textContent = en() ? "Ho ho ho!" : "呵呵呵！";
        say.style.left = `${clamp(s.x, 50, innerWidth - 50)}px`; say.style.top = `${Math.max(70, s.y - 96 * s.size)}px`;
        setTimeout(() => say.remove(), 1100);
        if (!reduce) jump(s, true);
        return s;
      },
      stop() { layer.remove(); },
    };
  }

  function build() {
    const lang = en();
    const t = (zh, enText) => (lang ? enText : zh);
    const layer = mk("xw", document.body); layer.setAttribute("aria-hidden", "true");
    mk("xw-sky", layer); mk("xw-stars", layer); mk("xw-moon", layer);
    const far = mk("xw-hills xw-hills-far", layer), near = mk("xw-hills", layer);
    far.style.backgroundImage = hillTile("#1c3b57", 5, 260); near.style.backgroundImage = hillTile("#27496b", 4, 220);
    const sleigh = mk("xw-sleigh", layer); sleigh.style.backgroundImage = SLEIGH;
    const cv = mk("xw-snow", layer, "canvas"); const ctx = cv.getContext("2d");
    mk("xw-ground", layer);

    const ui = mk("xw-ui", document.body); ui.setAttribute("aria-hidden", "true");
    const tree = mk("xw-tree", ui); const count = mk("xw-count", ui); const toast = mk("xw-toast", ui);
    const giftLayer = mk("xw-gifts", document.body); giftLayer.setAttribute("aria-hidden", "true");

    let found = store.get(KEY, []); if (!Array.isArray(found)) found = [];
    let lit = store.get(LIT, true) !== false;
    const paintTree = () => { tree.style.backgroundImage = TREE(lit); tree.classList.toggle("xw-tree-lit", lit); };
    const paintCount = () => { count.textContent = `🎁 ${found.length} / ${GIFTS}`; };
    paintTree(); paintCount();
    const santas = makeSantas(); santas.show(lit);
    let toastTimer = 0;
    function say(msg) { toast.textContent = msg; toast.classList.add("xw-toast-on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("xw-toast-on"), 3200); }
    function flySleigh() { sleigh.classList.remove("xw-sleigh-go"); void sleigh.offsetWidth; sleigh.classList.add("xw-sleigh-go"); }

    // ---------- presents: up to two unopened ones per page, somewhere down the page ----------
    let path = location.pathname;
    function placeGifts() {
      giftLayer.textContent = "";
      const docH = Math.max(document.documentElement.scrollHeight, innerHeight);
      giftLayer.style.height = docH + "px";
      const left = Array.from({ length: GIFTS }, (_, i) => i).filter(i => !found.includes(i));
      for (let n = 0; n < Math.min(PER_PAGE, left.length); n++) {
        const id = left[Math.floor(Math.random() * left.length)]; left.splice(left.indexOf(id), 1);
        const g = mk("xw-gift", giftLayer); g.dataset.id = String(id); g.style.backgroundImage = GIFT_ART[id];
        const side = Math.random() < 0.5; // tuck it into a margin so it never covers text
        g.style.left = side ? `${2 + Math.random() * 6}px` : `calc(100% - ${46 + Math.random() * 6}px)`;
        g.style.top = `${Math.round(innerHeight * 0.5 + Math.random() * Math.max(200, docH - innerHeight * 1.1))}px`;
        g.style.animationDelay = `-${(Math.random() * 3).toFixed(1)}s`;
      }
    }
    placeGifts();

    // ---------- snow ----------
    let W = 0, H = 0, dpr = 1, flakes = [];
    function size() {
      W = innerWidth; H = innerHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(clamp(W * H / 9000, 50, W < 700 ? 90 : 170));
      while (flakes.length < n) flakes.push(newFlake(true));
      flakes.length = n;
    }
    function newFlake(anywhere) { const r = 0.8 + Math.random() * 2.6; return { x: Math.random() * W, y: anywhere ? Math.random() * H : -6, r, vy: 18 + r * 14, vx: 0, ph: Math.random() * 6.3, a: 0.45 + Math.random() * 0.5 }; }
    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) { ctx.globalAlpha = f.a; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fillStyle = "#fff"; ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    size();
    const ptr = { x: -999, y: -999 };
    let wind = 0, lastY = scrollY;

    // ---------- input ----------
    function puff(x, y, k) {
      for (let i = 0; i < k; i++) { const f = newFlake(false), a = Math.random() * 6.2832, s = 60 + Math.random() * 160; f.x = x; f.y = y; f.vx = Math.cos(a) * s; f.vy = Math.sin(a) * s - 40; f.puff = 1; flakes.push(f); }
      if (reduce) draw();
    }
    function onClick(e) {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".xw-tree")) {
        lit = !lit; store.set(LIT, lit); paintTree(); santas.show(lit);
        const r = tree.getBoundingClientRect(); puff(r.left + r.width / 2, r.top + 10, 14);
        if (found.length >= GIFTS) { flySleigh(); say(t("聖誕快樂！雪橇又出發了。", "Merry Christmas! Off goes the sleigh again.")); }
        else say(lit ? t("燈亮了，聖誕老人們又跳出來了！", "Lights on: the Santas are back!") : t("燈關了，聖誕老人們回家休息了。", "Lights off: the Santas went home."));
        return;
      }
      const gift = target.closest(".xw-gift");
      if (gift) {
        const id = Number(gift.dataset.id);
        if (!found.includes(id)) { found.push(id); store.set(KEY, found); paintCount(); }
        gift.classList.add("xw-gift-open"); setTimeout(() => gift.remove(), 650);
        const r = gift.getBoundingClientRect(); puff(r.left + 22, r.top + 22, 18);
        if (found.length >= GIFTS) { flySleigh(); say(t("五份禮物都找到了！看，聖誕老人的雪橇飛過月亮了 🎅", "All five presents found! Look, Santa's sleigh is crossing the moon 🎅")); }
        else say(t(`找到一份禮物！還有 ${GIFTS - found.length} 份藏在網站各處。`, `You found a present! ${GIFTS - found.length} more are hidden around the site.`));
        return;
      }
      if (target.closest(INTERACTIVE)) return;
      const sel = window.getSelection && window.getSelection();
      if (sel && String(sel).length) return;
      santas.poke(e.clientX, e.clientY);
      puff(e.clientX, e.clientY, 12);
    }
    const onMove = e => { ptr.x = e.clientX; ptr.y = e.clientY; };
    const onLeave = () => { ptr.x = ptr.y = -999; };
    const onResize = () => { size(); santas.resize(); if (reduce) draw(); };
    document.addEventListener("click", onClick);
    addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    addEventListener("resize", onResize);

    // ---------- loop ----------
    let raf = 0, last = performance.now(), clock = 0, stopped = false;
    function frame(now) {
      if (stopped) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
      if (location.pathname !== path) { path = location.pathname; setTimeout(placeGifts, 500); }
      const sv = (scrollY - lastY) / Math.max(dt, 0.001); lastY = scrollY;
      wind += (clamp(-sv / 40, -60, 60) + Math.sin(clock * 0.3) * 14 - wind) * Math.min(1, dt * 1.5);
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.ph += dt;
        const dx = f.x - ptr.x, dy = f.y - ptr.y, d2 = dx * dx + dy * dy;
        if (d2 < 120 * 120) { const d = Math.sqrt(d2) + 1, k = (1 - d / 120) * 900; f.vx += (dx / d) * k * dt; f.vy += (dy / d) * k * dt * 0.5; }
        const fall = 18 + f.r * 14;
        f.vx += (wind + Math.sin(f.ph * 1.3) * 12 - f.vx) * Math.min(1, dt * (f.puff ? 0.8 : 1.6));
        f.vy += (fall - f.vy) * Math.min(1, dt * (f.puff ? 1.2 : 2));
        f.x += f.vx * dt; f.y += f.vy * dt;
        if (f.y > H + 6 || f.x < -40 || f.x > W + 40) {
          if (f.puff || flakes.length > Math.round(clamp(W * H / 9000, 50, W < 700 ? 90 : 170))) { flakes.splice(i, 1); continue; }
          Object.assign(f, newFlake(false)); if (f.x < 0) f.x += W;
        }
      }
      draw(); santas.step(dt);
      raf = requestAnimationFrame(frame);
    }
    if (reduce) draw(); else raf = requestAnimationFrame(frame);
    // Reposition presents when the page grows (images, client-side content).
    const regrow = setInterval(() => { const h = document.documentElement.scrollHeight; if (Math.abs(h - parseFloat(giftLayer.style.height || "0")) > 200) giftLayer.style.height = h + "px"; }, 2000);

    return {
      stop() {
        stopped = true; cancelAnimationFrame(raf); clearInterval(regrow); clearTimeout(toastTimer);
        document.removeEventListener("click", onClick); removeEventListener("pointermove", onMove); document.removeEventListener("pointerleave", onLeave); removeEventListener("resize", onResize);
        layer.remove(); ui.remove(); giftLayer.remove(); santas.stop();
      },
    };
  }

  function tick() {
    if (isOn() && !isAdmin()) { if (!xmas) xmas = build(); }
    else if (xmas) { xmas.stop(); xmas = null; }
  }
  // Start after hydration so React never sees these extra nodes, then watch the route (admin is excluded).
  function boot() { tick(); setInterval(tick, 400); }
  if (document.readyState === "complete") setTimeout(boot, 600);
  else addEventListener("load", () => setTimeout(boot, 600));
})();
