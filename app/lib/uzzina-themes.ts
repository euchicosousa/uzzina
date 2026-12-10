export interface BaseTokenSet {
  background: string;
  card: string;
  popover: string;
  secondary: string;
  muted: string;
  accent: string;
  border: string;
  input: string;
  foreground: string;
  "muted-foreground": string;
  destructive: string;
}

export interface PrimaryTokenSet {
  primary: string;
  "primary-foreground": string;
  ring: string;
}

export const UZZINA_BASES = [
  {
    id: "neutral",
    label: "Neutral",
    light: {
      background: "oklch(1 0 0)",
      card: "oklch(1 0 0)",
      popover: "oklch(1 0 0)",
      secondary: "oklch(0.97 0 0)",
      muted: "oklch(0.97 0 0)",
      accent: "oklch(0.97 0 0)",
      border: "oklch(0.922 0 0)",
      input: "oklch(0.922 0 0)",
      foreground: "oklch(0.145 0 0)",
      "muted-foreground": "oklch(0.556 0 0)",
      destructive: "oklch(0.577 0.245 27.325)",
    },
    dark: {
      background: "oklch(0.145 0 0)",
      card: "oklch(0.205 0 0)",
      popover: "oklch(0.205 0 0)",
      secondary: "oklch(0.269 0 0)",
      muted: "oklch(0.269 0 0)",
      accent: "oklch(0.269 0 0)",
      border: "oklch(1 0 0 / 10%)",
      input: "oklch(1 0 0 / 15%)",
      foreground: "oklch(0.985 0 0)",
      "muted-foreground": "oklch(0.708 0 0)",
      destructive: "oklch(0.704 0.191 22.216)",
    },
  },
  {
    id: "stone",
    label: "Stone",
    light: {
      background: "oklch(0.956 0.009 58)",
      card: "oklch(0.978 0.005 58)",
      popover: "oklch(1 0 0)",
      secondary: "oklch(0.916 0.0117 58)",
      muted: "oklch(0.916 0.0117 58)",
      accent: "oklch(0.916 0.0117 58)",
      border: "oklch(0.868 0.0135 58)",
      input: "oklch(0.868 0.0135 58)",
      foreground: "oklch(0.147 0.004 49.25)",
      "muted-foreground": "oklch(0.47 0.0126 58)",
      destructive: "oklch(0.577 0.245 27.325)",
    },
    dark: {
      background: "oklch(0.147 0.004 49.25)",
      card: "oklch(0.216 0.006 56.043)",
      popover: "oklch(0.216 0.006 56.043)",
      secondary: "oklch(0.268 0.007 34.298)",
      muted: "oklch(0.268 0.007 34.298)",
      accent: "oklch(0.268 0.007 34.298)",
      border: "oklch(1 0 0 / 10%)",
      input: "oklch(1 0 0 / 15%)",
      foreground: "oklch(0.985 0.001 106.423)",
      "muted-foreground": "oklch(0.709 0.01 56.259)",
      destructive: "oklch(0.704 0.191 22.216)",
    },
  },
  {
    id: "zinc",
    label: "Zinc",
    light: {
      background: "oklch(0.956 0.008 286)",
      card: "oklch(0.978 0.0044 286)",
      popover: "oklch(1 0 0)",
      secondary: "oklch(0.916 0.0104 286)",
      muted: "oklch(0.916 0.0104 286)",
      accent: "oklch(0.916 0.0104 286)",
      border: "oklch(0.868 0.012 286)",
      input: "oklch(0.868 0.012 286)",
      foreground: "oklch(0.141 0.005 285.823)",
      "muted-foreground": "oklch(0.47 0.0112 286)",
      destructive: "oklch(0.577 0.245 27.325)",
    },
    dark: {
      background: "oklch(0.141 0.005 285.823)",
      card: "oklch(0.21 0.006 285.885)",
      popover: "oklch(0.21 0.006 285.885)",
      secondary: "oklch(0.274 0.006 286.033)",
      muted: "oklch(0.274 0.006 286.033)",
      accent: "oklch(0.274 0.006 286.033)",
      border: "oklch(1 0 0 / 10%)",
      input: "oklch(1 0 0 / 15%)",
      foreground: "oklch(0.985 0 0)",
      "muted-foreground": "oklch(0.705 0.015 286.067)",
      destructive: "oklch(0.704 0.191 22.216)",
    },
  },
  {
    id: "mauve",
    label: "Mauve",
    light: {
      background: "oklch(0.956 0.013 325)",
      card: "oklch(0.978 0.0072 325)",
      popover: "oklch(1 0 0)",
      secondary: "oklch(0.916 0.0169 325)",
      muted: "oklch(0.916 0.0169 325)",
      accent: "oklch(0.916 0.0169 325)",
      border: "oklch(0.868 0.0195 325)",
      input: "oklch(0.868 0.0195 325)",
      foreground: "oklch(0.145 0.008 326)",
      "muted-foreground": "oklch(0.47 0.0182 325)",
      destructive: "oklch(0.577 0.245 27.325)",
    },
    dark: {
      background: "oklch(0.145 0.008 326)",
      card: "oklch(0.212 0.019 322.12)",
      popover: "oklch(0.212 0.019 322.12)",
      secondary: "oklch(0.263 0.024 320.12)",
      muted: "oklch(0.263 0.024 320.12)",
      accent: "oklch(0.263 0.024 320.12)",
      border: "oklch(1 0 0 / 10%)",
      input: "oklch(1 0 0 / 15%)",
      foreground: "oklch(0.985 0 0)",
      "muted-foreground": "oklch(0.711 0.019 323.02)",
      destructive: "oklch(0.704 0.191 22.216)",
    },
  },
  {
    id: "olive",
    label: "Olive",
    light: {
      background: "oklch(0.956 0.015 107)",
      card: "oklch(0.978 0.0083 107)",
      popover: "oklch(1 0 0)",
      secondary: "oklch(0.916 0.0195 107)",
      muted: "oklch(0.916 0.0195 107)",
      accent: "oklch(0.916 0.0195 107)",
      border: "oklch(0.868 0.0225 107)",
      input: "oklch(0.868 0.0225 107)",
      foreground: "oklch(0.153 0.006 107.1)",
      "muted-foreground": "oklch(0.47 0.021 107)",
      destructive: "oklch(0.577 0.245 27.325)",
    },
    dark: {
      background: "oklch(0.153 0.006 107.1)",
      card: "oklch(0.228 0.013 107.4)",
      popover: "oklch(0.228 0.013 107.4)",
      secondary: "oklch(0.286 0.016 107.4)",
      muted: "oklch(0.286 0.016 107.4)",
      accent: "oklch(0.286 0.016 107.4)",
      border: "oklch(1 0 0 / 10%)",
      input: "oklch(1 0 0 / 15%)",
      foreground: "oklch(0.988 0.003 106.5)",
      "muted-foreground": "oklch(0.737 0.021 106.9)",
      destructive: "oklch(0.704 0.191 22.216)",
    },
  },
  {
    id: "mist",
    label: "Mist",
    light: {
      background: "oklch(0.956 0.008 214)",
      card: "oklch(0.978 0.0044 214)",
      popover: "oklch(1 0 0)",
      secondary: "oklch(0.916 0.0104 214)",
      muted: "oklch(0.916 0.0104 214)",
      accent: "oklch(0.916 0.0104 214)",
      border: "oklch(0.868 0.012 214)",
      input: "oklch(0.868 0.012 214)",
      foreground: "oklch(0.148 0.004 228.8)",
      "muted-foreground": "oklch(0.47 0.0112 214)",
      destructive: "oklch(0.577 0.245 27.325)",
    },
    dark: {
      background: "oklch(0.148 0.004 228.8)",
      card: "oklch(0.218 0.008 223.9)",
      popover: "oklch(0.218 0.008 223.9)",
      secondary: "oklch(0.275 0.011 216.9)",
      muted: "oklch(0.275 0.011 216.9)",
      accent: "oklch(0.275 0.011 216.9)",
      border: "oklch(1 0 0 / 10%)",
      input: "oklch(1 0 0 / 15%)",
      foreground: "oklch(0.987 0.002 197.1)",
      "muted-foreground": "oklch(0.723 0.014 214.4)",
      destructive: "oklch(0.704 0.191 22.216)",
    },
  },
  {
    id: "taupe",
    label: "Taupe",
    light: {
      background: "oklch(0.956 0.012 38)",
      card: "oklch(0.978 0.0066 38)",
      popover: "oklch(1 0 0)",
      secondary: "oklch(0.916 0.0156 38)",
      muted: "oklch(0.916 0.0156 38)",
      accent: "oklch(0.916 0.0156 38)",
      border: "oklch(0.868 0.018 38)",
      input: "oklch(0.868 0.018 38)",
      foreground: "oklch(0.147 0.004 49.3)",
      "muted-foreground": "oklch(0.47 0.0168 38)",
      destructive: "oklch(0.577 0.245 27.325)",
    },
    dark: {
      background: "oklch(0.147 0.004 49.3)",
      card: "oklch(0.214 0.009 43.1)",
      popover: "oklch(0.214 0.009 43.1)",
      secondary: "oklch(0.268 0.011 36.5)",
      muted: "oklch(0.268 0.011 36.5)",
      accent: "oklch(0.268 0.011 36.5)",
      border: "oklch(1 0 0 / 10%)",
      input: "oklch(1 0 0 / 15%)",
      foreground: "oklch(0.986 0.002 67.8)",
      "muted-foreground": "oklch(0.714 0.014 41.2)",
      destructive: "oklch(0.704 0.191 22.216)",
    },
  },
  {
    id: "fuchsia",
    label: "Fúcsia",
    light: {
      background: "oklch(0.98 0.02 320)",
      card: "oklch(0.94 0.025 320)",
      popover: "oklch(1 0.025 320)",
      secondary: "oklch(0.9 0.04 320)",
      muted: "oklch(0.92 0.03 320)",
      accent: "oklch(0.92 0.03 320)",
      border: "oklch(0.88 0.03 320)",
      input: "oklch(0.9 0.03 320)",
      foreground: "oklch(0.2 0.05 320)",
      "muted-foreground": "oklch(0.5 0.02 320)",
      destructive: "oklch(0.577 0.245 27.325)",
    },
    dark: {
      background: "oklch(0.3 0.1 340)",
      card: "oklch(0.35 0.1 340)",
      popover: "oklch(0.27 0.1 340)",
      secondary: "oklch(0.42 0.1 340)",
      muted: "oklch(0.42 0.1 340)",
      accent: "oklch(0.42 0.1 340)",
      border: "oklch(0.45 0.1 340)",
      input: "oklch(0.24 0.1 340)",
      foreground: "oklch(1 0 340)",
      "muted-foreground": "oklch(0.82 0.06 340)",
      destructive: "oklch(0.704 0.191 22.216)",
    },
  },
] as const;

