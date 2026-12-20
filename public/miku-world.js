/* "Miku" site theme: a cute colour explosion in a virtual-idol teal-and-pink palette (an original fan homage: no character
 * artwork, logos or audio), and a small game that lives on top of the page.
 * Click (or tap) any empty spot and it bursts into confetti: notes, stars, hearts and little leeks in candy colours.
 * Your pointer leaves a sparkle trail. Music notes float up from the bottom of the screen: catch them by touching them;
 * catch 39 ("mi-ku") and the whole sky goes into a rainbow "39 fever" with fireworks. All drawn on one canvas.
 * Decorative layers are aria-hidden and pointer-events: none, and clicks are hit-tested so real links and buttons always
 * work. Admin is excluded. The note count is kept in localStorage only. */
(() => {
  "use strict";
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isOn = () => root.dataset.siteTheme === "miku";
  const isAdmin = () => location.pathname === "/admin" || location.pathname.startsWith("/admin/");
  const en = () => /[?&]lang=en/.test(location.search) || root.lang === "en";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mk = (cls, parent, tag) => { const e = document.createElement(tag || "div"); e.className = cls; if (parent) parent.appendChild(e); return e; };
  const INTERACTIVE = "a, button, input, textarea, select, label, summary, [role='button'], [role='tab'], [contenteditable], .music-player";
  const GOAL = 39, KEY = "mk-notes";
  const COLORS = ["#39c5bb", "#ff5fae", "#ffd84d", "#a98bff", "#7fd4ff", "#ff8a5c", "#7ff0a0"];
  const SHAPES = ["note", "note2", "star", "heart", "leek", "dot"];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  let world = null;

  function build() {
    const t = (zh, enText) => (en() ? enText : zh);
    const layer = mk("mk", document.body); layer.setAttribute("aria-hidden", "true");
    mk("mk-sky", layer); mk("mk-blob mk-b1", layer); mk("mk-blob mk-b2", layer); mk("mk-blob mk-b3", layer); mk("mk-dots", layer);
    const cv = mk("mk-fx", layer, "canvas"); const ctx = cv.getContext("2d");
    const ui = mk("mk-ui", document.body); ui.setAttribute("aria-hidden", "true");
    const count = mk("mk-count", ui); const toast = mk("mk-toast", ui);

    let caught = Number(store("get")) || 0;
    const paint = () => { count.innerHTML = `♪ <b>${Math.min(caught, GOAL)}</b> / ${GOAL}`; };
    paint();
    let toastTimer = 0;
    const say = msg => { toast.textContent = msg; toast.classList.add("mk-toast-on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("mk-toast-on"), 2600); };

    let W = 0, H = 0, dpr = 1;
    const size = () => { W = innerWidth; H = innerHeight; dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size();

    // ---------- particles: confetti bursts, sparkles, floating notes ----------
    const bits = [], notes = [];
    const MAX_BITS = W < 700 ? 260 : 520;
    function burst(x, y, n, power) {
      for (let i = 0; i < n && bits.length < MAX_BITS; i++) {
        const a = Math.random() * 6.2832, s = (120 + Math.random() * 380) * (power || 1);
        bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 160, r: 6 + Math.random() * 9, rot: Math.random() * 6.3, vr: (Math.random() - .5) * 10, c: pick(COLORS), s: pick(SHAPES), life: 1.4 + Math.random() * 1.2, g: 520 });
      }
    }
    function sparkle(x, y) { if (bits.length < MAX_BITS) bits.push({ x, y, vx: (Math.random() - .5) * 40, vy: (Math.random() - .5) * 40 - 20, r: 3 + Math.random() * 4, rot: 0, vr: 3, c: pick(COLORS), s: "star", life: .6, g: 0 }); }
    function spawnNote() { notes.push({ x: 30 + Math.random() * (W - 60), y: H + 30, vy: 40 + Math.random() * 50, ph: Math.random() * 6.3, c: pick(COLORS), r: W < 700 ? 18 : 16, s: Math.random() < .5 ? "note" : "note2" }); }

    function shape(p, alpha) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = alpha;
      ctx.fillStyle = p.c; ctx.strokeStyle = "#10343a"; ctx.lineWidth = 2;
      const r = p.r;
      ctx.beginPath();
      if (p.s === "note" || p.s === "note2") {
        ctx.ellipse(-r * .3, r * .45, r * .42, r * .32, -.4, 0, 6.2832); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(r * .08, r * .4); ctx.lineTo(r * .08, -r * .75); ctx.stroke();
        if (p.s === "note2") { ctx.beginPath(); ctx.moveTo(r * .08, -r * .75); ctx.quadraticCurveTo(r * .7, -r * .55, r * .55, -r * .05); ctx.stroke(); }
        else { ctx.fillRect(r * .08, -r * .75, r * .45, r * .25); ctx.strokeRect(r * .08, -r * .75, r * .45, r * .25); }
      } else if (p.s === "star") {
        for (let i = 0; i < 10; i++) { const a = i * .6283 - 1.5708, rr = i % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill(); if (r > 5) ctx.stroke();
      } else if (p.s === "heart") {
        ctx.moveTo(0, r * .7); ctx.bezierCurveTo(-r * 1.2, -r * .1, -r * .5, -r, 0, -r * .35); ctx.bezierCurveTo(r * .5, -r, r * 1.2, -r * .1, 0, r * .7);
        ctx.fill(); ctx.stroke();
      } else if (p.s === "leek") {
        ctx.fillStyle = "#f4fff2"; ctx.fillRect(-r * .2, -r * .1, r * .4, r * 1.1); ctx.strokeRect(-r * .2, -r * .1, r * .4, r * 1.1);
        ctx.fillStyle = "#3fbf5f"; ctx.beginPath(); ctx.moveTo(-r * .2, -r * .1); ctx.lineTo(-r * .6, -r * 1.1); ctx.lineTo(0, -r * .4); ctx.lineTo(r * .5, -r * 1.2); ctx.lineTo(r * .2, -r * .1); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else { ctx.arc(0, 0, r * .55, 0, 6.2832); ctx.fill(); }
      ctx.restore();
    }

    // ---------- input ----------
    const ptr = { x: -999, y: -999 };
    let lastSpark = 0;
    function catchAt(x, y, radius) {
      let got = 0;
      for (let i = notes.length - 1; i >= 0; i--) { const n = notes[i]; if (Math.hypot(n.x - x, n.y - y) < radius) { notes.splice(i, 1); got++; burst(n.x, n.y, 10, .6); } }
      if (!got) return false;
      const before = caught; caught += got; store("set", caught); paint();
      if (before < GOAL && caught >= GOAL) fever();
      else if (caught % 10 === 0) say(t(`已經接到 ${caught} 個音符！`, `${caught} notes caught!`));
      return true;
    }
    function fever() {
      say(t("39 FEVER！謝謝你接住了 39 個音符 ♪", "39 FEVER! Thank you for catching 39 notes ♪"));
      layer.classList.add("mk-fever");
      let k = 0; const fw = setInterval(() => { burst(W * (.15 + Math.random() * .7), H * (.15 + Math.random() * .45), 40, 1.1); if (++k >= 10) clearInterval(fw); }, 450);
      setTimeout(() => layer.classList.remove("mk-fever"), 8000);
    }
    function onClick(e) {
      const target = e.target;
      if (!(target instanceof Element) || target.closest(INTERACTIVE)) return;
      const sel = window.getSelection && window.getSelection();
      if (sel && String(sel).length) return;
      if (catchAt(e.clientX, e.clientY, 40)) return;
      burst(e.clientX, e.clientY, W < 700 ? 22 : 34, 1);
      if (caught >= GOAL) { layer.classList.add("mk-fever"); setTimeout(() => layer.classList.remove("mk-fever"), 1800); }
    }
    const onMove = e => {
      ptr.x = e.clientX; ptr.y = e.clientY;
      if (e.pointerType === "mouse") catchAt(ptr.x, ptr.y, 26);
      const now = performance.now(); if (!reduce && now - lastSpark > 40) { lastSpark = now; sparkle(ptr.x, ptr.y); }
    };
    const onLeave = () => { ptr.x = ptr.y = -999; };
    document.addEventListener("click", onClick);
    addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    addEventListener("resize", size);

    // ---------- loop ----------
    let raf = 0, last = performance.now(), nextNote = 1, stopped = false;
    function frame(now) {
      if (stopped) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      nextNote -= dt;
      if (nextNote <= 0 && notes.length < 6) { nextNote = 1.4 + Math.random() * 1.8; spawnNote(); }
      for (let i = notes.length - 1; i >= 0; i--) {
        const n = notes[i]; n.ph += dt; n.y -= n.vy * dt; n.x += Math.sin(n.ph * 1.6) * 30 * dt;
        if (n.y < -40) { notes.splice(i, 1); continue; }
        const pulse = 1 + Math.sin(n.ph * 5) * .08;
        shape({ x: n.x, y: n.y, r: n.r * pulse, rot: Math.sin(n.ph * 2) * .25, c: n.c, s: n.s }, .95);
      }
      for (let i = bits.length - 1; i >= 0; i--) {
        const p = bits[i]; p.life -= dt;
        if (p.life <= 0 || p.y > H + 40) { bits.splice(i, 1); continue; }
        p.vx *= 1 - dt * 1.2; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        shape(p, clamp(p.life * 1.4, 0, 1));
      }
      raf = requestAnimationFrame(frame);
    }
    // Reduced motion: no floating notes, no trail; a click still pops a small, short-lived burst.
    if (!reduce) raf = requestAnimationFrame(frame);
    else {
      document.removeEventListener("click", onClick);
      document.addEventListener("click", onClickStill);
    }
    function onClickStill(e) {
      const target = e.target;
      if (!(target instanceof Element) || target.closest(INTERACTIVE) || !ctx) return;
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < 8; i++) shape({ x: e.clientX + Math.cos(i * .785) * 34, y: e.clientY + Math.sin(i * .785) * 34, r: 9, rot: 0, c: COLORS[i % COLORS.length], s: SHAPES[i % SHAPES.length] }, 1);
      setTimeout(() => ctx.clearRect(0, 0, W, H), 700);
    }

    return {
      stop() {
        stopped = true; cancelAnimationFrame(raf); clearTimeout(toastTimer);
        document.removeEventListener("click", onClick); document.removeEventListener("click", onClickStill);
        removeEventListener("pointermove", onMove); document.removeEventListener("pointerleave", onLeave); removeEventListener("resize", size);
        layer.remove(); ui.remove();
      },
    };
  }

  function store(op, v) {
    try { if (op === "set") localStorage.setItem(KEY, String(v)); else return localStorage.getItem(KEY); } catch (e) { /* ignore */ }
    return null;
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
