/* "Mono" site theme: a terminal. A roguelike ASCII dungeon lives in a dockable terminal panel at the bottom-right
 * (press ` or click [ > play ]): move with arrows / WASD / hjkl or the on-screen d-pad, bump monsters to fight, grab $ and !,
 * step on > to go deeper, permadeath with a persisted best depth + score. The panel also has a command line:
 * help, ls, cd <section>, theme, clear, whoami, matrix (a 5 s monochrome glyph rain), and more.
 * Around it: a vim-style status bar (mode, section, scroll %, line,col), a left-rail of hex, an SVG dither filter for the
 * portrait, and click bursts of ASCII glyphs. All art is original, drawn in code; no audio, no libraries. Decorative layers
 * are aria-hidden and pointer-events: none, clicks are hit-tested so real links and buttons always work, keys are only
 * captured while the terminal panel is focused. Admin is excluded.
 * The dungeon logic below is pure (no DOM) so it can be unit-tested in Node. */
(() => {
  "use strict";

  // =====================================================================
  // pure dungeon engine
  // =====================================================================
  const MW = 36, MH = 15, FOV = 6;
  const makeRng = seed => { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
  const ri = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
  const KINDS = [
    { ch: "g", name: "goblin", hp: 3, min: 1, max: 2, pts: 15, from: 1 },
    { ch: "o", name: "orc", hp: 6, min: 1, max: 3, pts: 30, from: 3 },
    { ch: "T", name: "troll", hp: 10, min: 2, max: 4, pts: 60, from: 6 },
  ];

  function generate(depth, rng) {
    const tiles = Array.from({ length: MH }, () => Array(MW).fill("#"));
    let rooms = [];
    const apart = (a, b) => a.x + a.w + 1 < b.x || b.x + b.w + 1 < a.x || a.y + a.h + 1 < b.y || b.y + b.h + 1 < a.y;
    for (let i = 0; i < 70 && rooms.length < 7; i++) {
      const w = ri(rng, 4, 9), h = ri(rng, 3, 5), r = { x: ri(rng, 1, MW - 1 - w), y: ri(rng, 1, MH - 1 - h), w, h };
      if (rooms.every(o => apart(r, o))) rooms.push(r);
    }
    if (rooms.length < 2) rooms = [{ x: 2, y: 2, w: 6, h: 4 }, { x: MW - 9, y: MH - 6, w: 6, h: 4 }];
    rooms.sort((a, b) => a.x - b.x);
    for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) tiles[y][x] = ".";
    const mid = r => ({ x: r.x + (r.w >> 1), y: r.y + (r.h >> 1) });
    const carveH = (x1, x2, y) => { for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) tiles[y][x] = tiles[y][x] === ">" ? ">" : "."; };
    const carveV = (y1, y2, x) => { for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) tiles[y][x] = tiles[y][x] === ">" ? ">" : "."; };
    for (let i = 1; i < rooms.length; i++) {
      const a = mid(rooms[i - 1]), b = mid(rooms[i]);
      if (rng() < 0.5) { carveH(a.x, b.x, a.y); carveV(a.y, b.y, b.x); } else { carveV(a.y, b.y, a.x); carveH(a.x, b.x, b.y); }
    }
    const start = mid(rooms[0]), stairs = mid(rooms[rooms.length - 1]);
    tiles[stairs.y][stairs.x] = ">";
    const taken = new Set([start.x + "," + start.y, stairs.x + "," + stairs.y]);
    const pick = (pool, ok) => {
      for (let t = 0; t < 40; t++) {
        const r = pool[Math.floor(rng() * pool.length)], x = ri(rng, r.x, r.x + r.w - 1), y = ri(rng, r.y, r.y + r.h - 1);
        if (!taken.has(x + "," + y) && (!ok || ok(x, y))) { taken.add(x + "," + y); return { x, y }; }
      }
      return null;
    };
    const items = [];
    for (let i = ri(rng, 3, 5); i > 0; i--) { const p = pick(rooms); if (p) items.push({ x: p.x, y: p.y, ch: "$" }); }
    if (rng() < 0.55) { const p = pick(rooms); if (p) items.push({ x: p.x, y: p.y, ch: "!" }); }
    const monsters = [], pool = KINDS.filter(k => k.from <= depth), count = Math.min(9, 2 + Math.floor(depth * 0.8) + ri(rng, 0, 1));
    const far = rooms.length > 1 ? rooms.slice(1) : rooms;
    for (let i = 0; i < count; i++) {
      const p = pick(far, (x, y) => Math.abs(x - start.x) + Math.abs(y - start.y) >= 5);
      if (!p) continue;
      const k = pool[Math.floor(rng() * pool.length)];
      monsters.push({ x: p.x, y: p.y, k, hp: k.hp + Math.floor(depth / 5) });
    }
    return { tiles, rooms, start, stairs, items, monsters };
  }

  function reachable(floor, from, to) { // BFS over non-wall tiles
    const seen = new Set([from.x + "," + from.y]), q = [from];
    while (q.length) {
      const c = q.shift();
      if (c.x === to.x && c.y === to.y) return true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = c.x + dx, y = c.y + dy, key = x + "," + y;
        if (x < 0 || y < 0 || x >= MW || y >= MH || seen.has(key) || floor.tiles[y][x] === "#") continue;
        seen.add(key); q.push({ x, y });
      }
    }
    return false;
  }

  function los(t, x0, y0, x1, y1) { // Bresenham: walls block sight (the wall itself is still seen)
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy, x = x0, y = y0;
    while (!(x === x1 && y === y1)) {
      if (!(x === x0 && y === y0) && t[y][x] === "#") return false;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
    }
    return true;
  }

  const grid = v => Array.from({ length: MH }, () => Array(MW).fill(v));
  function computeVis(s) {
    s.vis = grid(false);
    for (let dy = -FOV; dy <= FOV; dy++) for (let dx = -FOV; dx <= FOV; dx++) {
      const x = s.px + dx, y = s.py + dy;
      if (x < 0 || y < 0 || x >= MW || y >= MH || dx * dx + dy * dy > FOV * FOV + 1) continue;
      if (los(s.floor.tiles, s.px, s.py, x, y)) { s.vis[y][x] = true; s.seen[y][x] = true; }
    }
  }
  function startFloor(s) {
    s.floor = generate(s.depth, s.rng); s.px = s.floor.start.x; s.py = s.floor.start.y; s.seen = grid(false); computeVis(s);
  }
  function newGame(seed) {
    const s = { rng: makeRng(seed == null ? (Date.now() ^ (Math.random() * 4294967296)) : seed), depth: 1, hp: 12, maxHp: 12, score: 0, kills: 0, turn: 0, dead: false, log: [] };
    startFloor(s); s.log.push("You enter the dungeon. Find the > stairs."); return s;
  }
  const monsterAt = (s, x, y) => s.floor.monsters.find(m => m.x === x && m.y === y);
  const itemAt = (s, x, y) => s.floor.items.find(i => i.x === x && i.y === y);
  const walkable = (s, x, y) => x >= 0 && y >= 0 && x < MW && y < MH && s.floor.tiles[y][x] !== "#";

  function monstersAct(s) {
    for (const m of s.floor.monsters.slice()) {
      if (s.dead) return;
      const dx = s.px - m.x, dy = s.py - m.y, dist = Math.abs(dx) + Math.abs(dy);
      if (dist === 1) {
        if (s.rng() < 0.7) {
          const d = ri(s.rng, m.k.min, m.k.max); s.hp -= d; s.log.push(`The ${m.k.name} hits you (-${d}).`);
          if (s.hp <= 0) { s.hp = 0; s.dead = true; s.log.push(`You die on depth ${s.depth}...`); }
        } else s.log.push(`The ${m.k.name} misses.`);
        continue;
      }
      let steps = null;
      if (dist <= 8 && (s.vis[m.y][m.x] || dist <= 5)) {
        const sx = Math.sign(dx), sy = Math.sign(dy);
        steps = Math.abs(dx) >= Math.abs(dy) ? [[sx, 0], [0, sy]] : [[0, sy], [sx, 0]];
      } else if (s.rng() < 0.35) {
        steps = [[[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(s.rng() * 4)]];
      }
      for (const [sx, sy] of steps || []) {
        if (!sx && !sy) continue;
        const x = m.x + sx, y = m.y + sy;
        if (walkable(s, x, y) && !monsterAt(s, x, y) && !(x === s.px && y === s.py)) { m.x = x; m.y = y; break; }
      }
    }
  }
  function endTurn(s) {
    monstersAct(s); s.turn++;
    if (!s.dead && s.turn % 8 === 0 && s.hp < s.maxHp) s.hp++;
    computeVis(s);
  }
  // returns true if a turn passed
  function tryMove(s, dx, dy) {
    if (s.dead) return false;
    const nx = s.px + dx, ny = s.py + dy;
    if (!walkable(s, nx, ny)) { s.log.push("You bump into a wall."); return false; }
    const m = monsterAt(s, nx, ny);
    if (m) {
      const d = ri(s.rng, 1, 3); m.hp -= d;
      if (m.hp <= 0) {
        s.floor.monsters.splice(s.floor.monsters.indexOf(m), 1); s.kills++;
        const pts = m.k.pts + s.depth * 2; s.score += pts; s.log.push(`You slay the ${m.k.name}! (+${pts})`);
        if (s.kills % 3 === 0) { s.maxHp++; s.hp = Math.min(s.maxHp, s.hp + 2); s.log.push("You feel stronger. (+1 max HP)"); }
      } else s.log.push(`You hit the ${m.k.name} (-${d}).`);
      endTurn(s); return true;
    }
    s.px = nx; s.py = ny;
    const it = itemAt(s, nx, ny);
    if (it) {
      s.floor.items.splice(s.floor.items.indexOf(it), 1);
      if (it.ch === "$") { const g = 10 + 5 * (s.depth - 1); s.score += g; s.log.push(`You pick up gold. (+${g})`); }
      else { const h = Math.min(6, s.maxHp - s.hp); s.hp += h; s.log.push(h ? `You drink a potion. (+${h} HP)` : "You drink a potion. You feel fine."); }
    }
    if (s.floor.tiles[ny][nx] === ">") {
      s.depth++; s.score += 25; s.log.push(`You descend to depth ${s.depth}. (+25)`); startFloor(s); s.turn++; return true;
    }
    endTurn(s); return true;
  }
  function wait(s) { if (s.dead) return false; endTurn(s); return true; }

  // what to draw at a cell: [char, class]. classes: p player, m monster, t treasure, s stairs, w wall, f floor, d remembered
  function cellAt(s, x, y) {
    if (x === s.px && y === s.py) return ["@", "p"];
    const t = s.floor.tiles[y][x];
    if (s.vis[y][x]) {
      const m = monsterAt(s, x, y); if (m) return [m.k.ch, "m"];
      const it = itemAt(s, x, y); if (it) return [it.ch, "t"];
      return t === ">" ? [">", "s"] : t === "#" ? ["#", "w"] : [".", "f"];
    }
    if (s.seen[y][x]) return [t, "d"];
    return [" ", ""];
  }
  function renderText(s) {
    let out = [];
    for (let y = 0; y < MH; y++) { let row = ""; for (let x = 0; x < MW; x++) row += cellAt(s, x, y)[0]; out.push(row); }
    return out.join("\n");
  }

  if (typeof window === "undefined") { // unit tests load this file in a bare vm context
    if (typeof module !== "undefined") module.exports = { MW, MH, KINDS, makeRng, generate, reachable, newGame, tryMove, wait, cellAt, renderText, computeVis, los, monsterAt };
    return;
  }

  // =====================================================================
  // page layer
  // =====================================================================
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isOn = () => root.dataset.siteTheme === "mono";
  const isAdmin = () => location.pathname === "/admin" || location.pathname.startsWith("/admin/");
  const en = () => /[?&]lang=en/.test(location.search);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mk = (cls, parent, tag) => { const e = document.createElement(tag || "div"); e.className = cls; if (parent) parent.appendChild(e); return e; };
  const esc = c => (c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === "&" ? "&amp;" : c);
  const INTERACTIVE = "a,button,input,textarea,select,label,summary,[role=button],[contenteditable],.mo-fab,.mo-term";
  const SECTIONS = ["about", "projects", "skills", "blog", "contact"];
  const PAGES = ["portfolio", "experience", "friends", "blog"];
  let mono = null;

  function build() {
    const body = document.body;
    const lang = en();
    let save = { hiScore: 0, hiDepth: 0, runs: 0, scan: 1, glow: 1 };
    try { Object.assign(save, JSON.parse(localStorage.getItem("mono-state") || "{}")); } catch (e) { /* storage may be blocked */ }
    const persist = () => { try { localStorage.setItem("mono-state", JSON.stringify(save)); } catch (e) { /* ignore */ } };
    body.dataset.moScan = save.scan === 0 ? "0" : "1"; body.dataset.moGlow = save.glow === 0 ? "0" : "1";

    // ---------- decorative layers ----------
    const defs = mk("mo-defs", body); defs.setAttribute("aria-hidden", "true"); defs.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
    defs.innerHTML = "<svg width='0' height='0' focusable='false'><filter id='mo-dither' x='0' y='0' width='100%' height='100%' color-interpolation-filters='sRGB'><feColorMatrix type='saturate' values='0' result='g'/><feTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='1' seed='3' result='n'/><feColorMatrix in='n' type='matrix' values='.33 .33 .33 0 0  .33 .33 .33 0 0  .33 .33 .33 0 0  0 0 0 0 1' result='ng'/><feComposite in='g' in2='ng' operator='arithmetic' k1='0' k2='1' k3='.3' k4='-.15' result='mix'/><feColorMatrix in='mix' type='matrix' values='1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1' result='opaque'/><feComponentTransfer in='opaque'><feFuncR type='discrete' tableValues='0 .27 .55 .8 1'/><feFuncG type='discrete' tableValues='0 .27 .55 .8 1'/><feFuncB type='discrete' tableValues='0 .27 .55 .8 1'/></feComponentTransfer></filter></svg>";
    body.dataset.mo = "1";

    const rail = mk("mo-rail", body); rail.setAttribute("aria-hidden", "true");
    { const n = Math.ceil(Math.max(innerHeight, screen.height || 0) / 17) + 12; let one = "", seed = 41;
      for (let i = 0; i < n; i++) { seed = (seed * 1103515245 + 12345) >>> 0; one += ((seed >>> 8) & 255).toString(16).padStart(2, "0") + "\n"; }
      const pre = mk("", rail, "pre"); pre.textContent = one + one; }

    const sb = mk("mo-sb", body); sb.setAttribute("aria-hidden", "true");
    sb.innerHTML = "<span class='mo-sb-mode'>-- NORMAL --</span><span class='mo-sb-file'></span><span class='mo-sb-prog'></span><span class='mo-sb-pos'></span>";
    const sbMode = sb.children[0], sbFile = sb.children[1], sbProg = sb.children[2], sbPos = sb.children[3];

    // ---------- terminal panel ----------
    const fab = mk("mo-fab", body, "button"); fab.type = "button"; fab.textContent = "[ > play ]"; fab.setAttribute("aria-label", lang ? "Open the terminal game (key: backtick)" : "開啟終端機小遊戲（快捷鍵：`）"); fab.setAttribute("aria-expanded", "false");
    const term = mk("mo-term", body); term.setAttribute("role", "region"); term.setAttribute("aria-label", lang ? "Terminal: ASCII dungeon game" : "終端機：ASCII 地城遊戲"); term.tabIndex = -1;
    term.innerHTML = "<div class='mo-titlebar'><span>dungeon.exe -- depth <b data-k='tdepth'>1</b></span><span><button type='button' class='mo-tb' data-act='close' aria-label='Close terminal'>[x]</button></span></div>" +
      "<div class='mo-play'><pre class='mo-screen' tabindex='0' role='group' aria-label='Dungeon map. Move with arrow keys, WASD or hjkl. Bump monsters to fight.'></pre><div class='mo-dead' hidden><span data-k='dead'></span><div class='mo-act'><button type='button' data-act='restart'>[ restart ]</button></div></div></div>" +
      "<div class='mo-stat' aria-live='polite'><span data-k='hp'></span><span data-k='depth'></span><span data-k='score'></span><span data-k='best'></span></div>" +
      "<div class='mo-controls'><div class='mo-pad'><button type='button' data-d='up' aria-label='Move up'>&#9650;</button><button type='button' data-d='wait' aria-label='Wait a turn'>z</button><button type='button' data-d='left' aria-label='Move left'>&#9664;</button><button type='button' data-d='down' aria-label='Move down'>&#9660;</button><button type='button' data-d='right' aria-label='Move right'>&#9654;</button></div>" +
      "<div class='mo-act'><p class='mo-legend'>@ you &nbsp;g o T foes<br>$ gold &nbsp;! potion &nbsp;&gt; stairs</p><button type='button' data-act='restart'>[ new run ]</button><button type='button' data-act='cmd'>[ : command ]</button></div></div>" +
      "<pre class='mo-log' aria-live='off'></pre>" +
      "<form class='mo-cmd' autocomplete='off'><span aria-hidden='true'>$</span><input class='mo-input' type='text' name='mo-cmd' aria-label='Terminal command (type help)' placeholder='help' autocomplete='off' autocapitalize='off' autocorrect='off' spellcheck='false' enterkeyhint='go'></form>";
    const q = k => term.querySelector(`[data-k="${k}"]`);
    const screenEl = term.querySelector(".mo-screen"), logEl = term.querySelector(".mo-log"), input = term.querySelector(".mo-input"), form = term.querySelector(".mo-cmd"), deadBox = term.querySelector(".mo-dead");

    // ---------- game glue ----------
    let G = newGame(), stopped = false, matrixOn = false, matrixTimers = [];
    const lines = [];
    const print = text => { for (const l of String(text).split("\n")) lines.push(l); while (lines.length > 80) lines.shift(); logEl.textContent = lines.join("\n"); logEl.scrollTop = logEl.scrollHeight; };
    const TAG = { p: "<b class='mo-p'>", m: "<b class='mo-m'>", t: "<b>", s: "<b class='mo-s'>", f: "<u>", d: "<i>" }, CLOSE = { p: "</b>", m: "</b>", t: "</b>", s: "</b>", f: "</u>", d: "</i>" };
    function draw() {
      let html = "";
      for (let y = 0; y < MH; y++) {
        let run = "", cls = null;
        for (let x = 0; x < MW; x++) {
          const [ch, c] = cellAt(G, x, y), k = TAG[c] ? c : "";
          if (k !== cls || k === "p" || k === "m") { if (run) html += (cls && TAG[cls] ? TAG[cls] + run + CLOSE[cls] : run); run = ""; cls = k; }
          run += esc(ch);
        }
        html += (cls && TAG[cls] ? TAG[cls] + run + CLOSE[cls] : run) + (y < MH - 1 ? "\n" : "");
      }
      screenEl.innerHTML = html;
      const bar = Math.round(G.hp / G.maxHp * 10);
      q("hp").textContent = `HP ${"█".repeat(bar)}${"░".repeat(10 - bar)} ${G.hp}/${G.maxHp}`;
      q("depth").textContent = `DEPTH ${G.depth}`; q("tdepth").textContent = String(G.depth);
      q("score").textContent = `$ ${G.score}`;
      q("best").textContent = `BEST D${Math.max(save.hiDepth, G.depth)} · ${Math.max(save.hiScore, G.score)}`;
    }
    function flush() { while (G.log.length) print(G.log.shift()); }
    function die() {
      save.runs++; save.hiScore = Math.max(save.hiScore, G.score); save.hiDepth = Math.max(save.hiDepth, G.depth); persist();
      q("dead").textContent = `YOU DIED\ndepth ${G.depth} · $${G.score} · ${G.kills} kills\nbest: depth ${save.hiDepth} · $${save.hiScore}`;
      deadBox.hidden = false; deadBox.querySelector("button").focus({ preventScroll: true });
      updateBar();
    }
    function step(dx, dy, isWait) {
      if (stopped || G.dead) return;
      const hp0 = G.hp, acted = isWait ? wait(G) : tryMove(G, dx, dy);
      if (acted || G.log.length) { flush(); draw(); }
      if (G.hp < hp0 && !reduce) { screenEl.classList.remove("mo-hit"); void screenEl.offsetWidth; screenEl.classList.add("mo-hit"); }
      const depthNow = G.depth; if (depthNow > save.hiDepth) { save.hiDepth = depthNow; persist(); }
      if (G.dead) die();
    }
    function restart() {
      if (stopped) return; if (!G.dead) { save.runs++; save.hiScore = Math.max(save.hiScore, G.score); save.hiDepth = Math.max(save.hiDepth, G.depth); persist(); }
      G = newGame(); deadBox.hidden = true; print("--- new run ---"); flush(); draw(); screenEl.focus({ preventScroll: true }); updateBar();
    }

    // ---------- open / close ----------
    function open() { term.classList.add("mo-open"); fab.hidden = true; fab.setAttribute("aria-expanded", "true"); (G.dead ? deadBox.querySelector("button") : screenEl).focus({ preventScroll: true }); updateBar(); }
    function close() { const had = term.contains(document.activeElement); term.classList.remove("mo-open"); fab.hidden = false; fab.setAttribute("aria-expanded", "false"); if (had) fab.focus({ preventScroll: true }); updateBar(); }
    const isOpen = () => term.classList.contains("mo-open");
    fab.addEventListener("click", open);

    // ---------- commands ----------
    const withLang = p => (lang ? p + (p.includes("?") ? "&" : "?") + "lang=en" : p);
    function scrollTo(el) { el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); }
    function cd(arg) {
      const name = (arg || "").replace(/^(~|\.)?\/?/, "").replace(/\/+$/, "").toLowerCase();
      if (!arg || arg === "~" || arg === "/" || name === "" || name === "top" || name === "home" || arg === "..") {
        if (location.pathname === "/") { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); print("~/"); } else { print("cd: going home..."); location.assign(withLang("/")); }
        return;
      }
      const el = document.getElementById(name);
      if (SECTIONS.includes(name) && el) { scrollTo(el); print("~/" + name); return; }
      if (PAGES.includes(name)) { print(`cd: opening /${name}...`); location.assign(withLang("/" + name)); return; }
      print(`cd: ${arg}: No such file or directory`);
    }
    function matrix() {
      if (reduce) { print("matrix: skipped (prefers-reduced-motion is on)"); return; }
      if (matrixOn) return; matrixOn = true; updateBar();
      const cv = mk("mo-matrix", body, "canvas"); cv.setAttribute("aria-hidden", "true");
      const W = cv.width = innerWidth, H = cv.height = innerHeight, ctx = cv.getContext("2d"), size = 16, cols = Math.ceil(W / size);
      if (!ctx) { cv.remove(); matrixOn = false; return; }
      const drops = Array.from({ length: cols }, () => -Math.random() * 40), glyphs = "01{}[]<>/\\|=+-*#$%&@~;:?!";
      ctx.font = `${size}px ui-monospace, "Cascadia Mono", Consolas, monospace`; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
      let raf = 0, last = 0;
      const tickRain = now => {
        if (stopped) return; raf = requestAnimationFrame(tickRain); if (now - last < 50) return; last = now;
        ctx.fillStyle = "rgba(0,0,0,.14)"; ctx.fillRect(0, 0, W, H);
        for (let i = 0; i < cols; i++) {
          const y = drops[i] * size; if (y > 0) { ctx.fillStyle = "#f2f2f2"; ctx.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], i * size, y); }
          if (y > H && Math.random() > 0.965) drops[i] = 0; drops[i] += 1;
        }
      };
      raf = requestAnimationFrame(tickRain); requestAnimationFrame(() => cv.classList.add("mo-on"));
      matrixTimers.push(setTimeout(() => cv.classList.remove("mo-on"), 5000), setTimeout(() => { cancelAnimationFrame(raf); cv.remove(); matrixOn = false; updateBar(); }, 5400));
      print("wake up, steven...");
    }
    const COMMANDS = {
      help: () => print("help            this list\nls              list site sections\ncd <dir>        jump: about projects skills blog contact\n                or /portfolio /experience /friends\ntheme           about this theme (theme scanlines | glow)\nwhoami          who is behind the pixels\nclear           clear the screen\nmatrix          wake up (5 s)\nscore           your best runs\nrestart         new dungeon run\nexit            close the terminal\n[`] toggles this panel · [:] focuses the prompt"),
      ls: () => print(SECTIONS.map(s => s + "/").concat(["portfolio/", "experience/", "friends/"]).join("  ")),
      cd: a => cd(a[0]),
      theme: a => {
        const o = (a[0] || "").toLowerCase();
        if (o === "scanlines" || o === "scan") { save.scan = save.scan === 0 ? 1 : 0; body.dataset.moScan = String(save.scan); persist(); print("scanlines: " + (save.scan ? "on" : "off")); }
        else if (o === "glow") { save.glow = save.glow === 0 ? 1 : 0; body.dataset.moGlow = String(save.glow); persist(); print("glow: " + (save.glow ? "on" : "off")); }
        else print("theme: mono (極簡黑白) - pure black, white and grey\nopts:  theme scanlines | theme glow\nthe site theme itself is chosen by the owner in /admin.");
      },
      clear: () => { lines.length = 0; logEl.textContent = ""; },
      whoami: () => print(lang ? "steven - a high school student from Taiwan.\nbuilds with C++, Python, Arduino, Raspberry Pi and AI." : "steven - 來自台灣的高中生。\n玩 C++、Python、Arduino、Raspberry Pi 與 AI。"),
      matrix: () => matrix(),
      score: () => print(`best depth ${save.hiDepth} · best score ${save.hiScore} · runs ${save.runs}\nthis run: depth ${G.depth} · $${G.score}`),
      restart: () => restart(),
      exit: () => close(),
      sudo: () => print("nice try. you are not in the sudoers file. this incident will be reported."),
      pwd: () => print(location.pathname === "/" ? "/home/steven" : "/home/steven" + location.pathname),
      echo: a => print(a.join(" ")),
    };
    const history = []; let hIdx = 0;
    function run(raw) {
      const line = raw.trim(); print("$ " + line); if (!line) return;
      history.push(line); hIdx = history.length;
      const [cmd, ...args] = line.split(/\s+/), f = COMMANDS[cmd.toLowerCase()];
      if (f) f(args); else print(`${cmd}: command not found. try 'help'`);
    }
    form.addEventListener("submit", e => { e.preventDefault(); const v = input.value; input.value = ""; run(v); });

    // ---------- keys: only while the panel is focused ----------
    const DIRS = { ArrowUp: [0, -1], w: [0, -1], k: [0, -1], ArrowDown: [0, 1], s: [0, 1], j: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], h: [-1, 0], ArrowRight: [1, 0], d: [1, 0], l: [1, 0] };
    const editable = t => t instanceof Element && (t.matches("input,textarea,select") || t.isContentEditable);
    function onTermKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      const inInput = e.target === input;
      if (e.key === "Escape") { e.preventDefault(); if (inInput) screenEl.focus({ preventScroll: true }); else close(); return; }
      if (e.key === "`" || e.code === "Backquote") { if (!inInput) { e.preventDefault(); close(); } return; }
      if (inInput) {
        if (e.key === "ArrowUp" && history.length) { e.preventDefault(); hIdx = Math.max(0, hIdx - 1); input.value = history[hIdx] || ""; }
        else if (e.key === "ArrowDown" && history.length) { e.preventDefault(); hIdx = Math.min(history.length, hIdx + 1); input.value = history[hIdx] || ""; }
        return;
      }
      if (e.target instanceof Element && e.target.closest("button") && (e.key === "Enter" || e.key === " ")) return; // let real buttons click
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, d = DIRS[k];
      if (d) { e.preventDefault(); step(d[0], d[1]); }
      else if (k === "." || k === " " || k === "z" || k === "5") { e.preventDefault(); step(0, 0, true); }
      else if ((k === "r" || k === "Enter") && G.dead) { e.preventDefault(); restart(); }
      else if (k === ":" || k === "/") { e.preventDefault(); input.focus({ preventScroll: true }); }
    }
    term.addEventListener("keydown", onTermKey);
    term.addEventListener("click", e => {
      const b = e.target instanceof Element ? e.target.closest("button") : null; if (!b || !term.contains(b)) return;
      if (b.dataset.d) { if (b.dataset.d === "wait") step(0, 0, true); else { const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[b.dataset.d]; step(d[0], d[1]); } }
      else if (b.dataset.act === "close") close();
      else if (b.dataset.act === "restart") restart();
      else if (b.dataset.act === "cmd") input.focus({ preventScroll: true });
    });
    const onGlobalKey = e => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (!(e.key === "`" || e.code === "Backquote")) return;
      const t = e.target; if (editable(t) || (t instanceof Element && term.contains(t))) return;
      e.preventDefault(); isOpen() ? close() : open();
    };
    document.addEventListener("keydown", onGlobalKey);

    // ---------- click bursts (hit-tested: real links/buttons are never affected) ----------
    const GL = ["+", "x", "*", "#", ".", "%", "/", "0", "1"];
    function onClick(e) {
      const t = e.target instanceof Element ? e.target : null; if (!t || reduce) return;
      if (t.closest(INTERACTIVE)) return;
      for (let i = 0; i < 6; i++) {
        const p = mk("mo-burst", body); p.setAttribute("aria-hidden", "true"); p.textContent = GL[Math.floor(Math.random() * GL.length)]; p.style.left = e.clientX + "px"; p.style.top = e.clientY + "px";
        const a = (Math.PI * 2 * i) / 6 + Math.random() * 0.6, r = 16 + Math.random() * 30;
        if (p.animate) p.animate([{ transform: "translate(-50%,-50%)", opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}px),calc(-50% + ${Math.sin(a) * r}px))`, opacity: 0 }], { duration: 480, easing: "steps(5)" }).onfinish = () => p.remove(); else p.remove();
      }
    }
    document.addEventListener("click", onClick);

    // ---------- status bar ----------
    const ptr = { x: 0, y: 0 }; let barQueued = false;
    const IDS = ["top", "about", "projects", "skills", "blog", "contact"];
    function updateBar() {
      barQueued = false; if (stopped) return;
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), p = clamp(scrollY / max, 0, 1), pct = Math.round(p * 100);
      let sec = "";
      if (location.pathname === "/") { sec = "index"; for (const id of IDS) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= innerHeight * 0.4) sec = id === "top" ? "index" : id; } }
      else sec = location.pathname.replace(/^\/|\/$/g, "").replace(/\//g, ".") || "index";
      sbFile.textContent = `~/steven/${sec}.md${save.hiDepth ? "  [best D" + save.hiDepth + "]" : ""}`;
      const n = Math.round(p * 12); sbProg.textContent = "[" + "█".repeat(n) + "░".repeat(12 - n) + "]";
      sbPos.textContent = `${Math.floor((scrollY + ptr.y) / 22) + 1},${Math.floor(ptr.x / 8.4) + 1}  ${scrollY < 4 ? "Top" : pct >= 99 ? "Bot" : pct + "%"}`;
      const sel = window.getSelection && !window.getSelection().isCollapsed;
      sbMode.textContent = matrixOn ? "-- MATRIX --" : document.activeElement === input ? "-- INSERT --" : G.dead && isOpen() ? "-- YOU DIED --" : isOpen() && term.contains(document.activeElement) ? "-- GAME --" : sel ? "-- VISUAL --" : "-- NORMAL --";
    }
    const queueBar = () => { if (!barQueued) { barQueued = true; requestAnimationFrame(updateBar); } };
    const onMove = e => { ptr.x = e.clientX; ptr.y = e.clientY; queueBar(); };
    addEventListener("scroll", queueBar, { passive: true }); addEventListener("resize", queueBar); addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("selectionchange", queueBar); document.addEventListener("focusin", queueBar); document.addEventListener("focusout", queueBar);

    print("dungeon.exe loaded. type 'help'."); flush(); draw(); updateBar();
    const barTimer = setInterval(updateBar, 1500); // route changes / late layout
    return {
      stop() {
        stopped = true; clearInterval(barTimer); matrixTimers.forEach(clearTimeout);
        document.removeEventListener("keydown", onGlobalKey); document.removeEventListener("click", onClick);
        removeEventListener("scroll", queueBar); removeEventListener("resize", queueBar); removeEventListener("pointermove", onMove);
        document.removeEventListener("selectionchange", queueBar); document.removeEventListener("focusin", queueBar); document.removeEventListener("focusout", queueBar);
        document.querySelectorAll(".mo-matrix, .mo-burst").forEach(n => n.remove());
        defs.remove(); rail.remove(); sb.remove(); fab.remove(); term.remove();
        delete body.dataset.mo; delete body.dataset.moScan; delete body.dataset.moGlow;
      },
    };
  }

  function tick() {
    if (isOn() && !isAdmin()) { if (!mono) mono = build(); }
    else if (mono) { mono.stop(); mono = null; }
  }
  // Start after hydration so React never sees these extra nodes, then watch the route (admin is excluded).
  function boot() { tick(); setInterval(tick, 400); }
  if (document.readyState === "complete") setTimeout(boot, 600);
  else addEventListener("load", () => setTimeout(boot, 600));
})();