export const UZZINA_PRIMARIES = [
  {
    id: "default",
    label: "Ônix",
    light: {
      primary: "oklch(0 0 0)",
      "primary-foreground": "oklch(1 0 0)",
      ring: "oklch(0 0 0)",
    },
    dark: {
      primary: "oklch(1 0 0)",
      "primary-foreground": "oklch(0 0 0)",
      ring: "oklch(1 0 0)",
    },
  },
  {
    id: "carbon",
    label: "Carbono",
    light: {
      primary: "oklch(0.3 0.02 240)",
      "primary-foreground": "oklch(1 0 0)",
      ring: "oklch(0.3 0.02 240)",
    },
    dark: {
      primary: "oklch(0.99 0.01 240)",
      "primary-foreground": "oklch(0.3 0.02 240)",
      ring: "oklch(0.99 0.01 240)",
    },
  },
  {
    id: "red",
    label: "Rubi",
    light: {
      primary: "oklch(0.62 0.25 20)",
      "primary-foreground": "oklch(1 0 0)",
      ring: "oklch(0.62 0.25 20)",
    },
    dark: {
      primary: "oklch(0.68 0.25 20)",
      "primary-foreground": "oklch(1 0 0)",
      ring: "oklch(0.68 0.25 20)",
    },
  },
  {
    id: "orange",
    label: "Coral",
    light: {
      primary: "oklch(0.65 0.18 25)",
      "primary-foreground": "oklch(1 0 0)",
      ring: "oklch(0.65 0.18 25)",
    },
    dark: {
      primary: "oklch(0.65 0.18 25)",
      "primary-foreground": "oklch(0.9 0.02 130)",
      ring: "oklch(0.65 0.18 25)",
    },
  },
  {
    id: "yellow",
    label: "Damasco",
    light: {
      primary: "oklch(0.8 0.18 80)",
      "primary-foreground": "oklch(0.2 0.18 80)",
      ring: "oklch(0.8 0.18 80)",
    },
    dark: {
      primary: "oklch(0.8 0.4 100)",
      "primary-foreground": "oklch(0 0 0)",
      ring: "oklch(0.8 0.4 100)",
    },
  },
  {
    id: "energy",
    label: "Elétrico",
    light: {
      primary: "oklch(0.94 0.15 120)",
      "primary-foreground": "oklch(0 0 0)",
      ring: "oklch(0.94 0.15 120)",
    },
    dark: {
      primary: "oklch(0.9 0.18 120)",
      "primary-foreground": "oklch(0 0 0)",
      ring: "oklch(0.9 0.18 120)",
    },
  },
  {
    id: "cyan",
    label: "Turquesa",
    light: {
      primary: "oklch(0.7 0.12 200)",
      "primary-foreground": "oklch(1 0 0)",
      ring: "oklch(0.7 0.12 200)",
    },
    dark: {
      primary: "oklch(0.6 0.15 200)",
      "primary-foreground": "oklch(0.9 0.02 200)",
      ring: "oklch(0.6 0.15 200)",
    },
  },
  {
    id: "blue",
    label: "Cobalto",
    light: {
      primary: "oklch(0.45 0.31 264)",
      "primary-foreground": "oklch(1 0 0)",
      ring: "oklch(0.45 0.31 264)",
    },
    dark: {
      primary: "oklch(0.58 0.31 264)",
      "primary-foreground": "oklch(1 0 0)",
      ring: "oklch(0.58 0.31 264)",
    },
  },
  {
    id: "purple",
    label: "Violeta",
    light: {
      primary: "oklch(0.54 0.18 290)",
      "primary-foreground": "oklch(1 0 0)",
      ring: "oklch(0.54 0.18 290)",
    },
    dark: {
      primary: "oklch(0.68 0.28 290)",
      "primary-foreground": "oklch(1 0 0)",
      ring: "oklch(0.68 0.28 290)",
    },
  },
  {
    id: "magenta",
    label: "Fúcsia",
    light: {
      primary: "oklch(0.8 0.3 350)",
      "primary-foreground": "oklch(0 0 0)",
      ring: "oklch(0.8 0.3 350)",
    },
    dark: {
      primary: "oklch(0.8 0.4 350)",
      "primary-foreground": "oklch(0 0 0)",
      ring: "oklch(0.8 0.4 350)",
    },
  },
] as const;

