import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("theme game panels step aside when they cover a link, button or tab", async () => {
  const [layout, js, css] = await Promise.all([read("app/layout.tsx"), read("public/theme-hud.js"), read("app/theme.css")]);
  assert.match(layout, /siteTheme\.id !== "classic" && <script src="\/theme-hud\.js/);
  for (const needle of [/\[class\$='-ui'\] > \*/, /\.rs-tray/, /main \[role='tab'\]/, /hud-dodge/, /\/admin/, /"classic"/]) assert.match(js, needle);
  assert.match(css, /\.hud-dodge, \.hud-dodge \* \{ pointer-events: none !important; \}/);
  assert.match(css, /prefers-reduced-motion/);
});

test("themed project-count callouts keep inner padding", async () => {
  const css = await read("app/theme.css");
  assert.match(css, /html\[data-site-theme\]:not\(\[data-site-theme="classic"\]\) \.about-portfolio-callout \{ padding: 16px 20px; \}/);
});
