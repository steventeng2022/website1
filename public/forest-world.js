/* "Forest" site theme: an evening walk through a firefly grove, and a small game that lives on top of the page.
 * Scrolling walks you deeper into the woods (dusk turns to night, three tree layers drift past at different speeds).
 * Your pointer is a lantern: fireflies drift toward the light and you click to catch them in the jar; fill the jar and the
 * forest spirit wakes up. Click empty ground to plant a seed that grows into a tree, squish mushrooms for spores, tap the
 * owl (its eyes follow you), spot a deer walking by, or enter the Konami code for the aurora.
 * All art is original SVG/CSS drawn in code; no audio, no libraries. Decorative layers are aria-hidden and
 * pointer-events: none, and clicks are hit-tested so real links and buttons always work. Admin is excluded. */
(() => {
  "use strict";
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isOn = () => root.dataset.siteTheme === "forest";
  const isAdmin = () => location.pathname === "/admin" || location.pathname.startsWith("/admin/");
  const en = () => /[?&]lang=en/.test(location.search);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mk = (cls, parent, tag) => { const e = document.createElement(tag || "div"); e.className = cls; if (parent) parent.appendChild(e); return e; };
  const uri = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const JAR_GOAL = 12, MAX_TREES = 12;
  let forest = null;

  // ---------- original art, generated in code ----------
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function pineTile(color, n, hMin, hMax, w, h) { // a repeating row of stacked-triangle pines
    seed = Math.round(w + n * 13 + hMin);
    let out = "";
    for (let i = 0; i < n; i++) {
      const cx = (i + 0.5) * (w / n) + (rnd() - 0.5) * (w / n) * 0.5, th = hMin + rnd() * (hMax - hMin), tw = th * 0.42;
      for (let t = 0; t < 4; t++) {
        const top = h - th + t * th * 0.2, bot = h - th * (0.42 - t * 0.09), half = tw * (0.34 + t * 0.2);
        out += `<path d='M${cx.toFixed(1)} ${top.toFixed(1)} L${(cx + half).toFixed(1)} ${bot.toFixed(1)} L${(cx - half).toFixed(1)} ${bot.toFixed(1)} Z' fill='${color}'/>`;
      }
      out += `<rect x='${(cx - 3).toFixed(1)}' y='${(h - th * 0.34).toFixed(1)}' width='6' height='${(th * 0.34).toFixed(1)}' fill='${color}'/>`;
    }
    return uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'>${out}</svg>`);
  }
  const TREES = [
    uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 120'><rect x='36' y='84' width='8' height='36' fill='#5a3a22'/><path d='M40 4 L66 44 L54 44 L72 80 L8 80 L26 44 L14 44 Z' fill='#2f8f4e'/><path d='M40 4 L52 30 L40 30 Z' fill='#49b86a' opacity='.6'/></svg>`),
    uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 120'><rect x='36' y='70' width='8' height='50' fill='#6b4428'/><circle cx='40' cy='46' r='34' fill='#3fa35c'/><circle cx='26' cy='56' r='20' fill='#2f8f4e'/><circle cx='54' cy='34' r='16' fill='#5bc47a' opacity='.7'/></svg>`),
    uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 120'><rect x='36' y='40' width='8' height='80' fill='#e9eadf'/><path d='M36 60h8M36 82h8M37 100h6' stroke='#4a4a40' stroke-width='3'/><ellipse cx='40' cy='34' rx='28' ry='32' fill='#7bcf74'/><ellipse cx='52' cy='26' rx='12' ry='14' fill='#a6e59a' opacity='.7'/></svg>`),
  ];
  const MUSHROOM = uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 60'><rect x='24' y='30' width='12' height='26' rx='5' fill='#f4ead2'/><path d='M4 34 Q4 6 30 6 Q56 6 56 34 Q30 40 4 34 Z' fill='#e04b3a'/><circle cx='18' cy='20' r='5' fill='#fff'/><circle cx='36' cy='15' r='4' fill='#fff'/><circle cx='44' cy='27' r='4.5' fill='#fff'/></svg>`);
  const DEER = uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 180 140'><g fill='#2a1f18'><path d='M30 60 Q60 36 110 44 Q138 46 150 70 L158 40 L170 22 L164 18 L150 32 L146 14 L138 16 L142 40 L136 52 Q116 48 100 56 Q70 52 40 70 Z'/><rect x='44' y='64' width='7' height='62' rx='3'/><rect x='66' y='66' width='7' height='60' rx='3'/><rect x='108' y='64' width='7' height='62' rx='3'/><rect x='128' y='62' width='7' height='64' rx='3'/><path d='M30 66 Q14 70 10 90 Q28 84 42 76 Z'/></g><circle cx='152' cy='42' r='2.4' fill='#ffd98a'/><path d='M150 18 L142 4 M150 18 L160 6 M146 14 L134 8' stroke='#4a3a2c' stroke-width='3' fill='none' stroke-linecap='round'/></svg>`);

  function build() {
    const lang = en();
    const layer = mk("fw", document.body);
    layer.setAttribute("aria-hidden", "true");
    mk("fw-sky", layer); mk("fw-stars", layer);
    mk("fw-moon", layer);
    const aurora = mk("fw-aurora", layer);
    const far = mk("fw-trees fw-far", layer), mid = mk("fw-trees fw-mid", layer), near = mk("fw-trees fw-near", layer);
    far.style.backgroundImage = pineTile("#14392f", 16, 120, 230, 1200, 260);
    mid.style.backgroundImage = pineTile("#0f2d22", 11, 150, 290, 1200, 300);
    near.style.backgroundImage = pineTile("#0a2018", 7, 200, 360, 1200, 340);
    mk("fw-mist", layer);
    const leaves = mk("fw-fx", layer), plantLayer = mk("fw-fx", layer), flyLayer = mk("fw-fx", layer), fxLayer = mk("fw-fx", layer);
    mk("fw-ground", layer);
    const lantern = mk("fw-lantern", document.body); lantern.setAttribute("aria-hidden", "true");

    const ui = mk("fw-ui", document.body); ui.setAttribute("aria-hidden", "true"); // above the page: owl, jar, mushrooms, spirit
    const shrooms = mk("fw-shrooms", ui);
    for (let i = 0; i < 7; i++) {
      const m = mk("fw-shroom", shrooms); m.style.backgroundImage = MUSHROOM; m.style.left = (14 + i * 12.5 + (i % 2) * 2) + "%"; m.style.setProperty("--s", (0.8 + (i % 3) * 0.22).toFixed(2));
    }
    const owl = mk("fw-owl", ui);
    owl.innerHTML = "<i class='fw-owl-branch'></i><i class='fw-owl-body'></i><i class='fw-owl-ear l'></i><i class='fw-owl-ear r'></i><i class='fw-owl-eye l'><b></b></i><i class='fw-owl-eye r'><b></b></i><i class='fw-owl-beak'></i><i class='fw-owl-belly'></i>";
    const hud = mk("fw-hud", ui);
    hud.innerHTML = `<div class="fw-jar"><i class="fw-jar-glow"></i><i class="fw-jar-lid"></i></div><div class="fw-hud-text"><span>${lang ? "FIREFLIES" : "螢火蟲"}</span><b data-k="caught">0</b><span data-k="goal">/ ${JAR_GOAL}</span><span class="fw-hud-sub">${lang ? "TREES" : "小樹"} <b data-k="trees">0</b></span><span class="fw-hud-sub">${lang ? "SPORES" : "孢子"} <b data-k="spores">0</b></span><span class="fw-hud-sub">${lang ? "SPIRITS" : "精靈"} <b data-k="spirits">0</b></span></div>`;
    const q = k => hud.querySelector(`[data-k="${k}"]`);
    const jar = hud.querySelector(".fw-jar");

    let save = { caught: 0, trees: 0, spores: 0, spirits: 0 };
    try { Object.assign(save, JSON.parse(sessionStorage.getItem("forest-state") || "{}")); } catch (e) { /* storage may be blocked */ }
    const persist = () => { try { sessionStorage.setItem("forest-state", JSON.stringify(save)); } catch (e) { /* ignore */ } };

    let W = innerWidth, H = innerHeight, clock = 0, last = performance.now(), raf = 0, stopped = false, night = 0, swirl = 0, nextLeaf = 0.5, nextDeer = 12 + Math.random() * 10;
    const ptr = { x: -999, y: -999 };
    const flies = [], leafList = [], trees = [];

    // ---------- fx helpers ----------
    function label(text, x, y, cls) {
      const e = mk("fw-pop " + (cls || ""), fxLayer); e.textContent = text; e.style.left = x + "px"; e.style.top = y + "px";
      if (e.animate) e.animate([{ transform: "translate(-50%,0)", opacity: 1 }, { transform: "translate(-50%,-48px)", opacity: 0 }], { duration: 1100, easing: "ease-out" }).onfinish = () => e.remove(); else setTimeout(() => e.remove(), 1100);
    }
    function sparkle(x, y, color, n) {
      for (let i = 0; i < (n || 8); i++) {
        const p = mk("fw-spark", fxLayer); p.style.left = x + "px"; p.style.top = y + "px"; if (color) p.style.background = color;
        const a = Math.random() * 6.28, d = 20 + Math.random() * 46;
        if (p.animate) p.animate([{ transform: "translate(0,0)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 14}px)`, opacity: 0 }], { duration: 600 + Math.random() * 400, easing: "ease-out" }).onfinish = () => p.remove(); else p.remove();
      }
    }

    // ---------- fireflies ----------
    function spawnFly(x, y) {
      const el = mk("fw-fly", flyLayer);
      flies.push({ el, x: x != null ? x : Math.random() * W, y: y != null ? y : H * (0.15 + Math.random() * 0.6), vx: 0, vy: 0, ph: Math.random() * 6.28, id: Math.random() * 10 });
    }
    const target = innerWidth < 700 ? 8 : 14;
    for (let i = 0; i < target; i++) spawnFly();

    function setHud() {
      q("caught").textContent = String(save.caught); q("trees").textContent = String(save.trees); q("spores").textContent = String(save.spores); q("spirits").textContent = String(save.spirits);
      jar.style.setProperty("--fill", (save.caught / JAR_GOAL).toFixed(2));
    }
    setHud();

    function catchFly(f, x, y) {
      const i = flies.indexOf(f); if (i < 0) return; flies.splice(i, 1);
      sparkle(f.x, f.y, "#fff3a0", 7); f.el.remove();
      const j = jar.getBoundingClientRect(), tx = j.left + j.width / 2, ty = j.top + j.height * 0.6;
      const g = mk("fw-fly fw-fly-flying", fxLayer); g.style.left = f.x + "px"; g.style.top = f.y + "px";
      const done = () => { g.remove(); save.caught++; if (save.caught >= JAR_GOAL) awaken(); persist(); setHud(); };
      if (g.animate) g.animate([{ transform: "translate(0,0) scale(1.4)" }, { transform: `translate(${tx - f.x}px,${ty - f.y}px) scale(.6)` }], { duration: 650, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = done; else done();
      label(lang ? "caught!" : "抓到了", x, y - 8, "fw-pop-yellow");
      setTimeout(() => { if (flies.length < target + Math.min(6, save.trees)) spawnFly(Math.random() < 0.5 ? -10 : W + 10, H * (0.2 + Math.random() * 0.5)); }, 2200);
    }
    function awaken() {
      save.caught = 0; save.spirits++;
      label(lang ? "The forest spirit wakes!" : "森林精靈甦醒了！", W / 2, H * 0.3, "fw-pop-big");
      flies.forEach(f => sparkle(f.x, f.y, "#fff3a0", 5));
      swirl = 4;
      const s = mk("fw-spirit", ui); s.innerHTML = "<i class='fw-spirit-head'><b></b><b></b><u></u></i><i class='fw-spirit-body'></i>";
      s.style.bottom = "18px";
      if (s.animate) s.animate([{ transform: `translateX(${-120}px)` }, { transform: `translateX(${W + 120}px)` }], { duration: 15000, easing: "linear" }).onfinish = () => s.remove(); else setTimeout(() => s.remove(), 15000);
    }

    // ---------- planting ----------
    function plant(x) {
      if (trees.length >= MAX_TREES) { const old = trees.shift(); old.remove(); }
      const el = mk("fw-tree", plantLayer), kind = Math.floor(Math.random() * TREES.length), s = 0.75 + Math.random() * 0.45;
      el.style.backgroundImage = TREES[kind]; el.style.left = (x - 40 * s) + "px"; el.style.width = 80 * s + "px"; el.style.height = 120 * s + "px";
      if (el.animate) el.animate([{ transform: "scale(.04)", opacity: .2 }, { transform: "scale(1.12)", opacity: 1, offset: .7 }, { transform: "scale(1)", opacity: 1 }], { duration: 2400, easing: "ease-out" });
      trees.push(el); save.trees = Math.min(99, save.trees + 1); persist(); setHud();
      sparkle(x, H - 40, "#9be564", 6); label(lang ? "a seed sprouts" : "種子發芽了", x, H - 150, "fw-pop-green");
      setTimeout(() => { if (!stopped) spawnFly(x, H - 140); }, 2400);
    }

    // ---------- other interactions ----------
    function squish(m) {
      m.classList.remove("fw-squish"); void m.offsetWidth; m.classList.add("fw-squish");
      const r = m.getBoundingClientRect(); save.spores++; persist(); setHud();
      sparkle(r.left + r.width / 2, r.top, "#d9f7b0", 9);
      if (save.spores % 5 === 0) { spawnFly(r.left + r.width / 2, r.top - 20); label(lang ? "spores glow!" : "孢子發光！", r.left + r.width / 2, r.top - 16, "fw-pop-yellow"); }
    }
    function hoot() {
      owl.classList.remove("fw-hoot"); void owl.offsetWidth; owl.classList.add("fw-hoot");
      const r = owl.getBoundingClientRect(); label(lang ? "Hoo! Hoo!" : "咕～咕～", r.left + r.width / 2 - 20, r.top - 6, "fw-pop-yellow");
    }
    function spawnDeer() {
      if (document.querySelector(".fw-deer")) return;
      const d = mk("fw-deer", plantLayer), ltr = Math.random() < 0.5;
      d.style.backgroundImage = DEER; d.style.bottom = "28px"; d.style.left = "0"; d.dataset.dir = ltr ? "1" : "-1";
      const dur = 22000; d.style.setProperty("--flip", ltr ? 1 : -1);
      const a = d.animate ? d.animate([{ transform: `translateX(${ltr ? -240 : W + 60}px) scaleX(${ltr ? 1 : -1})` }, { transform: `translateX(${ltr ? W + 60 : -240}px) scaleX(${ltr ? 1 : -1})` }], { duration: dur, easing: "linear" }) : null;
      if (a) a.onfinish = () => d.remove(); else setTimeout(() => d.remove(), dur);
    }
    function leapDeer(d, x, y) {
      if (d.dataset.leap) return; d.dataset.leap = "1";
      label("♥", x, y - 10, "fw-pop-pink"); sparkle(x, y, "#ffb3c8", 8);
      d.classList.add("fw-deer-leap"); setTimeout(() => { d.classList.remove("fw-deer-leap"); delete d.dataset.leap; }, 900);
    }
    function aurorae() {
      aurora.classList.remove("fw-aurora-on"); void aurora.offsetWidth; aurora.classList.add("fw-aurora-on");
      label(lang ? "Aurora over the woods..." : "極光降臨森林…", W / 2, H * 0.25, "fw-pop-big"); swirl = 6;
      setTimeout(() => aurora.classList.remove("fw-aurora-on"), 13000);
    }

    const INTERACTIVE = "a,button,input,textarea,select,label,summary,[role=button],[contenteditable],.fw-shroom,.fw-owl,.fw-hud";
    function onClick(e) {
      const t = e.target instanceof Element ? e.target : null; if (!t) return;
      const sh = t.closest(".fw-shroom"); if (sh) { squish(sh); return; }
      if (t.closest(".fw-owl")) { hoot(); return; }
      if (t.closest(".fw-hud")) { label(lang ? "Catch fireflies with the lantern!" : "用提燈引來螢火蟲，點它抓進罐子！", W - 160, H * 0.5 - 90, "fw-pop-yellow"); return; }
      if (t.closest(INTERACTIVE)) return;
      const x = e.clientX, y = e.clientY;
      const deer = document.querySelector(".fw-deer");
      if (deer) { const r = deer.getBoundingClientRect(); if (x > r.left && x < r.right && y > r.top && y < r.bottom) { leapDeer(deer, x, y); return; } }
      let best = null, bd = 46; for (const f of flies) { const d = Math.hypot(f.x - x, f.y - y); if (d < bd) { bd = d; best = f; } }
      if (best) { catchFly(best, x, y); return; }
      plant(clamp(x, 40, W - 40));
    }
    const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]; let kIdx = 0;
    const onKey = e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; kIdx = k === KONAMI[kIdx] ? kIdx + 1 : (k === KONAMI[0] ? 1 : 0); if (kIdx === KONAMI.length) { kIdx = 0; aurorae(); } };
    const onMove = e => { ptr.x = e.clientX; ptr.y = e.clientY; lantern.style.transform = `translate3d(${ptr.x}px,${ptr.y}px,0)`; lantern.style.opacity = "1"; };
    const onLeave = () => { ptr.x = ptr.y = -999; lantern.style.opacity = "0"; };
    const onResize = () => { W = innerWidth; H = innerHeight; };
    document.addEventListener("click", onClick); document.addEventListener("keydown", onKey); addEventListener("pointermove", onMove, { passive: true }); document.addEventListener("pointerleave", onLeave); addEventListener("resize", onResize);
    // restore planted trees from this session
    for (let i = 0; i < Math.min(save.trees, MAX_TREES); i++) {
      const el = mk("fw-tree", plantLayer), s = 0.75 + ((i * 37) % 45) / 100, x = 40 + ((i * 197 + 61) % Math.max(80, W - 80));
      el.style.backgroundImage = TREES[i % TREES.length]; el.style.left = (x - 40 * s) + "px"; el.style.width = 80 * s + "px"; el.style.height = 120 * s + "px"; trees.push(el);
    }

    // ---------- frame ----------
    function frame(now) {
      if (stopped) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), p = clamp(scrollY / max, 0, 1);
      night += (p - night) * Math.min(1, dt * 5);
      layer.style.setProperty("--night", night.toFixed(3));
      far.style.backgroundPositionX = (-scrollY * 0.06).toFixed(1) + "px"; mid.style.backgroundPositionX = (-scrollY * 0.14).toFixed(1) + "px"; near.style.backgroundPositionX = (-scrollY * 0.3).toFixed(1) + "px";
      const ox = clamp((ptr.x - W / 2) / (W / 2), -1, 1) || 0, oy = clamp((ptr.y - H / 2) / (H / 2), -1, 1) || 0;
      owl.style.setProperty("--ox", (ox * 3).toFixed(1) + "px"); owl.style.setProperty("--oy", (oy * 3).toFixed(1) + "px");
      if (reduce) return void (raf = requestAnimationFrame(frame));

      swirl = Math.max(0, swirl - dt);
      for (const f of flies) {
        f.ph += dt;
        const th = f.ph * 0.45 + f.id * 2.1; let ax = Math.cos(th) * 30, ay = Math.sin(th * 1.3) * 22;
        const dp = Math.hypot(ptr.x - f.x, ptr.y - f.y);
        if (swirl > 0) { const a = clock * 1.4 + f.id, cx = W / 2 + Math.cos(a) * W * 0.28, cy = H * 0.45 + Math.sin(a * 1.2) * H * 0.22; ax = (cx - f.x) * 1.2; ay = (cy - f.y) * 1.2; }
        else if (dp < 340) { const k = 1 - dp / 340; ax += ((ptr.x - f.x) / (dp + 1)) * 150 * k; ay += ((ptr.y - f.y) / (dp + 1)) * 150 * k; if (dp < 50) { ax += -(ptr.y - f.y) * 1.6; ay += (ptr.x - f.x) * 1.6; } }
        f.vx += (ax - f.vx) * Math.min(1, dt * 2); f.vy += (ay - f.vy) * Math.min(1, dt * 2);
        f.x += f.vx * dt; f.y += f.vy * dt;
        if (f.x < -30) f.x = W + 20; if (f.x > W + 30) f.x = -20; f.y = clamp(f.y, 70, H - 50);
        const glow = 0.55 + 0.45 * Math.sin(clock * 3 + f.id * 5) + (dp < 150 ? 0.4 : 0) + (swirl > 0 ? 0.5 : 0);
        f.el.style.opacity = clamp(glow * (0.35 + night * 0.65), 0.18, 1).toFixed(2);
        f.el.style.transform = `translate3d(${f.x.toFixed(1)}px,${f.y.toFixed(1)}px,0) scale(${(dp < 120 ? 1.35 : 1).toFixed(2)})`;
      }
      nextLeaf -= dt; if (nextLeaf <= 0 && leafList.length < 9) {
        nextLeaf = 1.2 + Math.random() * 1.8;
        const el = mk("fw-leaf", leaves), s = 10 + Math.random() * 10; el.style.width = s + "px"; el.style.height = s * 0.7 + "px"; el.style.background = ["#e0a23a", "#c8602c", "#7bbf55", "#d9d36a"][Math.floor(Math.random() * 4)];
        leafList.push({ el, x: Math.random() * W, y: -20, vy: 22 + Math.random() * 28, ph: Math.random() * 6, amp: 20 + Math.random() * 30 });
      }
      for (let i = leafList.length - 1; i >= 0; i--) {
        const l = leafList[i]; l.y += l.vy * dt; l.ph += dt * 1.4;
        if (l.y > H + 20) { l.el.remove(); leafList.splice(i, 1); continue; }
        l.el.style.transform = `translate3d(${(l.x + Math.sin(l.ph) * l.amp).toFixed(1)}px,${l.y.toFixed(1)}px,0) rotate(${(Math.sin(l.ph) * 60).toFixed(0)}deg)`;
      }
      nextDeer -= dt; if (nextDeer <= 0) { nextDeer = 26 + Math.random() * 20; if (p > 0.25) spawnDeer(); }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return {
      stop() {
        stopped = true; cancelAnimationFrame(raf);
        document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); removeEventListener("pointermove", onMove); document.removeEventListener("pointerleave", onLeave); removeEventListener("resize", onResize);
        layer.remove(); ui.remove(); lantern.remove();
      },
    };
  }

  function tick() {
    if (isOn() && !isAdmin()) { if (!forest) forest = build(); }
    else if (forest) { forest.stop(); forest = null; }
  }
  // Start after hydration so React never sees these extra nodes, then watch the route (admin is excluded).
  function boot() { tick(); setInterval(tick, 400); }
  if (document.readyState === "complete") setTimeout(boot, 600);
  else addEventListener("load", () => setTimeout(boot, 600));
})();
