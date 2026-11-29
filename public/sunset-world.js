/* "Sunset" site theme: a retro road trip at golden hour, and a small driving toy that lives on top of the page.
 * A fixed 80s-poster desert scene (striped sun, mesas, saguaros, telephone poles, a one-point-perspective highway) sits behind
 * the page. Scrolling is the accelerator: the road streams faster, scenery parallaxes, the sun sinks and the sky goes
 * gold -> orange -> magenta -> violet. Your pointer steers the little car across the lanes, a click honks (BEEP bubble and
 * startled birds), and roadside souvenirs (postcards, cool cacti, gas signs, diners) drive toward you: steer into them or
 * click them to fill the trip log. Collect enough and the motel neon lights up. Tumbleweeds roll by, shooting stars at dusk.
 * All art is original SVG/CSS/canvas drawn in code; no audio, no libraries. Decorative layers are aria-hidden and
 * pointer-events: none, and clicks are hit-tested so real links and buttons always work. Admin is excluded. */
(() => {
  "use strict";
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isOn = () => root.dataset.siteTheme === "sunset";
  const isAdmin = () => location.pathname === "/admin" || location.pathname.startsWith("/admin/");
  const en = () => /[?&]lang=en/.test(location.search);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mk = (cls, parent, tag) => { const e = document.createElement(tag || "div"); e.className = cls; if (parent) parent.appendChild(e); return e; };
  const uri = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const rawUri = svg => `data:image/svg+xml,${encodeURIComponent(svg)}`;
  const GOAL = 8, HY = 0.56, K = 14, WORLD = 1.1, KINDS = ["postcard", "cactus", "gas", "diner"];
  const NAMES = { postcard: ["明信片", "POSTCARD"], cactus: ["墨鏡仙人掌", "COOL CACTUS"], gas: ["加油站", "GAS STOP"], diner: ["公路餐館", "ROADSIDE DINER"] };
  const MOTEL_MSG = [["今晚就在這裡休息吧，公路還很長。", "Rest up tonight, the road is long."], ["霓虹亮了！你收集了好多回憶。", "The neon is on! What a pile of memories."], ["有空房，還有熱咖啡。", "Vacancy, and the coffee is hot."]];
  let world = null;

  // ---------- original art, generated in code ----------
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function mesaTile(color, n, hMin, hMax, w, h, strata) { // a repeating row of flat-topped mesas and buttes
    seed = Math.round(w + n * 17 + hMin);
    let out = "";
    const slot = w / n;
    for (let i = 0; i < n; i++) {
      const wd = slot * (0.55 + rnd() * 0.4), x0 = i * slot + (slot - wd) * rnd(), x1 = x0 + wd, ht = hMin + rnd() * (hMax - hMin), top = h - ht;
      const sh = wd * 0.1, st = ht * 0.2;
      out += `<path d='M${x0.toFixed(1)} ${h} L${(x0 + sh * 0.3).toFixed(1)} ${(h - st).toFixed(1)} L${(x0 + sh).toFixed(1)} ${(h - st * 1.2).toFixed(1)} L${(x0 + sh * 1.4).toFixed(1)} ${(top + ht * 0.1).toFixed(1)} L${(x0 + sh * 2).toFixed(1)} ${top.toFixed(1)} L${(x1 - sh * 2).toFixed(1)} ${top.toFixed(1)} L${(x1 - sh * 1.2).toFixed(1)} ${(top + ht * 0.14).toFixed(1)} L${(x1 - sh * 0.8).toFixed(1)} ${(h - st * 0.9).toFixed(1)} L${x1.toFixed(1)} ${h} Z' fill='${color}'/>`;
      if (strata) for (let s = 1; s < 4; s++) out += `<rect x='${(x0 + sh * 1.5).toFixed(1)}' y='${(top + ht * 0.2 * s + 6).toFixed(1)}' width='${(wd - sh * 3).toFixed(1)}' height='${(ht * 0.045).toFixed(1)}' fill='#fff' opacity='.07'/>`;
    }
    out += `<rect x='0' y='${h - 8}' width='${w}' height='8' fill='${color}'/>`;
    return uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'>${out}</svg>`);
  }
  const SVG = {
    postcard: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 84'><rect x='4' y='6' width='112' height='72' rx='5' fill='#fff1dc' stroke='#2a1424' stroke-width='3'/><rect x='9' y='11' width='102' height='62' rx='3' fill='none' stroke='#e8452c' stroke-width='3' stroke-dasharray='9 9'/><rect x='9' y='11' width='102' height='62' rx='3' fill='none' stroke='#2a62c9' stroke-width='3' stroke-dasharray='9 9' stroke-dashoffset='9'/><rect x='16' y='19' width='54' height='46' fill='#ffb347'/><circle cx='34' cy='34' r='9' fill='#ff5a3d'/><path d='M16 65 V52 L28 46 H40 L46 52 L52 44 H64 L70 50 V65 Z' fill='#7a2f6b'/><rect x='78' y='18' width='24' height='28' fill='#2ec4b6' stroke='#2a1424' stroke-width='2'/><circle cx='90' cy='32' r='6' fill='#ffd23f'/><path d='M76 54 H104 M76 60 H104 M76 66 H96' stroke='#8a6a5a' stroke-width='2.4' stroke-linecap='round'/></svg>`,
    cactus: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 112'><ellipse cx='40' cy='106' rx='30' ry='6' fill='#000' opacity='.28'/><g fill='#2f9e5b' stroke='#14502f' stroke-width='3'><rect x='29' y='8' width='22' height='96' rx='11'/><rect x='6' y='50' width='26' height='14' rx='7'/><rect x='6' y='30' width='15' height='36' rx='7.5'/><rect x='48' y='62' width='26' height='14' rx='7'/><rect x='59' y='40' width='15' height='38' rx='7.5'/></g><path d='M35 20 V96 M45 24 V92' stroke='#6fd09a' stroke-width='2.5' opacity='.6'/><rect x='27' y='30' width='13' height='10' rx='3' fill='#111'/><rect x='41' y='30' width='13' height='10' rx='3' fill='#111'/><path d='M39 34 H42' stroke='#111' stroke-width='3'/><path d='M29 32 L34 32 M43 32 L48 32' stroke='#ff9a4d' stroke-width='2' opacity='.9'/><path d='M34 50 Q40 57 47 50' fill='none' stroke='#14502f' stroke-width='3' stroke-linecap='round'/><circle cx='40' cy='8' r='5' fill='#ff5a8a'/></svg>`,
    gas: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 90 130'><ellipse cx='45' cy='124' rx='26' ry='5' fill='#000' opacity='.28'/><rect x='40' y='44' width='10' height='80' fill='#5a3320' stroke='#2a1424' stroke-width='2'/><rect x='6' y='8' width='78' height='46' rx='7' fill='#e8452c' stroke='#fff1dc' stroke-width='4'/><rect x='12' y='14' width='66' height='34' rx='4' fill='none' stroke='#ffd23f' stroke-width='2'/><text x='45' y='40' text-anchor='middle' font-family='Arial Black,Impact,sans-serif' font-weight='900' font-size='25' fill='#fff1dc'>GAS</text><circle cx='45' cy='5' r='4' fill='#ffd23f'/></svg>`,
    diner: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 150 106'><ellipse cx='75' cy='102' rx='66' ry='5' fill='#000' opacity='.28'/><rect x='10' y='42' width='130' height='58' fill='#ffe3b5' stroke='#2a1424' stroke-width='3'/><rect x='50' y='2' width='50' height='24' rx='4' fill='#2a1424' stroke='#ff4f8b' stroke-width='3'/><text x='75' y='20' text-anchor='middle' font-family='Arial Black,Impact,sans-serif' font-weight='900' font-size='16' fill='#ff4f8b'>EAT</text><path d='M62 26 V34 M88 26 V34' stroke='#2a1424' stroke-width='3'/><path d='M4 32 H146 L140 50 H10 Z' fill='#fff1dc' stroke='#2a1424' stroke-width='3'/><path d='M4 32 H28 L30 50 H10 Z M52 32 H76 L76 50 H54 Z M100 32 H124 L122 50 H102 Z' fill='#e8452c'/><rect x='20' y='58' width='50' height='28' fill='#3a1c33' stroke='#2a1424' stroke-width='3'/><path d='M26 80 Q45 62 64 80 Z' fill='#ffd23f' opacity='.8'/><rect x='94' y='58' width='28' height='42' fill='#19b5a5' stroke='#2a1424' stroke-width='3'/><circle cx='116' cy='80' r='2.4' fill='#2a1424'/></svg>`,
  };
  const ICON = {}; const IMG = {};
  KINDS.forEach(k => { ICON[k] = uri(SVG[k]); });
  const CAR = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 72'><rect x='9' y='52' width='24' height='18' rx='5' fill='#140a18'/><rect x='87' y='52' width='24' height='18' rx='5' fill='#140a18'/><path d='M22 28 L31 7 Q33 4 37 4 H83 Q87 4 89 7 L98 28 Z' fill='#19b5a5' stroke='#0b5c55' stroke-width='2'/><path d='M30 26 L38 10 H82 L90 26 Z' fill='#2a1424'/><path d='M40 12 H58 L50 26 H34 Z' fill='#ff8a4a' opacity='.45'/><rect x='4' y='26' width='112' height='34' rx='10' fill='#19b5a5' stroke='#0b5c55' stroke-width='2'/><rect x='5' y='34' width='110' height='5' fill='#ffd23f'/><rect x='3' y='50' width='114' height='10' rx='5' fill='#e8dcc6' stroke='#8a7a66' stroke-width='1.5'/><rect class='ss-tl' x='8' y='40' width='25' height='9' rx='3' fill='#ff3b3b' stroke='#7a1010' stroke-width='1.5'/><rect class='ss-tl' x='87' y='40' width='25' height='9' rx='3' fill='#ff3b3b' stroke='#7a1010' stroke-width='1.5'/><rect x='45' y='40' width='30' height='13' rx='2' fill='#fff1dc' stroke='#2a1424' stroke-width='1.6'/><text x='60' y='50' text-anchor='middle' font-family='Arial Black,Arial,sans-serif' font-weight='900' font-size='8' fill='#c23a2a'>STEVEN</text><path d='M100 6 L106 -2' stroke='#2a1424' stroke-width='2'/></svg>`;
  const BIRD_SIT = rawUri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 26 22'><path d='M3 12 L0 8 L7 10 Q11 2 18 5 Q23 7 22 13 Q21 19 12 19 Q6 19 3 12 Z' fill='#ff9b4a' stroke='#2a1424' stroke-width='1.6' stroke-linejoin='round'/><path d='M22 9 L26 11 L22 12 Z' fill='#ffd23f'/><circle cx='18' cy='9' r='1.5' fill='#2a1424'/><path d='M10 19 V22 M15 19 V22' stroke='#2a1424' stroke-width='1.6'/></svg>`);
  const BIRD_FLY = rawUri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 22'><path d='M2 4 Q8 0 12 9 Q16 0 22 3 Q18 8 15 12 Q12 16 9 12 Q5 9 2 4 Z' fill='#ff9b4a' stroke='#2a1424' stroke-width='1.6' stroke-linejoin='round'/><path d='M22 3 L28 5 L22 7 Z' fill='#ffd23f'/><circle cx='19' cy='4.4' r='1.3' fill='#2a1424'/></svg>`);
  const WEED = uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 60'><g fill='none' stroke='#b9824a' stroke-width='2.6' stroke-linecap='round'><circle cx='30' cy='30' r='24'/><circle cx='30' cy='30' r='16'/><path d='M8 22 Q30 40 52 20 M10 42 Q30 18 50 40 M30 6 Q22 30 32 54 M16 12 Q40 28 44 50 M44 10 Q22 26 14 48'/></g></svg>`);

  function build() {
    const lang = en();
    const T = (zh, e) => lang ? e : zh;
    const layer = mk("ss", document.body); layer.setAttribute("aria-hidden", "true");
    const sky = mk("ss-sky", layer); mk("ss-sky ss-sky-1", layer); mk("ss-sky ss-sky-2", layer);
    mk("ss-stars", layer);
    const meteors = mk("ss-fx", layer);
    mk("ss-glow", layer);
    const sun = mk("ss-sun", layer); mk("ss-sun-disc", sun);
    const clouds = mk("ss-clouds", layer);
    for (let i = 0; i < 4; i++) { const c = mk("ss-cloud", clouds); c.style.setProperty("--i", String(i)); }
    const far = mk("ss-mesas ss-far", layer), mid = mk("ss-mesas ss-mid", layer), near = mk("ss-mesas ss-near", layer);
    far.style.backgroundImage = mesaTile("#7d2f6e", 9, 50, 120, 1400, 160, true);
    mid.style.backgroundImage = mesaTile("#561f55", 7, 56, 150, 1400, 180, true);
    near.style.backgroundImage = mesaTile("#33143f", 5, 40, 110, 1400, 140, false);
    const ground = mk("ss-ground", layer, "canvas"), gx = ground.getContext("2d");

    const ui = mk("ss-ui", document.body); ui.setAttribute("aria-hidden", "true");
    const itemsCv = mk("ss-items", ui, "canvas"), ix = itemsCv.getContext("2d");
    const fxLayer = mk("ss-fx ss-fx-ui", ui);
    const car = mk("ss-car", ui);
    const bubble = mk("ss-bubble", car);
    const carBody = mk("ss-car-body", car); carBody.innerHTML = CAR; mk("ss-car-shadow", car);
    const hud = mk("ss-hud", ui);
    hud.innerHTML = `<div class="ss-perch"></div><div class="ss-hud-top"><b>${T("旅途日誌", "TRIP LOG")}</b><span>${T("滾動踩油門・滑鼠轉向", "SCROLL = GAS · MOUSE = STEER")}</span></div><div class="ss-odo" aria-hidden="true">${"<i>0</i>".repeat(5)}<i class="ss-odo-t">0</i><span>${T("英里", "MI")}</span></div><div class="ss-slots">${KINDS.map(k => `<span class="ss-slot" data-k="${k}" title="${NAMES[k][lang ? 1 : 0]}"><i></i><b>0</b></span>`).join("")}</div><div class="ss-goal"><div class="ss-goal-bar"><i></i></div><span data-k="goal">${T("距離汽車旅館", "TO THE MOTEL")} 0/${GOAL}</span></div>`;
    KINDS.forEach(k => { hud.querySelector(`.ss-slot[data-k="${k}"] i`).style.backgroundImage = ICON[k]; });
    const perch = hud.querySelector(".ss-perch"), odoCells = hud.querySelectorAll(".ss-odo i"), goalBar = hud.querySelector(".ss-goal-bar i"), goalTxt = hud.querySelector('[data-k="goal"]');
    const motel = mk("ss-motel", ui);
    motel.innerHTML = `<div class="ss-motel-msg"></div><div class="ss-motel-board"><b>MOTEL</b><span>${T("有空房", "VACANCY")}</span></div><i class="ss-motel-post"></i>`;
    const motelMsg = motel.querySelector(".ss-motel-msg");
    const birds = [];
    for (let i = 0; i < 3; i++) {
      const b = mk("ss-bird", perch); b.style.left = (10 + i * 34) + "px"; b.style.backgroundImage = `url("${BIRD_SIT}")`; b.style.setProperty("--d", (i * 0.7) + "s");
      birds.push({ el: b, away: false });
    }
    KINDS.forEach(k => { const im = new Image(); im.src = rawUri(SVG[k]); IMG[k] = im; });

    let save = { miles: 0, n: { postcard: 0, cactus: 0, gas: 0, diner: 0 }, total: 0, motels: 0 };
    try { const s = JSON.parse(localStorage.getItem("sunset-state") || "{}"); if (s && typeof s === "object") { save.miles = +s.miles || 0; save.total = +s.total || 0; save.motels = +s.motels || 0; KINDS.forEach(k => { save.n[k] = +(s.n && s.n[k]) || 0; }); } } catch (e) { /* storage may be blocked */ }
    const persist = () => { try { localStorage.setItem("sunset-state", JSON.stringify(save)); } catch (e) { /* ignore */ } };

    let W = innerWidth, H = innerHeight, dpr = Math.min(1.25, devicePixelRatio || 1), clock = 0, last = performance.now(), raf = 0, stopped = false;
    let prog = 0, speed = 0.2, dist = 0, lastY = scrollY, maxScroll = 1, nextSpawn = 1.2, nextWeed = 14 + Math.random() * 10, nextStar = 9 + Math.random() * 8, lastHonk = 0, carW = 100, lastSaved = 0, shownDigits = "";
    const ptr = { x: -999, y: -999, seen: false };
    let steer = 0, steerTarget = 0, steerV = 0, keyDir = 0, picking = false;
    const items = [];
    const scenery = []; // roadside poles and cacti, positioned along the looping road
    for (let i = 0; i < 5; i++) { scenery.push({ t: "pole", base: i * 0.22, side: -1 }); scenery.push({ t: "pole", base: i * 0.22 + 0.11, side: 1 }); }
    seed = 5; for (let i = 0; i < 16; i++) scenery.push({ t: "cactus", base: rnd() * WORLD, side: rnd() < 0.5 ? -1 : 1, off: 2.1 + rnd() * 4.2, s: 0.7 + rnd() * 0.7 });

    const geom = () => ({ cx: W / 2, hy: H * HY, rw: clamp(W * 0.3, 100, 470) });
    function sizeCanvases() {
      W = innerWidth; H = innerHeight; dpr = Math.min(1.25, devicePixelRatio || 1);
      for (const c of [ground, itemsCv]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      gx.setTransform(dpr, 0, 0, dpr, 0, 0); ix.setTransform(dpr, 0, 0, dpr, 0, 0);
      carW = car.offsetWidth || 100; maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    }
    sizeCanvases();

    // ---------- helpers ----------
    function label(text, x, y, cls) {
      const e = mk("ss-pop " + (cls || ""), fxLayer); e.textContent = text; e.style.left = clamp(x, 70, W - 70) + "px"; e.style.top = y + "px";
      if (e.animate) e.animate([{ transform: "translate(-50%,0)", opacity: 1 }, { transform: "translate(-50%,-54px)", opacity: 0 }], { duration: 1300, easing: "ease-out" }).onfinish = () => e.remove(); else setTimeout(() => e.remove(), 1300);
    }
    function sparkle(x, y, color, n) {
      for (let i = 0; i < (n || 8); i++) {
        const p = mk("ss-spark", fxLayer); p.style.left = x + "px"; p.style.top = y + "px"; if (color) p.style.background = color;
        const a = Math.random() * 6.28, d = 24 + Math.random() * 50;
        if (p.animate) p.animate([{ transform: "translate(0,0)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 12}px)`, opacity: 0 }], { duration: 560 + Math.random() * 440, easing: "ease-out" }).onfinish = () => p.remove(); else p.remove();
      }
    }
    function setHud() {
      KINDS.forEach(k => { hud.querySelector(`.ss-slot[data-k="${k}"] b`).textContent = String(save.n[k]); });
      const prog2 = save.total % GOAL;
      goalBar.style.width = (prog2 / GOAL * 100).toFixed(0) + "%";
      goalTxt.textContent = `${T("距離汽車旅館", "TO THE MOTEL")} ${prog2}/${GOAL}` + (save.motels ? `  ·  ${T("住過", "STAYS")} ${save.motels}` : "");
      motel.classList.toggle("ss-lit", save.motels > 0);
    }
    function setOdo() {
      const v = Math.floor(save.miles * 10), s = String(Math.min(999999, v)).padStart(6, "0");
      if (s === shownDigits) return; shownDigits = s;
      odoCells.forEach((c, i) => { c.textContent = s[i]; });
    }
    setHud(); setOdo();

    // ---------- road geometry (one-point perspective) ----------
    const fOf = z => 1 / (1 + K * z);
    function project(X, z, g) { const f = fOf(z); return { x: g.cx + X * g.rw * f, y: g.hy + (H - g.hy) * f, f }; }

    // ---------- souvenirs ----------
    function spawnItem() {
      if (items.length >= 5) return;
      const kind = KINDS[Math.floor(Math.random() * KINDS.length)], roadside = Math.random() < 0.34;
      const X = roadside ? (Math.random() < 0.5 ? -1 : 1) * (1.55 + Math.random() * 0.25) : [-0.85, -0.45, 0, 0.45, 0.85][Math.floor(Math.random() * 5)];
      items.push({ kind, X, z: 1, ph: Math.random() * 6.28, r: null, done: false });
    }
    function collect(it, x, y) {
      const i = items.indexOf(it); if (i < 0) return; items.splice(i, 1);
      const g = geom(), p = project(it.X, Math.max(0, it.z), g);
      sparkle(x != null ? x : p.x, y != null ? y : p.y, "#ffd23f", 10);
      const slot = hud.querySelector(`.ss-slot[data-k="${it.kind}"]`), sr = slot.getBoundingClientRect();
      const fl = mk("ss-flyicon", fxLayer); fl.style.backgroundImage = ICON[it.kind]; fl.style.left = p.x + "px"; fl.style.top = (p.y - 40) + "px";
      const tx = sr.left + sr.width / 2 - p.x, ty = sr.top + sr.height / 2 - (p.y - 40);
      const done = () => { fl.remove(); slot.classList.remove("ss-bump"); void slot.offsetWidth; slot.classList.add("ss-bump"); };
      if (fl.animate) fl.animate([{ transform: "translate(-50%,-50%) scale(1.2)", opacity: 1 }, { transform: `translate(calc(-50% + ${tx}px),calc(-50% + ${ty}px)) scale(.35)`, opacity: .9 }], { duration: 750, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = done; else done();
      label((lang ? "+1 " : "") + NAMES[it.kind][lang ? 1 : 0] + (lang ? "" : " +1"), p.x, p.y - 74, "ss-pop-yellow");
      save.n[it.kind]++; save.total++;
      if (save.total % GOAL === 0) unlockMotel();
      persist(); setHud();
    }
    function unlockMotel() {
      save.motels++;
      const m = MOTEL_MSG[(save.motels - 1) % MOTEL_MSG.length][lang ? 1 : 0];
      motel.classList.add("ss-lit");
      motelMsg.textContent = m + (lang ? ` (${save.total} souvenirs)` : `（${save.total} 件紀念品）`);
      motel.classList.remove("ss-flash"); void motel.offsetWidth; motel.classList.add("ss-flash");
      label(T("汽車旅館亮燈了！", "THE MOTEL NEON IS ON!"), W / 2, H * 0.32, "ss-pop-big");
      clearTimeout(motel._t); motel._t = setTimeout(() => motel.classList.remove("ss-flash"), 11000);
    }

    // ---------- honk, birds, events ----------
    function honk() {
      const now = performance.now(); if (now - lastHonk < 280) return; lastHonk = now;
      bubble.textContent = ["BEEP!", "BEEP BEEP!", "HONK!"][Math.floor(Math.random() * 3)];
      bubble.classList.remove("ss-bubble-on"); void bubble.offsetWidth; bubble.classList.add("ss-bubble-on");
      carBody.classList.remove("ss-honk"); void carBody.offsetWidth; carBody.classList.add("ss-honk");
      for (const b of birds) {
        if (b.away) continue; b.away = true;
        const dx = (Math.random() < 0.5 ? -1 : 1) * (120 + Math.random() * W * 0.35), dy = -(H * 0.25 + Math.random() * H * 0.3);
        b.el.style.backgroundImage = `url("${BIRD_FLY}")`; b.el.classList.add("ss-bird-fly");
        const back = () => {
          b.el.style.backgroundImage = `url("${BIRD_SIT}")`; b.el.classList.remove("ss-bird-fly");
          if (b.el.animate) b.el.animate([{ transform: `translate(${dx * 0.3}px,${dy * 0.5}px)`, opacity: 0 }, { transform: "translate(0,0)", opacity: 1 }], { duration: 1500, easing: "ease-out" }).onfinish = () => { b.away = false; }; else b.away = false;
        };
        if (b.el.animate) b.el.animate([{ transform: "translate(0,0)", opacity: 1 }, { transform: `translate(${dx * 0.5}px,${dy * 0.45}px)`, opacity: 1, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 0 }], { duration: 2000 + Math.random() * 800, easing: "ease-in" }).onfinish = () => setTimeout(back, 4200 + Math.random() * 2500);
        else setTimeout(() => { back(); }, 3000);
      }
    }
    function spawnWeed() {
      if (fxLayer.querySelector(".ss-tumble")) return;
      const w = mk("ss-tumble", fxLayer), ltr = Math.random() < 0.5; w.innerHTML = "<i></i>"; w.firstChild.style.backgroundImage = WEED; w.style.bottom = (70 + Math.random() * 60) + "px";
      const dur = 9000 + Math.random() * 3000;
      const a = w.animate ? w.animate([{ transform: `translateX(${ltr ? -90 : W + 40}px)` }, { transform: `translateX(${ltr ? W + 40 : -90}px)` }], { duration: dur, easing: "linear" }) : null;
      if (a) a.onfinish = () => w.remove(); else setTimeout(() => w.remove(), dur);
    }
    function boing(w, x, y) {
      if (w.dataset.b) return; w.dataset.b = "1"; label(T("彈～", "BOING!"), x, y - 10, "ss-pop-pink"); sparkle(x, y, "#e5b07a", 8);
      w.classList.add("ss-boing"); setTimeout(() => { w.classList.remove("ss-boing"); delete w.dataset.b; }, 800);
    }
    function shootingStar() {
      const m = mk("ss-meteor", meteors), x0 = W * (0.35 + Math.random() * 0.6), y0 = H * (0.05 + Math.random() * 0.22);
      m.style.left = x0 + "px"; m.style.top = y0 + "px";
      const a = m.animate ? m.animate([{ transform: "translate(0,0) rotate(-24deg)", opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: "translate(-440px,200px) rotate(-24deg)", opacity: 0 }], { duration: 1100, easing: "ease-in" }) : null;
      if (a) a.onfinish = () => m.remove(); else m.remove();
    }

    // ---------- input ----------
    const INTERACTIVE = "a,button,input,textarea,select,label,summary,[role=button],[contenteditable],.ss-hud,.ss-motel";
    const inflate = (r, n) => r && ptrIn(r, n);
    let px = 0, py = 0;
    const ptrIn = (r, n) => px > r.x - n && px < r.x + r.w + n && py > r.y - n && py < r.y + r.h + n;
    function pickAt(x, y) {
      px = x; py = y; let best = null, bd = 1e9;
      for (const it of items) if (it.r && inflate(it.r, 16)) { const d = Math.abs(it.r.x + it.r.w / 2 - x) + Math.abs(it.r.y + it.r.h / 2 - y); if (d < bd) { bd = d; best = it; } }
      return best;
    }
    function weedAt(x, y) {
      const w = fxLayer.querySelector(".ss-tumble"); if (!w) return null; const r = w.getBoundingClientRect();
      return x > r.left - 8 && x < r.right + 8 && y > r.top - 8 && y < r.bottom + 8 ? w : null;
    }
    function carHit(x, y) { const r = car.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top - 6 && y < r.bottom; }
    function onClick(e) {
      const t = e.target instanceof Element ? e.target : null; if (!t) return;
      if (t.closest(".ss-motel")) { label(motel.classList.contains("ss-lit") ? motelMsg.textContent : T(`再收集 ${GOAL - (save.total % GOAL)} 件紀念品就會亮燈`, `${GOAL - (save.total % GOAL)} more souvenirs to light the neon`), clamp(e.clientX, 90, W - 90), e.clientY - 24, "ss-pop-yellow"); return; }
      if (t.closest(".ss-hud")) { label(T("滾動頁面加速，移動滑鼠轉向，點選路邊紀念品！", "Scroll to drive, move the mouse to steer, grab roadside souvenirs!"), clamp(e.clientX, 170, W - 170), e.clientY - 70, "ss-pop-yellow"); return; }
      const x = e.clientX, y = e.clientY;
      const it = pickAt(x, y);
      if (it) { e.preventDefault(); e.stopPropagation(); collect(it, x, y); return; }
      const w = weedAt(x, y); if (w) { e.preventDefault(); e.stopPropagation(); boing(w, x, y); return; }
      if (carHit(x, y)) { e.preventDefault(); e.stopPropagation(); honk(); return; }
      if (t.closest(INTERACTIVE)) return;
      if (e.pointerType === "touch" || e.detail === 0) steerTarget = clamp((x - W / 2) / (geom().rw * 0.95), -1, 1);
      honk();
    }
    function onMove(e) {
      ptr.x = e.clientX; ptr.y = e.clientY; ptr.seen = true;
      const g = geom(); steerTarget = clamp((ptr.x - g.cx) / (g.rw * 1.0), -1, 1);
      const hit = !!(pickAt(ptr.x, ptr.y) || weedAt(ptr.x, ptr.y));
      if (hit !== picking) { picking = hit; root.classList.toggle("ss-pick", hit); }
    }
    const onKey = e => {
      if (e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable]")) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { keyDir = e.key === "ArrowLeft" ? -1 : 1; ptr.seen = false; }
    };
    const onKeyUp = e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") keyDir = 0; };
    const onResize = () => sizeCanvases();
    const onVis = () => { last = performance.now(); lastY = scrollY; };
    document.addEventListener("click", onClick, true); addEventListener("pointermove", onMove, { passive: true }); addEventListener("pointerdown", onMove, { passive: true });
    document.addEventListener("keydown", onKey); document.addEventListener("keyup", onKeyUp); addEventListener("resize", onResize); document.addEventListener("visibilitychange", onVis);

    // ---------- drawing ----------
    const mixHex = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`; };
    function quad(g, X0, X1, z0, z1, color) {
      z0 = Math.max(0, z0); if (z1 <= z0 || z0 > 1) return; z1 = Math.min(1, z1);
      const a = project(X0, z0, g), b = project(X1, z0, g), c = project(X1, z1, g), d = project(X0, z1, g);
      gx.fillStyle = color; gx.beginPath(); gx.moveTo(a.x, a.y); gx.lineTo(b.x, b.y); gx.lineTo(c.x, c.y); gx.lineTo(d.x, d.y); gx.closePath(); gx.fill();
    }
    function drawCactus(sx, sy, h, col) {
      gx.strokeStyle = col; gx.lineCap = "round"; gx.lineJoin = "round"; gx.lineWidth = Math.max(1.2, h * 0.15);
      gx.beginPath(); gx.moveTo(sx, sy); gx.lineTo(sx, sy - h);
      gx.moveTo(sx, sy - h * 0.38); gx.lineTo(sx - h * 0.27, sy - h * 0.38); gx.lineTo(sx - h * 0.27, sy - h * 0.7);
      gx.moveTo(sx, sy - h * 0.55); gx.lineTo(sx + h * 0.25, sy - h * 0.55); gx.lineTo(sx + h * 0.25, sy - h * 0.84); gx.stroke();
    }
    function drawScene(p, spd, still) {
      const g = geom(), { cx, hy } = g;
      gx.clearRect(0, 0, W, H);
      // desert floor
      const gg = gx.createLinearGradient(0, hy, 0, H); gg.addColorStop(0, "#ff9a58"); gg.addColorStop(0.25, "#d4564a"); gg.addColorStop(0.7, "#7a2a50"); gg.addColorStop(1, "#431a3c");
      gx.fillStyle = gg; gx.fillRect(0, hy, W, H - hy);
      // asphalt
      const half = 1.32, a0 = project(-half, 0, g), a1 = project(half, 0, g), b0 = project(-half, 1, g), b1 = project(half, 1, g);
      const rg = gx.createLinearGradient(0, hy, 0, H); rg.addColorStop(0, "#7d4361"); rg.addColorStop(0.35, "#4a2447"); rg.addColorStop(1, "#1e0f24");
      gx.fillStyle = rg; gx.beginPath(); gx.moveTo(a0.x, a0.y); gx.lineTo(a1.x, a1.y); gx.lineTo(b1.x, b1.y); gx.lineTo(b0.x, b0.y); gx.closePath(); gx.fill();
      // sun glare on the road
      const sg = gx.createRadialGradient(cx, hy + 2, 0, cx, hy + 2, Math.max(W, H) * 0.55); sg.addColorStop(0, `rgba(255,190,90,${(0.34 * (1 - p * 0.75)).toFixed(3)})`); sg.addColorStop(1, "rgba(255,190,90,0)");
      gx.fillStyle = sg; gx.fillRect(0, hy, W, H - hy);
      // lane markings: edge lines, dashed centre and lane dashes
      quad(g, -1.27, -1.2, 0, 1, "#ffeacb"); quad(g, 1.2, 1.27, 0, 1, "#ffeacb");
      const P = 0.05, off = still ? 0 : (dist % P);
      for (let z = -off; z < 1; z += P) { quad(g, -0.035, 0.035, z, z + P * 0.46, "#ffd23f"); quad(g, -0.67, -0.63, z, z + P * 0.4, "rgba(255,234,203,.78)"); quad(g, 0.63, 0.67, z, z + P * 0.4, "rgba(255,234,203,.78)"); }
      // dusk tint over the ground
      gx.fillStyle = `rgba(26,6,48,${(p * 0.42).toFixed(3)})`; gx.fillRect(0, hy, W, H - hy);
      // roadside: poles with wires, cacti
      const sil = mixHex("#4a1a3a", "#150824", p);
      const list = [];
      for (const s of scenery) { const z = (((s.base - dist) % WORLD) + WORLD) % WORLD; list.push([s, z]); }
      list.sort((a, b) => b[1] - a[1]);
      gx.lineCap = "round";
      for (const [s, z] of list) {
        if (z < 0.004) continue;
        const fade = clamp((1.04 - z) / 0.14, 0, 1); gx.globalAlpha = fade;
        if (s.t === "pole") {
          const pt = project(s.side * 1.78, z, g), h = 330 * pt.f; if (h < 2) { gx.globalAlpha = 1; continue; }
          gx.strokeStyle = sil; gx.lineWidth = Math.max(1, h * 0.028);
          gx.beginPath(); gx.moveTo(pt.x, pt.y); gx.lineTo(pt.x, pt.y - h); gx.moveTo(pt.x - h * 0.11, pt.y - h * 0.94); gx.lineTo(pt.x + h * 0.11, pt.y - h * 0.94); gx.moveTo(pt.x - h * 0.08, pt.y - h * 0.84); gx.lineTo(pt.x + h * 0.08, pt.y - h * 0.84); gx.stroke();
          const zn = z + 0.22; if (zn < 1.05) { // wire to the next pole up the road
            const pn = project(s.side * 1.78, zn, g), hn = 330 * pn.f; gx.lineWidth = Math.max(0.6, h * 0.01);
            for (const k of [0.94, 0.84]) { const x1 = pt.x, y1 = pt.y - h * k, x2 = pn.x, y2 = pn.y - hn * k; gx.beginPath(); gx.moveTo(x1, y1); gx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + h * 0.05, x2, y2); gx.stroke(); }
          }
        } else {
          const pt = project(s.side * s.off, z, g), h = 150 * s.s * pt.f; if (h < 2) { gx.globalAlpha = 1; continue; }
          drawCactus(pt.x, pt.y, h, sil);
        }
      }
      gx.globalAlpha = 1;
      // speed streaks at high speed
      const sk = clamp((spd - 0.55) * 0.5, 0, 0.35);
      if (sk > 0.01 && !still) { gx.strokeStyle = `rgba(255,236,200,${sk.toFixed(3)})`; gx.lineWidth = 1.6; gx.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283 + 0.2, r0 = H * 0.18 + ((i * 53 + clock * 380) % 300), r1 = r0 + 60 + spd * 60; const dx = Math.cos(a), dy = Math.abs(Math.sin(a)) * 0.9 + 0.1; gx.moveTo(cx + dx * r0 * 1.6, hy + dy * r0 * 0.7); gx.lineTo(cx + dx * r1 * 1.6, hy + dy * r1 * 0.7); } gx.stroke(); }
    }
    function drawItems(g) {
      ix.clearRect(0, 0, W, H);
      for (const it of items) {
        const z = Math.max(0, it.z), f = fOf(z), pt = project(it.X, z, g), im = IMG[it.kind];
        const base = it.kind === "diner" ? 190 : it.kind === "postcard" ? 130 : 120, aspect = it.kind === "diner" ? 106 / 150 : it.kind === "postcard" ? 84 / 120 : it.kind === "gas" ? 130 / 90 : 112 / 80;
        const w = base * f * 1.25, h = w * aspect; if (w < 3) { it.r = null; continue; }
        const lift = it.kind === "postcard" ? h * 0.35 + Math.sin(clock * 2.4 + it.ph) * h * 0.05 : 0, y = pt.y - lift;
        const alpha = clamp(z / 0.05, 0, 1) * clamp((1.02 - z) / 0.08, 0, 1);
        ix.globalAlpha = alpha;
        const gl = ix.createRadialGradient(pt.x, y - h * 0.45, 0, pt.x, y - h * 0.45, Math.max(w, h) * (0.85 + Math.sin(clock * 3 + it.ph) * 0.1));
        gl.addColorStop(0, "rgba(255,226,120,.55)"); gl.addColorStop(1, "rgba(255,226,120,0)");
        ix.fillStyle = gl; ix.fillRect(pt.x - w * 1.2, y - h * 1.6, w * 2.4, h * 2.2);
        if (im && im.complete && im.naturalWidth) ix.drawImage(im, pt.x - w / 2, y - h, w, h);
        it.r = { x: pt.x - w / 2, y: y - h, w, h };
        ix.globalAlpha = 1;
      }
    }

    // ---------- frame ----------
    let lastMax = 0;
    function frame(now) {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
      if (now - lastMax > 1000) { lastMax = now; maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight); }
      const sy = scrollY, p = clamp(sy / maxScroll, 0, 1);
      prog += (p - prog) * Math.min(1, dt * 4);
      layer.style.setProperty("--p", prog.toFixed(4));
      layer.style.setProperty("--o1", clamp(prog * 2, 0, 1).toFixed(3)); layer.style.setProperty("--o2", clamp((prog - 0.45) * 1.9, 0, 1).toFixed(3)); layer.style.setProperty("--os", clamp((prog - 0.5) * 2.2, 0, 1).toFixed(3));
      far.style.backgroundPositionX = (-sy * 0.05).toFixed(1) + "px"; mid.style.backgroundPositionX = (-sy * 0.12).toFixed(1) + "px"; near.style.backgroundPositionX = (-sy * 0.26).toFixed(1) + "px";
      const g = geom();
      if (reduce) { drawScene(prog, 0.2, true); const tx = steerTarget; steer += (tx - steer) * Math.min(1, dt * 6); car.style.transform = `translate3d(${(g.cx + steer * g.rw * 0.95 - carW / 2).toFixed(1)}px,0,0)`; drawItems(g); return; }

      // the accelerator is the scroll wheel
      const dy = Math.abs(sy - lastY); lastY = sy;
      const boost = clamp(dy / Math.max(0.001, dt) * 0.0011, 0, 1.15);
      speed += ((0.2 + boost) - speed) * Math.min(1, dt * (boost > speed - 0.2 ? 5 : 1.8));
      dist += speed * dt; save.miles += speed * dt * 3.2;
      if (now - lastSaved > 2500) { lastSaved = now; persist(); }
      setOdo();
      // steering: mouse (or arrow keys), with a little inertia
      if (keyDir) steerTarget = clamp(steerTarget + keyDir * dt * 1.6, -1, 1);
      if (!ptr.seen && !keyDir && Math.abs(steerTarget) < 0.01) steerTarget = Math.sin(clock * 0.35) * 0.35;
      const prev = steer; steer += (steerTarget - steer) * Math.min(1, dt * 5); steerV += ((steer - prev) / Math.max(dt, 0.001) - steerV) * Math.min(1, dt * 10);
      car.style.transform = `translate3d(${(g.cx + steer * g.rw * 0.95 - carW / 2).toFixed(1)}px,0,0)`;
      carBody.style.setProperty("--tilt", clamp(steerV * 2.2, -5, 5).toFixed(2) + "deg"); carBody.style.setProperty("--jit", (Math.sin(clock * 46) * speed * 1.1).toFixed(2) + "px");
      // souvenirs come down the road
      nextSpawn -= dt * (0.7 + speed); if (nextSpawn <= 0) { nextSpawn = 2.4 + Math.random() * 2.2; spawnItem(); }
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i]; it.z -= speed * dt;
        if (it.z < 0.05 && !it.done && Math.abs(it.X - steer * 0.95) < 0.3 && Math.abs(it.X) < 1.2) { it.done = true; collect(it); continue; }
        if (it.z < -0.005) items.splice(i, 1);
      }
      nextWeed -= dt; if (nextWeed <= 0) { nextWeed = 22 + Math.random() * 18; spawnWeed(); }
      nextStar -= dt; if (nextStar <= 0) { nextStar = 10 + Math.random() * 12; if (prog > 0.42) shootingStar(); }
      drawScene(prog, speed, false); drawItems(g);
    }
    raf = requestAnimationFrame(frame);
    return {
      stop() {
        stopped = true; cancelAnimationFrame(raf); persist(); clearTimeout(motel._t);
        document.removeEventListener("click", onClick, true); removeEventListener("pointermove", onMove); removeEventListener("pointerdown", onMove);
        document.removeEventListener("keydown", onKey); document.removeEventListener("keyup", onKeyUp); removeEventListener("resize", onResize); document.removeEventListener("visibilitychange", onVis);
        root.classList.remove("ss-pick"); layer.remove(); ui.remove();
      },
      alive: () => layer.isConnected && ui.isConnected,
    };
  }

  function tick() {
    if (isOn() && !isAdmin()) { if (world && !world.alive()) { world.stop(); world = null; } if (!world) world = build(); }
    else if (world) { world.stop(); world = null; }
  }
  // Start after hydration so React never sees these extra nodes, then watch the route (admin is excluded).
  function boot() { tick(); setInterval(tick, 400); }
  if (document.readyState === "complete") setTimeout(boot, 600);
  else addEventListener("load", () => setTimeout(boot, 600));
})();
