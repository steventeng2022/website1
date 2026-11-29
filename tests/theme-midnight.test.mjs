import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("midnight theme is a starry-observatory game, scoped, with real links left clickable", async () => {
  const [themes, layout, css, js] = await Promise.all([read("app/themes.ts"), read("app/layout.tsx"), read("app/theme-midnight.css"), read("public/midnight-world.js")]);
  assert.match(themes, /id: "midnight"[^\n]*scheme: "dark", animated: true/);
  assert.match(layout, /theme-midnight\.css/);
  assert.match(layout, /siteTheme\.id === "midnight" && <script src="\/midnight-world\.js/);
  assert.match(layout, /--font-night-head/);
  // the game: constellations, shooting-star wishes, moon phase, Konami, saved progress
  for (const needle of [/prefers-reduced-motion/, /isAdmin\(\)/, /INTERACTIVE/, /function checkUnlock/, /function selectStar/, /function wish/, /function spawnShooter/, /function setMoon/, /meteorShower/, /KONAMI/, /midnight-state/, /localStorage/, /removeEventListener/]) assert.match(js, needle);
  assert.match(js, /try \{[^}]*localStorage/);
  // the click handler hit-tests with the INTERACTIVE selector before treating a click as a star pick
  assert.match(js, /t\.closest\(INTERACTIVE\)\) return/);
  assert.match(js, /aria-hidden/);
  assert.doesNotMatch(js, /<script|eval\(|new Function|\.(mp3|ogg|wav)\b/);
  // reduced motion: static sky in css and js
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /\.mn \{[^}]*pointer-events: none/);
  // every page rule is scoped to the theme (game layer classes are .mn*)
  for (const line of css.split(/\r?\n/).filter(l => /\{\s*$/.test(l) && !/^(\s|@keyframes|@media|\.mn)/.test(l))) assert.match(line, /^html\[data-site-theme="midnight"\]/);
  for (const line of css.split(/\r?\n/).filter(l => /^html\[/.test(l))) assert.match(line, /^html\[data-site-theme="midnight"\]/);
  // typography and the readability floor
  assert.match(css, /--font-night-head/);
  assert.match(css, /--font-night-body/);
  assert.match(css, /max\(1em, 13px\)/);
});
