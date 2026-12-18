/* "Depth" (3D) site theme.
 * - Every public page gets a living 3D backdrop: parallax star layers, a neon grid floor and floating wireframe cubes
 *   that react to the pointer and to scrolling.
 * - On "/" (desktop width, motion allowed) the page turns into a fly-through: scrolling moves the camera down a tunnel
 *   of glass panels, one per section. A 2D/3D toggle switches back to the normal page at any time.
 * - A constant forward flight: a warp-speed starfield and neon gates stream toward you at all times (faster while you scroll,
 *   steered by the pointer), and the grid floor keeps rolling under you.
 * Plain CSS 3D transforms only (no WebGL, no libraries). Real DOM stays focusable; focusing a panel flies to it. */
(() => {
  "use strict";
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isOn = () => root.dataset.siteTheme === "depth";
  const isAdmin = () => location.pathname === "/admin" || location.pathname.startsWith("/admin/");
  const flat = () => { try { return localStorage.getItem("d3-flat") === "1"; } catch (e) { return false; } };
  const setFlat = on => { try { on ? localStorage.setItem("d3-flat", "1") : localStorage.removeItem("d3-flat"); } catch (e) { /* ignore */ } };
  const mk = (cls, parent, tag) => { const e = document.createElement(tag || "div"); e.className = cls; if (parent) parent.appendChild(e); return e; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let bg = null, fly = null, toggle = null, raf = 0, last = 0, warp = null, cruise = 0, lastY = 0, boost = 0, still = false;

  // ---------- 3D backdrop (all public pages) ----------
  function makeBg() {
    const el = mk("d3-bg", document.body);
    el.setAttribute("aria-hidden", "true");
    ["d3-s1", "d3-s2", "d3-s3"].forEach(c => mk("d3-stars " + c, el));
    mk("d3-glow", el);
    mk("d3-floor", el);
    if (!reduce) warp = makeWarp(el);
    const shapes = mk("d3-shapes", el);
    const specs = [[8, 22, 90, 0], [86, 16, 70, 4], [14, 68, 60, 9], [78, 64, 110, 2], [48, 12, 46, 7], [58, 78, 52, 12], [30, 38, 36, 5]];
    specs.forEach(([x, y, s, d], i) => {
      const wrap = mk("d3-float", shapes); wrap.style.left = x + "%"; wrap.style.top = y + "%"; wrap.style.setProperty("--d", d + "s"); wrap.style.setProperty("--depth", (i % 3) + 1);
      if (i === 6) { const r = mk("d3-ring", wrap); r.style.setProperty("--s", s + "px"); return; }
      const cube = mk("d3-cube", wrap); cube.style.setProperty("--s", s + "px"); cube.style.animationDelay = "-" + d + "s";
      for (let f = 0; f < 6; f++) mk("d3-face d3-f" + f, cube);
    });
    return el;
  }

  // ---------- constant forward flight: warp stars + neon gates on one canvas ----------
  function makeWarp(parent) {
    const cv = mk("d3-warp", parent, "canvas"); cv.setAttribute("aria-hidden", "true");
    const ctx = cv.getContext("2d");
    if (!ctx) return null;
    let W = 0, H = 0, dpr = 1;
    const size = () => { W = innerWidth; H = innerHeight; dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener("resize", size);
    const N = innerWidth < 700 ? 140 : 280;
    const COLORS = ["255,255,255", "190,205,255", "127,233,255", "200,170,255", "255,155,232"];
    const stars = Array.from({ length: N }, (_, i) => ({ x: (Math.random() * 2 - 1) * 1.6, y: (Math.random() * 2 - 1) * 1.6, z: Math.random(), c: COLORS[i % COLORS.length] }));
    const GATES = 9;
    const gates = Array.from({ length: GATES }, (_, i) => ({ z: (i + 1) / GATES, hue: i % 2 }));
    let t = 0;
    return {
      draw(dt, speed) {
        t += dt;
        ctx.clearRect(0, 0, W, H);
        const cx = W / 2 + pointer.sx * W * 0.09, cy = H * 0.46 + pointer.sy * H * 0.07, F = Math.max(W, H) * 0.42;
        ctx.lineCap = "round";
        for (const s of stars) {
          const z0 = s.z; s.z -= speed * dt * 0.9;
          if (s.z <= 0.03) { s.x = (Math.random() * 2 - 1) * 1.6; s.y = (Math.random() * 2 - 1) * 1.6; s.z = 1; continue; }
          const k = 1 - Math.min(1, speed * 0.03 + 0.04);
          const x1 = cx + s.x / s.z * F * 0.5, y1 = cy + s.y / s.z * F * 0.5;
          const zt = Math.min(1, s.z + (z0 - s.z) * 2.2 + 0.02 + speed * 0.03);
          const x0 = cx + s.x / zt * F * 0.5, y0 = cy + s.y / zt * F * 0.5;
          if (x1 < -40 || x1 > W + 40 || y1 < -40 || y1 > H + 40) { s.z = 0; continue; }
          const a = Math.min(1, (1 - s.z) * 1.6) * (0.5 + 0.5 * k);
          ctx.strokeStyle = "rgba(" + s.c + "," + a.toFixed(3) + ")"; ctx.lineWidth = 0.6 + (1 - s.z) * 1.9;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        }
        for (const g of gates) {
          g.z -= speed * dt * 0.42;
          if (g.z <= 0.06) g.z += 1;
          const sc = F / g.z * 0.62, sway = Math.sin(t * 0.35 + g.z * 5) * 0.06 * W * (1 - g.z);
          const gx = cx + sway, gy = cy + Math.cos(t * 0.27 + g.z * 4) * 0.04 * H * (1 - g.z);
          const hw = sc * 0.9, hh = sc * 0.56;
          const a = Math.min(1, (1 - g.z) * 1.4) * Math.min(1, (g.z - 0.06) * 12);
          if (a <= 0.01 || hw > W * 2.2) continue;
          const col = g.hue ? "34,211,238" : "124,92,255";
          ctx.strokeStyle = "rgba(" + col + "," + (a * 0.7).toFixed(3) + ")"; ctx.lineWidth = 1 + (1 - g.z) * 2.2;
          ctx.shadowColor = "rgba(" + col + ",0.8)"; ctx.shadowBlur = 14;
          ctx.strokeRect(gx - hw, gy - hh, hw * 2, hh * 2);
          ctx.shadowBlur = 0;
        }
      },
      stop() { removeEventListener("resize", size); },
    };
  }

  // ---------- fly-through home ----------
  function startFly(main, secs) {
    const STEP = () => innerHeight * 0.9;
    root.classList.add("d3-on");
    const spacer = mk("d3-spacer", document.body);
    const size = () => { spacer.style.height = (secs.length - 1) * STEP() + innerHeight + "px"; };
    size();
    const labels = secs.map(s => {
      const k = s.querySelector(".section-kicker");
      return k ? k.textContent.replace(/\s+/g, " ").replace(/^\d+\s*/, "").trim() : (s.id === "top" ? "Home" : s.id);
    });
    const dots = mk("d3-dots", document.body);
    dots.setAttribute("aria-label", "Sections");
    const dotEls = secs.map((s, i) => {
      const b = mk("d3-dot", dots, "button"); b.type = "button"; b.setAttribute("aria-label", labels[i]); b.title = labels[i];
      b.addEventListener("click", () => scrollToIndex(i));
      return b;
    });
    let p = scrollY / STEP(), stopped = false;
    const idFor = new Map(secs.map((s, i) => [s.id, i]));
    function scrollToIndex(i) { scrollTo({ top: clamp(i, 0, secs.length - 1) * STEP(), behavior: "smooth" }); }

    const onClick = e => {
      const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      let u; try { u = new URL(a.getAttribute("href"), location.href); } catch (err) { return; }
      if (u.origin !== location.origin || u.pathname !== "/" || !u.hash) return;
      const i = idFor.get(u.hash.slice(1));
      if (i !== undefined) { e.preventDefault(); scrollToIndex(i); }
    };
    const onFocusIn = e => {
      const i = secs.findIndex(s => s.contains(e.target));
      if (i >= 0 && Math.abs(i - p) > 0.45) scrollToIndex(i);
    };
    const onResize = () => size();
    document.addEventListener("click", onClick); document.addEventListener("focusin", onFocusIn); addEventListener("resize", onResize);
    if (location.hash && idFor.has(location.hash.slice(1))) setTimeout(() => scrollTo({ top: idFor.get(location.hash.slice(1)) * STEP() }), 60);

    function frame(dt) {
      const target = scrollY / STEP();
      p += (target - p) * Math.min(1, dt * 7);
      const w = innerWidth;
      secs.forEach((s, i) => {
        const t = i - p, side = i % 2 ? 1 : -1;
        const z = t >= 0 ? -t * 1250 : -t * 1500;
        const x = side * t * w * (t >= 0 ? 0.13 : 0.3);
        const y = t >= 0 ? t * 14 : t * 44;
        const ry = -side * t * 13 + pointer.sx * 3;
        const rx = -pointer.sy * 2.2 + (t < 0 ? t * 5 : 0);
        const o = t >= 0 ? Math.pow(Math.max(0, 1 - t * 0.75), 2) : Math.max(0, 1 + t / 0.85);
        s.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        s.style.opacity = o.toFixed(3);
        s.style.pointerEvents = Math.abs(t) < 0.45 ? "auto" : "none";
        s.style.zIndex = String(100 - Math.round(t * 10));
        if (dotEls[i]) dotEls[i].classList.toggle("d3-dot-on", Math.abs(t) < 0.5);
      });
      return p;
    }
    return {
      frame,
      stop() {
        stopped = true; void stopped;
        document.removeEventListener("click", onClick); document.removeEventListener("focusin", onFocusIn); removeEventListener("resize", onResize);
        secs.forEach(s => { s.style.transform = s.style.opacity = s.style.pointerEvents = s.style.zIndex = ""; });
        spacer.remove(); dots.remove(); root.classList.remove("d3-on");
      },
    };
  }

  function syncToggle() {
    const show = isOn() && !reduce && location.pathname === "/" && innerWidth >= 900;
    if (!show) { if (toggle) { toggle.remove(); toggle = null; } return; }
    if (!toggle) {
      toggle = mk("d3-toggle", document.body, "button"); toggle.type = "button";
      toggle.addEventListener("click", () => { setFlat(!flat()); tick(); });
    }
    toggle.textContent = flat() ? "◈ 3D" : "▣ 2D";
    toggle.setAttribute("aria-label", flat() ? "Switch to the 3D fly-through" : "Switch to the normal 2D page");
  }

  function homeSections() {
    const main = document.querySelector("main.home-shell");
    if (!main) return null;
    const secs = [...main.children].filter(n => (n.tagName === "SECTION" || n.tagName === "FOOTER") && n.id);
    return secs.length >= 3 ? { main, secs } : null;
  }

  function tick() {
    if (!isOn()) { teardown(); return; }
    if (!bg && !isAdmin()) bg = makeBg();
    if (bg && isAdmin()) { if (warp) { warp.stop(); warp = null; } bg.remove(); bg = null; }
    // 2D mode is also the "stop the motion" switch: the forward flight pauses and its canvas is hidden.
    still = flat();
    if (bg) bg.classList.toggle("d3-still", still);
    const home = location.pathname === "/" && !reduce && !flat() && innerWidth >= 900 ? homeSections() : null;
    if (home && !fly) fly = startFly(home.main, home.secs);
    else if (!home && fly) { fly.stop(); fly = null; }
    syncToggle();
    if (!raf && (bg || fly) && !reduce) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }

  function loop(now) {
    raf = 0;
    if (!isOn() || (!bg && !fly)) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 5); pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 5);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    let p = scrollY / maxScroll * 4;
    if (fly) p = fly.frame(dt) * 0.9;
    const vy = Math.abs(scrollY - lastY) / Math.max(dt, 0.001); lastY = scrollY;
    boost += (Math.min(5, vy / 900) - boost) * Math.min(1, dt * 3);
    const speed = 0.6 + boost;
    if (!still) { cruise += dt * speed * 1.4; if (warp) warp.draw(dt, speed); }
    if (bg) { bg.style.setProperty("--cp", cruise.toFixed(3)); bg.style.setProperty("--mx", pointer.sx.toFixed(3)); bg.style.setProperty("--my", pointer.sy.toFixed(3)); bg.style.setProperty("--p", p.toFixed(3)); }
    raf = requestAnimationFrame(loop);
  }

  function teardown() {
    if (fly) { fly.stop(); fly = null; }
    if (warp) { warp.stop(); warp = null; }
    if (bg) { bg.remove(); bg = null; }
    if (toggle) { toggle.remove(); toggle = null; }
    root.classList.remove("d3-on");
  }

  addEventListener("pointermove", e => { pointer.x = (e.clientX / innerWidth - 0.5) * 2; pointer.y = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
  // Wait until after hydration; then watch the route (client-side navigation changes the URL without a reload).
  function boot() { tick(); setInterval(tick, 300); }
  if (document.readyState === "complete") setTimeout(boot, 600);
  else addEventListener("load", () => setTimeout(boot, 600));
})();
