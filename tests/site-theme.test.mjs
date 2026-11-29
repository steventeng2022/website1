import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("admin can switch the whole-site theme", async () => {
  const [layout, page, actions, database, themes, docLang] = await Promise.all([
    read("app/layout.tsx"), read("app/admin/page.tsx"), read("app/admin/actions.ts"), read("db/theme.ts"), read("app/themes.ts"), read("app/document-language.tsx"),
  ]);
  assert.match(layout, /themeStyle\(themeSettings\.theme, themeSettings\.accent\)/);
  assert.match(layout, /siteTheme=\{siteTheme\.id\}/);
  assert.match(docLang, /data-site-theme=/);
  assert.match(page, /id: "theme"/);
  assert.match(page, /action=\{updateThemeAction\}/);
  assert.match(actions, /revalidatePath\("\/", "layout"\)/);
  assert.match(actions, /requireAdmin|auditedAdmin\("?´æ?ç¶²ç?ä¸»é?"/);
  assert.match(database, /CREATE TABLE IF NOT EXISTS site_theme/);
  assert.match(themes, /midnight/);
});

test("mario theme is animated, scoped, and has a runner with easter eggs", async () => {
  const [css, themes, layout, js] = await Promise.all([read("app/theme-mario.css"), read("app/themes.ts"), read("app/layout.tsx"), read("public/mario-world.js")]);
  assert.match(themes, /id: "mario"/);
  assert.match(layout, /theme-mario\.css/);
  assert.match(layout, /siteTheme\.id === "mario" && <><script src="\/mario-world\.js/);
  assert.match(css, /@keyframes mario-clouds/);
  assert.match(css, /@keyframes mario-coin/);
  for (const line of css.split(/\r?\n/).filter(l => /\{\s*$/.test(l) && !/^(\s|@keyframes|@media|\.mw-)/.test(l))) assert.match(line, /^html\[data-site-theme="mario"\]/);
  // runner behaviour: autopilot, stomping, coins, flag, Konami star, reduced-motion
  for (const needle of [/function autopilot/, /stomp|P\.vy < 0 && P\.y > c\.h/, /KONAMI/, /fireworks/, /coinShower/, /prefers-reduced-motion/, /isOn\(\)/, /sessionStorage/]) assert.match(js, needle);
  assert.doesNotMatch(js, /\.(mp3|ogg|wav)/);
});

test("underwater (abyss) theme dives with scroll and keeps links clickable", async () => {
  const [themes, layout, css, js] = await Promise.all([read("app/themes.ts"), read("app/layout.tsx"), read("app/theme-abyss.css"), read("public/sea-world.js")]);
  assert.match(themes, /id: "abyss"/);
  assert.match(layout, /theme-abyss\.css/);
  assert.match(layout, /siteTheme\.id === "abyss" && <script src="\/sea-world\.js/);
  for (const needle of [/--sea-depth/, /prefers-reduced-motion/, /isAdmin\(\)/, /INTERACTIVE/, /releaseWhale/, /openChest/, /KONAMI/, /sessionStorage/]) assert.match(js, needle);
  assert.doesNotMatch(js, /<script|eval\(|new Function|\.(mp3|ogg|wav)\b/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  for (const line of css.split(/\r?\n/).filter(l => /\{\s*$/.test(l) && !/^(\s|@keyframes|@media|\.sea|\.fw)/.test(l))) assert.match(line, /^html\[data-site-theme="abyss"\]/);
});

test("depth (3D) theme is registered, loads its own assets, and degrades safely", async () => {
  const [themes, layout, css, js] = await Promise.all([read("app/themes.ts"), read("app/layout.tsx"), read("app/theme-depth.css"), read("public/depth-world.js")]);
  assert.match(themes, /id: "depth"/);
  assert.match(layout, /theme-depth\.css/);
  assert.match(layout, /siteTheme\.id === "depth" && <script src="\/depth-world\.js/);
  for (const needle of [/prefers-reduced-motion/, /isAdmin\(\)/, /innerWidth >= 900/, /d3-flat/, /focusin/, /translate3d/, /scrollToIndex/]) assert.match(js, needle);
  assert.doesNotMatch(js, /<script|eval\(|new Function/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /html\.d3-on main\.home-shell/);
  for (const line of css.split(/\r?\n/).filter(l => /\{\s*$/.test(l) && !/^(\s|@keyframes|@media|@supports|\.d3-|html\.d3-on)/.test(l))) assert.match(line, /^html\[data-site-theme="depth"\]/);
});

test("mario theme has a playable side-scrolling home with an accessible classic fallback", async () => {
  const [game, css, world, layout] = await Promise.all([read("public/mario-game.js"), read("public/mario-game.css"), read("public/mario-world.js"), read("app/layout.tsx")]);
  assert.match(layout, /mario-game\.js/);
  assert.match(world, /window\.__mwKit/);
  for (const needle of [/prefers-reduced-motion/, /location\.pathname === "\/"/, /cloneNode\(true\)/, /role", "dialog"/, /aria-modal/, /mw-classic/, /tryEnterPipe/, /reachFlag/, /hitBlock/, /Escape/]) assert.match(game, needle);
  assert.doesNotMatch(game, /innerHTML\s*=\s*(?!"")[^;]*\b(?:src|clone|content)\b/);
  assert.match(css, /\.mwg-dialog/);
  assert.match(css, /html\.mw-game-on main\.home-shell/);
  assert.doesNotMatch(game + css, /\.(mp3|ogg|wav)\b/);
});

test("each animated theme has its own typeface and a readable text-size floor", async () => {
  const [layout, mario, depth, abyss] = await Promise.all([read("app/layout.tsx"), read("app/theme-mario.css"), read("app/theme-depth.css"), read("app/theme-abyss.css")]);
  for (const f of ["Pixelify_Sans", "Orbitron", "Space_Grotesk", "Fredoka", "Nunito"]) assert.match(layout, new RegExp(f));
  assert.match(mario, /--font-pixel-body/);
  assert.match(depth, /--font-tech-head/);
  assert.match(abyss, /--font-sea-head/);
  for (const css of [mario, depth, abyss]) assert.match(css, /max\(1em, 1[34]px\)/);
  // Mario no longer sets running text in 7-10px pixel type
  assert.doesNotMatch(mario, /font: (7|8|9|10)px[^;]*var\(--mw-pixel\)/);
});

test("forest theme is a firefly-grove game, scoped, with real links left clickable", async () => {
  const [themes, layout, css, js] = await Promise.all([read("app/themes.ts"), read("app/layout.tsx"), read("app/theme-forest.css"), read("public/forest-world.js")]);
  assert.match(themes, /id: "forest"[^\n]*scheme: "dark", animated: true/);
  assert.match(layout, /theme-forest\.css/);
  assert.match(layout, /siteTheme\.id === "forest" && <script src="\/forest-world\.js/);
  for (const needle of [/prefers-reduced-motion/, /isAdmin\(\)/, /INTERACTIVE/, /catchFly/, /function plant/, /function awaken/, /aurorae/, /KONAMI/, /sessionStorage/]) assert.match(js, needle);
  assert.doesNotMatch(js, /<script|eval\(|new Function|\.(mp3|ogg|wav)\b/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  for (const line of css.split(/\r?\n/).filter(l => /\{\s*$/.test(l) && !/^(\s|@keyframes|@media|\.fw)/.test(l))) assert.match(line, /^html\[data-site-theme="forest"\]/);
});
