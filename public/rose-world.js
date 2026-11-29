/* "Rose" site theme: a scrapbook and love-letter desk, and a small decorating toy that lives on top of the page.
 * A sticker sheet in the corner holds pressed flowers, hearts, stamps, wax seals, bows and a butterfly. Drag one onto the page
 * (touch works too): it sticks with a slight random tilt, scrolls with the page, and is remembered in localStorage (40 at most).
 * Drag a placed sticker to move it, onto the sheet to put it back, double-click or long-press to peel it off. Tap a sticker on the
 * sheet (or press Enter on it) to drop one in view. Click empty paper to press a wax seal with a little puff of petals.
 * The floating envelope opens a stationery card: write a note, seal it, and the envelope flies away. The note is never sent
 * anywhere. A few rose petals drift down (not with reduced motion).
 * All art is original SVG/CSS drawn in code; no audio, no libraries. Decorative layers are aria-hidden and pointer-events: none,
 * and clicks are hit-tested so real links and buttons always work. Admin is excluded. */
(() => {
  "use strict";
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isOn = () => root.dataset.siteTheme === "rose";
  const isAdmin = () => location.pathname === "/admin" || location.pathname.startsWith("/admin/");
  const en = () => /[?&]lang=en/.test(location.search);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mk = (cls, parent, tag) => { const e = document.createElement(tag || "div"); e.className = cls; if (parent) parent.appendChild(e); return e; };
  const uri = svg => `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, "%27")}")`;
  const svgWrap = (body, vb) => `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${vb || "0 0 64 64"}'>${body}</svg>`;
  const MAX = 40, KEY = "rose-state", LETTER_MAX = 240;
  let rose = null;

  // ---------- original art, generated in code ----------
  function daisy() {
    let p = "";
    for (let i = 0; i < 8; i++) p += `<ellipse cx='32' cy='15' rx='6' ry='13' fill='#fffaf0' stroke='#e6c9bd' stroke-width='1' transform='rotate(${i * 45} 32 32)'/>`;
    return p + "<circle cx='32' cy='32' r='8.5' fill='#dba233'/><circle cx='29.5' cy='29.5' r='2.6' fill='#f3d27a'/><circle cx='35' cy='34' r='1.5' fill='#b8801f'/>";
  }
  function stamp() {
    let holes = "";
    for (let i = 8; i < 64; i += 8) holes += `<circle cx='${i}' cy='0' r='3' fill='#000'/><circle cx='${i}' cy='64' r='3' fill='#000'/><circle cx='0' cy='${i}' r='3' fill='#000'/><circle cx='64' cy='${i}' r='3' fill='#000'/>`;
    return `<defs><mask id='m'><rect width='64' height='64' fill='#fff'/>${holes}</mask></defs><g mask='url(#m)'><rect width='64' height='64' fill='#fffdf6'/><rect x='7' y='7' width='50' height='50' fill='#f8e1e5' stroke='#b02a55' stroke-width='1.2'/>` +
      "<path d='M32 46 C20 38 17 29 23 25 C27 22 31 25 32 28 C33 25 37 22 41 25 C47 29 44 38 32 46Z' fill='#c23a66'/><path d='M11 52 q3.5 -4 7 0 t7 0 t7 0 t7 0 t7 0' stroke='#8e1d43' stroke-width='1.2' fill='none' opacity='.55'/><circle cx='47' cy='15' r='4.2' fill='none' stroke='#8e1d43' stroke-width='1' opacity='.55'/></g>";
  }
  const ART_SVG = {
    rose: "<path d='M10 54 C18 44 26 46 32 52 C26 58 16 60 10 54Z' fill='#7f9b7b'/><path d='M54 54 C46 44 38 46 32 52 C38 58 48 60 54 54Z' fill='#6c8a6a'/><circle cx='32' cy='28' r='22' fill='#d24f78'/><path d='M32 7 C47 9 55 24 47 38 C40 50 22 50 15 38 C8 25 17 9 32 7Z' fill='#b02a55'/><path d='M32 16 C44 17 48 30 41 38 C35 44 25 42 22 34 C19 25 24 16 32 16Z' fill='#d24f78'/><path d='M32 23 C40 23 42 32 36 35 C31 38 25 34 26 29 C27 25 29 23 32 23Z' fill='#8e1d43'/><path d='M30 28 C33 26 36 29 34 32' stroke='#e98aa6' stroke-width='1.6' fill='none' stroke-linecap='round'/>",
    daisy: daisy(),
    sprig: "<path d='M32 60 C30 40 34 24 40 8' stroke='#5f7f5c' stroke-width='3' fill='none' stroke-linecap='round'/><path d='M31 48 C19 47 14 39 15 32 C26 32 31 40 31 48Z' fill='#8da18a'/><path d='M33 40 C44 38 50 30 49 23 C38 24 33 31 33 40Z' fill='#7f9b7b'/><path d='M34 28 C25 26 21 19 22 13 C31 14 35 20 34 28Z' fill='#8da18a'/><circle cx='40' cy='8' r='5' fill='#d24f78'/><circle cx='47' cy='15' r='3.2' fill='#e98aa6'/><circle cx='39' cy='8' r='1.6' fill='#f7c4d3'/>",
    heart: "<path d='M32 57 C8 40 4 23 15 14 C23 8 30 14 32 21 C34 14 41 8 49 14 C60 23 56 40 32 57Z' fill='#d24f78'/><path d='M32 57 C8 40 4 23 15 14 C20 10 25 11 28 14 C20 14 12 22 16 33 C20 42 28 50 32 57Z' fill='#e98aa6' opacity='.6'/><path d='M17 22 C18 18 21 16 24 16' stroke='#fff' stroke-width='2.4' fill='none' stroke-linecap='round' opacity='.8'/>",
    stamp: stamp(),
    seal: "<path d='M32 4 C40 3 44 8 50 10 C57 13 58 21 60 28 C62 36 58 42 55 48 C51 56 43 58 36 60 C28 62 21 59 15 55 C8 50 5 43 4 35 C3 27 6 20 10 14 C15 8 24 5 32 4Z' fill='#a62a54'/><circle cx='32' cy='32' r='20' fill='none' stroke='#c24b72' stroke-width='2.4'/><circle cx='32' cy='32' r='20' fill='none' stroke='#7a1738' stroke-width='1' stroke-dasharray='2 4'/><path d='M32 43 C23 37 21 30 26 27 C29 25 31.5 27 32 29 C32.5 27 35 25 38 27 C43 30 41 37 32 43Z' fill='#7a1738'/><path d='M14 16 C18 10 24 8 28 8' stroke='#e98aa6' stroke-width='2.4' fill='none' stroke-linecap='round' opacity='.6'/>",
    bow: "<path d='M30 36 L19 61 L28 55 L33 62 L34 38Z' fill='#b02a55'/><path d='M34 36 L45 61 L36 55 L31 62 L30 38Z' fill='#a02653'/><path d='M32 32 C20 14 5 14 4 27 C3 40 19 43 32 32Z' fill='#d24f78'/><path d='M32 32 C44 14 59 14 60 27 C61 40 45 43 32 32Z' fill='#d24f78'/><path d='M10 24 C14 18 21 19 26 26' stroke='#ee93ad' stroke-width='2' fill='none' stroke-linecap='round'/><path d='M54 24 C50 18 43 19 38 26' stroke='#ee93ad' stroke-width='2' fill='none' stroke-linecap='round'/><rect x='26' y='25' width='12' height='14' rx='4' fill='#8e1d43'/>",
    butterfly: "<g id='w'><path d='M32 30 C24 6 5 7 8 26 C9 38 22 40 32 32Z' fill='#e98aa6'/><path d='M32 35 C21 37 11 42 15 54 C20 60 30 52 32 41Z' fill='#f1c98a'/><circle cx='17' cy='21' r='3.4' fill='#fff7f0'/><circle cx='21' cy='49' r='2.4' fill='#fff7f0'/></g><g transform='translate(64 0) scale(-1 1)'><path d='M32 30 C24 6 5 7 8 26 C9 38 22 40 32 32Z' fill='#e98aa6'/><path d='M32 35 C21 37 11 42 15 54 C20 60 30 52 32 41Z' fill='#f1c98a'/><circle cx='17' cy='21' r='3.4' fill='#fff7f0'/><circle cx='21' cy='49' r='2.4' fill='#fff7f0'/></g><ellipse cx='32' cy='36' rx='2.6' ry='13' fill='#3a1626'/><path d='M31 24 C28 16 25 13 22 12 M33 24 C36 16 39 13 42 12' stroke='#3a1626' stroke-width='1.4' fill='none' stroke-linecap='round'/>",
  };
  const TYPES = Object.keys(ART_SVG);
  const ART = {}; TYPES.forEach(t => { ART[t] = uri(svgWrap(ART_SVG[t])); });
  const NAMES = {
    rose: ["玫瑰", "Rose"], daisy: ["雛菊", "Daisy"], sprig: ["花枝", "Sprig"], heart: ["愛心", "Heart"],
    stamp: ["郵票", "Stamp"], seal: ["蠟封", "Wax seal"], bow: ["蝴蝶結", "Bow"], butterfly: ["蝴蝶", "Butterfly"],
  };
  const ENVELOPE = svgWrap("<rect x='3' y='8' width='64' height='41' rx='3' fill='#fff8ee' stroke='#c98aa0' stroke-width='1.5'/><path d='M3 48 L27 28 M67 48 L43 28' stroke='#e3c3cc' stroke-width='1.3'/><path d='M3 11 L35 33 L67 11 L67 9 Q67 8 66 8 L4 8 Q3 8 3 9Z' fill='#fdeff0' stroke='#c98aa0' stroke-width='1.5' stroke-linejoin='round'/><circle cx='35' cy='32' r='7.5' fill='#a62a54'/><path d='M35 37 C30 34 29 31 31.5 29.5 C33 28.8 34.5 29.6 35 30.6 C35.5 29.6 37 28.8 38.5 29.5 C41 31 40 34 35 37Z' fill='#ffd9e3'/><rect x='50' y='13' width='11' height='9' fill='#f8e1e5' stroke='#b02a55' stroke-width='.8'/>", "0 0 70 52");

  function build() {
    const lang = en();
    const path = location.pathname;
    const T = (zh, e) => lang ? e : zh;

    // ---------- saved state ----------
    const save = { st: [], seals: 0, letters: 0, draft: "", fold: null };
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (raw && typeof raw === "object") {
        if (Array.isArray(raw.st)) save.st = raw.st.filter(r => r && TYPES.includes(r.t) && isFinite(r.x) && isFinite(r.y) && isFinite(r.r) && typeof r.p === "string").slice(-MAX).map(r => ({ t: r.t, x: clamp(+r.x, 0, 1), y: Math.max(0, +r.y), r: clamp(+r.r, -40, 40), s: clamp(+r.s || 1, .7, 1.4), p: r.p.slice(0, 200) }));
        save.seals = Math.max(0, Math.min(9999, +raw.seals || 0)); save.letters = Math.max(0, Math.min(9999, +raw.letters || 0));
        save.draft = typeof raw.draft === "string" ? raw.draft.slice(0, LETTER_MAX) : ""; if (typeof raw.fold === "boolean") save.fold = raw.fold;
      }
    } catch (e) { /* storage may be blocked */ }
    const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };

    // ---------- layers ----------
    const sheet = mk("rs-sheet", document.body); sheet.setAttribute("aria-hidden", "true");
    const fx = mk("rs-fx", sheet);
    const petalLayer = mk("rs-petals", document.body); petalLayer.setAttribute("aria-hidden", "true");
    const els = new Map(); // record -> element
    const timers = new Set(); const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
    const docW = () => Math.max(300, root.clientWidth || innerWidth);
    const docH = () => Math.max(root.scrollHeight, document.body.scrollHeight, innerHeight);
    let stopped = false;

    // ---------- fx helpers ----------
    function pop(text, x, y) {
      const e = mk("rs-pop", fx); e.textContent = text; e.style.left = x + "px"; e.style.top = y + "px";
      if (e.animate && !reduce) e.animate([{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-44px)" }], { duration: 1500, easing: "ease-out" }).onfinish = () => e.remove(); else later(() => e.remove(), 1400);
    }
    function puff(x, y, n, colors) {
      if (reduce) return;
      for (let i = 0; i < (n || 7); i++) {
        const p = mk("rs-puff", fx); p.style.left = x - 5 + "px"; p.style.top = y - 5 + "px"; p.style.background = colors ? colors[i % colors.length] : "rgb(255 214 224 / .9)";
        const a = Math.random() * 6.283, d = 22 + Math.random() * 38;
        if (p.animate) p.animate([{ transform: "translate(0,0) scale(.6)", opacity: .95 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 10}px) scale(${1.4 + Math.random()})`, opacity: 0 }], { duration: 650 + Math.random() * 450, easing: "ease-out" }).onfinish = () => p.remove(); else p.remove();
      }
    }

    // ---------- the sticker sheet (tray) ----------
    const tray = mk("rs-tray", document.body); tray.setAttribute("role", "group"); tray.setAttribute("aria-label", T("貼紙簿", "Sticker sheet"));
    const folded0 = save.fold === null ? innerWidth < 700 : save.fold;
    tray.innerHTML = `<div class="rs-tray-head"><p class="rs-tray-title">${T("貼紙簿", "Sticker sheet")}</p><button class="rs-tray-toggle" type="button" aria-expanded="${!folded0}" aria-label="${T("收合或展開貼紙簿", "Fold or unfold the sticker sheet")}">${folded0 ? "+" : "–"}</button></div>` +
      `<div class="rs-grid">${TYPES.map(t => `<button class="rs-slot" type="button" data-t="${t}" aria-label="${T(NAMES[t][0] + "貼紙：拖到頁面上，或按 Enter 貼一張", NAMES[t][1] + " sticker: drag it onto the page, or press Enter to stick one")}"><i style='background-image:${ART[t]}'></i></button>`).join("")}</div>` +
      `<p class="rs-hint">${T("拖曳貼紙到頁面上，雙擊或長按可撕下 ♡", "Drag stickers onto the page. Double-click or long-press to peel ♡")}</p>` +
      `<div class="rs-hud"><span>${T("貼紙", "Stickers")} <b data-k="n">0</b>/${MAX}</span><span>${T("蠟封", "Seals")} <b data-k="seals">0</b></span><span>${T("信", "Letters")} <b data-k="letters">0</b></span><button class="rs-clear" type="button">${T("清空", "Clear")}</button></div>`;
    tray.classList.toggle("rs-folded", folded0);
    const q = k => tray.querySelector(`[data-k="${k}"]`);
    const toggle = tray.querySelector(".rs-tray-toggle"), clearBtn = tray.querySelector(".rs-clear");
    function setHud() { q("n").textContent = String(save.st.length); q("seals").textContent = String(save.seals); q("letters").textContent = String(save.letters); }
    toggle.addEventListener("click", () => {
      const f = !tray.classList.contains("rs-folded"); tray.classList.toggle("rs-folded", f); toggle.textContent = f ? "+" : "–"; toggle.setAttribute("aria-expanded", String(!f)); save.fold = f; persist();
    });
    let clearArmed = 0;
    clearBtn.addEventListener("click", () => {
      if (!clearArmed) { clearBtn.textContent = T("再按一次", "Sure?"); clearArmed = later(() => { clearArmed = 0; clearBtn.textContent = T("清空", "Clear"); }, 2800); return; }
      timers.delete(clearArmed); clearTimeout(clearArmed); clearArmed = 0; clearBtn.textContent = T("清空", "Clear");
      for (const rec of save.st.slice()) peel(rec, true);
      save.st = []; persist(); setHud();
    });

    // ---------- stickers on the page ----------
    function sticker(rec, animate) {
      const el = mk("rs-sticker", sheet); el.setAttribute("role", "img"); el.setAttribute("aria-label", T(NAMES[rec.t][0] + "貼紙（拖曳移動，雙擊撕下）", NAMES[rec.t][1] + " sticker (drag to move, double-click to peel)"));
      el.style.backgroundImage = ART[rec.t]; el.style.setProperty("--s", String(rec.s)); els.set(rec, el); at(rec);
      if (animate && !reduce) el.classList.add("rs-stick");
      return el;
    }
    function at(rec) { const el = els.get(rec); if (!el) return; el.style.left = (rec.x * 100).toFixed(3) + "%"; el.style.top = rec.y.toFixed(1) + "px"; el.style.setProperty("--r", rec.r + "deg"); }
    function peel(rec, quick) {
      const el = els.get(rec); els.delete(rec); if (!el) return;
      if (quick || reduce) { el.remove(); return; }
      const r = el.getBoundingClientRect(); puff(r.left + r.width / 2 + scrollX, r.top + r.height / 2 + scrollY, 4);
      el.style.pointerEvents = "none"; el.classList.add("rs-peel"); later(() => el.remove(), 480);
    }
    function removeRec(rec) { const i = save.st.indexOf(rec); if (i >= 0) save.st.splice(i, 1); peel(rec); persist(); setHud(); }
    function place(type, clientX, clientY) {
      const rec = { t: type, x: clamp((clientX + scrollX) / docW(), .01, .99), y: clamp(clientY + scrollY, 24, docH() - 24), r: Math.round((Math.random() * 28 - 14) * 10) / 10, s: Math.round((0.9 + Math.random() * 0.3) * 100) / 100, p: path };
      if (save.st.length >= MAX) { const old = save.st.shift(); peel(old); pop(T("最舊的一張飛走了", "the oldest sticker floated away"), rec.x * docW(), rec.y - 40); }
      save.st.push(rec); sticker(rec, true); persist(); setHud();
      puff(rec.x * docW(), rec.y, 6, ["rgb(255 214 224 / .9)", "rgb(236 213 150 / .9)", "rgb(200 220 195 / .9)"]);
      return rec;
    }
    save.st.filter(r => r.p === path).forEach(r => sticker(r, false));
    setHud();

    // ---------- dragging (stickers from the sheet, and stickers already on the page) ----------
    let drag = null, suppressUntil = 0, edgeTimer = 0, lastPtr = { x: 0, y: 0 };
    const overTray = (x, y) => { const r = tray.getBoundingClientRect(); return x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8; };
    function moveOld(cx, cy) { const rec = drag.rec; rec.x = clamp((cx + scrollX + drag.ox) / docW(), .005, .995); rec.y = clamp(cy + scrollY + drag.oy, 16, docH() - 16); at(rec); }
    function endDrag(commit) {
      if (!drag) return; const d = drag; drag = null;
      clearTimeout(d.lp); clearInterval(edgeTimer); edgeTimer = 0; tray.classList.remove("rs-drop");
      removeEventListener("pointermove", onMove); removeEventListener("pointerup", onUp); removeEventListener("pointercancel", onCancel);
      if (d.ghost) d.ghost.remove();
      if (d.mode === "old") {
        const el = els.get(d.rec); if (el) el.classList.remove("rs-held");
        if (!commit) { d.rec.x = d.x0; d.rec.y = d.y0; at(d.rec); return; }
        if (d.moved) { suppressUntil = Date.now() + 350; if (overTray(lastPtr.x, lastPtr.y)) removeRec(d.rec); else { persist(); if (el && !reduce) { el.classList.remove("rs-stick"); void el.offsetWidth; el.classList.add("rs-stick"); } } }
        else if (el && !reduce) { el.classList.remove("rs-stick"); void el.offsetWidth; el.classList.add("rs-stick"); }
      } else {
        suppressUntil = Date.now() + 350;
        if (!commit) return;
        d.slot.classList.remove("rs-refill"); void d.slot.offsetWidth; d.slot.classList.add("rs-refill"); // the sheet refills the slot
        if (d.moved) { if (!overTray(lastPtr.x, lastPtr.y)) place(d.type, lastPtr.x, lastPtr.y); }
        else place(d.type, innerWidth * (0.14 + Math.random() * 0.5), innerHeight * (0.2 + Math.random() * 0.5)); // a tap drops one into view
      }
    }
    function onMove(e) {
      if (!drag || e.pointerId !== drag.pid) return;
      lastPtr = { x: e.clientX, y: e.clientY };
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) {
        drag.moved = true; clearTimeout(drag.lp);
        if (drag.mode === "new") { drag.ghost = mk("rs-ghost", document.body); drag.ghost.style.backgroundImage = ART[drag.type]; }
        else { const el = els.get(drag.rec); if (el) { el.classList.remove("rs-stick"); el.classList.add("rs-held"); } }
        if (!edgeTimer) edgeTimer = setInterval(() => { // scroll the page while a sticker is held near the top or bottom edge
          if (!drag) return; const v = lastPtr.y < 70 ? -14 : lastPtr.y > innerHeight - 70 ? 14 : 0; if (!v) return;
          scrollBy(0, v); if (drag.mode === "old") moveOld(lastPtr.x, lastPtr.y);
        }, 16);
      }
      if (!drag.moved) return;
      if (drag.mode === "new") drag.ghost.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0) rotate(-8deg)`; else moveOld(e.clientX, e.clientY);
      tray.classList.toggle("rs-drop", overTray(e.clientX, e.clientY));
    }
    const onUp = e => { if (drag && e.pointerId === drag.pid) endDrag(true); };
    const onCancel = e => { if (drag && e.pointerId === drag.pid) endDrag(false); };
    function begin(e, d) {
      if (drag) endDrag(false);
      lastPtr = { x: e.clientX, y: e.clientY };
      drag = Object.assign({ pid: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false }, d);
      try { e.target.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
      addEventListener("pointermove", onMove); addEventListener("pointerup", onUp); addEventListener("pointercancel", onCancel);
    }
    function onDown(e) {
      if (e.button > 0 || e.isPrimary === false) return;
      const t = e.target instanceof Element ? e.target : null; if (!t) return;
      const slot = t.closest(".rs-slot");
      if (slot && tray.contains(slot)) { begin(e, { mode: "new", type: slot.dataset.t, slot }); return; }
      const st = t.closest(".rs-sticker");
      if (st && sheet.contains(st)) {
        let rec = null; for (const [r, el] of els) if (el === st) { rec = r; break; } if (!rec) return;
        const lp = setTimeout(() => { if (drag && !drag.moved && drag.rec === rec) { endDrag(false); removeRec(rec); } }, 650); // long-press peels the sticker off (touch)
        begin(e, { mode: "old", rec, lp, ox: rec.x * docW() - (e.clientX + scrollX), oy: rec.y - (e.clientY + scrollY), x0: rec.x, y0: rec.y });
      }
    }
    function onDbl(e) {
      const st = e.target instanceof Element ? e.target.closest(".rs-sticker") : null; if (!st || !sheet.contains(st)) return;
      for (const [r, el] of els) if (el === st) { if (drag) endDrag(false); removeRec(r); suppressUntil = Date.now() + 350; break; }
    }
    function onTrayClick(e) { // keyboard: Enter or Space on a sticker slot drops one in view (detail 0 means it was not a pointer tap)
      const slot = e.target instanceof Element ? e.target.closest(".rs-slot") : null; if (!slot || e.detail !== 0) return;
      place(slot.dataset.t, innerWidth * (0.14 + Math.random() * 0.5), innerHeight * (0.2 + Math.random() * 0.5));
      slot.classList.remove("rs-refill"); void slot.offsetWidth; slot.classList.add("rs-refill");
    }

    // ---------- the wax-seal press ----------
    let seals = 0;
    function press(x, y) {
      if (seals >= 6) return; seals++;
      const e = mk("rs-press", fx); e.style.left = x + "px"; e.style.top = y + "px"; mk("rs-press-seal", e);
      puff(x, y, 8, ["rgb(255 205 218 / .9)", "rgb(255 226 232 / .9)", "rgb(236 213 150 / .85)"]);
      save.seals = Math.min(9999, save.seals + 1); persist(); setHud();
      if (save.seals % 10 === 0) pop(T("第 " + save.seals + " 個蠟封 ♡", "seal number " + save.seals + " ♡"), x, y - 44);
      later(() => { e.remove(); seals--; }, reduce ? 900 : 1750);
    }

    // ---------- the letter ----------
    const env = mk("rs-env", document.body, "button"); env.type = "button"; env.setAttribute("aria-label", T("寫一封信（只存在你的瀏覽器）", "Write a note (stays in your browser)")); env.setAttribute("aria-haspopup", "dialog");
    env.innerHTML = `${ENVELOPE}<span>${T("寫信", "write")}</span>`;
    const card = mk("rs-card", document.body); card.hidden = true; card.setAttribute("role", "dialog"); card.setAttribute("aria-label", T("信箋", "Stationery"));
    card.innerHTML = `<button class="rs-close" type="button" aria-label="${T("關閉", "Close")}">✕</button><h2>${T("親愛的你，", "Dear you,")}</h2><textarea maxlength="${LETTER_MAX}" rows="5" placeholder="${T("寫下想說的話…", "Write something kind…")}" aria-label="${T("信的內容", "Your note")}"></textarea><p class="rs-card-note">${T("這封信只留在你的瀏覽器裡，不會傳送或寄到任何地方。", "This note stays in your browser. It is never sent anywhere.")}</p><div class="rs-card-row"><span class="rs-count"><span data-c>0</span>/${LETTER_MAX}</span><button class="rs-seal-btn" type="button"><i aria-hidden="true"></i>${T("蓋上蠟封寄出", "Seal and send off")}</button></div>`;
    const ta = card.querySelector("textarea"), cnt = card.querySelector("[data-c]"), sealBtn = card.querySelector(".rs-seal-btn");
    ta.value = save.draft; cnt.textContent = String(ta.value.length);
    function openCard() { card.hidden = false; card.style.animation = "none"; void card.offsetWidth; card.style.animation = ""; env.setAttribute("aria-expanded", "true"); ta.focus(); }
    function closeCard(focus) { if (card.hidden) return; card.hidden = true; env.setAttribute("aria-expanded", "false"); if (focus) env.focus(); }
    env.addEventListener("click", () => { if (card.hidden) openCard(); else closeCard(true); });
    card.querySelector(".rs-close").addEventListener("click", () => closeCard(true));
    ta.addEventListener("input", () => { save.draft = ta.value.slice(0, LETTER_MAX); cnt.textContent = String(ta.value.length); persist(); });
    function sendLetter() {
      if (!ta.value.trim()) { card.classList.remove("rs-shake"); void card.offsetWidth; card.classList.add("rs-shake"); ta.focus(); return; }
      const r = card.getBoundingClientRect();
      save.letters = Math.min(9999, save.letters + 1); save.draft = ""; ta.value = ""; cnt.textContent = "0"; persist(); setHud();
      const sealI = sealBtn.querySelector("i"); if (sealI.animate && !reduce) sealI.animate([{ scale: 1 }, { scale: .55 }, { scale: 1.25 }, { scale: 1 }], { duration: 320 });
      later(() => {
        closeCard(false); env.classList.add("rs-gone");
        pop(T("信封蓋好了，飛走囉 ♡", "sealed, and off it flies ♡"), r.left + r.width / 2 + scrollX, r.top + scrollY + 30);
        if (reduce) { later(() => { env.classList.remove("rs-gone"); }, 1400); return; }
        const f = mk("rs-flyer", document.body); f.innerHTML = ENVELOPE; f.style.left = "0"; f.style.top = "0";
        const x0 = r.left + r.width / 2 - 35, y0 = r.top + r.height / 2 - 26;
        const a = f.animate([
          { transform: `translate(${x0}px,${y0}px) scale(3.2) rotate(-5deg)`, opacity: 1 },
          { transform: `translate(${x0}px,${y0 - 40}px) scale(2.2) rotate(3deg)`, opacity: 1, offset: .22 },
          { transform: `translate(${innerWidth + 90}px,${-140}px) scale(.5) rotate(32deg)`, opacity: .15 }], { duration: 2600, easing: "cubic-bezier(.5,0,.8,.6)" });
        a.onfinish = () => f.remove();
        later(() => { f.remove(); env.classList.remove("rs-gone"); env.classList.add("rs-back"); later(() => env.classList.remove("rs-back"), 1500); }, 3000);
      }, reduce ? 0 : 380);
    }
    sealBtn.addEventListener("click", sendLetter);

    // ---------- page clicks ----------
    const INTERACTIVE = "a,button,input,textarea,select,label,summary,[role=button],[role=tab],[contenteditable],.rs-tray,.rs-sticker,.rs-env,.rs-card,.rs-slot,.rs-ghost,.premium-header";
    function onClick(e) {
      const t = e.target instanceof Element ? e.target : null; if (!t) return;
      if (Date.now() < suppressUntil || e.button > 0 || e.detail > 1) return;
      if (t.closest(INTERACTIVE)) return;
      const sel = getSelection && getSelection(); if (sel && !sel.isCollapsed && String(sel).length > 0) return; // selecting text is not a stamp
      press(e.pageX, e.pageY);
    }
    const onKey = e => { if (e.key === "Escape" && !card.hidden) closeCard(true); };
    const onOutside = e => { if (!card.hidden && e.target instanceof Element && !e.target.closest(".rs-card, .rs-env")) closeCard(false); };
    sheet.addEventListener("pointerdown", onDown); tray.addEventListener("pointerdown", onDown); tray.addEventListener("click", onTrayClick); sheet.addEventListener("dblclick", onDbl);
    document.addEventListener("click", onClick); document.addEventListener("keydown", onKey); document.addEventListener("pointerdown", onOutside);

    // ---------- drifting petals (a few, slow) ----------
    const petals = []; let raf = 0, last = performance.now(), nextPetal = 1.2;
    function frame(now) {
      if (stopped) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const W = innerWidth, H = innerHeight;
      nextPetal -= dt;
      if (nextPetal <= 0 && petals.length < 6) {
        nextPetal = 2.6 + Math.random() * 3.4;
        const el = mk("rs-petal", petalLayer), s = 11 + Math.random() * 7; el.style.width = s + "px"; el.style.height = s * 0.8 + "px";
        el.style.background = ["linear-gradient(135deg,#ffc3d1,#e0708f)", "linear-gradient(135deg,#ffd9e3,#ee93ad)", "linear-gradient(135deg,#ffe3ea,#d9607f)"][Math.floor(Math.random() * 3)];
        petals.push({ el, x: Math.random() * W, y: -24, vy: 24 + Math.random() * 16, ph: Math.random() * 6.28, amp: 30 + Math.random() * 40 });
      }
      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i]; p.y += p.vy * dt; p.ph += dt * 0.9;
        if (p.y > H + 30) { p.el.remove(); petals.splice(i, 1); continue; }
        p.el.style.transform = `translate3d(${(p.x + Math.sin(p.ph) * p.amp).toFixed(1)}px,${p.y.toFixed(1)}px,0) rotate(${(Math.sin(p.ph * 1.2) * 60 + p.ph * 25).toFixed(0)}deg)`;
      }
      raf = requestAnimationFrame(frame);
    }
    if (!reduce) raf = requestAnimationFrame(frame);

    return {
      path,
      stop() {
        stopped = true; cancelAnimationFrame(raf); clearInterval(edgeTimer); timers.forEach(clearTimeout); timers.clear();
        if (drag) { const d = drag; drag = null; clearTimeout(d.lp); if (d.ghost) d.ghost.remove(); }
        removeEventListener("pointermove", onMove); removeEventListener("pointerup", onUp); removeEventListener("pointercancel", onCancel);
        document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onOutside);
        sheet.remove(); petalLayer.remove(); tray.remove(); env.remove(); card.remove();
        document.querySelectorAll(".rs-flyer, .rs-ghost").forEach(n => n.remove());
      },
    };
  }

  function tick() {
    if (isOn() && !isAdmin()) {
      if (rose && rose.path !== location.pathname) { rose.stop(); rose = null; } // new route: rebuild so each page shows its own stickers
      if (!rose) rose = build();
    } else if (rose) { rose.stop(); rose = null; }
  }
  // Start after hydration so React never sees these extra nodes, then watch the route (admin is excluded).
  function boot() { tick(); setInterval(tick, 400); }
  if (document.readyState === "complete") setTimeout(boot, 600);
  else addEventListener("load", () => setTimeout(boot, 600));
})();
