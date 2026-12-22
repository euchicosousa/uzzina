import Color from "color";
import { pickActionColor } from "~/lib/action-color";
export const getGridCols = (count: number, max = 5) => {
  // Se for muito item, não tentamos ser espertos, usamos um padrão
  if (count > 20) return "grid-cols-4 sm:grid-cols-5";
  if (max >= 8 && count % 8 === 0) return "grid-cols-8";
  if (max >= 8 && count % 7 === 0) return "grid-cols-7";
  if (max >= 8 && count % 6 === 0) return "grid-cols-6";
  if (count % 5 === 0) return "grid-cols-5";
  if (count % 4 === 0) return "grid-cols-4";
  if (count % 3 === 0) return "grid-cols-3";
  return "grid-cols-4"; // Fallback
};
export const getGridClasses = (columns: number) => {
  if (columns === 1) return "flex flex-col";

  // Se for um valor fixo entre 2 e 6
  if (columns >= 2 && columns <= 6) {
    const classes = ["grid", "grid-cols-2"]; // Começa sempre com 2 no mobile

    if (columns >= 3) classes.push("sm:grid-cols-3");
    if (columns >= 4) classes.push("md:grid-cols-4");
    if (columns >= 5) classes.push("lg:grid-cols-5");
    if (columns === 6) classes.push("xl:grid-cols-6"); // 6 colunas costuma pedir telas bem largas

    return classes.join(" ");
  }

  // Fallback para auto-fill (o mais seguro para listas gigantes)
  return "grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))]";
};
export const normalizeHexColor = (color: string) => {
  if (color && color.length === 4 && color.startsWith("#")) {
    return `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`;
  }
  if (color && color.length === 7 && color.startsWith("#")) {
    return color;
  }
  return "#666";
};

/**
 * Cor padrão aplicada quando action.color é nulo, vazio ou inválido.
 * Corresponde ao cinza neutro já usado implicitamente em normalizeHexColor.
 */
export const DEFAULT_ACTION_COLOR = "#999999";

export function toHex(raw: string): string {
  try {
    return Color(raw).hex();
  } catch {
    return raw;
  }
}

/**
 * Normaliza e valida qualquer valor de cor bruto vindo do banco de dados.
 *
 * - Cor válida (hex, rgb, nome CSS, etc.) → retorna em formato #RRGGBB
 * - Nulo, vazio ou inválido              → retorna DEFAULT_ACTION_COLOR
 *
 * Nunca lança exceção — seguro para usar diretamente em qualquer render.
 */
export function safeColor(raw: string | null | undefined): string {
  if (!raw) return DEFAULT_ACTION_COLOR;
  try {
    return Color(raw).hex();
  } catch {
    return DEFAULT_ACTION_COLOR;
  }
}

/**
 * Displayed color of an action: its topic color, else its own color, else the
 * default gray. Always a valid #RRGGBB string.
 */
export function resolveActionColor(
  action: { color?: string | null; topic_id?: string | null },
  topicColors: ReadonlyMap<string, string>,
): string {
  return safeColor(pickActionColor(action, topicColors));
}

/** Default gray used before DEFAULT_ACTION_COLOR became #999999. */
const LEGACY_DEFAULT_ACTION_COLOR = "#666666";

/** True when the color is unset or normalizes to the current or legacy default gray. */
export function isDefaultActionColor(raw: string | null | undefined): boolean {
  if (!raw) return true;
  const color = safeColor(raw);
  return (
    color === DEFAULT_ACTION_COLOR || color === LEGACY_DEFAULT_ACTION_COLOR
  );
}

/**
 * Verifica se um evento de teclado (ou o foco ativo atual) se origina dentro
 * de um campo de entrada de texto (input, textarea, contenteditable ou combobox).
 */
export function isInputFocused(event?: KeyboardEvent): boolean {
  const target = (event?.target ||
    (typeof document !== "undefined"
      ? document.activeElement
      : null)) as HTMLElement | null;
  if (!target) return false;
  const tagName = target.tagName;
  if (tagName === "INPUT" || tagName === "TEXTAREA") return true;
  if (target.isContentEditable) return true;
  if (!target.closest) return false;
  if (target.closest('[contenteditable="true"]')) return true;
  if (
    target.closest('[role="combobox"]') &&
    (tagName === "INPUT" || target.isContentEditable)
  ) {
    return true;
  }
  return false;
}

/**
 * Parses DB timestamp strings into a valid JavaScript Date object in UTC.
 * Ensures consistent parsing regardless of space separator or missing 'Z' suffix.
 */
/**
 * Formats a moment as the UTC wall-clock string stored in `actions.created_at`
 * and `updated_at` (`timestamp` without time zone, UTC), so `parseDbDate`
 * reads it back as the same instant.
 */
export function toDbTimestamp(date: Date = new Date()): string {
  return date.toISOString().slice(0, 19).replace("T", " ");
}

export function parseDbDate(ts: string | Date | null | undefined): Date {
  if (!ts) return new Date();
  if (ts instanceof Date) return ts;
  let normalized = ts.trim();
  if (normalized.includes(" ")) {
    normalized = normalized.replace(" ", "T");
  }
  if (
    !normalized.endsWith("Z") &&
    !normalized.includes("+") &&
    !normalized.includes("-", 10)
  ) {
    normalized += "Z";
  }
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? new Date(ts) : date;
}
