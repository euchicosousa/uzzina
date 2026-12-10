import {
  DEFAULT_BASE_ID,
  DEFAULT_PRIMARY_ID,
  getThemeBase,
  getThemePrimary,
  isThemeBaseId,
  isThemePrimaryId,
  type ThemeBaseId,
  type ThemePrimaryId,
} from "./uzzina-themes";

export type ColorMode = "light" | "dark" | "system";
export type MenuAppearance = "solid" | "translucent";

export const MENU_APPEARANCES: readonly MenuAppearance[] = [
  "solid",
  "translucent",
] as const;

export interface AppearanceConfig {
  mode: ColorMode;
  baseColor: ThemeBaseId;
  primaryColor: ThemePrimaryId;
  menuAppearance: MenuAppearance;
}

export const DEFAULT_APPEARANCE: AppearanceConfig = {
  mode: "system",
  baseColor: DEFAULT_BASE_ID,
  primaryColor: DEFAULT_PRIMARY_ID,
  menuAppearance: "solid",
};

export const APPEARANCE_STORAGE_KEY = "uzzina-appearance";
export const LEGACY_THEME_STORAGE_KEY = "uzzina-theme";

function isColorMode(value: unknown): value is ColorMode {
  return value === "light" || value === "dark" || value === "system";
}

function isMenuAppearance(value: unknown): value is MenuAppearance {
  return value === "solid" || value === "translucent";
}

export function normalizeAppearance(
  raw: Partial<AppearanceConfig> | null | undefined,
): AppearanceConfig {
  const partial = (raw ?? {}) as Partial<AppearanceConfig> & {
    theme?: unknown;
  };
  const mode = isColorMode(partial.mode)
    ? partial.mode
    : DEFAULT_APPEARANCE.mode;
  const baseColor = isThemeBaseId(partial.baseColor)
    ? partial.baseColor
    : DEFAULT_APPEARANCE.baseColor;
  const primaryColor = isThemePrimaryId(partial.primaryColor)
    ? partial.primaryColor
    : isThemePrimaryId(partial.theme)
      ? partial.theme
      : DEFAULT_APPEARANCE.primaryColor;
  const menuAppearance = isMenuAppearance(partial.menuAppearance)
    ? partial.menuAppearance
    : DEFAULT_APPEARANCE.menuAppearance;

  return {
    mode,
    baseColor,
    primaryColor,
    menuAppearance,
  };
}

function buildModeCssVars(
  config: AppearanceConfig,
  mode: "light" | "dark",
): Record<string, string> {
  const base = getThemeBase(config.baseColor)[mode];
  const primary = getThemePrimary(config.primaryColor)[mode];
  const fg = base.foreground;
  return {
    ...base,
    "card-foreground": fg,
    "popover-foreground": fg,
    "secondary-foreground": fg,
    "accent-foreground": fg,
    ...primary,
  };
}

const STYLE_TAG_ID = "uzzina-appearance-vars";

function formatCssBlock(
  selector: string,
  vars: Record<string, string>,
): string {
  const lines = Object.entries(vars).map(([k, v]) => `  --${k}: ${v};`);
  return `${selector} {\n${lines.join("\n")}\n}`;
}

export function applyAppearanceToDocument(
  config: AppearanceConfig,
  isDark: boolean,
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  root.classList.toggle("dark", isDark);
  root.dataset.baseColor = config.baseColor;
  root.dataset.primaryColor = config.primaryColor;
  root.dataset.menuAppearance = config.menuAppearance;

  const lightVars = buildModeCssVars(config, "light");
  const darkVars = buildModeCssVars(config, "dark");

  let styleEl = document.getElementById(
    STYLE_TAG_ID,
  ) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = STYLE_TAG_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = [
    formatCssBlock(":root", lightVars),
    formatCssBlock(".dark", darkVars),
  ].join("\n");
}

export function readStoredAppearance(): AppearanceConfig {
  if (typeof window === "undefined") return DEFAULT_APPEARANCE;
  try {
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppearanceConfig>;
      return normalizeAppearance(parsed);
    }
    const legacyMode = window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    if (isColorMode(legacyMode)) {
      return { ...DEFAULT_APPEARANCE, mode: legacyMode };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_APPEARANCE;
}

export function persistAppearance(config: AppearanceConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(config));
    window.localStorage.setItem(LEGACY_THEME_STORAGE_KEY, config.mode);
  } catch {
    // ignore storage errors
  }
}
