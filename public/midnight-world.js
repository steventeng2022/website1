/* "Midnight" site theme: a starry observatory, and a small constellation-drawing game that lives on top of the page.
 * The background is a fixed night sky drawn on one canvas: hundreds of faint stars in three parallax layers. Your pointer
 * is a telescope reticle that magnifies and brightens the stars under it. Click stars one after another to join them
 * with glowing lines; trace one of the five hidden patterns (Big Dipper, Cassiopeia, Orion, the Swan cross, an invented
 * Little Kite) and it unlocks with a name label and a tick in the observer's log (saved in localStorage). Click empty sky
 * to lift your pen. Shooting stars sweep past now and then: click one to make a wish. The moon in the corner moves
 * through its phases as you scroll, and the Konami code calls a meteor shower.
 * All art is original canvas/SVG/CSS drawn in code; no audio, no libraries. Decorative layers are aria-hidden and
 * pointer-events: none, and clicks are hit-tested so real links and buttons always work. Admin is excluded. */
(() => {
  "use strict";
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isOn = () => root.dataset.siteTheme === "midnight";
  const isAdmin = () => location.pathname === "/admin" || location.pathname.startsWith("/admin/");
  const en = () => /[?&]lang=en/.test(location.search);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mk = (cls, parent, tag) => { const e = document.createElement(tag || "div"); e.className = cls; if (parent) parent.appendChild(e); return e; };
  const SAVE_KEY = "midnight-state";
  const REACH = 26, LENS = 120;
  let world = null;

  // Five patterns. Points are in a local unit box; edges are the lines you must draw (order and direction do not matter).
  const CONS = [
    { zh: "北斗七星", en: "The Plough", at: [0.06, 0.27], k: 1, pts: [[0, .40], [.2, .32], [.26, .58], [.04, .68], [.45, .2], [.66, .14], [.9, .28]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [1, 4], [4, 5], [5, 6]] },
    { zh: "仙后座", en: "Cassiopeia", at: [0.40, 0.19], k: 1, pts: [[0, .1], [.2, .6], [.45, .25], [.7, .65], [.92, .15]], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
    { zh: "獵戶座", en: "Orion", at: [0.66, 0.36], k: 1, pts: [[.38, .5], [.5, .53], [.62, .5], [.28, .05], [.78, .12], [.25, .98], [.8, .92]], edges: [[0, 1], [1, 2], [3, 0], [4, 2], [0, 5], [2, 6]] },
    { zh: "天鵝十字", en: "Cygnus", at: [0.04, 0.58], k: .9, pts: [[.5, 0], [.5, .42], [.5, 1], [.1, .36], [.9, .48]], edges: [[0, 1], [1, 2], [3, 1], [1, 4]] },
    { zh: "小風箏", en: "Little Kite", at: [0.37, 0.58], k: .7, pts: [[.5, 0], [.9, .4], [.5, 1], [.1, .4], [.56, 1.4]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4]] },
  ];
  const PHASES = [["新月", "New moon"], ["娥眉月", "Waxing crescent"], ["上弦月", "First quarter"], ["盈凸月", "Waxing gibbous"], ["滿月", "Full moon"], ["虧凸月", "Waning gibbous"], ["下弦月", "Last quarter"], ["殘月", "Waning crescent"]];
  const STAR_COLORS = ["255,243,214", "207,227,255", "255,226,160", "255,255,255"];

  let seed = 1234; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // fixed seed: the same sky every visit

  function moonSvg() {
    return `<svg viewBox="-40 -40 80 80" aria-hidden="true"><defs><radialGradient id="mnMoonG" cx="38%" cy="34%" r="75%"><stop offset="0" stop-color="#fffdf2"/><stop offset="1" stop-color="#d9cfa5"/></radialGradient><clipPath id="mnMoonClip"><path data-k="lit" d=""/></clipPath></defs>` +
      `<circle r="36" fill="#18213c" stroke="rgba(224,189,114,.4)" stroke-width="1"/><g data-k="flip"><g clip-path="url(#mnMoonClip)"><circle r="36" fill="url(#mnMoonG)"/><circle cx="-12" cy="-10" r="7" fill="rgba(150,140,105,.35)"/><circle cx="10" cy="8" r="9" fill="rgba(150,140,105,.3)"/><circle cx="-8" cy="16" r="4" fill="rgba(150,140,105,.32)"/><circle cx="16" cy="-16" r="4.5" fill="rgba(150,140,105,.3)"/></g></g></svg>`;
  }
  function reticleSvg() {
    let t = ""; for (let i = 0; i < 36; i++) { const a = i * 10 * Math.PI / 180, r1 = i % 9 === 0 ? 46 : 51, c = Math.cos(a), s = Math.sin(a); t += `<line x1="${(60 + c * r1).toFixed(1)}" y1="${(60 + s * r1).toFixed(1)}" x2="${(60 + c * 56).toFixed(1)}" y2="${(60 + s * 56).toFixed(1)}"/>`; }
    return `<svg viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="rgba(224,189,114,.85)" stroke-width="1"><circle cx="60" cy="60" r="58" stroke-opacity=".5"/><circle cx="60" cy="60" r="44" stroke-dasharray="3 5" stroke-opacity=".6"/>${t}</g></svg>` +
      `<svg viewBox="0 0 120 120" aria-hidden="true" style="position:absolute;left:0;top:0;animation:none"><g stroke="rgba(224,189,114,.75)" stroke-width="1"><line x1="60" y1="2" x2="60" y2="30"/><line x1="60" y1="90" x2="60" y2="118"/><line x1="2" y1="60" x2="30" y2="60"/><line x1="90" y1="60" x2="118" y2="60"/></g><circle cx="60" cy="60" r="2" fill="rgba(255,243,214,.9)"/></svg>`;
  }
  function iconSvg(c) {
    const xs = c.pts.map(p => p[0]), ys = c.pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 || 1, h = Math.max(...ys) - y0 || 1, s = 64 / Math.max(w, h);
    const P = c.pts.map(p => [18 + (p[0] - x0) * s + (64 - w * s) / 2, 18 + (p[1] - y0) * s + (64 - h * s) / 2]);
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${c.edges.map(e => `<line class="l" x1="${P[e[0]][0].toFixed(1)}" y1="${P[e[0]][1].toFixed(1)}" x2="${P[e[1]][0].toFixed(1)}" y2="${P[e[1]][1].toFixed(1)}"/>`).join("")}${P.map(p => `<circle class="s" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.4"/>`).join("")}</svg>`;
  }

  function build() {
    const lang = en();
    const layer = mk("mn", document.body); layer.setAttribute("aria-hidden", "true");
    mk("mn-sky", layer); mk("mn-milky", layer);
    const canvas = mk("mn-canvas", layer, "canvas"), ctx = canvas.getContext("2d");
    mk("mn-ruler", layer); const rulerVal = mk("mn-ruler-val", layer); rulerVal.textContent = "RA 000°";
    const ui = mk("mn-ui", document.body); ui.setAttribute("aria-hidden", "true");
    const moon = mk("mn-moon", ui); moon.innerHTML = moonSvg();
    const moonTag = mk("mn-moon-tag", ui);
    const reticle = mk("mn-reticle", document.body); reticle.setAttribute("aria-hidden", "true"); reticle.innerHTML = reticleSvg();
    const hud = mk("mn-hud", ui);
    hud.innerHTML = `<h3><span>${lang ? "Star log" : "觀星日誌"}</span><b data-k="count">0/${CONS.length}</b></h3><div class="mn-hud-list">${CONS.map(iconSvg).map(s => `<i class="mn-hud-item">${s}</i>`).join("")}</div><div class="mn-hud-row"><span>${lang ? "Wishes" : "許願"}</span><b data-k="wishes">0</b></div><div class="mn-hud-row"><span>${lang ? "Lines drawn" : "連線"}</span><b data-k="links">0</b></div>`;
    const q = k => hud.querySelector(`[data-k="${k}"]`), items = [...hud.querySelectorAll(".mn-hud-item")];
    const lit = moon.querySelector('[data-k="lit"]'), flip = moon.querySelector('[data-k="flip"]');

    let save = { found: [], wishes: 0, links: 0, hinted: 0 };
    try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}"); if (s && typeof s === "object") { if (Array.isArray(s.found)) save.found = s.found.filter(i => Number.isInteger(i) && i >= 0 && i < CONS.length); save.wishes = clamp(+s.wishes || 0, 0, 99999); save.links = clamp(+s.links || 0, 0, 99999); save.hinted = s.hinted ? 1 : 0; } } catch (e) { /* storage may be blocked */ }
    const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };
    const found = new Set(save.found), foundAt = {};

    let W = innerWidth, H = innerHeight, dpr = 1, clock = 0, last = performance.now(), raf = 0, stopped = false, dirty = true;
    let prog = 0, pm = 0, nextShoot = 4 + Math.random() * 4, chainSeq = 0, lastPhase = -1;
    const ptr = { x: -999, y: -999, on: false };
    const stars = [], dust = [], edges = [], shooters = [], timers = [];
    let chain = [];
    let headFont = "Georgia, serif";
    try { const f = getComputedStyle(document.body).getPropertyValue("--font-night-head").trim(); if (f) headFont = f + ", Georgia, serif"; } catch (e) { /* ignore */ }

    // ---------- the sky ----------
    for (let i = 0; i < CONS.length; i++) CONS[i].pts.forEach((p, li) => stars.push({ u: 0, v: 0, d: .8, r: 2.4 + (li % 3) * .35, tw: 1 + rnd() * 2, ph: rnd() * 6.28, a: .95, col: STAR_COLORS[(li + i) % 3], cid: i, li, x: 0, y: 0, k: 0 }));
    const nReg = innerWidth < 700 ? 150 : 260;
    for (let i = 0; i < nReg; i++) { const d = [.35, .6, 1][i % 3], big = rnd() < .08; stars.push({ u: rnd(), v: rnd() * 1.02, d, r: big ? 1.7 + rnd() * .7 : .7 + rnd() * .9 * d, tw: .6 + rnd() * 2.4, ph: rnd() * 6.28, a: .35 + rnd() * .55 * d, col: STAR_COLORS[Math.floor(rnd() * 4)], cid: -1, li: -1, x: 0, y: 0, k: 0 }); }
    for (let i = 0; i < 240; i++) dust.push({ u: rnd(), v: rnd(), d: .2 + rnd() * .5, a: .12 + rnd() * .22, s: rnd() < .15 ? 2 : 1, ph: rnd() * 6 });
    const idOf = (cid, li) => { let n = 0; for (let i = 0; i < cid; i++) n += CONS[i].pts.length; return n + li; };
    CONS.forEach((c, i) => { c.ids = c.edges.map(e => [idOf(i, e[0]), idOf(i, e[1])]); });

    function layout() {
      W = innerWidth; H = innerHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      const S = Math.min(W, H) * .34;
      CONS.forEach((c, ci) => c.pts.forEach((p, li) => { const s = stars[idOf(ci, li)]; s.u = (c.at[0] * W + p[0] * S * c.k) / W; s.v = (c.at[1] * H + p[1] * S * c.k) / H; }));
      dirty = true;
    }
    layout();

    // ---------- fx helpers ----------
    function label(text, x, y, cls) {
      const e = mk("mn-pop " + (cls || ""), document.body); e.textContent = text; e.style.left = clamp(x, 80, W - 80) + "px"; e.style.top = y + "px";
      if (e.animate && !reduce) e.animate([{ transform: "translate(-50%,0)", opacity: 1 }, { transform: "translate(-50%,-44px)", opacity: 0 }], { duration: 1500, easing: "ease-out" }).onfinish = () => e.remove(); else setTimeout(() => e.remove(), 1800);
    }
    function sparkle(x, y, n, color) {
      if (reduce) return;
      for (let i = 0; i < (n || 8); i++) {
        const p = mk("mn-spark", document.body); p.style.left = x + "px"; p.style.top = y + "px"; if (color) p.style.background = color;
        const a = Math.random() * 6.28, d = 18 + Math.random() * 54;
        if (p.animate) p.animate([{ transform: "translate(0,0) scale(1.2)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(.2)`, opacity: 0 }], { duration: 600 + Math.random() * 500, easing: "ease-out" }).onfinish = () => p.remove(); else p.remove();
      }
    }
    function flash() { if (reduce) return; const f = mk("mn-flash", document.body); setTimeout(() => f.remove(), 1500); }
    const later = (fn, ms) => { const t = setTimeout(() => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); if (!stopped) fn(); }, ms); timers.push(t); };

    function setHud() {
      q("count").textContent = `${found.size}/${CONS.length}`; q("wishes").textContent = String(save.wishes); q("links").textContent = String(save.links);
      items.forEach((it, i) => { it.classList.toggle("on", found.has(i)); it.title = found.has(i) ? (lang ? CONS[i].en : CONS[i].zh) : "???"; });
    }
    setHud();

    // ---------- moon ----------
    function setMoon(p) {
      const base = (((Date.now() / 86400000 + 2440587.5) - 2451550.26) / 29.53059) % 1, ph = ((base < 0 ? base + 1 : base) + p) % 1;
      if (Math.abs(ph - lastPhase) < .004) return; lastPhase = ph;
      const pp = ph < .5 ? ph : 1 - ph, rx = 36 * Math.abs(Math.cos(2 * Math.PI * pp));
      lit.setAttribute("d", `M0,-36 A36,36 0 0 1 0,36 A${rx.toFixed(2)},36 0 0 ${pp < .25 ? 0 : 1} 0,-36 Z`);
      flip.setAttribute("transform", ph < .5 ? "" : "scale(-1,1)");
      const frac = (1 - Math.cos(2 * Math.PI * ph)) / 2, nm = PHASES[Math.round(ph * 8) % 8];
      moon.dataset.name = (lang ? nm[1] : nm[0]) + " · " + Math.round(frac * 100) + "%";
      moonTag.textContent = lang ? nm[1] : nm[0];
    }

    // ---------- projection (what you see is what you can click) ----------
    function project() {
      const lens = ptr.on && !reduce;
      for (const s of stars) {
        const bx = s.u * W - pm * s.d * 14, by = s.v * H - prog * 34 * s.d;
        let x = bx, y = by, k = 0;
        if (lens) { const dx = bx - ptr.x, dy = by - ptr.y, dd = Math.hypot(dx, dy); if (dd < LENS) { k = 1 - dd / LENS; x = ptr.x + dx * (1 + .42 * k); y = ptr.y + dy * (1 + .42 * k); } }
        s.x = x; s.y = y; s.k = k;
      }
    }
    function pickStar(x, y) {
      let best = null, bd = REACH;
      for (const s of stars) { const d = Math.hypot(s.x - x, s.y - y) - (s.cid >= 0 ? 6 : 0) - s.r; if (d < bd) { bd = d; best = s; } }
      return best;
    }

    // ---------- the game ----------
    const keyOf = (a, b) => a < b ? a * 4000 + b : b * 4000 + a;
    function endChain() {
      if (!chain.length) return;
      const cur = chainSeq; chainSeq++;
      for (let i = edges.length - 1; i >= 0; i--) { const e = edges[i]; if (e.chain === cur) { if (reduce) edges.splice(i, 1); else e.endAt = clock; } }
      chain = []; dirty = true;
    }
    function addEdge(a, b) {
      const key = keyOf(a, b);
      if (!edges.some(e => e.key === key)) { edges.push({ a, b, key, chain: chainSeq, endAt: 0 }); save.links = Math.min(99999, save.links + 1); persist(); setHud(); }
      checkUnlock();
    }
    function checkUnlock() {
      for (let ci = 0; ci < CONS.length; ci++) {
        if (found.has(ci)) continue;
        if (!CONS[ci].ids.every(p => edges.some(e => e.key === keyOf(p[0], p[1])))) continue;
        found.add(ci); foundAt[ci] = clock; save.found = [...found]; persist(); setHud();
        const keys = new Set(CONS[ci].ids.map(p => keyOf(p[0], p[1])));
        for (let i = edges.length - 1; i >= 0; i--) if (keys.has(edges[i].key)) edges.splice(i, 1);
        let cx = 0, cy = 0, n = 0; for (let li = 0; li < CONS[ci].pts.length; li++) { const s = stars[idOf(ci, li)]; cx += s.x; cy += s.y; n++; sparkle(s.x, s.y, 7, "#ffe6a8"); }
        label(lang ? `${CONS[ci].en} found` : `發現 ${CONS[ci].zh}`, cx / n, cy / n - 30, "mn-pop-big"); flash();
        if (found.size === CONS.length) later(() => { label(lang ? "The whole chart is complete" : "星圖完成了 ✦", W / 2, H * .3, "mn-pop-big"); flash(); }, 1700);
        endChain(); dirty = true; return;
      }
    }
    function selectStar(s) {
      const id = stars.indexOf(s), tail = chain.length ? chain[chain.length - 1] : -1;
      if (tail === id) { endChain(); return; }
      if (tail >= 0) { addEdge(tail, id); if (stars[tail] === s) return; }
      chain.push(id); if (chain.length > 16) { chain.shift(); }
      sparkle(s.x, s.y, 4); dirty = true;
    }
    function wish(sh, x, y) {
      const i = shooters.indexOf(sh); if (i < 0) return; shooters.splice(i, 1);
      save.wishes++; persist(); setHud(); sparkle(sh.x, sh.y, 16, "#ffe6a8"); sparkle(x, y, 8);
      label(lang ? `Wish #${save.wishes} made ✦` : `許願成功 ✦ 第 ${save.wishes} 顆`, x, y - 14, "mn-pop-gold"); dirty = true;
    }
    function spawnShooter(fast) {
      if (reduce) return;
      const ltr = Math.random() < .6, ang = (18 + Math.random() * 22) * Math.PI / 180, sp = (fast ? 700 : 340) + Math.random() * 120;
      shooters.push({ x: ltr ? -60 : W + 60, y: Math.random() * H * .45, vx: (ltr ? 1 : -1) * Math.cos(ang) * sp, vy: Math.sin(ang) * sp, age: 0, life: (W + 160) / (Math.cos(ang) * sp) });
    }
    function meteorShower() {
      label(lang ? "A meteor shower!" : "流星雨降臨 ✦", W / 2, H * .3, "mn-pop-big"); flash();
      for (let i = 0; i < 22; i++) later(() => spawnShooter(true), i * 330 + Math.random() * 200);
      CONS.forEach((c, ci) => { foundAt[ci] = clock; });
    }
    function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(px - ax - dx * t, py - ay - dy * t); }

    const INTERACTIVE = "a,button,input,textarea,select,label,summary,[role=button],[contenteditable],.mn-moon,.mn-hud,.premium-header,[class*=music-player],.privacy-consent";
    function onClick(e) {
      if (e.button) return;
      const t = e.target instanceof Element ? e.target : null; if (!t) return;
      if (t.closest(".mn-moon")) { label(moon.dataset.name || "", W - 60, 214, "mn-pop-ice"); return; }
      if (t.closest(".mn-hud")) { label(lang ? "Click stars to join them. Draw the shapes in the log." : "點擊星星把它們連起來，畫出日誌裡的圖形！", clamp(W - 190, 120, W), H - 190, "mn-pop-gold"); return; }
      if (t.closest(INTERACTIVE)) return;
      let sel = null; try { sel = String(getSelection()); } catch (err) { /* ignore */ }
      if (sel) return;
      const x = e.clientX, y = e.clientY;
      for (const sh of shooters) { const tx = sh.x - sh.vx * .35, ty = sh.y - sh.vy * .35; if (Math.hypot(sh.x - x, sh.y - y) < 44 || segDist(x, y, sh.x, sh.y, tx, ty) < 38) { wish(sh, x, y); return; } }
      project();
      const s = pickStar(x, y);
      if (s) { selectStar(s); return; }
      if (chain.length) { endChain(); return; }
      if (!save.hinted && !found.size) { save.hinted = 1; persist(); label(lang ? "Click a star, then another, to draw a line" : "點一顆星，再點另一顆，就能連線", x, y - 10, "mn-pop-ice"); }
    }
    const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]; let kIdx = 0;
    const onKey = e => {
      if (e.key === "Escape" && chain.length) { endChain(); return; }
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; kIdx = k === KONAMI[kIdx] ? kIdx + 1 : (k === KONAMI[0] ? 1 : 0);
      if (kIdx === KONAMI.length) { kIdx = 0; meteorShower(); }
    };
    const onMove = e => {
      if (e.pointerType === "touch") return;
      ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; dirty = true;
      if (!reduce) { reticle.style.transform = `translate3d(${ptr.x}px,${ptr.y}px,0)`; reticle.style.opacity = "1"; }
    };
    const onLeave = () => { ptr.on = false; ptr.x = ptr.y = -999; reticle.style.opacity = "0"; dirty = true; };
    const onResize = () => layout();
    const onScroll = () => { dirty = true; };
    document.addEventListener("click", onClick); document.addEventListener("keydown", onKey); addEventListener("pointermove", onMove, { passive: true }); document.addEventListener("pointerleave", onLeave); addEventListener("resize", onResize); addEventListener("scroll", onScroll, { passive: true });

    // ---------- frame ----------
    function twinkle(s) { return reduce ? 1 : .78 + .22 * Math.sin(clock * s.tw + s.ph); }
    function frame(now) {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (reduce && !dirty) return;
      if (!reduce) clock += dt;
      const max = Math.max(1, root.scrollHeight - innerHeight); prog = clamp(scrollY / max, 0, 1);
      pm += ((ptr.on ? (ptr.x - W / 2) / W : 0) - pm) * Math.min(1, dt * 3 + (reduce ? 1 : 0));
      layer.style.setProperty("--mn-scroll", prog.toFixed(3)); rulerVal.textContent = "RA " + String(Math.round(prog * 360)).padStart(3, "0") + "°";
      setMoon(prog);
      if (!reduce) {
        nextShoot -= dt; if (nextShoot <= 0) { nextShoot = 13 + Math.random() * 12; spawnShooter(false); }
        for (let i = shooters.length - 1; i >= 0; i--) { const s = shooters[i]; s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.age > s.life) shooters.splice(i, 1); }
        for (let i = edges.length - 1; i >= 0; i--) if (edges[i].endAt && clock - edges[i].endAt > 7) edges.splice(i, 1);
      }
      project();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      // faint dust
      for (const d of dust) { ctx.fillStyle = `rgba(200,215,255,${(d.a * (reduce ? 1 : .7 + .3 * Math.sin(clock * .8 + d.ph))).toFixed(3)})`; ctx.fillRect(d.u * W - pm * d.d * 14, d.v * H - prog * 34 * d.d, d.s, d.s); }
      // magnifier rim
      if (ptr.on && !reduce) { const g = ctx.createRadialGradient(ptr.x, ptr.y, LENS * .55, ptr.x, ptr.y, LENS); g.addColorStop(0, "rgba(169,203,234,0)"); g.addColorStop(1, "rgba(169,203,234,.07)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ptr.x, ptr.y, LENS, 0, 6.2832); ctx.fill(); }
      // finished constellations: permanent gold lines, glowing stars, and a name
      ctx.lineCap = "round";
      found.forEach(ci => {
        const c = CONS[ci], age = foundAt[ci] != null ? clock - foundAt[ci] : 9, boost = age < 2.5 ? 1 - age / 2.5 : 0;
        ctx.strokeStyle = `rgba(224,189,114,${(.55 + boost * .45).toFixed(2)})`; ctx.lineWidth = 1.3 + boost * 1.6; ctx.beginPath();
        c.ids.forEach(p => { ctx.moveTo(stars[p[0]].x, stars[p[0]].y); ctx.lineTo(stars[p[1]].x, stars[p[1]].y); }); ctx.stroke();
        let cx = 0, my = 0; c.pts.forEach((p, li) => { const s = stars[idOf(ci, li)]; cx += s.x; my = Math.max(my, s.y); });
        cx /= c.pts.length;
        ctx.font = `italic 600 ${innerWidth < 700 ? 15 : 19}px ${headFont}`; ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(4,7,16,.85)"; ctx.fillStyle = "rgba(240,215,150,.95)";
        const txt = lang ? c.en : c.zh; ctx.strokeText(txt, cx, my + 26); ctx.fillText(txt, cx, my + 26);
        if (!lang) { ctx.font = `italic 500 13px ${headFont}`; ctx.fillStyle = "rgba(180,189,208,.9)"; ctx.strokeText(c.en, cx, my + 42); ctx.fillText(c.en, cx, my + 42); }
      });
      // stars
      for (const s of stars) {
        if (s.x < -20 || s.x > W + 20 || s.y < -20 || s.y > H + 20) continue;
        const gold = s.cid >= 0 && found.has(s.cid), tw = twinkle(s), a = clamp(s.a * tw + s.k * .5 + (gold ? .15 : 0), 0, 1), r = s.r * (1 + s.k * 1.1);
        const col = gold ? "255,224,150" : s.col;
        if (s.r > 1.4 || s.k > .2) { ctx.fillStyle = `rgba(${col},${(a * .16).toFixed(3)})`; ctx.beginPath(); ctx.arc(s.x, s.y, r * 3.4, 0, 6.2832); ctx.fill(); }
        ctx.fillStyle = `rgba(${col},${a.toFixed(3)})`; ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, 6.2832); ctx.fill();
        if (s.k > .3 || (gold && s.r > 2)) { const L = r * (2.6 + s.k * 2.4); ctx.strokeStyle = `rgba(${col},${(a * .6).toFixed(3)})`; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(s.x - L, s.y); ctx.lineTo(s.x + L, s.y); ctx.moveTo(s.x, s.y - L); ctx.lineTo(s.x, s.y + L); ctx.stroke(); }
      }
      // lines being drawn
      for (const e of edges) {
        const al = e.endAt ? clamp(1 - (clock - e.endAt - 5) / 2, 0, 1) : 1, A = stars[e.a], B = stars[e.b];
        ctx.strokeStyle = `rgba(224,189,114,${(al * .22).toFixed(3)})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
        ctx.strokeStyle = `rgba(255,236,185,${(al * .9).toFixed(3)})`; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
      }
      const tail = chain.length ? stars[chain[chain.length - 1]] : null;
      if (tail) {
        if (ptr.on) { ctx.setLineDash([4, 6]); ctx.strokeStyle = "rgba(255,236,185,.45)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(tail.x, tail.y); ctx.lineTo(ptr.x, ptr.y); ctx.stroke(); ctx.setLineDash([]); }
        for (const id of chain) { const s = stars[id]; ctx.strokeStyle = "rgba(255,236,185,.85)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 6 + (reduce ? 0 : Math.sin(clock * 4) * 1.2), 0, 6.2832); ctx.stroke(); }
      }
      if (ptr.on) { const h = pickStar(ptr.x, ptr.y); if (h && h !== tail) { ctx.strokeStyle = "rgba(169,203,234,.7)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(h.x, h.y, h.r + 7, 0, 6.2832); ctx.stroke(); } }
      // shooting stars
      for (const s of shooters) {
        const tx = s.x - s.vx * .35, ty = s.y - s.vy * .35, g = ctx.createLinearGradient(s.x, s.y, tx, ty);
        g.addColorStop(0, "rgba(255,248,225,.95)"); g.addColorStop(1, "rgba(255,248,225,0)");
        ctx.strokeStyle = g; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.fillStyle = "rgba(255,250,235,.95)"; ctx.beginPath(); ctx.arc(s.x, s.y, 2.6, 0, 6.2832); ctx.fill();
      }
      dirty = reduce ? false : true;
    }
    raf = requestAnimationFrame(frame);
    if (!save.hinted && !found.size) later(() => { if (!save.hinted) label(lang ? "Click the stars to draw constellations" : "點擊星星，連出星座", W / 2, H * .5, "mn-pop-ice"); }, 2500);

    return {
      stop() {
        stopped = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout);
        document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); removeEventListener("pointermove", onMove); document.removeEventListener("pointerleave", onLeave); removeEventListener("resize", onResize); removeEventListener("scroll", onScroll);
        layer.remove(); ui.remove(); reticle.remove(); document.querySelectorAll(".mn-pop,.mn-spark,.mn-flash").forEach(n => n.remove());
      },
    };
  }

  function tick() {
    if (isOn() && !isAdmin()) { if (!world) world = build(); }
    else if (world) { world.stop(); world = null; }
  }
  // Start after hydration so React never sees these extra nodes, then watch the route (admin is excluded).
  function boot() { tick(); setInterval(tick, 400); }
  if (document.readyState === "complete") setTimeout(boot, 600);
  else addEventListener("load", () => setTimeout(boot, 600));
})();
