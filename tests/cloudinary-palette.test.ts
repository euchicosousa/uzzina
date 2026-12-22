import { describe, expect, test } from "bun:test";
import {
  buildCloudinaryPalette,
  type CloudinaryPalette,
  type ColorResolver,
  contrastRatio,
  type Rgb,
} from "../app/components/features/media/cloudinary-palette";
import { UZZINA_BASES, UZZINA_PRIMARIES } from "../app/lib/uzzina-themes";
import { oklchToHex, parseOklchString } from "../app/utils/color";

const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

// Stands in for the browser canvas, for the oklch() strings used by the themes.
const resolve: ColorResolver = (css, backdrop) => {
  const color = parseOklchString(css);
  if (!color) return null;
  const alpha = Number(css.match(/\/\s*([\d.]+)%/)?.[1] ?? 100) / 100;
  return rgb(oklchToHex(color.h, color.c, color.l)).map((v, i) =>
    Math.round(v * alpha + backdrop[i] * (1 - alpha)),
  ) as Rgb;
};

const pairs: [keyof CloudinaryPalette, keyof CloudinaryPalette][] = [
  ["textDark", "window"],
  ["textDark", "sourceBg"],
  ["link", "window"],
  ["link", "sourceBg"],
  ["textLight", "action"],
  ["menuIcons", "window"],
  ["menuIcons", "sourceBg"],
  ["error", "window"],
  ["error", "sourceBg"],
];

describe("Cloudinary widget palette", () => {
  test("keeps text readable in every base, accent and mode", () => {
    const lowest = new Map<string, number>();
    for (const base of UZZINA_BASES) {
      for (const primary of UZZINA_PRIMARIES) {
        for (const mode of ["light", "dark"] as const) {
          const tokens: Record<string, string> = {
            ...base[mode],
            ...primary[mode],
          };
          const palette = buildCloudinaryPalette(
            (name) => tokens[name.slice(2)] ?? "",
            resolve,
            mode === "dark",
          );
          expect(palette.window).toBe(
            oklchHex(tokens.background).toLowerCase(),
          );
          for (const [fg, bg] of pairs) {
            const ratio = contrastRatio(rgb(palette[fg]), rgb(palette[bg]));
            const key = `${mode} ${fg}/${bg}`;
            lowest.set(key, Math.min(ratio, lowest.get(key) ?? 21));
          }
        }
      }
    }
    for (const [key, ratio] of lowest) {
      console.log(key, ratio.toFixed(2));
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("falls back to the fixed colors when a token cannot be resolved", () => {
    const palette = buildCloudinaryPalette(() => "", resolve, false);
    expect(palette.window).toBe("#ffffff");
    expect(palette.action).toBe("#18181b");
  });
});

function oklchHex(css: string) {
  const color = parseOklchString(css);
  return color ? oklchToHex(color.h, color.c, color.l) : "";
}
