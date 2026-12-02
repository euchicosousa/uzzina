import { SHADCN_THEMES, type ShadcnThemeDefinition } from "./shadcn-themes";

export const SHADCN_STYLES = [
  { name: "maia", label: "Maia" },
  { name: "vega", label: "Vega" },
  { name: "nova", label: "Nova" },
  { name: "lyra", label: "Lyra" },
  { name: "mira", label: "Mira" },
  { name: "luma", label: "Luma" },
  { name: "sera", label: "Sera" },
  { name: "rhea", label: "Rhea" },
] as const;

export type ShadcnStyleName = (typeof SHADCN_STYLES)[number]["name"];

export const SHADCN_BASE_COLORS = [
  { name: "neutral", label: "Neutral" },
  { name: "stone", label: "Stone" },
  { name: "zinc", label: "Zinc" },
  { name: "gray", label: "Gray" },
  { name: "mauve", label: "Mauve" },
  { name: "olive", label: "Olive" },
  { name: "mist", label: "Mist" },
  { name: "taupe", label: "Taupe" },
] as const;

export type ShadcnBaseColorName = (typeof SHADCN_BASE_COLORS)[number]["name"];

export const BASE_COLOR_NAMES = new Set<string>(
  SHADCN_BASE_COLORS.map((c) => c.name),
);

export const SHADCN_RADII = [
  { name: "default", label: "Default", value: "" },
  { name: "none", label: "None", value: "0" },
  { name: "small", label: "Small", value: "0.45rem" },
  { name: "medium", label: "Medium", value: "0.625rem" },
  { name: "large", label: "Large", value: "0.875rem" },
] as const;

export type ShadcnRadiusName = (typeof SHADCN_RADII)[number]["name"];

export const SHADCN_MENU_COLORS = [
  { name: "default", label: "Default" },
  { name: "inverted", label: "Inverted" },
] as const;

export type ShadcnMenuColor = (typeof SHADCN_MENU_COLORS)[number]["name"];

export const SHADCN_MENU_APPEARANCES = [
  { name: "solid", label: "Solid" },
  { name: "translucent", label: "Translucent" },
] as const;

export type ShadcnMenuAppearance =
  (typeof SHADCN_MENU_APPEARANCES)[number]["name"];

export const SHADCN_MENU_ACCENTS = [
  { name: "subtle", label: "Subtle" },
  { name: "bold", label: "Bold" },
] as const;

export type ShadcnMenuAccent = (typeof SHADCN_MENU_ACCENTS)[number]["name"];

export type ColorMode = "light" | "dark" | "system";

export const GOOGLE_FONTS = [
  {
    name: "geist",
    label: "Geist",
    family: '"Geist", ui-sans-serif, system-ui, sans-serif',
    googleQuery: "Geist:wght@100..900",
  },
  {
    name: "inter",
    label: "Inter",
    family: '"Inter", ui-sans-serif, system-ui, sans-serif',
    googleQuery: "Inter:wght@100..900",
  },
  {
    name: "plus-jakarta-sans",
    label: "Plus Jakarta Sans",
    family: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    googleQuery: "Plus+Jakarta+Sans:wght@200..800",
  },
  {
    name: "dm-sans",
    label: "DM Sans",
    family: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
    googleQuery: "DM+Sans:ital,opsz,wght@0,9..40,100..900;1,9..40,100..900",
  },
  {
    name: "manrope",
    label: "Manrope",
    family: '"Manrope", ui-sans-serif, system-ui, sans-serif',
    googleQuery: "Manrope:wght@200..800",
  },
  {
    name: "outfit",
    label: "Outfit",
    family: '"Outfit", ui-sans-serif, system-ui, sans-serif',
    googleQuery: "Outfit:wght@100..900",
  },
  {
    name: "ibm-plex-sans",
    label: "IBM Plex Sans",
    family: '"IBM Plex Sans", ui-sans-serif, system-ui, sans-serif',
    googleQuery: "IBM+Plex+Sans:wght@300;400;500;600;700",
  },
  {
    name: "geist-mono",
    label: "Geist Mono",
    family: '"Geist Mono", ui-monospace, SFMono-Regular, monospace',
    googleQuery: "Geist+Mono:wght@100..900",
  },
] as const;

export type ShadcnFontName = (typeof GOOGLE_FONTS)[number]["name"];

