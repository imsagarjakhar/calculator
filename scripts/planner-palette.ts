import type { Plugin } from "postcss";

// Bridge the original light-only planner styles, including the shared bkp
// stylesheets. Keep charts, alpha overlays and print output independent.
function darkTone(hex: string, property: string) {
  const rgb =
    hex.length === 4
      ? hex
          .slice(1)
          .split("")
          .map((x) => x + x)
          .join("")
      : hex.slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(rgb.slice(i, i + 2), 16));
  const level = (r * 3 + g * 6 + b) / 10;
  const text = /^(color|fill|stroke|caret-color|accent-color)$/.test(property);
  const edge = /^(border|outline|box-shadow)/.test(property);
  const hue =
    r > b + 10 && r > g + 6
      ? g > b + 15
        ? "gold"
        : "red"
      : b > g + 8
        ? r > g + 3
          ? "purple"
          : "blue"
        : g > r + 9
          ? "green"
          : "neutral";
  if (text) {
    if (level > 185) return hex;
    if (level < 45) return "#ecf3ff";
    return {
      green: property === "color" ? "var(--lime, #b5ed6e)" : "#b5ed6e",
      gold: "#ffc676",
      red: "#ff9999",
      blue: "#97ccff",
      purple: "#c6aaff",
      neutral: level < 72 ? "#e5eeff" : "#b5c2d6",
    }[hue];
  }
  if (edge) return level > 165 ? "#37475c" : hex;
  if (level < 170) return hex;
  if (level > 249) return "#161e2b";
  return {
    green: "#193a35",
    red: "#42252f",
    gold: "#382f24",
    purple: "#2d2746",
    blue: "#1d304b",
    neutral: level > 240 ? "#1c2738" : "#263347",
  }[hue];
}
export const plannerPalette: Plugin = {
  postcssPlugin: "planner-palette",
  Once(root) {
    root.walkDecls((decl) => {
      const file = decl.source?.input.file;
      if (
        !file ||
        /(midnight|investment-hero)\.css$/.test(file) ||
        file.includes("node_modules")
      )
        return;
      const prop = decl.prop;
      if (
        !/^(color$|fill$|stroke$|background|outline|border|box-shadow|accent-color|caret-color)/.test(
          prop,
        ) ||
        /url\(|light-dark\(/.test(decl.value)
      )
        return;
      decl.value = decl.value.replace(
        /#[\da-f]{6}\b|#[\da-f]{3}\b|\bwhite\b|\bblack\b/gi,
        (original) => {
          const value =
            original === "white"
              ? "#fff"
              : original === "black"
                ? "#000"
                : original;
          const dark = darkTone(value, prop);
          return dark === value ? original : `light-dark(${original}, ${dark})`;
        },
      );
      if (/^(color|stroke|fill|caret-color|accent-color)$/.test(prop))
        decl.value = decl.value.replace(
          /var\(--(studio-accent|accent|spending)\)/g,
          "light-dark($&, var(--lime))",
        );
    });
  },
};
