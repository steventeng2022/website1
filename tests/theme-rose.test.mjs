import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("rose theme is registered and loads its own css, script and typefaces", async () => {
  const [themes, layout] = await Promise.all([read("app/themes.ts"), read("app/layout.tsx")]);
  assert.match(themes, /id: "rose"[^\n]*scheme: "light", animated: true/);
  assert.match(layout, /theme-rose\.css/);
  assert.match(layout, /siteTheme\.id === "rose" && <script src="\/rose-world\.js/);
  for (const f of ["Playfair_Display", "Crimson_Pro", "Caveat"]) assert.match(layout, new RegExp(f));
  for (const v of ["--font-rose-head", "--font-rose-body", "--font-rose-hand"]) assert.match(layout, new RegExp(v));
});

test("rose css is scoped to the theme, readable, and respects reduced motion", async () => {
  const css = await read("app/theme-rose.css");
  for (const line of css.split(/\r?\n/).filter(l => /\{\s*$/.test(l) && !/^(\s|@keyframes|@media|\.rs)/.test(l))) assert.match(line, /^html\[data-site-theme="rose"\]/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /--font-rose-head/); assert.match(css, /--font-rose-body/); assert.match(css, /--font-rose-hand/);
  assert.match(css, /max\(1em, 14px\)/); // readability floor
  assert.match(css, /max\(1em, 18px\)/);
  for (const needle of [/\.rs-sheet/, /\.rs-tray/, /\.rs-sticker/, /\.rs-card/, /\.rs-env/, /\.rs-petal/, /touch-action: none/, /!important/]) assert.match(css, needle);
  assert.doesNotMatch(css, /\.(mp3|ogg|wav)\b/);
});

test("rose world is a drag-and-drop scrapbook toy that never hijacks real links", async () => {
  const js = await read("public/rose-world.js");
  for (const needle of [/prefers-reduced-motion/, /isAdmin\(\)/, /INTERACTIVE/, /t\.closest\(INTERACTIVE\)/, /setInterval\(tick, 400\)/, /pointerdown/, /pointermove/, /pointerup/, /pointercancel/, /dblclick/, /localStorage/, /rose-state/, /MAX = 40/, /function place/, /function press/, /function sendLetter/, /scrollX/, /aria-hidden/]) assert.match(js, needle);
  // listeners are removed again on teardown, and the route watcher rebuilds
  for (const needle of [/removeEventListener\("pointermove"/, /document\.removeEventListener\("click"/, /stop\(\)/, /rose\.path !== location\.pathname/]) assert.match(js, needle);
  // storage access is guarded; the note is local only and says so
  assert.match(js, /try \{[^}]*localStorage/);
  assert.match(js, /never sent anywhere/);
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon|<script|eval\(|new Function|\.(mp3|ogg|wav)\b/);
  assert.doesNotMatch(js, /Audio\(/);
});
