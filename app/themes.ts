// Single source of truth for site themes. The active theme is applied as CSS
// variables on <html>, overriding the defaults declared in globals.css/premium.css.
export type ThemeId = "classic" | "midnight" | "ocean" | "forest" | "sunset" | "rose" | "mono" | "mario" | "depth" | "abyss" | "christmas" | "miku";

export type ThemeDef = {
  id: ThemeId;
  name_zh: string;
  name_en: string;
  scheme: "light" | "dark";
  animated?: boolean;
  vars: { paper: string; ink: string; blue: string; line: string; muted: string; surface: string; surface2: string; surface3: string };
};

export const THEMES: ThemeDef[] = [
  { id: "classic", name_zh: "經典米白", name_en: "Classic", scheme: "light",
    vars: { paper: "#f7f7f2", ink: "#182225", blue: "#315df4", line: "#dddfd8", muted: "#666d68", surface: "#ffffff", surface2: "#faf8f1", surface3: "#eef0e9" } },
  { id: "midnight", name_zh: "午夜深色", name_en: "Midnight", scheme: "dark", animated: true,
    vars: { paper: "#0f1217", ink: "#e8ecf1", blue: "#6d8dff", line: "#2a313b", muted: "#98a2b0", surface: "#171c23", surface2: "#1b212a", surface3: "#222a35" } },
  { id: "ocean", name_zh: "海洋藍", name_en: "Ocean", scheme: "light", animated: true,
    vars: { paper: "#eef6fa", ink: "#0f2a3a", blue: "#0a7ea4", line: "#cfe0e9", muted: "#587283", surface: "#ffffff", surface2: "#f4fafc", surface3: "#e0eef5" } },
  { id: "forest", name_zh: "森林綠", name_en: "Forest", scheme: "dark", animated: true,
    vars: { paper: "#0b1d14", ink: "#eef7e6", blue: "#8be35a", line: "#2f5a3c", muted: "#a9c9ae", surface: "#12301f", surface2: "#173a26", surface3: "#1d4630" } },
  { id: "sunset", name_zh: "夕陽橘", name_en: "Sunset", scheme: "dark", animated: true,
    vars: { paper: "#1d0e1b", ink: "#fff1dc", blue: "#ff7a3d", line: "#5c2d4b", muted: "#dcbcb0", surface: "#2a1424", surface2: "#331a2d", surface3: "#402238" } },
  { id: "rose", name_zh: "玫瑰粉", name_en: "Rose", scheme: "light", animated: true,
    vars: { paper: "#fbf0f3", ink: "#2d1a22", blue: "#c2345f", line: "#efd5dd", muted: "#82606c", surface: "#ffffff", surface2: "#fdf6f8", surface3: "#f5e1e8" } },
  { id: "mono", name_zh: "極簡黑白", name_en: "Mono", scheme: "dark", animated: true,
    vars: { paper: "#000000", ink: "#f2f2f2", blue: "#ffffff", line: "#2c2c2c", muted: "#a0a0a0", surface: "#0d0d0d", surface2: "#131313", surface3: "#1c1c1c" } },
  { id: "mario", name_zh: "超級瑪利風", name_en: "Super Plumber (retro)", scheme: "light", animated: true,
    vars: { paper: "#9ad1ff", ink: "#1b1f3b", blue: "#e52521", line: "#1b1f3b", muted: "#3b4468", surface: "#ffffff", surface2: "#fff8e1", surface3: "#ffe9a8" } },
  { id: "abyss", name_zh: "海底世界", name_en: "Underwater", scheme: "dark", animated: true,
    vars: { paper: "#0b5a86", ink: "#eafcff", blue: "#2ee6d6", line: "#2f86aa", muted: "#a9dcee", surface: "#0e4a6f", surface2: "#115a82", surface3: "#166c97" } },
  { id: "depth", name_zh: "3D 立體空間", name_en: "Depth (3D)", scheme: "dark", animated: true,
    vars: { paper: "#070b1e", ink: "#e8ecff", blue: "#b3a6ff", line: "#26305f", muted: "#9aa3d6", surface: "#101736", surface2: "#151d44", surface3: "#1c2655" } },
  { id: "christmas", name_zh: "聖誕雪夜", name_en: "Christmas Eve", scheme: "dark", animated: true,
    vars: { paper: "#0a1624", ink: "#f4f7fb", blue: "#ff8a8a", line: "#2b4a3c", muted: "#b9c7d4", surface: "#0f2a20", surface2: "#133325", surface3: "#183d2c" } },
  { id: "miku", name_zh: "初音蔥綠派對", name_en: "Miku Party", scheme: "light", animated: true,
    vars: { paper: "#f2fffd", ink: "#10343a", blue: "#0e7a74", line: "#bfece6", muted: "#3f6a70", surface: "#ffffff", surface2: "#f7fffe", surface3: "#e2faf6" } },
];

export const DEFAULT_THEME: ThemeId = "classic";
export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export function getTheme(id: string): ThemeDef {
  return THEMES.find(theme => theme.id === id) ?? THEMES[0];
}

export function themeStyle(id: string, accent: string | null): Record<string, string> {
  const theme = getTheme(id);
  const v = theme.vars;
  return {
    "--paper": v.paper, "--ink": v.ink, "--blue": accent && HEX_COLOR.test(accent) ? accent : v.blue,
    "--line": v.line, "--muted": v.muted, "--surface": v.surface, "--surface-2": v.surface2, "--surface-3": v.surface3,
  };
}
