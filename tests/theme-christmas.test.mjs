import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("christmas theme is registered and loads its own css, script and typefaces", async () => {
  const [themes, layout] = await Promise.all([read("app/themes.ts"), read("app/layout.tsx")]);
  assert.match(themes, /id: "christmas"[^\n]*scheme: "dark", animated: true/);
  assert.match(themes, /\| "christmas"/);
  assert.match(layout, /theme-christmas\.css/);
  assert.match(layout, /siteTheme\.id === "christmas" && <script src="\/christmas-world\.js/);
  for (const v of ["--font-xmas-head", "--font-xmas-body"]) assert.match(layout, new RegExp(v));
});

test("christmas css is scoped to the theme, readable, and respects reduced motion", async () => {
  const css = await read("app/theme-christmas.css");
  for (const line of css.split(/\r?\n/).filter(l => /\{\s*$/.test(l) && !/^(\s|@keyframes|@media|\.xw)/.test(l))) assert.match(line, /^html\[data-site-theme="christmas"\]/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /--font-xmas-head/); assert.match(css, /--font-xmas-body/);
  assert.match(css, /max\(1em, 14px\)/);
  assert.match(css, /max\(1em, 17px\)/);
  // white text never sits on the (light) accent color
  assert.match(css, /\.hero-photo span[^{]*\{ background: var\(--xw-red\); color: #fff; \}/);
  assert.doesNotMatch(css, /\.(mp3|ogg|wav)\b/);
});

test("christmas world is a snow-and-presents toy that never hijacks real links", async () => {
  const js = await read("public/christmas-world.js");
  for (const needle of [/prefers-reduced-motion/, /isAdmin\(\)/, /INTERACTIVE/, /target\.closest\(INTERACTIVE\)/, /setInterval\(tick, 400\)/, /aria-hidden/, /localStorage/, /GIFTS = 5/]) assert.match(js, needle);
  for (const needle of [/document\.removeEventListener\("click"/, /removeEventListener\("pointermove"/, /removeEventListener\("resize"/, /cancelAnimationFrame/]) assert.match(js, needle);
  assert.doesNotMatch(js, /new Audio|AudioContext|\.(mp3|ogg|wav)\b/);
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest/);
});

test("the jumping santas never block the page and can be switched off", async () => {
  const [js, css] = await Promise.all([read("public/christmas-world.js"), read("app/theme-christmas.css")]);
  assert.match(css, /\.xw-santas \{[^}]*pointer-events: none/);
  assert.match(css, /\.xw-santas\[hidden\] \{ display: none; \}/);
  assert.match(js, /santas\.show\(lit\)/);
  assert.match(js, /santas\.stop\(\)/);
  // links and buttons are ruled out before a click can reach a santa
  assert.ok(js.indexOf("target.closest(INTERACTIVE)) return") < js.indexOf("santas.poke("));
  // the only place they move is the animation loop, which reduced motion never starts
  assert.equal(js.split("santas.step(").length, 2);
  assert.match(js, /if \(reduce\) draw\(\); else raf = requestAnimationFrame\(frame\)/);
});
