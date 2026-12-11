import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../types/database.js";
import type { AuthenticatedAdmin } from "./auth.js";

export const VALID_PHASES = [
  "idea",
  "do",
  "doing",
  "review",
  "done",
  "finished",
] as const;

export const VALID_CATEGORIES = [
  "ads",
  "capture",
  "carousel",
  "design",
  "dev",
  "finance",
  "meeting",
  "post",
  "print",
  "reels",
  "sm",
  "stories",
  "todo",
] as const;

export const VALID_PRIORITIES = ["low", "medium", "high"] as const;

const DEFAULT_TIMEZONE_OFFSET = "-03:00"; // America/Fortaleza (BRT)

/**
 * Strips script/style/iframe/event-handler payloads while keeping safe Tiptap HTML tags.
 * Plain text (without HTML tags) is wrapped into <p> paragraphs so Tiptap renders cleanly.
 */
export function normalizeTiptapHtml(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";

  const hasHtmlTag = /<\/?[a-z][\s\S]*>/i.test(trimmed);
  if (!hasHtmlTag) {
    const escaped = trimmed
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return escaped
      .split(/\n{2,}/)
      .map((para) => `<p>${para.replace(/\n/g, "<br>")}</p>`)
      .join("");
  }

  return trimmed
    .replace(
      /<(script|style|iframe|object|embed|form)[^>]*>[\s\S]*?<\/\1>/gi,
      "",
    )
    .replace(/<(script|style|iframe|object|embed|form)[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, "");
}

/** Extracts unique http(s) URLs from HTML or plain text fields. */
export function extractLinksFromText(
  ...texts: Array<string | null | undefined>
): string[] {
  const urls = new Set<string>();
  const urlRegex = /https?:\/\/[^\s"'<>()]+/gi;
  for (const text of texts) {
    if (!text) continue;
    for (const match of text.matchAll(urlRegex)) {
      const cleaned = match[0].replace(/[.,;:!?]+$/, "");
      urls.add(cleaned);
    }
  }
  return Array.from(urls);
}

function getBrtDateParts(now = new Date()): {
  year: number;
  month: number;
  day: number;
  dayOfWeek: number;
} {
  // Shift UTC by -3h (America/Fortaleza has no DST)
  const brt = new Date(now.getTime() - 3 * 60 * 60 * 1000);
  return {
    year: brt.getUTCFullYear(),
    month: brt.getUTCMonth() + 1,
    day: brt.getUTCDate(),
    dayOfWeek: brt.getUTCDay(), // 0=Sun..6=Sat
  };
}

function formatBrtIsoBoundary(
  year: number,
  month: number,
  day: number,
  endOfDay: boolean,
): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const dateStr = `${year}-${pad(month)}-${pad(day)}`;
  return `${dateStr}T${endOfDay ? "23:59:59" : "00:00:00"}${DEFAULT_TIMEZONE_OFFSET}`;
}

function addDays(
  year: number,
  month: number,
  day: number,
  deltaDays: number,
): { year: number; month: number; day: number } {
  const d = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}

export function resolveDatePreset(
  preset: "today" | "this_week" | "next_week" | "late",
): { dateFrom?: string; dateTo?: string; excludeFinished?: boolean } {
  const { year, month, day, dayOfWeek } = getBrtDateParts();

  if (preset === "today") {
    return {
      dateFrom: formatBrtIsoBoundary(year, month, day, false),
      dateTo: formatBrtIsoBoundary(year, month, day, true),
    };
  }

  if (preset === "late") {
    const nowIso = new Date().toISOString();
    return {
      dateTo: nowIso,
      excludeFinished: true,
    };
  }

  // Week starts Monday (1) through Sunday (7)
  const offsetFromMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const startOffset =
    preset === "this_week" ? offsetFromMonday : offsetFromMonday + 7;
  const start = addDays(year, month, day, startOffset);
  const end = addDays(start.year, start.month, start.day, 6);
  return {
    dateFrom: formatBrtIsoBoundary(start.year, start.month, start.day, false),
    dateTo: formatBrtIsoBoundary(end.year, end.month, end.day, true),
  };
}

export async function listReferenceData(supabase: SupabaseClient<Database>) {
  const [partnersRes, topicsRes, peopleRes] = await Promise.all([
    supabase
      .from("partners")
      .select(
        "id, slug, title, short, archived, instagram_feed_time, instagram_stories_time",
      )
      .eq("archived", false)
      .order("title", { ascending: true }),
    supabase
      .from("partner_topics")
      .select("id, partner_id, title, color, position")
      .order("position", { ascending: true }),
    supabase
      .from("people")
      .select("user_id, name, surname, short, admin, visible")
      .eq("visible", true)
      .order("name", { ascending: true }),
  ]);

  if (partnersRes.error) throw new Error(partnersRes.error.message);
  if (topicsRes.error) throw new Error(topicsRes.error.message);
  if (peopleRes.error) throw new Error(peopleRes.error.message);

  const topicsByPartner = new Map<
    string,
    Array<{ id: string; title: string; color: string }>
  >();
  for (const topic of topicsRes.data ?? []) {
    const list = topicsByPartner.get(topic.partner_id) ?? [];
    list.push({ id: topic.id, title: topic.title, color: topic.color });
    topicsByPartner.set(topic.partner_id, list);
  }

  return {
    timezone: "America/Fortaleza (-03:00)",
    now_iso: new Date().toISOString(),
    phases: VALID_PHASES,
    categories: VALID_CATEGORIES,
    priorities: VALID_PRIORITIES,
    partners: (partnersRes.data ?? []).map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      short: p.short,
      instagram_feed_time: p.instagram_feed_time,
      instagram_stories_time: p.instagram_stories_time,
      topics: topicsByPartner.get(p.id) ?? [],
    })),
    people: (peopleRes.data ?? []).map((p) => ({
      user_id: p.user_id,
      name: [p.name, p.surname].filter(Boolean).join(" ").trim(),
      short: p.short,
      admin: p.admin,
    })),
  };
}

