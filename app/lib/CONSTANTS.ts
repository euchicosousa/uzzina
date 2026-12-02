type OklchColor = { h: number; c: number; l: number };

function oklchToCss(color: OklchColor): string {
  return `oklch(${color.l} ${color.c} ${color.h})`;
}

const SHARED_COLORS = {
  phases: {
    idea: { h: 84.43, c: 0.1644, l: 0.8369 },
    do: { h: 47.6, c: 0.1867, l: 0.7049 },
    doing: { h: 354.3, c: 0.212, l: 0.656 },
    review: { h: 303.9, c: 0.233, l: 0.627 },
    done: { h: 232.7, c: 0.139, l: 0.754 },
    finished: { h: 151.7, c: 0.182, l: 0.8 },
  },
  categories: {
    ads: { h: 248.8, c: 0.184, l: 0.669 },
    capture: { h: 168.29, c: 0.1793, l: 0.8883 },
    carousel: { h: 7.1, c: 0.257, l: 0.641 },
    design: { h: 2.47, c: 0.2603, l: 0.6453 },
    dev: { h: 128.6, c: 0.241, l: 0.914 },
    finance: { h: 147.4, c: 0.167, l: 0.699 },
    meeting: { h: 266.4, c: 0.175, l: 0.509 },
    post: { h: 34.5, c: 0.233, l: 0.656 },
    print: { h: 338.7, c: 0.222, l: 0.595 },
    reels: { h: 307, c: 0.299, l: 0.581 },
    sm: { h: 27.9, c: 0.257, l: 0.629 },
    stories: { h: 121.71, c: 0.1748, l: 0.7934 },
    todo: { h: 254.1, c: 0.202, l: 0.632 },
  },
} as const;

