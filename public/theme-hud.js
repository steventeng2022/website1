/* Shared helper for the animated site themes: their game panels (score boards, jars, trays, the Christmas tree, ...) are
 * fixed to the screen, so while you scroll they can end up on top of a real link, button or tab. When that happens the
 * panel fades and lets clicks fall through to the page; it comes back as soon as nothing interactive is underneath.
 * Plain script, no libraries; does nothing on the Classic theme or under /admin. */
(() => {
  "use strict";
  const root = document.documentElement;
  const PANELS = "[class$='-ui'] > *, .rs-tray, .rs-env, .mo-fab";
  const TARGETS = "main a[href], main button, main [role='tab'], main input, main select, main textarea, main summary, footer a[href]";
  const active = () => root.dataset.siteTheme && root.dataset.siteTheme !== "classic" && !/^\/admin(\/|$)/.test(location.pathname);
  const hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  let queued = false;
  const takesClicks = (el, cs) => cs.pointerEvents !== "none" || [...el.querySelectorAll("*")].some(c => getComputedStyle(c).pointerEvents !== "none");

  function check() {
    queued = false;
    const panels = active() ? [...document.querySelectorAll(PANELS)] : [];
    document.querySelectorAll(".hud-dodge").forEach(el => { if (!panels.includes(el)) el.classList.remove("hud-dodge"); });
    if (!panels.length) return;
    const H = innerHeight;
    const targets = [];
    for (const t of document.querySelectorAll(TARGETS)) {
      const r = t.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < H) targets.push(r);
    }
    for (const p of panels) {
      const cs = getComputedStyle(p);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      // A panel that never takes clicks (pointer-events: none on it and its children) cannot block anything.
      if (!p.classList.contains("hud-dodge") && !takesClicks(p, cs)) continue;
      const r = p.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      p.classList.toggle("hud-dodge", targets.some(t => hit(r, t)));
    }
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  setInterval(check, 500);
})();