export async function getPartnerContext(
  supabase: SupabaseClient<Database>,
  partnerSlug: string,
) {
  const { data: partner, error } = await supabase
    .from("partners")
    .select(
      "id, slug, title, short, context, voice, planning_instructions, instagram_caption_tail, instagram_feed_time, instagram_stories_time, archived",
    )
    .eq("slug", partnerSlug)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!partner) throw new Error(`Parceiro '${partnerSlug}' não encontrado.`);

  const { data: topics, error: topicsErr } = await supabase
    .from("partner_topics")
    .select("id, title, color, position")
    .eq("partner_id", partner.id)
    .order("position", { ascending: true });

  if (topicsErr) throw new Error(topicsErr.message);

  return {
    ...partner,
    topics: topics ?? [],
  };
}

export async function listActions(
  supabase: SupabaseClient<Database>,
  filters: {
    preset?: "today" | "this_week" | "next_week" | "late";
    partner_slug?: string;
    phase?: string;
    category?: string;
    responsible_user_id?: string;
    date_from?: string;
    date_to?: string;
    query?: string;
    include_archived?: boolean;
    limit?: number;
  },
) {
  const presetRange = filters.preset ? resolveDatePreset(filters.preset) : {};
  const dateFrom = filters.date_from ?? presetRange.dateFrom;
  const dateTo = filters.date_to ?? presetRange.dateTo;
  const limit = Math.min(Math.max(filters.limit ?? 30, 1), 60);

  let q = supabase
    .from("actions")
    .select(
      "id, title, date, phase, category, priority, partners, responsibles, topic_id, color, archived, time, updated_at, description, content_description, instagram_caption, content_files, work_files",
    )
    .order("date", { ascending: true })
    .limit(limit);

  if (!filters.include_archived) {
    q = q.or("archived.is.null,archived.eq.false");
  }
  if (filters.partner_slug) {
    q = q.contains("partners", [filters.partner_slug]);
  }
  if (filters.phase) {
    q = q.eq("phase", filters.phase);
  } else if (presetRange.excludeFinished) {
    q = q.neq("phase", "finished").neq("phase", "done");
  }
  if (filters.category) {
    q = q.eq("category", filters.category);
  }
  if (filters.responsible_user_id) {
    q = q.contains("responsibles", [filters.responsible_user_id]);
  }
  if (dateFrom) {
    q = q.gte("date", dateFrom);
  }
  if (dateTo) {
    q = q.lte("date", dateTo);
  }
  if (filters.query?.trim()) {
    q = q.ilike("title", `%${filters.query.trim()}%`);
  }

  const { data, error } = await q;
  if (error) throw new Error(error.message);

  return {
    count: data?.length ?? 0,
    applied_range: { date_from: dateFrom ?? null, date_to: dateTo ?? null },
    actions: (data ?? []).map((a) => ({
      id: a.id,
      title: a.title,
      date: a.date,
      phase: a.phase,
      category: a.category,
      priority: a.priority,
      partners: a.partners,
      responsibles: a.responsibles,
      topic_id: a.topic_id,
      color: a.color,
      time: a.time,
      archived: Boolean(a.archived),
      has_description: Boolean(a.description?.trim()),
      has_content_description: Boolean(a.content_description?.trim()),
      has_instagram_caption: Boolean(a.instagram_caption?.trim()),
      content_files_count: a.content_files?.length ?? 0,
      work_files_count: a.work_files?.length ?? 0,
      updated_at: a.updated_at,
    })),
  };
}