export const PHASES = {
  idea: {
    slug: "idea",
    title: "Ideia",
    color: oklchToCss(SHARED_COLORS.phases.idea),
    order: 1,
    shortcut: "i",
    key: "KeyI",
  },
  do: {
    slug: "do",
    title: "Fazer",
    color: oklchToCss(SHARED_COLORS.phases.do),
    order: 2,
    shortcut: "f",
    key: "KeyF",
  },
  doing: {
    slug: "doing",
    title: "Fazendo",
    color: oklchToCss(SHARED_COLORS.phases.doing),
    order: 3,
    shortcut: "z",
    key: "KeyZ",
  },
  review: {
    slug: "review",
    title: "Análise",
    color: oklchToCss(SHARED_COLORS.phases.review),
    order: 4,
    shortcut: "a",
    key: "KeyA",
  },
  done: {
    slug: "done",
    title: "Feito",
    color: oklchToCss(SHARED_COLORS.phases.done),
    order: 5,
    shortcut: "t",
    key: "KeyT",
  },
  finished: {
    slug: "finished",
    title: "Concluído",
    color: oklchToCss(SHARED_COLORS.phases.finished),
    order: 6,
    shortcut: "c",
    key: "KeyC",
  },
} as const;
export type PHASE = keyof typeof PHASES;
export type PHASE_TYPE = (typeof PHASES)[PHASE];
export const CATEGORIES = {
  ads: {
    slug: "ads",
    title: "Tráfego Pago",
    shortcut: "a",
    color: oklchToCss(SHARED_COLORS.categories.ads),
    area: "account",
    tag: "ADS",
    tag_min: "ad",
    defaultTime: 30,
  },
  capture: {
    slug: "capture",
    title: "Gravação",
    shortcut: "u",
    color: oklchToCss(SHARED_COLORS.categories.capture),
    area: "creative",
    tag: "REC",
    tag_min: "gr",
    defaultTime: 120,
  },
  carousel: {
    slug: "carousel",
    title: "Carrossel",
    shortcut: "c",
    color: oklchToCss(SHARED_COLORS.categories.carousel),
    area: "creative",
    tag: "CRSL",
    tag_min: "cr",
    defaultTime: 50,
  },
  design: {
    slug: "design",
    title: "Design",
    shortcut: "d",
    color: oklchToCss(SHARED_COLORS.categories.design),
    area: "creative",
    tag: "DSGN",
    tag_min: "dg",
    defaultTime: 70,
  },
  dev: {
    slug: "dev",
    title: "Tech/Coding",
    shortcut: "g",
    color: oklchToCss(SHARED_COLORS.categories.dev),
    area: "creative",
    tag: "TECH",
    tag_min: "tc",
    defaultTime: 90,
  },
  finance: {
    slug: "finance",
    title: "Financeiro",
    shortcut: "f",
    color: oklchToCss(SHARED_COLORS.categories.finance),
    area: "adm",
    tag: "FINC",
    tag_min: "fn",
    defaultTime: 10,
  },
  meeting: {
    slug: "meeting",
    title: "Reunião",
    shortcut: "m",
    color: oklchToCss(SHARED_COLORS.categories.meeting),
    area: "account",
    tag: "REUN",
    tag_min: "re",
    defaultTime: 60,
  },
  post: {
    slug: "post",
    title: "Post Estático",
    shortcut: "p",
    color: oklchToCss(SHARED_COLORS.categories.post),
    area: "creative",
    tag: "POST",
    tag_min: "pt",
    defaultTime: 30,
  },
  print: {
    slug: "print",
    title: "Impresso",
    shortcut: "i",
    color: oklchToCss(SHARED_COLORS.categories.print),
    area: "creative",
    tag: "IMPR",
    tag_min: "im",
    defaultTime: 30,
  },
  reels: {
    slug: "reels",
    title: "Reels",
    shortcut: "r",
    color: oklchToCss(SHARED_COLORS.categories.reels),
    area: "creative",
    tag: "REEL",
    tag_min: "rl",
    defaultTime: 40,
  },
  sm: {
    slug: "sm",
    title: "Social Media",
    shortcut: "l",
    color: oklchToCss(SHARED_COLORS.categories.sm),
    area: "account",
    tag: "SOCI",
    tag_min: "sm",
    defaultTime: 40,
  },
  stories: {
    slug: "stories",
    title: "Stories",
    shortcut: "s",
    color: oklchToCss(SHARED_COLORS.categories.stories),
    area: "creative",
    tag: "STOR",
    tag_min: "st",
    defaultTime: 20,
  },
  todo: {
    slug: "todo",
    title: "Tarefa",
    shortcut: "t",
    color: oklchToCss(SHARED_COLORS.categories.todo),
    area: "account",
    tag: "TASK",
    tag_min: "ta",
    defaultTime: 10,
  },
} as const;
export type CATEGORY = keyof typeof CATEGORIES;
export type CATEGORY_TYPE = (typeof CATEGORIES)[CATEGORY];
export const PRIORITIES = {
  low: {
    slug: "low",
    title: "Baixa",
    shortcut: ",",
  },
  medium: {
    slug: "medium",
    title: "Média",
    shortcut: ".",
  },
  high: {
    slug: "high",
    title: "Alta",
    shortcut: "/",
  },
} as const;
export type PRIORITY = keyof typeof PRIORITIES;
export type PRIORITY_TYPE = (typeof PRIORITIES)[PRIORITY];
export const AREAS = {
  adm: {
    slug: "adm",
    title: "Administrativo",
    role: 1,
  },
  account: {
    slug: "account",
    title: "Atendimento",
    role: 2,
  },
  creative: {
    slug: "creative",
    title: "Criação",
    role: 3,
  },
} as const;
export type AREA = keyof typeof AREAS;
export type AREA_TYPE = (typeof AREAS)[AREA];
export const SIZE = {
  xs: "xs",
  sm: "sm",
  md: "md",
  lg: "lg",
  xl: "xl",
  "2xl": "2xl",
} as const;
export const DATE_TIME_DISPLAY = {
  Relative: 1,
  DateTime: 2,
  DateMonthTime: 3,
  DayDateMonthTime: 4,
  DayDate: 5,
  TimeOnly: 6,
  DateOnly: 7,
  Null: 8,
} as const;
export const VARIANT = {
  line: "line",
  block: "block",
  content: "content",
  timeline: "timeline",
} as const;
/** "Cor da fase" on action cards: off, soft tint (DS11) or full fill (DS17). */
export type PhaseColorMode = "off" | "soft" | "vivid";
export const INTENT = {
  create_action: "create-action",
  update_action: "update-action",
  bulk_update_actions: "bulk-update-actions",
  bulk_update_date_only: "bulk-update-date-only",
  bulk_update_time_only: "bulk-update-time-only",
  duplicate_action: "duplicate-action",
  delete_action: "delete-action",
  create_comment: "create-comment",
  update_comment: "update-comment",
  delete_comment: "delete-comment",
  ai_caption: "ai-caption",
  ai_content: "ai-content",
  ai_strategy: "ai-strategy",
  ai_post: "ai-post",
  ai_carousel: "ai-carousel",
  ai_stories: "ai-stories",
  ai_reels: "ai-reels",
  mark_notification_read: "mark-notification-read",
  mark_all_notifications_read: "mark-all-notifications-read",
} as const;
export const ORDER_BY = {
  date: "date",
  priority: "priority",
  phase: "phase",
} as const;
