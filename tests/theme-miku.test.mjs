import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("miku theme is registered and loads its own css, script and typeface", async () => {
  const [themes, layout] = await Promise.all([read("app/themes.ts"), read("app/layout.tsx")]);
  assert.match(themes, /id: "miku"[^\n]*scheme: "light", animated: true/);
  assert.match(themes, /\| "miku"/);
  assert.match(layout, /theme-miku\.css/);
  assert.match(layout, /siteTheme\.id === "miku" && <script src="\/miku-world\.js/);
  assert.match(layout, /--font-miku-head/);
});

test("miku css is scoped to the theme, readable, and respects reduced motion", async () => {
  const css = await read("app/theme-miku.css");
  for (const line of css.split(/\r?\n/).filter(l => /\{\s*$/.test(l) && !/^(\s|@keyframes|@media|\.mk)/.test(l))) assert.match(line, /^html\[data-site-theme="miku"\]/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /--font-miku-head/);
  assert.match(css, /max\(1em, 14px\)/);
  assert.match(css, /max\(1em, 17px\)/);
  assert.doesNotMatch(css, /\.(mp3|ogg|wav|png|jpe?g|gif)\b/); // no audio, no borrowed artwork
});

test("miku world is a confetti toy that never hijacks real links", async () => {
  const js = await read("public/miku-world.js");
  for (const needle of [/prefers-reduced-motion/, /isAdmin\(\)/, /INTERACTIVE/, /target\.closest\(INTERACTIVE\)/, /setInterval\(tick, 400\)/, /aria-hidden/, /localStorage/, /GOAL = 39/]) assert.match(js, needle);
  for (const needle of [/document\.removeEventListener\("click"/, /removeEventListener\("pointermove"/, /removeEventListener\("resize"/, /cancelAnimationFrame/]) assert.match(js, needle);
  assert.doesNotMatch(js, /new Audio|AudioContext|\.(mp3|ogg|wav|png|jpe?g)\b/);
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest/);
});
