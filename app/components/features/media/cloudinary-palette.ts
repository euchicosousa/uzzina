// The upload widget lives in a cross-origin iframe: it cannot read our CSS
// variables, so the theme tokens are resolved to hex when the window opens.

export type Rgb = [number, number, number];

/** Turns any CSS color into sRGB, composited over `backdrop`. */
export type ColorResolver = (css: string, backdrop: Rgb) => Rgb | null;

const MIN_CONTRAST = 4.5;

const FALLBACK_PALETTES = {
  light: {
    window: "#ffffff",
    sourceBg: "#f4f4f5",
    windowBorder: "#e4e4e7",
    tabIcon: "#18181b",
    inactiveTabIcon: "#71717a",
    menuIcons: "#71717a",
    link: "#18181b",
    action: "#18181b",
    inProgress: "#18181b",
    complete: "#22c55e",
    error: "#ef4444",
    textDark: "#09090b",
    textLight: "#ffffff",
  },
  dark: {
    window: "#09090b",
    sourceBg: "#18181b",
    windowBorder: "#27272a",
    tabIcon: "#fafafa",
    inactiveTabIcon: "#a1a1aa",
    menuIcons: "#a1a1aa",
    link: "#fafafa",
    action: "#fafafa",
    inProgress: "#fafafa",
    complete: "#22c55e",
    error: "#ef4444",
    textDark: "#fafafa",
    textLight: "#09090b",
  },
};

export type CloudinaryPalette = (typeof FALLBACK_PALETTES)["light"];

function toHex(rgb: Rgb): string {
  return `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const luminance = (rgb: Rgb) => {
    const [r, g, bl] = rgb.map((v) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

/** Moves `color` towards `target` only as far as needed to stay readable. */
function readableOn(color: Rgb, target: Rgb, backgrounds: Rgb[]): Rgb {
  for (let step = 0; step < 10; step++) {
    const mixed = color.map((v, i) =>
      Math.round(v + ((target[i] - v) * step) / 10),
    ) as Rgb;
    if (backgrounds.every((bg) => contrastRatio(mixed, bg) >= MIN_CONTRAST)) {
      return mixed;
    }
  }
  return target;
}

export function buildCloudinaryPalette(
  readToken: (name: string) => string,
  resolve: ColorResolver,
  isDark: boolean,
): CloudinaryPalette {
  const fallback = FALLBACK_PALETTES[isDark ? "dark" : "light"];
  const token = (name: string, backdrop: Rgb) => {
    const css = readToken(name).trim();
    return css ? resolve(css, backdrop) : null;
  };

  const windowBg = token("--background", isDark ? [0, 0, 0] : [255, 255, 255]);
  if (!windowBg) return fallback;
  const sourceBg = token("--muted", windowBg);
  const border = token("--border", windowBg);
  const foreground = token("--foreground", windowBg);
  const mutedForeground = token("--muted-foreground", windowBg);
  const primary = token("--primary", windowBg);
  const primaryForeground = token("--primary-foreground", windowBg);
  const destructive = token("--destructive", windowBg);
  if (
    !sourceBg ||
    !border ||
    !foreground ||
    !mutedForeground ||
    !primary ||
    !primaryForeground ||
    !destructive
  ) {
    return fallback;
  }

  const surfaces = [windowBg, sourceBg];
  const accent = readableOn(primary, foreground, surfaces);
  const muted = toHex(readableOn(mutedForeground, foreground, surfaces));
  const black: Rgb = [0, 0, 0];
  const white: Rgb = [255, 255, 255];
  const onAccent =
    contrastRatio(primaryForeground, accent) >= MIN_CONTRAST
      ? primaryForeground
      : contrastRatio(black, accent) > contrastRatio(white, accent)
        ? black
        : white;

  return {
    window: toHex(windowBg),
    sourceBg: toHex(sourceBg),
    windowBorder: toHex(border),
    tabIcon: toHex(accent),
    inactiveTabIcon: muted,
    menuIcons: muted,
    link: toHex(accent),
    action: toHex(accent),
    inProgress: toHex(accent),
    // The theme has no success token.
    complete: fallback.complete,
    error: toHex(readableOn(destructive, foreground, surfaces)),
    textDark: toHex(foreground),
    textLight: toHex(onAccent),
  };
}

/** Canvas handles oklch() and color-mix() without a parser of our own. */
function createCanvasResolver(): ColorResolver {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  return (css, backdrop) => {
    if (!context) return null;
    // An unsupported color leaves fillStyle untouched.
    context.fillStyle = "#010203";
    context.fillStyle = css;
    if (context.fillStyle === "#010203") return null;
    context.fillStyle = toHex(backdrop);
    context.fillRect(0, 0, 1, 1);
    context.fillStyle = css;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
  };
}

export function readCloudinaryPalette(): CloudinaryPalette {
  const root = document.documentElement;
  const styles = getComputedStyle(root);
  return buildCloudinaryPalette(
    (name) => styles.getPropertyValue(name),
    createCanvasResolver(),
    root.classList.contains("dark"),
  );
}