export type AppearanceConfig = {
  mode: ColorMode;
  style: ShadcnStyleName;
  baseColor: ShadcnBaseColorName;
  theme: string;
  chartColor: string;
  font: ShadcnFontName;
  radius: ShadcnRadiusName;
  menuColor: ShadcnMenuColor;
  menuAppearance: ShadcnMenuAppearance;
  menuAccent: ShadcnMenuAccent;
};

/** Default preset matching `--preset bbVK0Dh` on ui.shadcn.com/create */
export const DEFAULT_APPEARANCE: AppearanceConfig = {
  mode: "system",
  style: "maia",
  baseColor: "neutral",
  theme: "neutral",
  chartColor: "neutral",
  font: "geist",
  radius: "default",
  menuColor: "inverted",
  menuAppearance: "solid",
  menuAccent: "subtle",
};

export const APPEARANCE_STORAGE_KEY = "uzzina-appearance";
export const LEGACY_THEME_STORAGE_KEY = "uzzina-theme";

const THEME_MAP = new Map<string, ShadcnThemeDefinition>(
  SHADCN_THEMES.map((t) => [t.name, t]),
);

export function getShadcnTheme(name: string): ShadcnThemeDefinition | undefined {
  return THEME_MAP.get(name);
}

/**
 * Matches shadcn/ui's `getThemesForBaseColor`:
 * returns the chosen base color itself plus all non-base accent themes.
 */
export function getThemesForBaseColor(
  baseColor: ShadcnBaseColorName,
): ShadcnThemeDefinition[] {
  return SHADCN_THEMES.filter(
    (t) => t.name === baseColor || !BASE_COLOR_NAMES.has(t.name),
  );
}

export function normalizeAppearance(
  partial?: Partial<AppearanceConfig> | null,
): AppearanceConfig {
  if (!partial) return { ...DEFAULT_APPEARANCE };

  const baseColor = SHADCN_BASE_COLORS.some((c) => c.name === partial.baseColor)
    ? (partial.baseColor as ShadcnBaseColorName)
    : DEFAULT_APPEARANCE.baseColor;

  const validThemes = getThemesForBaseColor(baseColor);
  const theme = validThemes.some((t) => t.name === partial.theme)
    ? (partial.theme as string)
    : baseColor;

  const chartColor = validThemes.some((t) => t.name === partial.chartColor)
    ? (partial.chartColor as string)
    : theme;

  const style = SHADCN_STYLES.some((s) => s.name === partial.style)
    ? (partial.style as ShadcnStyleName)
    : DEFAULT_APPEARANCE.style;

  const font = GOOGLE_FONTS.some((f) => f.name === partial.font)
    ? (partial.font as ShadcnFontName)
    : DEFAULT_APPEARANCE.font;

  const radius = SHADCN_RADII.some((r) => r.name === partial.radius)
    ? (partial.radius as ShadcnRadiusName)
    : DEFAULT_APPEARANCE.radius;

  const menuColor = SHADCN_MENU_COLORS.some((m) => m.name === partial.menuColor)
    ? (partial.menuColor as ShadcnMenuColor)
    : DEFAULT_APPEARANCE.menuColor;

  const menuAppearance = SHADCN_MENU_APPEARANCES.some(
    (m) => m.name === partial.menuAppearance,
  )
    ? (partial.menuAppearance as ShadcnMenuAppearance)
    : DEFAULT_APPEARANCE.menuAppearance;

  const menuAccent = SHADCN_MENU_ACCENTS.some(
    (m) => m.name === partial.menuAccent,
  )
    ? (partial.menuAccent as ShadcnMenuAccent)
    : DEFAULT_APPEARANCE.menuAccent;

  const mode: ColorMode =
    partial.mode === "light" ||
    partial.mode === "dark" ||
    partial.mode === "system"
      ? partial.mode
      : DEFAULT_APPEARANCE.mode;

  return {
    mode,
    style,
    baseColor,
    theme,
    chartColor,
    font,
    radius,
    menuColor,
    menuAppearance,
    menuAccent,
  };
}

