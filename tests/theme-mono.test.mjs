import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");

async function loadEngine() {
  const src = await read("public/mono-world.js");
  const sandbox = { module: { exports: {} }, Math, Date, Set, Array, Object, Number, String };
  vm.runInNewContext(src, sandbox); // no `window`, so the file exports its pure dungeon logic and returns
  return sandbox.module.exports;
}

test("mono theme is a terminal + roguelike, scoped, with real links left clickable", async () => {
  const [themes, layout, css, js] = await Promise.all([read("app/themes.ts"), read("app/layout.tsx"), read("app/theme-mono.css"), read("public/mono-world.js")]);
  assert.match(themes, /id: "mono"[^\n]*scheme: "dark", animated: true/);
  assert.match(layout, /theme-mono\.css/);
  assert.match(layout, /siteTheme\.id === "mono" && <script src="\/mono-world\.js/);
  assert.match(layout, /--font-mono-head/);
  for (const needle of [/prefers-reduced-motion/, /isAdmin\(\)/, /INTERACTIVE/, /localStorage/, /mono-state/, /function matrix/, /\bhelp\b/, /whoami/, /cd <dir>|cd\b/, /setInterval\(tick, 400\)/, /Backquote/]) assert.match(js, needle);
  assert.doesNotMatch(js, /<script|eval\(|new Function|\.(mp3|ogg|wav)\b|AudioContext/);
  assert.match(js, /\.closest\(INTERACTIVE\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  // every top-level rule is scoped to this theme, except the game layer (.mo*) and at-rules
  for (const line of css.split(/\r?\n/).filter(l => /\{\s*$/.test(l) && !/^(\s|@keyframes|@media|\.mo)/.test(l))) assert.match(line, /^html\[data-site-theme="mono"\]/);
  // strictly monochrome: no hue anywhere in the css
  for (const hex of css.match(/#[0-9a-f]{3,8}\b/gi) || []) {
    const h = hex.slice(1), full = h.length <= 4 ? h.split("").map(c => c + c).join("") : h;
    assert.equal(full.slice(0, 2), full.slice(2, 4), `non-grey colour ${hex}`);
    assert.equal(full.slice(2, 4), full.slice(4, 6), `non-grey colour ${hex}`);
  }
  assert.doesNotMatch(css, /\b(hsl|hsla)\(|rgb\(\s*(\d+)\s+(?!\2\b)\d+/i);
  // text floor + typography
  assert.match(css, /font-size: max\(1em, 13px\) !important/);
  assert.match(css, /var\(--font-mono-head/);
  assert.match(css, /var\(--font-mono-body/);
  assert.match(css, /!important/); // beats main's dark-mode rules
});

test("mono game keeps keys inside the focused terminal and never hijacks inputs", async () => {
  const js = await read("public/mono-world.js");
  assert.match(js, /term\.addEventListener\("keydown", onTermKey\)/);
  assert.match(js, /editable\(t\)/); // the global backtick toggle ignores form fields
  assert.match(js, /term\.contains\(t\)/);
  assert.match(js, /removeEventListener\("pointermove", onMove\)/); // teardown cleans up listeners
});

test("dungeon generation always connects the player to the stairs", async () => {
  const E = await loadEngine();
  for (let depth = 1; depth <= 12; depth++) for (let seed = 1; seed <= 60; seed++) {
    const rng = E.makeRng(seed * 7919 + depth), f = E.generate(depth, rng);
    assert.equal(f.tiles.length, E.MH); assert.equal(f.tiles[0].length, E.MW);
    assert.equal(f.tiles[f.stairs.y][f.stairs.x], ">");
    assert.notDeepEqual(f.start, f.stairs);
    assert.ok(E.reachable(f, f.start, f.stairs), `seed ${seed} depth ${depth}: stairs unreachable`);
    for (const it of f.items) { assert.notEqual(f.tiles[it.y][it.x], "#"); assert.ok(E.reachable(f, f.start, it)); }
    for (const m of f.monsters) { assert.notEqual(f.tiles[m.y][m.x], "#"); assert.ok(E.reachable(f, f.start, m)); assert.ok(Math.abs(m.x - f.start.x) + Math.abs(m.y - f.start.y) >= 5); }
    assert.ok(f.items.some(i => i.ch === "$"));
    for (let x = 0; x < E.MW; x++) { assert.equal(f.tiles[0][x], "#"); assert.equal(f.tiles[E.MH - 1][x], "#"); }
  }
});

test("dungeon turns: walls block, gold scores, stairs descend, monsters bite, death is permanent", async () => {
  const E = await loadEngine();
  const g = E.newGame(123);
  assert.equal(g.depth, 1); assert.equal(g.hp, 12); assert.equal(g.dead, false);
  assert.match(E.renderText(g), /@/);
  assert.equal(E.renderText(g).split("\n").length, E.MH);
  // a wall bump costs no turn
  const wall = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => g.floor.tiles[g.py + dy][g.px + dx] === "#");
  if (wall) { const t = g.turn; assert.equal(E.tryMove(g, wall[0], wall[1]), false); assert.equal(g.turn, t); }
  // gold: put a coin next to a free floor cell
  g.floor.monsters.length = 0;
  const free = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => g.floor.tiles[g.py + dy][g.px + dx] !== "#");
  g.floor.items.push({ x: g.px + free[0], y: g.py + free[1], ch: "$" });
  const s0 = g.score; assert.equal(E.tryMove(g, free[0], free[1]), true); assert.ok(g.score > s0);
  // stairs: teleport next to them and step on
  const st = g.floor.stairs, around = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => g.floor.tiles[st.y - dy][st.x - dx] !== "#");
  g.px = st.x - around[0]; g.py = st.y - around[1]; g.floor.monsters.length = 0; g.floor.items.length = 0;
  E.tryMove(g, around[0], around[1]);
  assert.equal(g.depth, 2); assert.ok(g.score >= s0 + 25);
  // a goblin on every side eventually kills a player who only waits
  g.floor.monsters.length = 0; const k = E.KINDS[0];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (g.floor.tiles[g.py + dy][g.px + dx] !== "#") g.floor.monsters.push({ x: g.px + dx, y: g.py + dy, k, hp: 99 });
  for (let i = 0; i < 200 && !g.dead; i++) E.wait(g);
  assert.equal(g.dead, true); assert.equal(g.hp, 0);
  assert.equal(E.tryMove(g, 1, 0), false); // permadeath: no more moves
  assert.ok(g.log.some(l => /You die/.test(l)));
});

test("fog of war: walls block sight", async () => {
  const E = await loadEngine();
  const t = Array.from({ length: 5 }, () => Array(9).fill("."));
  t[2][4] = "#";
  assert.equal(E.los(t, 1, 2, 7, 2), false);
  assert.equal(E.los(t, 1, 2, 4, 2), true); // the wall itself is visible
  assert.equal(E.los(t, 1, 1, 7, 1), true);
});
