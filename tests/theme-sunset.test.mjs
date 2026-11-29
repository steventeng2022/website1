import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("sunset theme is a retro road-trip driving toy, scoped, with real links left clickable", async () => {
  const [themes, layout, css, js] = await Promise.all([read("app/themes.ts"), read("app/layout.tsx"), read("app/theme-sunset.css"), read("public/sunset-world.js")]);
  assert.match(themes, /id: "sunset"[^\n]*scheme: "dark", animated: true/);
  assert.match(layout, /theme-sunset\.css/);
  assert.match(layout, /siteTheme\.id === "sunset" && <script src="\/sunset-world\.js/);
  assert.match(layout, /--font-sun-head/);
  assert.match(layout, /--font-sun-body/);
  for (const needle of [/prefers-reduced-motion/, /isAdmin\(\)/, /INTERACTIVE/, /function honk/, /function collect/, /function unlockMotel/, /function spawnItem/, /sunset-state/, /localStorage/, /setInterval\(tick, 400\)/, /aria-hidden/, /removeEventListener/, /visibilitychange/]) assert.match(js, needle);
  assert.doesNotMatch(js, /<script|eval\(|new Function|\.(mp3|ogg|wav)\b|AudioContext/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /pointer-events: none/);
});

const topLevel = text => { const out = []; let depth = 0, cur = ""; for (const ch of text) { if (ch === "(" || ch === "[") depth++; if (ch === ")" || ch === "]") depth--; if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };

test("sunset css is fully scoped and keeps a readable text floor", async () => {
  const css = await read("app/theme-sunset.css");
  const body = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  let checked = 0;
  for (const m of body.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
    const selectors = m[1].trim();
    if (selectors.startsWith("@")) continue;
    for (const sel of topLevel(selectors)) {
      checked++;
      assert.match(sel, /^(html\[data-site-theme="sunset"\]|\.ss(-|\b|\s|\.|:))/, `unscoped selector: ${sel}`);
    }
  }
  assert.ok(checked > 100);
  assert.match(css, /font-size: max\(1em, 13px\) !important/);
  assert.match(css, /font-size: max\(1em, 16px\) !important/);
  assert.match(css, /var\(--font-sun-head/);
  assert.match(css, /var\(--font-sun-body/);
  for (const m of css.matchAll(/(?<![\w-])font(?:-size)?: [^;}]*?\b(\d+(?:\.\d+)?)px/g)) assert.ok(Number(m[1]) >= 13, `tiny text: ${m[0]}`);
});

test("sunset game hit-tests clicks so normal site clicks still work", async () => {
  const js = await read("public/sunset-world.js");
  const handler = js.slice(js.indexOf("function onClick"), js.indexOf("function onMove"));
  assert.match(handler, /t\.closest\(INTERACTIVE\)\) return/);
  assert.match(js, /const INTERACTIVE = "a,button,input,textarea,select,label,summary,\[role=button\],\[contenteditable\]/);
  assert.match(js, /pointermove/);
});