export type ThemeBaseId = (typeof UZZINA_BASES)[number]["id"];
export type ThemePrimaryId = (typeof UZZINA_PRIMARIES)[number]["id"];

export type UzzinaBaseDefinition = (typeof UZZINA_BASES)[number];
export type UzzinaPrimaryDefinition = (typeof UZZINA_PRIMARIES)[number];

export const DEFAULT_BASE_ID: ThemeBaseId = "neutral";
export const DEFAULT_PRIMARY_ID: ThemePrimaryId = "default";

const BASE_BY_ID = new Map<string, UzzinaBaseDefinition>(
  UZZINA_BASES.map((base) => [base.id, base]),
);

const PRIMARY_BY_ID = new Map<string, UzzinaPrimaryDefinition>(
  UZZINA_PRIMARIES.map((primary) => [primary.id, primary]),
);

export function isThemeBaseId(value: unknown): value is ThemeBaseId {
  return typeof value === "string" && BASE_BY_ID.has(value);
}

export function isThemePrimaryId(value: unknown): value is ThemePrimaryId {
  return typeof value === "string" && PRIMARY_BY_ID.has(value);
}

export function getThemeBase(id: string): UzzinaBaseDefinition {
  return BASE_BY_ID.get(id) ?? UZZINA_BASES[0];
}

export function getThemePrimary(id: string): UzzinaPrimaryDefinition {
  return PRIMARY_BY_ID.get(id) ?? UZZINA_PRIMARIES[0];
}