export function resolveAppearanceVars(config: AppearanceConfig): {
  light: Record<string, string>;
  dark: Record<string, string>;
} {
  const baseDef =
    getShadcnTheme(config.baseColor) ?? getShadcnTheme("neutral")!;
  const themeDef = getShadcnTheme(config.theme) ?? baseDef;
  const chartDef = getShadcnTheme(config.chartColor) ?? themeDef;

  const light: Record<string, string> = {
    ...baseDef.cssVars.light,
    ...themeDef.cssVars.light,
  };
  const dark: Record<string, string> = {
    ...baseDef.cssVars.dark,
    ...themeDef.cssVars.dark,
  };

  for (let i = 1; i <= 5; i++) {
    const key = `chart-${i}`;
    if (chartDef.cssVars.light[key]) light[key] = chartDef.cssVars.light[key];
    if (chartDef.cssVars.dark[key]) dark[key] = chartDef.cssVars.dark[key];
  }

  if (config.menuAccent === "bold") {
    light.accent = light.primary;
    light["accent-foreground"] = light["primary-foreground"];
    dark.accent = dark.primary;
    dark["accent-foreground"] = dark["primary-foreground"];
  }

  if (config.radius !== "default") {
    const radiusDef = SHADCN_RADII.find((r) => r.name === config.radius);
    if (radiusDef?.value) {
      light.radius = radiusDef.value;
    }
  }

  const fontDef =
    GOOGLE_FONTS.find((f) => f.name === config.font) ?? GOOGLE_FONTS[0];
  light["font-sans"] = fontDef.family;
  light["font-heading"] = fontDef.family;

  return { light, dark };
}

function serializeVars(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([key, value]) => `  --${key}: ${value};`)
    .join("\n");
}

export function buildAppearanceCss(config: AppearanceConfig): string {
  const { light, dark } = resolveAppearanceVars(config);
  return [
    `:root {\n${serializeVars(light)}\n}`,
    `.dark {\n${serializeVars(dark)}\n}`,
    `[data-menu-color="inverted"] .cn-menu-target {\n${serializeVars(dark)}\n  color-scheme: dark;\n}`,
  ].join("\n\n");
}

const STYLE_TAG_ID = "shadcn-appearance-vars";

export function ensureGoogleFontLoaded(fontName: ShadcnFontName): void {
  if (typeof document === "undefined") return;
  const fontDef = GOOGLE_FONTS.find((f) => f.name === fontName);
  if (!fontDef) return;

  const linkId = `google-font-${fontDef.name}`;
  if (document.getElementById(linkId)) return;

  const link = document.createElement("link");
  link.id = linkId;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${fontDef.googleQuery}&display=swap`;
  document.head.appendChild(link);
}

export function applyAppearanceToDocument(
  config: AppearanceConfig,
  resolvedDark: boolean,
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  // Apply light/dark
  root.classList.remove("light", "dark");
  root.classList.add(resolvedDark ? "dark" : "light");

  // Apply active shadcn style class (e.g. .style-maia)
  for (const s of SHADCN_STYLES) {
    root.classList.remove(`style-${s.name}`);
  }
  root.classList.add(`style-${config.style}`);

  // Apply data attributes for menu/style selectors
  root.dataset.style = config.style;
  root.dataset.baseColor = config.baseColor;
  root.dataset.theme = config.theme;
  root.dataset.chartColor = config.chartColor;
  root.dataset.radius = config.radius;
  root.dataset.font = config.font;
  root.dataset.menuColor = config.menuColor;
  root.dataset.menuAppearance = config.menuAppearance;
  root.dataset.menuAccent = config.menuAccent;

  // Inject/update official CSS variables sheet
  let styleTag = document.getElementById(STYLE_TAG_ID) as HTMLStyleElement | null;
  if (!styleTag) {
    styleTag = document.createElement("style");
    styleTag.id = STYLE_TAG_ID;
    document.head.appendChild(styleTag);
  }
  styleTag.textContent = buildAppearanceCss(config);

  ensureGoogleFontLoaded(config.font);
}

export function readStoredAppearance(): AppearanceConfig {
  if (typeof window === "undefined") return { ...DEFAULT_APPEARANCE };
  try {
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (raw) {
      return normalizeAppearance(JSON.parse(raw) as Partial<AppearanceConfig>);
    }
    // Fallback to legacy light/dark preference if present
    const legacyTheme = window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    if (
      legacyTheme === "light" ||
      legacyTheme === "dark" ||
      legacyTheme === "system"
    ) {
      return normalizeAppearance({ mode: legacyTheme });
    }
  } catch {
    // Ignore malformed localStorage
  }
  return { ...DEFAULT_APPEARANCE };
}

export function persistAppearance(config: AppearanceConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(config));
    window.localStorage.setItem(LEGACY_THEME_STORAGE_KEY, config.mode);
  } catch {
    // Ignore storage quota errors
  }
}