export async function getActionDetail(
  supabase: SupabaseClient<Database>,
  actionId: string,
) {
  const { data: action, error } = await supabase
    .from("actions")
    .select("*")
    .eq("id", actionId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!action) throw new Error(`Ação '${actionId}' não encontrada.`);

  const [commentsRes, partnersRes] = await Promise.all([
    supabase
      .from("action_comments")
      .select("id, author_name, content, is_internal, created_at")
      .eq("action_id", actionId)
      .order("created_at", { ascending: true }),
    action.partners.length > 0
      ? supabase
          .from("partners")
          .select(
            "slug, title, context, voice, planning_instructions, instagram_caption_tail, instagram_feed_time, instagram_stories_time",
          )
          .in("slug", action.partners)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (commentsRes.error) throw new Error(commentsRes.error.message);
  if (partnersRes.error) throw new Error(partnersRes.error.message);

  const extractedLinks = extractLinksFromText(
    action.description,
    action.content_description,
    action.instagram_caption,
    ...(commentsRes.data ?? []).map((c) => c.content),
  );

  return {
    action: {
      id: action.id,
      title: action.title,
      date: action.date,
      phase: action.phase,
      category: action.category,
      priority: action.priority,
      partners: action.partners,
      responsibles: action.responsibles,
      topic_id: action.topic_id,
      color: action.color,
      time: action.time,
      archived: Boolean(action.archived),
      description: action.description,
      content_description: action.content_description,
      instagram_caption: action.instagram_caption,
      content_files: action.content_files ?? [],
      work_files: action.work_files ?? [],
      created_at: action.created_at,
      updated_at: action.updated_at,
    },
    extracted_links: extractedLinks,
    comments: commentsRes.data ?? [],
    partner_contexts: partnersRes.data ?? [],
  };
}

async function validateTopicBelongsToPartners(
  supabase: SupabaseClient<Database>,
  topicId: string,
  partnerSlugs: string[],
): Promise<void> {
  const { data: topic, error: topicErr } = await supabase
    .from("partner_topics")
    .select("id, partner_id")
    .eq("id", topicId)
    .maybeSingle();

  if (topicErr) throw new Error(topicErr.message);
  if (!topic) throw new Error(`Tópico '${topicId}' não encontrado.`);

  const { data: partner, error: partnerErr } = await supabase
    .from("partners")
    .select("slug")
    .eq("id", topic.partner_id)
    .maybeSingle();

  if (partnerErr) throw new Error(partnerErr.message);
  if (!partner || !partnerSlugs.includes(partner.slug)) {
    throw new Error(
      `O tópico '${topicId}' não pertence aos parceiros da ação (${partnerSlugs.join(", ")}).`,
    );
  }
}

export async function createAction(
  supabase: SupabaseClient<Database>,
  admin: AuthenticatedAdmin,
  input: {
    title: string;
    partners: string[];
    date: string;
    category?: string;
    phase?: string;
    priority?: string;
    responsibles?: string[];
    topic_id?: string | null;
    color?: string;
    time?: number;
    description?: string | null;
    content_description?: string | null;
    instagram_caption?: string | null;
  },
) {
  if (input.partners.length === 0) {
    throw new Error("Informe pelo menos um parceiro (slug) em 'partners'.");
  }

  const { data: validPartners, error: partnersErr } = await supabase
    .from("partners")
    .select("slug")
    .in("slug", input.partners);

  if (partnersErr) throw new Error(partnersErr.message);
  const foundSlugs = new Set((validPartners ?? []).map((p) => p.slug));
  const missing = input.partners.filter((s) => !foundSlugs.has(s));
  if (missing.length > 0) {
    throw new Error(`Parceiro(s) inválido(s): ${missing.join(", ")}`);
  }

  if (input.topic_id) {
    await validateTopicBelongsToPartners(
      supabase,
      input.topic_id,
      input.partners,
    );
  }

  const nowIso = new Date().toISOString();
  const responsibles =
    input.responsibles && input.responsibles.length > 0
      ? input.responsibles
      : [admin.userId];

  const { data, error } = await supabase
    .from("actions")
    .insert({
      title: input.title.trim(),
      partners: input.partners,
      date: input.date,
      category: input.category ?? "post",
      phase: input.phase ?? "do",
      priority: input.priority ?? "medium",
      responsibles,
      topic_id: input.topic_id ?? null,
      color: input.color ?? "#6366f1",
      time: input.time ?? 30,
      description:
        input.description !== undefined && input.description !== null
          ? normalizeTiptapHtml(input.description)
          : null,
      content_description:
        input.content_description !== undefined &&
        input.content_description !== null
          ? normalizeTiptapHtml(input.content_description)
          : null,
      instagram_caption: input.instagram_caption ?? null,
      user_id: admin.userId,
      created_at: nowIso,
      updated_at: nowIso,
      archived: false,
    })
    .select(
      "id, title, date, phase, category, partners, responsibles, topic_id, updated_at",
    )
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateAction(
  supabase: SupabaseClient<Database>,
  input: {
    id: string;
    expected_updated_at?: string;
    title?: string;
    partners?: string[];
    date?: string;
    category?: string;
    phase?: string;
    priority?: string;
    responsibles?: string[];
    topic_id?: string | null;
    color?: string;
    time?: number;
    archived?: boolean;
    description?: string | null;
    content_description?: string | null;
    instagram_caption?: string | null;
  },
) {
  const { data: current, error: fetchErr } = await supabase
    .from("actions")
    .select("id, partners, updated_at")
    .eq("id", input.id)
    .maybeSingle();

  if (fetchErr) throw new Error(fetchErr.message);
  if (!current) throw new Error(`Ação '${input.id}' não encontrada.`);

  if (
    input.expected_updated_at &&
    current.updated_at !== input.expected_updated_at
  ) {
    throw new Error(
      `Conflito de versão: a ação foi alterada em ${current.updated_at} (esperado ${input.expected_updated_at}). Leia novamente com get_action antes de sobrescrever.`,
    );
  }

  const nextPartners = input.partners ?? current.partners;
  if (input.partners) {
    if (input.partners.length === 0) {
      throw new Error("A ação precisa manter pelo menos um parceiro.");
    }
    const { data: validPartners, error: partnersErr } = await supabase
      .from("partners")
      .select("slug")
      .in("slug", input.partners);
    if (partnersErr) throw new Error(partnersErr.message);
    const foundSlugs = new Set((validPartners ?? []).map((p) => p.slug));
    const missing = input.partners.filter((s) => !foundSlugs.has(s));
    if (missing.length > 0) {
      throw new Error(`Parceiro(s) inválido(s): ${missing.join(", ")}`);
    }
  }

  if (input.topic_id) {
    await validateTopicBelongsToPartners(
      supabase,
      input.topic_id,
      nextPartners,
    );
  }

  const patch: Database["public"]["Tables"]["actions"]["Update"] = {
    updated_at: new Date().toISOString(),
  };

  if (input.title !== undefined) patch.title = input.title.trim();
  if (input.partners !== undefined) patch.partners = input.partners;
  if (input.date !== undefined) patch.date = input.date;
  if (input.category !== undefined) patch.category = input.category;
  if (input.phase !== undefined) patch.phase = input.phase;
  if (input.priority !== undefined) patch.priority = input.priority;
  if (input.responsibles !== undefined) patch.responsibles = input.responsibles;
  if (input.topic_id !== undefined) patch.topic_id = input.topic_id;
  if (input.color !== undefined) patch.color = input.color;
  if (input.time !== undefined) patch.time = input.time;
  if (input.archived !== undefined) patch.archived = input.archived;
  if (input.description !== undefined) {
    patch.description =
      input.description === null
        ? null
        : normalizeTiptapHtml(input.description);
  }
  if (input.content_description !== undefined) {
    patch.content_description =
      input.content_description === null
        ? null
        : normalizeTiptapHtml(input.content_description);
  }
  if (input.instagram_caption !== undefined) {
    patch.instagram_caption = input.instagram_caption;
  }

  const { data, error } = await supabase
    .from("actions")
    .update(patch)
    .eq("id", input.id)
    .select(
      "id, title, date, phase, category, partners, responsibles, topic_id, archived, updated_at",
    )
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function rescheduleActions(
  supabase: SupabaseClient<Database>,
  items: Array<{ id: string; date: string; phase?: string }>,
) {
  const results: Array<{
    id: string;
    ok: boolean;
    title?: string;
    date?: string;
    phase?: string;
    error?: string;
  }> = [];

  for (const item of items) {
    try {
      const updated = await updateAction(supabase, {
        id: item.id,
        date: item.date,
        phase: item.phase,
      });
      results.push({
        id: updated.id,
        ok: true,
        title: updated.title,
        date: updated.date,
        phase: updated.phase,
      });
    } catch (err) {
      results.push({
        id: item.id,
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return {
    total: items.length,
    succeeded: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
    results,
  };
}

export async function addActionComment(
  supabase: SupabaseClient<Database>,
  admin: AuthenticatedAdmin,
  input: {
    action_id: string;
    content: string;
    is_internal?: boolean;
  },
) {
  const { data: action, error: checkErr } = await supabase
    .from("actions")
    .select("id")
    .eq("id", input.action_id)
    .maybeSingle();

  if (checkErr) throw new Error(checkErr.message);
  if (!action) throw new Error(`Ação '${input.action_id}' não encontrada.`);

  const { data, error } = await supabase
    .from("action_comments")
    .insert({
      action_id: input.action_id,
      author_id: admin.userId,
      author_name: admin.name,
      content: input.content.trim(),
      is_internal: input.is_internal ?? true,
      is_user: true,
      mentions: [],
    })
    .select("id, action_id, author_name, content, is_internal, created_at")
    .single();

  if (error) throw new Error(error.message);
  return data;
}
