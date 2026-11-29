/* "Ocean" site theme: a sunny sailing voyage, seen from the side, and a small game that lives on top of the page.
 * Scrolling is the voyage: the sun climbs from a pale morning to high noon, clouds and distant islands drift past, and the
 * ship's wheel in the corner turns. A sailboat rides the waves along the bottom of the screen and follows your pointer (or
 * sails to wherever you click the sky, which also blows a gust that speeds up the clouds). Messages in bottles drift on the
 * water: steer into one, or click it, to read the note inside. Seven notes light a lighthouse on the horizon and send a pod
 * of dolphins out of the sea; click the waves any time for another dolphin, or click a gull to make it drop a bottle.
 * All art is original SVG/CSS drawn in code; no audio, no libraries. Decorative layers are aria-hidden and
 * pointer-events: none, and clicks are hit-tested so real links and buttons always work. Admin is excluded. */
(() => {
  "use strict";
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isOn = () => root.dataset.siteTheme === "ocean";
  const isAdmin = () => location.pathname === "/admin" || location.pathname.startsWith("/admin/");
  const en = () => /[?&]lang=en/.test(location.search);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mk = (cls, parent, tag) => { const e = document.createElement(tag || "div"); e.className = cls; if (parent) parent.appendChild(e); return e; };
  const uri = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const GOAL = 7, MAX_BOTTLES = 4;
  let ocean = null;

  const NOTES = {
    zh: [
      "今天也要把 bug 修好再靠岸。",
      "Arduino 的 LED 亮了，就是最好的燈塔。",
      "Raspberry Pi 正在船艙裡偷偷跑小實驗。",
      "AI 是羅盤，好奇心才是風。",
      "寫程式像航海：先出發，航線邊走邊修。",
      "這個世界很小，但海很大，歡迎登船！",
      "C++ 的指標，就是海圖上的座標。",
      "迷路也沒關係，每個 commit 都是一座港口。",
      "Python 說：慢慢來，我陪你到下一座島。",
      "記得喝水，船長也要補給。",
    ],
    en: [
      "Fix the bug first, then drop anchor.",
      "A blinking Arduino LED is the best lighthouse.",
      "The Raspberry Pi is running tiny experiments below deck.",
      "AI is the compass; curiosity is the wind.",
      "Coding is sailing: set off now, fix the route as you go.",
      "This world is small, but the sea is big. Welcome aboard!",
      "A C++ pointer is just a coordinate on the sea chart.",
      "Lost? Every commit is a harbor.",
      "Python says: no rush, I will sail with you to the next island.",
      "Drink some water. Even captains need supplies.",
    ],
  };

  // ---------- original art, generated in code ----------
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function waveTile(color, amp, h, extra) { // a 600px seamless wave crest with a solid body below
    const top = amp + 2, a = top - amp, b = top + amp;
    return uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 ${h}' preserveAspectRatio='none'><path d='M0 ${top} Q75 ${a} 150 ${top} T300 ${top} T450 ${top} T600 ${top} V${h} H0 Z' fill='${color}'/>${extra || ""}<path d='M0 ${top} Q75 ${a} 150 ${top} T300 ${top} T450 ${top} T600 ${top}' fill='none' stroke='#fff' stroke-opacity='.55' stroke-width='2'/><path d='M40 ${b + 8} q20 -5 40 0 M310 ${b + 14} q18 -5 36 0 M470 ${b + 6} q16 -4 32 0' stroke='#fff' stroke-opacity='.35' stroke-width='2' fill='none' stroke-linecap='round'/></svg>`);
  }
  function cloudTile(n, w, h, tint) {
    seed = Math.round(w + n * 7);
    let out = "";
    for (let i = 0; i < n; i++) {
      const cx = (i + 0.5) * (w / n) + (rnd() - 0.5) * 40, cy = h * 0.6, s = 0.7 + rnd() * 0.7;
      out += `<g transform='translate(${cx.toFixed(0)} ${cy.toFixed(0)}) scale(${s.toFixed(2)})'><ellipse cx='0' cy='6' rx='70' ry='16' fill='${tint}'/><circle cx='-34' cy='-2' r='20' fill='#fff'/><circle cx='-6' cy='-14' r='28' fill='#fff'/><circle cx='28' cy='-4' r='22' fill='#fff'/><circle cx='54' cy='4' r='14' fill='#fff'/><rect x='-60' y='-2' width='124' height='18' rx='9' fill='#fff'/></g>`;
    }
    return uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}'>${out}</svg>`);
  }
  function islandTile(w, h) {
    seed = 99;
    let out = "";
    for (let i = 0; i < 3; i++) {
      const cx = w * (0.18 + i * 0.34) + (rnd() - 0.5) * 80, iw = 150 + rnd() * 120, ih = 34 + rnd() * 34;
      out += `<path d='M${cx - iw / 2} ${h} Q${cx - iw * 0.25} ${h - ih} ${cx} ${h - ih} Q${cx + iw * 0.3} ${h - ih} ${cx + iw / 2} ${h} Z' fill='#8cc7b4'/><path d='M${cx - iw * 0.2} ${h} Q${cx} ${h - ih * 0.7} ${cx + iw * 0.3} ${h} Z' fill='#a9dcc6'/>`;
      if (i !== 1) out += `<path d='M${cx + 6} ${h - ih} q-2 -22 6 -36' stroke='#6e5a3c' stroke-width='3' fill='none'/><path d='M${cx + 12} ${h - ih - 36} q-16 -4 -22 6 M${cx + 12} ${h - ih - 36} q14 -8 24 2 M${cx + 12} ${h - ih - 36} q-6 -12 -18 -10' stroke='#4f9f77' stroke-width='3' fill='none' stroke-linecap='round'/>`;
    }
    return uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}'>${out}</svg>`);
  }
  const BOAT = `<svg class="oc-boat-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 170"><rect x="78" y="12" width="4" height="116" fill="#6b4a2a"/><path d="M82 12 L110 20 L82 28 Z" fill="#e5483a" class="oc-flag"/><g class="oc-sail"><path d="M76 24 Q34 72 20 124 L76 124 Z" fill="#fff" stroke="#bcd5e3" stroke-width="2"/><path d="M76 92 Q46 102 28 110 L24 124 L76 124 Z" fill="#e5483a" opacity=".92"/></g><g class="oc-jib"><path d="M85 34 Q122 82 142 124 L85 124 Z" fill="#fdf6e3" stroke="#bcd5e3" stroke-width="2"/><path d="M85 100 Q116 108 134 116 L142 124 L85 124 Z" fill="#0a7ea4" opacity=".9"/></g><path d="M8 122 H152 Q140 158 114 160 H46 Q20 158 8 122 Z" fill="#8a4b2a"/><path d="M12 134 H148 L144 142 H16 Z" fill="#fff"/><rect x="6" y="118" width="148" height="7" rx="3" fill="#c8a24a"/><rect x="90" y="106" width="28" height="14" rx="3" fill="#f1d9a8"/><circle cx="104" cy="113" r="4.5" fill="#7fcdf2" stroke="#c8a24a" stroke-width="1.5"/></svg>`;
  const BOTTLE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 56"><g transform="rotate(-18 20 30)"><rect x="16" y="2" width="8" height="8" rx="2" fill="#b98a58"/><path d="M15 10 H25 V18 Q33 22 33 32 V48 Q33 54 27 54 H13 Q7 54 7 48 V32 Q7 22 15 18 Z" fill="#bfe9f5" fill-opacity=".85" stroke="#3a91b0" stroke-width="2"/><rect x="15" y="26" width="10" height="22" rx="3" fill="#fff6d8" stroke="#c8a24a" stroke-width="1.5"/><path d="M17 31 h6 M17 36 h6 M17 41 h4" stroke="#c8a24a" stroke-width="1.5" stroke-linecap="round"/><path d="M11 30 v16" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/></g></svg>`;
  const GULL = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 22"><path class="oc-wing l" d="M22 12 Q12 -2 0 6 Q12 6 22 14 Z" fill="#fff" stroke="#9ab3c4" stroke-width="1.2"/><path class="oc-wing r" d="M22 12 Q32 -2 44 6 Q32 6 22 14 Z" fill="#fff" stroke="#9ab3c4" stroke-width="1.2"/><ellipse cx="22" cy="13" rx="6" ry="4" fill="#fff" stroke="#9ab3c4" stroke-width="1.2"/><path d="M27 12 l5 1 l-5 2 Z" fill="#f0a23a"/></svg>`;
  const DOLPHIN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 92 52"><path d="M4 30 Q20 6 50 12 Q64 4 70 8 Q66 16 68 20 Q80 22 88 14 Q86 30 70 34 Q50 46 28 40 Q14 38 4 30 Z" fill="#5d86b5"/><path d="M14 33 Q34 44 62 34 Q44 40 14 33 Z" fill="#e8f3fa"/><path d="M44 12 Q52 -2 60 4 Q54 6 52 14 Z" fill="#4a73a2"/><path d="M8 28 Q0 28 0 22 Q6 22 9 25 Z" fill="#4a73a2"/><circle cx="17" cy="26" r="1.8" fill="#10283a"/></svg>`;
  const LIGHTHOUSE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 170"><path d="M0 170 Q10 150 28 150 H52 Q70 150 80 170 Z" fill="#9b8f7a"/><path d="M26 150 L32 56 H48 L54 150 Z" fill="#fff"/><path d="M28 124 H52 L51 106 H29 Z M31 84 H49 L48 66 H32 Z" fill="#e5483a"/><rect x="28" y="50" width="24" height="8" fill="#10283a"/><rect x="31" y="34" width="18" height="16" fill="#ffe27a" stroke="#10283a" stroke-width="2.5"/><path d="M28 34 L40 18 L52 34 Z" fill="#e5483a"/><circle cx="40" cy="16" r="3" fill="#c8a24a"/></svg>`;
  const WHEEL = (() => { let s = ""; for (let i = 0; i < 8; i++) s += `<rect x="30" y="2" width="4" height="60" rx="2" fill="#8a4b2a" transform="rotate(${i * 45} 32 32)"/><circle cx="32" cy="3" r="3.5" fill="#c8a24a" transform="rotate(${i * 45} 32 32)"/>`; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="22" fill="none" stroke="#8a4b2a" stroke-width="5"/>${s}<circle cx="32" cy="32" r="8" fill="#c8a24a" stroke="#7a5a1c" stroke-width="2"/></svg>`; })();

  function build() {
    const lang = en(), L = lang ? NOTES.en : NOTES.zh;
    root.classList.add("oc-on");
    const layer = mk("oc", document.body); layer.setAttribute("aria-hidden", "true");
    mk("oc-sky", layer);
    const sun = mk("oc-sun", layer);
    const cl1 = mk("oc-clouds oc-cl1", layer), cl2 = mk("oc-clouds oc-cl2", layer), cl3 = mk("oc-clouds oc-cl3", layer);
    cl1.style.backgroundImage = cloudTile(4, 1400, 150, "#e3f2fa"); cl2.style.backgroundImage = cloudTile(3, 1500, 130, "#e3f2fa"); cl3.style.backgroundImage = cloudTile(5, 1300, 100, "#dbeef8");
    const isl = mk("oc-islands", layer); isl.style.backgroundImage = islandTile(1600, 120);
    const skyFx = mk("oc-fx", layer);
    const sea = mk("oc-sea", layer);
    [["#b2eaf0", 6, "70s", 0, 0.9], ["#7fd5e3", 8, "46s", 22, 1], ["#4fbad2", 10, "32s", 48, 1]].forEach(([c, amp, sp, top, op]) => {
      const w = mk("oc-wv", sea); w.style.backgroundImage = waveTile(c, amp, 60); w.style.setProperty("--sp", sp); w.style.top = top + "%"; w.style.opacity = op;
    });
    let lighthouse = null;

    const ui = mk("oc-ui", document.body); ui.setAttribute("aria-hidden", "true");
    const fwA = mk("oc-fw oc-fw-a", ui), mid = mk("oc-mid", ui), fwB = mk("oc-fw oc-fw-b", ui);
    fwA.style.backgroundImage = waveTile("#58c8dc", 7, 72); fwB.style.backgroundImage = waveTile("#1a97be", 8, 46, "<path d='M0 30 H600' stroke='#0f7fa8' stroke-width='0'/>");
    const boat = mk("oc-boat", mid); boat.innerHTML = `<div class="oc-boat-in">${BOAT}<i class="oc-wake"></i></div>`;
    const boatIn = boat.firstChild;
    const hud = mk("oc-hud", ui);
    hud.innerHTML = `<div class="oc-wheel">${WHEEL}</div><div class="oc-hud-text"><span>${lang ? "BOTTLES" : "漂流瓶"}</span><b data-k="notes">0</b><span data-k="goal">/ ${GOAL}</span><i class="oc-bar"><u></u></i><span class="oc-hud-sub">${lang ? "DOLPHINS" : "海豚"} <b data-k="dol">0</b></span><span class="oc-hud-sub">${lang ? "VOYAGE" : "航程"} <b data-k="nm">0</b> ${lang ? "nm" : "浬"}</span></div><div class="oc-compass"><i class="oc-needle"></i><b>N</b></div>`;
    const q = k => hud.querySelector(`[data-k="${k}"]`), wheel = hud.querySelector(".oc-wheel"), needle = hud.querySelector(".oc-needle"), bar = hud.querySelector(".oc-bar u");

    let save = { notes: 0, dolphins: 0 };
    try { Object.assign(save, JSON.parse(localStorage.getItem("ocean-state") || "{}")); } catch (e) { /* storage may be blocked */ }
    const persist = () => { try { localStorage.setItem("ocean-state", JSON.stringify(save)); } catch (e) { /* ignore */ } };

    let W = innerWidth, H = innerHeight, clock = 0, last = performance.now(), raf = 0, stopped = false, p = 0, sunP = 0;
    let wind = 0, gustX = null, gustT = 0, face = 1, nextGull = 4 + Math.random() * 4, ptrAt = -99, noteTimer = 0, progress = 0;
    const ptr = { x: W / 2, y: H / 2 };
    const bot = { x: W / 2, px: W / 2, vx: 0 };
    const bottles = [], gulls = [], dolphins = [];
    const later = (fn, ms) => setTimeout(() => { if (!stopped) fn(); }, ms);
    const anim = (el, kf, opt, done) => { // WAAPI with a graceful fallback when motion is off
      if (reduce || !el.animate) { later(() => { if (done) done(); }, opt.duration); return; }
      const a = el.animate(kf, opt); a.onfinish = () => { if (done) done(); };
    };

    // ---------- fx helpers ----------
    function label(text, x, y, cls) {
      const e = mk("oc-pop " + (cls || ""), ui); e.textContent = text; e.style.left = clamp(x, 70, W - 70) + "px"; e.style.top = y + "px";
      anim(e, [{ transform: "translate(-50%,0)", opacity: 1 }, { transform: "translate(-50%,-44px)", opacity: 0 }], { duration: 1500, easing: "ease-out" }, () => e.remove());
    }
    function splash(x, y, n) {
      if (reduce) return;
      for (let i = 0; i < (n || 8); i++) {
        const d = mk("oc-drop", ui); d.style.left = x + "px"; d.style.top = y + "px";
        const a = -Math.PI * (0.15 + Math.random() * 0.7), r = 24 + Math.random() * 50;
        anim(d, [{ transform: "translate(0,0)", opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r - 10}px)`, opacity: .9, offset: .5 }, { transform: `translate(${Math.cos(a) * r * 1.3}px,${Math.sin(a) * r * 0.2 + 14}px)`, opacity: 0 }], { duration: 700 + Math.random() * 400, easing: "ease-out" }, () => d.remove());
      }
    }
    const waveY = (x, t) => Math.sin(x / 90 + t * 1.5) * 3.5 + Math.sin(x / 40 - t * 2.2) * 1.2;

    // ---------- HUD ----------
    function setHud() {
      const cyc = save.notes % GOAL;
      q("notes").textContent = String(cyc); q("dol").textContent = String(save.dolphins); q("nm").textContent = String(Math.round(progress * 120));
      bar.style.width = (cyc / GOAL * 100).toFixed(0) + "%";
    }

    // ---------- bottles ----------
    function spawnBottle(x) {
      if (bottles.length >= MAX_BOTTLES + 1) return;
      const el = mk("oc-bottle", mid); el.innerHTML = BOTTLE;
      const dir = Math.random() < 0.5 ? 1 : -1;
      bottles.push({ el, x: x != null ? x : (dir > 0 ? -30 : W + 30), vx: -dir * (14 + Math.random() * 14), ph: Math.random() * 6.28 });
    }
    const wantBottles = () => (W < 700 ? MAX_BOTTLES - 1 : MAX_BOTTLES);
    for (let i = 0; i < wantBottles(); i++) spawnBottle(W * (0.12 + (i + Math.random() * 0.6) / wantBottles() * 0.8));

    function showNote(text, x) {
      if (noteTimer) { clearTimeout(noteTimer); ui.querySelectorAll(".oc-note").forEach(n => n.remove()); }
      const n = mk("oc-note", ui);
      n.innerHTML = "<i class='oc-note-cork'></i><p></p><small></small>";
      n.querySelector("p").textContent = text;
      n.querySelector("small").textContent = (lang ? "Note " : "第 ") + save.notes + (lang ? "" : " 封");
      n.style.left = clamp(x, 150, W - 150) + "px"; n.style.bottom = "190px";
      anim(n, [{ transform: "translateX(-50%) scale(.2,.05)", opacity: 0 }, { transform: "translateX(-50%) scale(1.04,1.04)", opacity: 1, offset: .7 }, { transform: "translateX(-50%) scale(1)", opacity: 1 }], { duration: 520, easing: "ease-out" });
      noteTimer = setTimeout(() => { anim(n, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 }, () => n.remove()); noteTimer = 0; }, 5200);
    }
    function collect(b, fromBoat) {
      const i = bottles.indexOf(b); if (i < 0) return; bottles.splice(i, 1);
      const x = b.x; b.el.remove();
      splash(x, H - 50, 6);
      save.notes++; persist(); setHud();
      showNote(L[(save.notes * 3 + 1) % L.length], x);
      label(fromBoat ? (lang ? "Caught on deck!" : "船長撈到了！") : (lang ? "Fished it out!" : "撈到漂流瓶！"), x, H - 110, "oc-pop-coral");
      if (save.notes === GOAL) { lightUp(true); celebrate(3); }
      else if (save.notes % GOAL === 0) { celebrate(2); gust(W / 2, true); label(lang ? "A fleet salutes you!" : "海面歡呼著！", W / 2, H * 0.3, "oc-pop-big"); }
      later(() => { if (bottles.length < wantBottles()) spawnBottle(); }, 2200);
    }

    // ---------- lighthouse ----------
    function lightUp(announce) {
      if (lighthouse) return;
      lighthouse = mk("oc-lh", layer);
      lighthouse.innerHTML = `${LIGHTHOUSE}<i class="oc-beam r"></i><i class="oc-beam l"></i><i class="oc-lamp"></i>`;
      if (announce) label(lang ? "A lighthouse lights up on the horizon!" : "地平線上的燈塔亮起來了！", W / 2, H * 0.28, "oc-pop-big");
    }
    if (save.notes >= GOAL) lightUp(false);

    // ---------- dolphins ----------
    function dolphin(x, force) {
      if (dolphins.length >= 3 && !force) return;
      const el = mk("oc-dolphin", mid); el.innerHTML = DOLPHIN; dolphins.push(el);
      const dir = x < W / 2 ? 1 : -1, y0 = H - 40, span = 230, hgt = 120 + Math.random() * 40, kf = [];
      for (let k = 0; k <= 14; k++) {
        const t = k / 14, dx = (t - 0.5) * span * dir, dy = -Math.sin(Math.PI * t) * hgt, vy = -Math.PI * Math.cos(Math.PI * t) * hgt, rot = Math.atan2(vy, span) * 57.3;
        kf.push({ transform: `translate(${(x + dx).toFixed(1)}px,${(y0 + dy).toFixed(1)}px) ${dir < 0 ? "scaleX(-1) " : ""}rotate(${rot.toFixed(1)}deg)`, opacity: k === 0 || k === 14 ? 0 : 1 });
      }
      save.dolphins++; persist(); setHud();
      label(lang ? "Splash!" : "海豚躍出水面！", x, H - 190, "oc-pop-coral");
      later(() => splash(x - span / 2 * dir, y0 + 6, 7), 40); later(() => splash(x + span / 2 * dir, y0 + 6, 7), 1250);
      const done = () => { el.remove(); const i = dolphins.indexOf(el); if (i >= 0) dolphins.splice(i, 1); };
      if (reduce) { later(done, 1200); el.style.transform = `translate(${x}px,${H - 120}px)`; return; }
      anim(el, kf, { duration: 1400, easing: "linear" }, done);
    }
    function celebrate(n) { for (let i = 0; i < n; i++) later(() => dolphin(W * (0.2 + 0.3 * i + Math.random() * 0.1), true), 400 + i * 450); }

    // ---------- wind ----------
    function gust(x, quiet) {
      gustX = clamp(x, 80, W - 80); gustT = 4; wind = 1;
      const dir = gustX >= bot.x ? 1 : -1;
      if (!quiet) label(lang ? "A gust of wind!" : "一陣海風！", x, Math.max(120, Math.min(H * 0.4, 260)), "oc-pop-sky");
      if (reduce) return;
      for (let i = 0; i < 6; i++) {
        const s = mk("oc-streak", skyFx), y = 80 + Math.random() * (H * 0.45), len = 90 + Math.random() * 120; s.style.top = y + "px"; s.style.width = len + "px";
        const from = dir > 0 ? -len - 20 : W + 20, to = dir > 0 ? W + 40 : -len - 40;
        anim(s, [{ transform: `translateX(${from}px)`, opacity: 0 }, { opacity: .8, offset: .2 }, { transform: `translateX(${to}px)`, opacity: 0 }], { duration: 1100 + Math.random() * 700, delay: i * 90, easing: "ease-in", fill: "backwards" }, () => s.remove());
      }
    }

    // ---------- gulls ----------
    function spawnGull() {
      if (gulls.length >= 2) return;
      const el = mk("oc-gull", skyFx), ltr = Math.random() < 0.5, y = 90 + Math.random() * H * 0.28, dur = 11000 + Math.random() * 5000; el.innerHTML = GULL;
      const g = { el }; gulls.push(g);
      const kf = []; for (let k = 0; k <= 8; k++) { const t = k / 8, x = ltr ? -60 + t * (W + 120) : W + 60 - t * (W + 120); kf.push({ transform: `translate(${x.toFixed(0)}px,${(y + Math.sin(t * 9) * 16).toFixed(0)}px) scaleX(${ltr ? 1 : -1})` }); }
      anim(el, kf, { duration: dur, easing: "linear" }, () => { el.remove(); const i = gulls.indexOf(g); if (i >= 0) gulls.splice(i, 1); });
    }
    if (!reduce) later(spawnGull, 1500);
    else { const el = mk("oc-gull", skyFx); el.innerHTML = GULL; el.style.transform = `translate(${W * 0.66}px,${H * 0.22}px)`; gulls.push({ el }); }

    // ---------- input ----------
    const INTERACTIVE = "a,button,input,textarea,select,label,summary,[role=button],[contenteditable],.oc-hud";
    function onClick(e) {
      const t = e.target instanceof Element ? e.target : null; if (!t) return;
      if (t.closest(".oc-hud")) { label(lang ? "Steer the boat into bottles, or click them!" : "讓船靠近漂流瓶，或直接點它！", W - 190, H - 250, "oc-pop-sky"); return; }
      if (t.closest(INTERACTIVE)) return;
      const sel = window.getSelection && window.getSelection(); if (sel && String(sel).length > 0) return;
      const x = e.clientX, y = e.clientY;
      for (const g of gulls) { const r = g.el.getBoundingClientRect(); if (x > r.left - 14 && x < r.right + 14 && y > r.top - 14 && y < r.bottom + 14) { label(lang ? "The gull drops a bottle!" : "海鷗丟下一個漂流瓶！", x, y, "oc-pop-sky"); spawnBottle(clamp(x, 40, W - 40)); return; } }
      const sr = sun.getBoundingClientRect(); if (Math.hypot(x - (sr.left + sr.width / 2), y - (sr.top + sr.height / 2)) < 60) { label(lang ? "Lovely weather!" : "好天氣！", x, y + 50, "oc-pop-coral"); sun.classList.remove("oc-sun-pulse"); void sun.offsetWidth; sun.classList.add("oc-sun-pulse"); return; }
      let best = null, bd = 60; for (const b of bottles) { const d = y > H - 140 ? Math.abs(b.x - x) : Math.hypot(b.x - x, H - 62 - y); if (d < bd) { bd = d; best = b; } }
      if (best) { collect(best, false); return; }
      if (y > H - 100) { dolphin(x); return; }
      gust(x);
    }
    const onMove = e => { ptr.x = e.clientX; ptr.y = e.clientY; ptrAt = clock; };
    const onResize = () => { W = innerWidth; H = innerHeight; };
    const onVis = () => { if (!document.hidden && !stopped && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    document.addEventListener("click", onClick); addEventListener("pointermove", onMove, { passive: true }); addEventListener("resize", onResize); document.addEventListener("visibilitychange", onVis);
    setHud();

    // ---------- frame ----------
    function frame(now) {
      raf = 0; if (stopped) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), target = clamp(scrollY / max, 0, 1);
      p += (target - p) * Math.min(1, dt * 5); progress = p;
      layer.style.setProperty("--noon", p.toFixed(3));
      sunP += (p - sunP) * Math.min(1, dt * 3);
      sun.style.transform = `translate3d(${(W * (0.1 + 0.62 * sunP)).toFixed(1)}px,${(H * (0.44 - 0.34 * sunP)).toFixed(1)}px,0)`;
      const drift = reduce ? 0 : clock * (6 + wind * 70);
      cl1.style.backgroundPositionX = (-scrollY * 0.12 - drift * 0.8).toFixed(1) + "px"; cl2.style.backgroundPositionX = (-scrollY * 0.2 - drift * 1.2 - 300).toFixed(1) + "px"; cl3.style.backgroundPositionX = (-scrollY * 0.3 - drift * 1.8 - 700).toFixed(1) + "px";
      isl.style.backgroundPositionX = (-scrollY * 0.45 - drift * 0.25).toFixed(1) + "px";
      wheel.style.transform = `rotate(${(p * 540 + (reduce ? 0 : clock * 6)).toFixed(0)}deg)`;
      q("nm").textContent = String(Math.round(p * 120));

      if (reduce) { // static scene: boat parked mid-screen, bottles stay put
        bot.x = W * 0.5; boat.style.transform = `translate3d(${bot.x}px,0,0)`;
        bottles.forEach((b, i) => { b.el.style.transform = `translate3d(${b.x.toFixed(0)}px,${(-(i % 2) * 4)}px,0)`; });
        raf = document.hidden ? 0 : requestAnimationFrame(frame); return;
      }

      // boat: follows the pointer, sails to a gust, or drifts idly
      gustT = Math.max(0, gustT - dt); wind = Math.max(0, wind - dt * 0.3);
      let tx; const following = clock - ptrAt < 3.5;
      if (gustT > 0 && gustX != null) tx = gustX; else if (following) tx = ptr.x; else tx = W * (0.5 + 0.28 * Math.sin(clock * 0.09));
      const maxV = 200 + wind * 360, want = clamp((tx - bot.x) * (1.4 + wind * 2), -maxV, maxV);
      bot.vx += (want - bot.vx) * Math.min(1, dt * 3); bot.x = clamp(bot.x + bot.vx * dt, 40, W - 40);
      if (Math.abs(bot.vx) > 12) face += ((bot.vx > 0 ? 1 : -1) - face) * Math.min(1, dt * 4);
      const slope = (waveY(bot.x + 8, clock) - waveY(bot.x - 8, clock)) * 0.9;
      boat.style.transform = `translate3d(${bot.x.toFixed(1)}px,${(waveY(bot.x, clock) * 1.2).toFixed(1)}px,0) rotate(${(slope + bot.vx / 90).toFixed(2)}deg)`;
      boatIn.style.transform = `scaleX(${Math.abs(face) < 0.12 ? 0.12 : face.toFixed(2)})`;
      boat.style.setProperty("--wake", clamp(Math.abs(bot.vx) / 220, 0, 1).toFixed(2));
      boat.classList.toggle("oc-gusty", wind > 0.15);
      needle.style.transform = `rotate(${(face * 70 + Math.sin(clock * 2.2) * 7).toFixed(0)}deg)`;

      for (let i = bottles.length - 1; i >= 0; i--) {
        const b = bottles[i]; b.x += b.vx * dt; b.ph += dt;
        if (b.x < -60 || b.x > W + 60) { b.el.remove(); bottles.splice(i, 1); later(() => { if (bottles.length < wantBottles()) spawnBottle(); }, 1200); continue; }
        b.el.style.transform = `translate3d(${b.x.toFixed(1)}px,${(waveY(b.x, clock) * 1.3 - 2).toFixed(1)}px,0) rotate(${(Math.sin(b.ph * 1.6) * 9).toFixed(1)}deg)`;
        if (Math.abs(b.x - bot.x) < 52) { collect(b, true); break; }
      }
      nextGull -= dt; if (nextGull <= 0) { nextGull = 9 + Math.random() * 8; spawnGull(); }
      raf = document.hidden ? 0 : requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return {
      stop() {
        stopped = true; cancelAnimationFrame(raf); raf = 0; if (noteTimer) clearTimeout(noteTimer);
        document.removeEventListener("click", onClick); removeEventListener("pointermove", onMove); removeEventListener("resize", onResize); document.removeEventListener("visibilitychange", onVis);
        layer.remove(); ui.remove(); root.classList.remove("oc-on");
      },
    };
  }

  function tick() {
    if (isOn() && !isAdmin()) { if (!ocean) ocean = build(); }
    else if (ocean) { ocean.stop(); ocean = null; }
  }
  // Start after hydration so React never sees these extra nodes, then watch the route (admin is excluded).
  function boot() { tick(); setInterval(tick, 400); }
  if (document.readyState === "complete") setTimeout(boot, 600);
  else addEventListener("load", () => setTimeout(boot, 600));
})();
