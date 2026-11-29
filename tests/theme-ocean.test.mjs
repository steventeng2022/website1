import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = file => readFile(new URL(`../${file}`, import.meta.url), "utf8");

test("ocean theme is a sailing-voyage game, scoped, with real links left clickable", async () => {
  const [themes, layout, css, js] = await Promise.all([read("app/themes.ts"), read("app/layout.tsx"), read("app/theme-ocean.css"), read("public/ocean-world.js")]);
  assert.match(themes, /id: "ocean"[^\n]*scheme: "light", animated: true/);
  assert.match(layout, /theme-ocean\.css/);
  assert.match(layout, /siteTheme\.id === "ocean" && <script src="\/ocean-world\.js/);
  for (const needle of [/prefers-reduced-motion/, /isAdmin\(\)/, /\/admin/, /INTERACTIVE/, /function collect/, /function dolphin/, /function lightUp/, /function gust/, /ocean-state/, /visibilitychange/]) assert.match(js, needle);
  assert.doesNotMatch(js, /<script|eval\(|new Function|\.(mp3|ogg|wav)\b/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /font-size: max\(1em, 13px\) !important/);
  assert.match(css, /pointer-events: none/);
  assert.match(css, /--font-ocean-head/);
  for (const line of css.split(/\r?\n/).filter(l => /\{\s*$/.test(l) && !/^(\s|@keyframes|@media|\.oc)/.test(l))) assert.match(line, /^html\[data-site-theme="ocean"\]/);
});
