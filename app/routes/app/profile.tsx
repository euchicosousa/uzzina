import {
  AIModelIcon,
  UAIModelSelect,
} from "~/components/uzzina/UAIModelSelect";
import {
  actionAIModels,
  getAvailableAIModels,
  isActionAIModelId,
  lunaModelId,
  type ActionAIModelId,
} from "~/lib/action-ai-models";
import { UAIAllowanceMeter } from "~/components/uzzina/UAIAllowanceMeter";
import { McpConnections } from "~/components/features/McpConnections";
import { AppBarSpacer } from "~/components/layout/AppBarSpacer";
import { createFileRoute } from "@tanstack/react-router";
import {
  BlocksIcon,
  GanttChartIcon,
  Grid3x3Icon,
  HeartHandshakeIcon,
  KanbanIcon,
  FlagIcon,
  ImageIcon,
  LayoutGridIcon,
  ListIcon,
  RefreshCwIcon,
} from "lucide-react";
import {
  isValidElement,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getQuerySessionGeneration } from "~/lib/query-client";
import { useFillScrollViewport } from "~/hooks/useFillScrollViewport";
import { preferenceRecord } from "~/lib/preference-persistence";
import { toast } from "sonner";
import { QUERY_KEYS } from "~/lib/query-keys";
import { getMyAIAllowance } from "~/models/ai-usage";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import { UAppearancePanel } from "~/components/uzzina/UAppearancePanel";
import { UAvatarUpload } from "~/components/uzzina/UAvatarUpload";
import { useActiveTabInView } from "~/hooks/useActiveTabInView";
import { useAppContext } from "~/contexts/AppContext";
import { useAppearance } from "~/contexts/AppearanceContext";
import type { AppearanceConfig } from "~/lib/shadcn-appearance";
import {
  applyVividPreferences,
  getUserPreferences,
  isPhaseColorMode,
  isTodayViewMode,
  isVividDarkTone,
  isVividTextTone,
  type TodayViewMode,
  type VividDarkTone,
  type VividTextTone,
} from "~/lib/preferences";
import { createSupabaseBrowserClient } from "~/lib/supabase.client";
import { updateMyPreferences, updateOwnProfile } from "~/models/people";
import { CloudCheckIcon, CloudIcon } from "lucide-react";
import { PHASES, type PhaseColorMode } from "~/lib/CONSTANTS";
import { z } from "zod";
import { cn } from "~/lib/utils";

const profileSearchSchema = z.object({
  tab: z
    .enum(["personal", "appearance", "behavior", "ai", "connections"])
    .optional(),
});

export const Route = createFileRoute("/app/profile")({
  validateSearch: profileSearchSchema,
  component: ProfilePage,
});
export const runtime = "edge";

const PROFILE_TABS = [
  { id: "personal", label: "Informações pessoais" },
  { id: "appearance", label: "Aparência" },
  { id: "behavior", label: "Funcionamento" },
  { id: "ai", label: "Uso de IA" },
  { id: "connections", label: "Conexões" },
] as const;
type ProfileTab = (typeof PROFILE_TABS)[number]["id"];
const isProfileTab = (value: unknown): value is ProfileTab =>
  PROFILE_TABS.some((tab) => tab.id === value);

// Text-labelled choices need more horizontal room than the icon-sized toggle default.
const PROFILE_CHOICE_CLASS_NAME =
  "max-w-full flex-1 px-4 whitespace-normal [overflow-wrap:anywhere]";
// Contain visually hidden color inputs and leave room for focus rings and shadows.
const PROFILE_PANEL_CLASS_NAME =
  "relative grid min-h-0 flex-1 content-start gap-8 overflow-y-auto overscroll-y-contain p-4 data-hidden:hidden md:px-2";

const VIVID_PREVIEW_PHASES = Object.values(PHASES);

/**
 * Example row of the six phases with the vivid color, shown under the vivid
 * preference choices. Mirrors the phase-vivid formulas in tailwind.css and
 * animates when the choice changes.
 */
function VividPhasePreview({
  mode,
  darkTone,
  textTone,
  sample = "name",
}: {
  mode: "light" | "dark";
  /** "name" writes each phase; "type" shows "Aa", which fits narrow chips. */
  sample?: "name" | "type";
  darkTone: VividDarkTone;
  textTone: VividTextTone;
}) {
  const isDark = mode === "dark";
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex flex-col gap-3 rounded-2xl border p-4",
        isDark
          ? "bg-[oklch(0.17_0_0)] text-[oklch(0.96_0_0)]"
          : "bg-[oklch(0.985_0_0)] text-[oklch(0.2_0_0)]",
      )}
    >
      <span className="text-sm font-semibold">
        {isDark ? "Modo escuro" : "Modo claro"}
      </span>
      <div className="grid grid-cols-5 gap-1.5">
        {VIVID_PREVIEW_PHASES.map((phase) => (
          <span
            key={phase.slug}
            className="grid h-9 place-items-center truncate rounded-xl px-1 text-xs font-semibold transition-colors duration-200 ease-(--ease-out) motion-reduce:transition-none"
            style={{
              backgroundColor:
                isDark && darkTone === "dim"
                  ? `color-mix(in oklab, ${phase.color} 70%, var(--background))`
                  : phase.color,
              color: textTone === "light" ? "#ffffff" : "#09090b",
            }}
          >
            {sample === "type" ? "Aa" : phase.title}
          </span>
        ))}
      </div>
    </div>
  );
}

interface ProfileSettingProps {
  title: ReactNode;
  badge?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
}

function ProfileSetting({
  title,
  badge,
  description,
  children,
  className,
}: ProfileSettingProps) {
  return (
    <div className={cn("grid gap-4", className)}>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          {typeof title === "string" ? <h5>{title}</h5> : title}
          {badge && (isValidElement(badge) ? badge : <Badge>{badge}</Badge>)}
        </div>
        {description && (
          <span className="text-sm text-muted-foreground">{description}</span>
        )}
      </div>
      {children}
    </div>
  );
}

function PartnerPageMockup({ showSidebar }: { showSidebar: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-60 w-full flex-col overflow-hidden rounded-2xl border border-border text-muted-foreground select-none"
    >
      {/* Top Header Bar */}
      <div className="flex h-7 w-full shrink-0 items-center justify-between border-b px-3">
        <div className="flex items-center gap-2">
          <div className="size-2.5 rounded-xs border" />
          <div className="h-1.5 w-10 rounded-full border" />
        </div>
        <div className="flex items-center gap-3">
          <div className="h-1 w-8 rounded-full border" />
          <div className="h-1 w-8 rounded-full border" />
        </div>
        <div className="size-3 rounded-full border" />
      </div>

      {/* Subheader / Partner & Filter Controls */}
      <div className="bo40 flex h-7 w-full shrink-0 items-center justify-between border-b bg-card px-3">
        <div className="flex items-center gap-1.5">
          <div className="size-2.5 rounded-full border" />
          <div className="h-1.5 w-14 rounded-full border" />
        </div>
        <div className="flex items-center gap-1 rounded-sm border px-1.5 py-0.5">
          <div className="h-1 w-10 rounded-full border" />
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-1.5 w-12 rounded-full border" />
          <div
            className={cn(
              "size-3 rounded-xs border transition-colors",
              showSidebar ? "border-primary bg-primary/20" : "",
            )}
          />
        </div>
      </div>

      {/* Main Area: Calendar Grid + Animated Instagram Sidebar */}
      <div className="relative flex min-h-0 flex-1">
        {/* Calendar Grid */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Days of Week Row */}
          <div className="grid h-4 w-full grid-cols-7 border-b">
            {Array.from({ length: 7 }).map((_, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length static placeholders, never reordered.
                key={i}
                className="flex items-center justify-center border-r last:border-r-0"
              >
                <div className="h-1 w-3 rounded-full border" />
              </div>
            ))}
          </div>

          {/* Calendar Grid Cells */}
          <div className="grid flex-1 grid-cols-7 grid-rows-4">
            {Array.from({ length: 28 }).map((_, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length static placeholders, never reordered.
                key={i}
                className="border-r border-b p-1 last:border-r-0"
              >
                {(i === 2 || i === 8 || i === 11 || i === 19 || i === 24) && (
                  <div className="h-1.5 w-full rounded-xs border" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Instagram Sidebar (Animated) */}
        <div
          className={cn(
            "flex h-full flex-col border-primary bg-primary/20 transition-[width,opacity] duration-250 ease-(--ease-in-out)",
            showSidebar
              ? "w-[40%] border-t border-l opacity-100"
              : "pointer-events-none w-0 overflow-hidden border-l-0 opacity-0",
          )}
        >
          {/* Sidebar Partner Header */}
          <div className="flex h-6 w-full shrink-0 items-center gap-1.5 border-b border-primary/40 px-2">
            <div className="size-2 rounded-full border border-primary/60" />
            <div className="h-1.5 w-12 rounded-full border border-primary/60" />
          </div>

          {/* 3-Column Feed Grid */}
          <div className="grid min-h-0 flex-1 grid-cols-3 gap-1 p-1.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length static placeholders, never reordered.
                key={i}
                className="aspect-square rounded-xs border border-primary/50"
              />
            ))}
          </div>
        </div>

        {/* Floating Bottom App Bar (+ Nova Ação) */}
        <div className="pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-primary/60 bg-background px-2.5 py-1 shadow-sm">
          <div className="size-2 rounded-full border border-primary/60" />
          <div className="h-1.5 w-10 rounded-full border border-primary/80" />
        </div>
      </div>
    </div>
  );
}

function getInitialProfileTab(): ProfileTab {
  const tab = new URLSearchParams(window.location.search).get("tab");
  return isProfileTab(tab) ? tab : "personal";
}

function ProfilePage() {
  const { person, cloudName, uploadPreset } = useAppContext();
  const pageRef = useRef<HTMLDivElement>(null);
  useFillScrollViewport(pageRef);
  const tabsListRef = useRef<HTMLDivElement>(null);
  const [section, setSection] = useState<ProfileTab>(getInitialProfileTab);

  useEffect(() => {
    const syncTab = () => setSection(getInitialProfileTab());
    window.addEventListener("popstate", syncTab);
    window.addEventListener("uzzina-profile-tab", syncTab);
    return () => {
      window.removeEventListener("popstate", syncTab);
      window.removeEventListener("uzzina-profile-tab", syncTab);
    };
  }, []);
  const queryClient = useQueryClient();
  const generation = useRef(getQuerySessionGeneration(queryClient)).current;
  const isCurrentSession = () =>
    getQuerySessionGeneration(queryClient) === generation;
  const preferences = getUserPreferences(person);
  const [strategyModelDraft, setStrategyModelDraft] =
    useState<ActionAIModelId>();
  const [contentModelDraft, setContentModelDraft] = useState<ActionAIModelId>();
  const [captionModelDraft, setCaptionModelDraft] = useState<ActionAIModelId>();
  const [planningModelDraft, setPlanningModelDraft] =
    useState<ActionAIModelId>();
  const [strategyModelsDraft, setStrategyModelsDraft] =
    useState<ActionAIModelId[]>();
  const [contentModelsDraft, setContentModelsDraft] =
    useState<ActionAIModelId[]>();
  const [captionModelsDraft, setCaptionModelsDraft] =
    useState<ActionAIModelId[]>();
  const [planningModelsDraft, setPlanningModelsDraft] =
    useState<ActionAIModelId[]>();
  const [imageUrl, setImageUrl] = useState<string | null>(person.image || null);
  const [nameDraft, setNameDraft] = useState(person.name || "");
  const [surnameDraft, setSurnameDraft] = useState(person.surname || "");
  const [initialsDraft, setInitialsDraft] = useState(person.initials || "");
  const [shortDraft, setShortDraft] = useState(person.short || "");
  const [selectedVariant, setSelectedVariant] = useState<
    "line" | "block" | "content"
  >(preferences.defaultViewVariant);
  const [selectedTodayView, setSelectedTodayView] = useState<TodayViewMode>(
    preferences.defaultTodayView,
  );
  const [showInstagramSidebar, setShowInstagramSidebar] = useState<boolean>(
    preferences.showInstagramSidebar,
  );
  const [phaseColor, setPhaseColor] = useState<PhaseColorMode>(
    preferences.phaseColor,
  );
  const [vividDarkTone, setVividDarkTone] = useState<VividDarkTone>(
    preferences.vividDarkTone,
  );
  const [vividTextTone, setVividTextTone] = useState<VividTextTone>(
    preferences.vividTextTone,
  );

  // Values loaded at mount; the submit sends only fields changed from these.
  const initialRef = useRef({
    name: person.name || "",
    surname: person.surname || "",
    initials: person.initials || "",
    short: person.short || "",
    image: person.image || null,
    ...preferences,
  });

  const isPersonalDirty =
    (imageUrl ?? null) !== (initialRef.current.image ?? null) ||
    nameDraft !== initialRef.current.name ||
    surnameDraft !== initialRef.current.surname ||
    initialsDraft !== initialRef.current.initials ||
    shortDraft !== initialRef.current.short;

  const { previewAppearance, commitAppearance } = useAppearance();
  const [appearanceDraft, setAppearanceDraft] = useState<AppearanceConfig>(
    () => ({
      mode: preferences.theme,
      baseColor: preferences.themeBase,
      primaryColor: preferences.themeColor,
      menuAppearance: preferences.menuAppearance,
    }),
  );

  const handleAppearanceDraftChange = (next: AppearanceConfig) => {
    setAppearanceDraft(next);
    previewAppearance(next);
  };

  const isAppearanceDirty =
    appearanceDraft.mode !== initialRef.current.theme ||
    appearanceDraft.baseColor !== initialRef.current.themeBase ||
    appearanceDraft.primaryColor !== initialRef.current.themeColor ||
    appearanceDraft.menuAppearance !== initialRef.current.menuAppearance ||
    phaseColor !== initialRef.current.phaseColor ||
    vividDarkTone !== initialRef.current.vividDarkTone ||
    vividTextTone !== initialRef.current.vividTextTone;

  const isBehaviorDirty =
    selectedVariant !== initialRef.current.defaultViewVariant ||
    selectedTodayView !== initialRef.current.defaultTodayView ||
    showInstagramSidebar !== initialRef.current.showInstagramSidebar;

  const isAIDirty =
    (strategyModelDraft !== undefined &&
      strategyModelDraft !==
        (initialRef.current.defaultStrategyModel ?? lunaModelId)) ||
    (contentModelDraft !== undefined &&
      contentModelDraft !==
        (initialRef.current.defaultContentModel ?? lunaModelId)) ||
    (captionModelDraft !== undefined &&
      captionModelDraft !==
        (initialRef.current.defaultCaptionModel ?? lunaModelId)) ||
    (planningModelDraft !== undefined &&
      planningModelDraft !==
        (initialRef.current.defaultPlanningModel ?? lunaModelId)) ||
    (strategyModelsDraft !== undefined &&
      JSON.stringify(strategyModelsDraft) !==
        JSON.stringify(initialRef.current.strategyModels)) ||
    (contentModelsDraft !== undefined &&
      JSON.stringify(contentModelsDraft) !==
        JSON.stringify(initialRef.current.contentModels)) ||
    (captionModelsDraft !== undefined &&
      JSON.stringify(captionModelsDraft) !==
        JSON.stringify(initialRef.current.captionModels)) ||
    (planningModelsDraft !== undefined &&
      JSON.stringify(planningModelsDraft) !==
        JSON.stringify(initialRef.current.planningModels));

  const dirtyMap: Record<ProfileTab, boolean> = {
    personal: isPersonalDirty,
    appearance: isAppearanceDirty,
    behavior: isBehaviorDirty,
    ai: isAIDirty,
    connections: false,
  };
  const hasUnsavedChanges = Object.values(dirtyMap).some(Boolean);

  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [authEmail, setAuthEmail] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void supabase.auth?.getSession?.().then(({ data }) => {
      if (active && data?.session?.user?.email) {
        setAuthEmail(data.session.user.email);
      }
    });
    return () => {
      active = false;
    };
  }, [supabase]);
  const {
    data: aiUsage,
    isLoading: isLoadingAIUsage,
    isError: isAIUsageError,
    refetch: refetchAIUsage,
  } = useQuery({
    queryKey: QUERY_KEYS.aiUsage(person.user_id),
    queryFn: () => getMyAIAllowance(supabase),
    staleTime: 0,
    refetchOnMount: "always",
  });

  // Previews the vivid phase color tones on the page; saved on submit.
  const handleVividDarkToneChange = (value: VividDarkTone) => {
    setVividDarkTone(value);
    applyVividPreferences(document.documentElement, {
      vividDarkTone: value,
      vividTextTone,
    });
  };
  const handleVividTextToneChange = (value: VividTextTone) => {
    setVividTextTone(value);
    applyVividPreferences(document.documentElement, {
      vividDarkTone,
      vividTextTone: value,
    });
  };
  // Leaving the page without saving drops the preview.
  const personRef = useRef(person);
  personRef.current = person;
  const previewAppearanceRef = useRef(previewAppearance);
  previewAppearanceRef.current = previewAppearance;
  useEffect(
    () => () => {
      const savedPrefs = getUserPreferences(personRef.current);
      applyVividPreferences(document.documentElement, savedPrefs);
      previewAppearanceRef.current({
        mode: savedPrefs.theme,
        baseColor: savedPrefs.themeBase,
        primaryColor: savedPrefs.themeColor,
        menuAppearance: savedPrefs.menuAppearance,
      });
    },
    [],
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isCurrentSession() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const formData = new FormData(event.currentTarget);
      const name = formData.get("name") as string;
      const surname = formData.get("surname") as string;
      const initials = formData.get("initials") as string;
      const short = formData.get("short") as string;
      const image = (formData.get("image") as string) || null;
      const initial = initialRef.current;
      const newPreferences: Record<string, unknown> = {
        ...(appearanceDraft.mode !== initial.theme
          ? { theme: appearanceDraft.mode }
          : {}),
        ...(appearanceDraft.primaryColor !== initial.themeColor
          ? { themeColor: appearanceDraft.primaryColor }
          : {}),
        ...(appearanceDraft.baseColor !== initial.themeBase
          ? { themeBase: appearanceDraft.baseColor }
          : {}),
        ...(appearanceDraft.menuAppearance !== initial.menuAppearance
          ? { menuAppearance: appearanceDraft.menuAppearance }
          : {}),
        ...(selectedVariant !== initial.defaultViewVariant
          ? { defaultViewVariant: selectedVariant }
          : {}),
        ...(selectedTodayView !== initial.defaultTodayView
          ? { defaultTodayView: selectedTodayView }
          : {}),
        ...(showInstagramSidebar !== initial.showInstagramSidebar
          ? { showInstagramSidebar }
          : {}),
        ...(phaseColor !== initial.phaseColor ? { phaseColor } : {}),
        ...(vividDarkTone !== initial.vividDarkTone ? { vividDarkTone } : {}),
        ...(vividTextTone !== initial.vividTextTone ? { vividTextTone } : {}),
        ...(strategyModelsDraft !== undefined &&
        JSON.stringify(strategyModelsDraft) !==
          JSON.stringify(initial.strategyModels)
          ? { strategyModels: strategyModelsDraft }
          : {}),
        ...(contentModelsDraft !== undefined &&
        JSON.stringify(contentModelsDraft) !==
          JSON.stringify(initial.contentModels)
          ? { contentModels: contentModelsDraft }
          : {}),
        ...(captionModelsDraft !== undefined &&
        JSON.stringify(captionModelsDraft) !==
          JSON.stringify(initial.captionModels)
          ? { captionModels: captionModelsDraft }
          : {}),
        ...(planningModelsDraft !== undefined &&
        JSON.stringify(planningModelsDraft) !==
          JSON.stringify(initial.planningModels)
          ? { planningModels: planningModelsDraft }
          : {}),
        ...(strategyModelDraft !== undefined &&
        strategyModelDraft !== (initial.defaultStrategyModel ?? lunaModelId)
          ? { defaultStrategyModel: strategyModelDraft }
          : {}),
        ...(contentModelDraft !== undefined &&
        contentModelDraft !== (initial.defaultContentModel ?? lunaModelId)
          ? { defaultContentModel: contentModelDraft }
          : {}),
        ...(captionModelDraft !== undefined &&
        captionModelDraft !== (initial.defaultCaptionModel ?? lunaModelId)
          ? { defaultCaptionModel: captionModelDraft }
          : {}),
        ...(planningModelDraft !== undefined &&
        planningModelDraft !== (initial.defaultPlanningModel ?? lunaModelId)
          ? { defaultPlanningModel: planningModelDraft }
          : {}),
      };
      const supabase = createSupabaseBrowserClient();
      await updateOwnProfile(supabase, person.user_id, {
        name,
        surname,
        initials,
        short: short || name,
        image,
      });

      if (!isCurrentSession()) return;
      const sentKeys = Object.keys(newPreferences);
      if (sentKeys.length > 0) {
        let savedPreferences: Awaited<ReturnType<typeof updateMyPreferences>>;
        let actualSentKeys = sentKeys;
        try {
          savedPreferences = await updateMyPreferences(
            supabase,
            newPreferences,
          );
        } catch (prefErr) {
          const msg =
            prefErr instanceof Error ? prefErr.message : String(prefErr);
          if (
            msg.includes("Unknown preference key") &&
            ("themeBase" in newPreferences ||
              "menuAppearance" in newPreferences)
          ) {
            const {
              themeBase: _tb,
              menuAppearance: _ma,
              ...legacyPatch
            } = newPreferences;
            actualSentKeys = Object.keys(legacyPatch);
            savedPreferences =
              actualSentKeys.length > 0
                ? await updateMyPreferences(supabase, legacyPatch)
                : {};
          } else {
            throw prefErr;
          }
        }
        if (!isCurrentSession()) return;
        // Merge only the fields sent, keeping values saved by other surfaces.
        const merged = { ...preferenceRecord(person.preferences) };
        for (const key of actualSentKeys) merged[key] = savedPreferences[key];
        if ("themeBase" in newPreferences) {
          merged.themeBase = appearanceDraft.baseColor;
        }
        if ("menuAppearance" in newPreferences) {
          merged.menuAppearance = appearanceDraft.menuAppearance;
        }
        person.preferences = merged;
      }
      commitAppearance(appearanceDraft);
      if (!isCurrentSession()) return;
      person.name = name;
      person.surname = surname;
      person.initials = initials;
      person.short = short;
      person.image = image;
      initialRef.current = {
        name,
        surname,
        initials,
        short,
        image,
        ...getUserPreferences(person),
      };
      setStrategyModelDraft(undefined);
      setContentModelDraft(undefined);
      setCaptionModelDraft(undefined);
      setPlanningModelDraft(undefined);
      setStrategyModelsDraft(undefined);
      setContentModelsDraft(undefined);
      setCaptionModelsDraft(undefined);
      setPlanningModelsDraft(undefined);

      toast.success("Perfil e preferências salvos com sucesso!");
    } catch (err) {
      if (!isCurrentSession()) return;
      console.error(err);
      toast.error("Erro ao salvar configurações.");
    } finally {
      if (isCurrentSession()) setIsSubmitting(false);
    }
  };

  const handleToggleTaskModel = (
    taskId: "strategy" | "content" | "caption" | "planning",
    modelId: ActionAIModelId,
    checked: boolean,
  ) => {
    const currentList =
      taskId === "strategy"
        ? (strategyModelsDraft ?? preferences.strategyModels)
        : taskId === "content"
          ? (contentModelsDraft ?? preferences.contentModels)
          : taskId === "caption"
            ? (captionModelsDraft ?? preferences.captionModels)
            : (planningModelsDraft ?? preferences.planningModels);

    let nextList: ActionAIModelId[];
    if (checked) {
      nextList = currentList.includes(modelId)
        ? currentList
        : [...currentList, modelId];
    } else {
      nextList = currentList.filter((id) => id !== modelId);
      if (nextList.length === 0) {
        nextList = [lunaModelId];
      }
    }

    const currentDefault =
      taskId === "strategy"
        ? (strategyModelDraft ??
          preferences.defaultStrategyModel ??
          lunaModelId)
        : taskId === "content"
          ? (contentModelDraft ??
            preferences.defaultContentModel ??
            lunaModelId)
          : taskId === "caption"
            ? (captionModelDraft ??
              preferences.defaultCaptionModel ??
              lunaModelId)
            : (planningModelDraft ??
              preferences.defaultPlanningModel ??
              lunaModelId);

    let nextDefault = currentDefault;
    if (!nextList.includes(currentDefault)) {
      nextDefault = nextList.includes(lunaModelId)
        ? lunaModelId
        : (nextList[0] ?? lunaModelId);
    }

    if (taskId === "strategy") {
      setStrategyModelsDraft(nextList);
      if (nextDefault !== currentDefault) {
        setStrategyModelDraft(nextDefault);
      }
    } else if (taskId === "content") {
      setContentModelsDraft(nextList);
      if (nextDefault !== currentDefault) {
        setContentModelDraft(nextDefault);
      }
    } else if (taskId === "caption") {
      setCaptionModelsDraft(nextList);
      if (nextDefault !== currentDefault) {
        setCaptionModelDraft(nextDefault);
      }
    } else {
      setPlanningModelsDraft(nextList);
      if (nextDefault !== currentDefault) {
        setPlanningModelDraft(nextDefault);
      }
    }
  };

  const handleResetTaskDefault = (
    taskId: "strategy" | "content" | "caption" | "planning",
  ) => {
    if (taskId === "strategy") {
      setStrategyModelDraft(lunaModelId);
      const current = strategyModelsDraft ?? preferences.strategyModels;
      if (!current.includes(lunaModelId)) {
        setStrategyModelsDraft([...current, lunaModelId]);
      }
    } else if (taskId === "content") {
      setContentModelDraft(lunaModelId);
      const current = contentModelsDraft ?? preferences.contentModels;
      if (!current.includes(lunaModelId)) {
        setContentModelsDraft([...current, lunaModelId]);
      }
    } else if (taskId === "caption") {
      setCaptionModelDraft(lunaModelId);
      const current = captionModelsDraft ?? preferences.captionModels;
      if (!current.includes(lunaModelId)) {
        setCaptionModelsDraft([...current, lunaModelId]);
      }
    } else {
      setPlanningModelDraft(lunaModelId);
      const current = planningModelsDraft ?? preferences.planningModels;
      if (!current.includes(lunaModelId)) {
        setPlanningModelsDraft([...current, lunaModelId]);
      }
    }
  };

  const handleSelectTaskDefault = (
    taskId: "strategy" | "content" | "caption" | "planning",
    id: ActionAIModelId,
  ) => {
    if (taskId === "strategy") {
      setStrategyModelDraft(id);
    } else if (taskId === "content") {
      setContentModelDraft(id);
    } else if (taskId === "caption") {
      setCaptionModelDraft(id);
    } else {
      setPlanningModelDraft(id);
    }
  };

  // Only admins can authorize Claude or ChatGPT, so only they have connections.
  const visibleTabs = PROFILE_TABS.filter(
    (tab) => tab.id !== "connections" || person.admin,
  );
  const visibleSection = visibleTabs.some((tab) => tab.id === section)
    ? section
    : "personal";
  useActiveTabInView(tabsListRef, visibleSection);

  return (
    <Tabs
      ref={pageRef}
      value={visibleSection}
      onValueChange={(value) => {
        if (isProfileTab(value)) setSection(value);
      }}
      className="mx-auto flex min-h-0 w-full flex-col overflow-hidden md:max-w-2xl"
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b p-4 md:px-2">
        <h1 className="p-0 text-2xl font-bold tracking-tight text-foreground">
          Minha Conta
        </h1>
        {/* Idle and disabled while everything is saved; primary with the
            label "Salvar alterações" once any tab has a change (the tabs keep the dot). */}
        <Button
          data-dirty={hasUnsavedChanges ? "true" : undefined}
          disabled={isSubmitting || !hasUnsavedChanges}
          form="profile-form"
          type="submit"
          variant={hasUnsavedChanges || isSubmitting ? "default" : "ghost"}
        >
          <span className="min-w-0 whitespace-normal">
            {isSubmitting
              ? "Salvando..."
              : hasUnsavedChanges
                ? "Salvar alterações"
                : "Tudo salvo"}
          </span>
          {hasUnsavedChanges || isSubmitting ? (
            <CloudIcon />
          ) : (
            <CloudCheckIcon />
          )}
        </Button>
      </div>

      <TabsList
        ref={tabsListRef}
        aria-label="Seção da conta"
        className="no-scrollbar h-12 w-full shrink-0 justify-start overflow-x-auto"
      >
        {visibleTabs.map((tab) => {
          const isDirty = dirtyMap[tab.id];
          return (
            <TabsTrigger
              className="shrink-0 whitespace-nowrap"
              data-value={tab.id}
              data-dirty={isDirty ? "true" : undefined}
              key={tab.id}
              value={tab.id}
            >
              <span>{tab.label}</span>
              {isDirty && (
                <span
                  aria-hidden="true"
                  className="size-1.5 shrink-0 rounded-full bg-primary"
                  data-slot="unsaved-indicator"
                  title="Alterações não salvas"
                />
              )}
            </TabsTrigger>
          );
        })}
      </TabsList>
      <form
        id="profile-form"
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={handleSubmit}
        onInvalidCapture={(event) => {
          // Reveal the tab of an invalid field before native validation moves focus.
          if (!(event.target instanceof HTMLElement)) return;
          const id = event.target
            .closest("[data-tab-id]")
            ?.getAttribute("data-tab-id");
          if (isProfileTab(id)) flushSync(() => setSection(id));
        }}
      >
        {/* Hidden inputs to capture state changes */}
        <input name="image" type="hidden" value={imageUrl || ""} />
        <input
          name="showInstagramSidebar"
          type="hidden"
          value={String(showInstagramSidebar)}
        />

        <TabsContent
          value="personal"
          keepMounted
          data-tab-id="personal"
          className={PROFILE_PANEL_CLASS_NAME}
        >
          <div className="flex w-full flex-col gap-8">
            {/* Profile Avatar Upload */}
            <div className="flex items-center gap-4 pl-1">
              <UAvatarUpload
                aria-label="Alterar foto"
                cloudName={cloudName}
                fallback={person.initials || "?"}
                folder="uzzina/people"
                image={imageUrl}
                onUpload={setImageUrl}
                uploadPreset={uploadPreset}
              />

              <div className="grid gap-1">
                <h5>Foto de Perfil</h5>
                <span className="text-sm text-muted-foreground">
                  Clique na imagem para enviar uma nova
                </span>
                {imageUrl && (
                  <Button
                    onClick={() => setImageUrl(null)}
                    size="xs"
                    type="button"
                    variant="link"
                  >
                    Remover foto
                  </Button>
                )}
              </div>
            </div>

            {/* Fields */}
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  name="name"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  required
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="surname">Sobrenome</Label>
                <Input
                  id="surname"
                  name="surname"
                  value={surnameDraft}
                  onChange={(e) => setSurnameDraft(e.target.value)}
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="initials">Iniciais</Label>
                  <Input
                    id="initials"
                    maxLength={2}
                    name="initials"
                    placeholder="AB"
                    value={initialsDraft}
                    onChange={(e) => setInitialsDraft(e.target.value)}
                    required
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="short">Nome Curto</Label>
                  <Input
                    id="short"
                    name="short"
                    placeholder="Nome de exibição preferido"
                    value={shortDraft}
                    onChange={(e) => setShortDraft(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <ProfileSetting
              title="E-mail da Conta"
              description="Nota: O endereço de e-mail é gerenciado pelo administrador do espaço de trabalho."
            >
              <span className="text-sm font-medium">
                {authEmail || person.email || "Nenhum e-mail associado"}
              </span>
            </ProfileSetting>
            <AppBarSpacer />
          </div>
        </TabsContent>

        <TabsContent
          value="appearance"
          keepMounted
          data-tab-id="appearance"
          className={PROFILE_PANEL_CLASS_NAME}
        >
          <UAppearancePanel
            onChange={handleAppearanceDraftChange}
            value={appearanceDraft}
          />

          <ProfileSetting
            title="Cor da fase"
            description="Pinta cada item da Ação com a cor da fase em que ele está, em todas as telas. Suave usa um tom leve; Viva usa a cor cheia."
          >
            <ToggleGroup
              aria-label="Cor da fase"
              className="w-full"
              value={[phaseColor]}
              variant="outline"
              onValueChange={(values) => {
                const val = values[0];
                if (isPhaseColorMode(val)) setPhaseColor(val);
              }}
            >
              <ToggleGroupItem
                className={PROFILE_CHOICE_CLASS_NAME}
                value="off"
              >
                Desligada
              </ToggleGroupItem>
              <ToggleGroupItem
                className={PROFILE_CHOICE_CLASS_NAME}
                value="soft"
              >
                Suave
              </ToggleGroupItem>
              <ToggleGroupItem
                className={PROFILE_CHOICE_CLASS_NAME}
                value="vivid"
              >
                Viva
              </ToggleGroupItem>
            </ToggleGroup>
          </ProfileSetting>

          {/* The two vivid tones keep their saved values while hidden. */}
          {phaseColor === "vivid" && (
            <>
              <ProfileSetting
                title="Cor viva no escuro"
                description="Como a opção Viva de Cor da fase aparece no tema escuro: a cor da fase pura ou atenuada."
              >
                <div className="flex flex-col gap-4">
                  <ToggleGroup
                    aria-label="Cor viva no escuro"
                    className="w-full"
                    value={[vividDarkTone]}
                    variant="outline"
                    onValueChange={(values) => {
                      const val = values[0];
                      if (isVividDarkTone(val)) handleVividDarkToneChange(val);
                    }}
                  >
                    <ToggleGroupItem
                      className={PROFILE_CHOICE_CLASS_NAME}
                      value="pure"
                    >
                      Pura
                    </ToggleGroupItem>
                    <ToggleGroupItem
                      className={PROFILE_CHOICE_CLASS_NAME}
                      value="dim"
                    >
                      Atenuada
                    </ToggleGroupItem>
                  </ToggleGroup>
                  <VividPhasePreview
                    darkTone={vividDarkTone}
                    mode="dark"
                    textTone={vividTextTone}
                  />
                </div>
              </ProfileSetting>

              <ProfileSetting
                title="Texto na cor viva"
                description="Tom do texto e dos ícones sobre a cor viva da fase."
              >
                <div className="flex flex-col gap-4">
                  <ToggleGroup
                    aria-label="Texto na cor viva"
                    className="w-full"
                    value={[vividTextTone]}
                    variant="outline"
                    onValueChange={(values) => {
                      const val = values[0];
                      if (isVividTextTone(val)) handleVividTextToneChange(val);
                    }}
                  >
                    <ToggleGroupItem
                      className={PROFILE_CHOICE_CLASS_NAME}
                      value="dark"
                    >
                      Escuro
                    </ToggleGroupItem>
                    <ToggleGroupItem
                      className={PROFILE_CHOICE_CLASS_NAME}
                      value="light"
                    >
                      Claro
                    </ToggleGroupItem>
                  </ToggleGroup>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <VividPhasePreview
                      darkTone={vividDarkTone}
                      mode="light"
                      textTone={vividTextTone}
                      sample="type"
                    />
                    <VividPhasePreview
                      darkTone={vividDarkTone}
                      mode="dark"
                      textTone={vividTextTone}
                      sample="type"
                    />
                  </div>
                </div>
              </ProfileSetting>
            </>
          )}
          <AppBarSpacer />
        </TabsContent>

        <TabsContent
          value="behavior"
          keepMounted
          data-tab-id="behavior"
          className={PROFILE_PANEL_CLASS_NAME}
        >
          {/* Default View Selection */}
          <ProfileSetting
            title="Layout Padrão"
            description="Escolha o layout de visualização inicial especificamente para os painéis de clientes."
          >
            <ToggleGroup
              className="w-full"
              variant="outline"
              aria-label="Layout padrão"
              value={[selectedVariant]}
              onValueChange={(values) => {
                const val = values[0] as
                  "line" | "block" | "content" | undefined;
                if (val) setSelectedVariant(val);
              }}
            >
              <ToggleGroupItem
                className={PROFILE_CHOICE_CLASS_NAME}
                value="line"
              >
                <ListIcon />
                Linha
              </ToggleGroupItem>
              <ToggleGroupItem
                className={PROFILE_CHOICE_CLASS_NAME}
                value="block"
              >
                <LayoutGridIcon />
                Bloco
              </ToggleGroupItem>
              <ToggleGroupItem
                className={PROFILE_CHOICE_CLASS_NAME}
                value="content"
              >
                <ImageIcon />
                Conteúdo
              </ToggleGroupItem>
            </ToggleGroup>
          </ProfileSetting>

          <ProfileSetting
            title="Visualização inicial do Hoje"
            description="Escolha como abrir o Hoje na Home e na página Hoje. As trocas de visualização durante o uso continuam temporárias."
          >
            <ToggleGroup
              aria-label="Visualização inicial do Hoje"
              className="w-full"
              variant="outline"
              value={[selectedTodayView]}
              onValueChange={(values) => {
                const value = values[0];
                if (isTodayViewMode(value)) setSelectedTodayView(value);
              }}
            >
              <ToggleGroupItem
                aria-label="Kanban"
                className={PROFILE_CHOICE_CLASS_NAME}
                value="kanban"
              >
                <KanbanIcon />
              </ToggleGroupItem>
              <ToggleGroupItem
                aria-label="Categorias"
                className={PROFILE_CHOICE_CLASS_NAME}
                value="categories"
              >
                <Grid3x3Icon />
              </ToggleGroupItem>
              <ToggleGroupItem
                aria-label="Feed"
                className={PROFILE_CHOICE_CLASS_NAME}
                value="feed"
              >
                <BlocksIcon />
              </ToggleGroupItem>
              <ToggleGroupItem
                aria-label="Parceiros"
                className={PROFILE_CHOICE_CLASS_NAME}
                value="partners"
              >
                <HeartHandshakeIcon />
              </ToggleGroupItem>
              <ToggleGroupItem
                aria-label="Prioridade"
                className={PROFILE_CHOICE_CLASS_NAME}
                value="priority"
              >
                <FlagIcon />
              </ToggleGroupItem>
              <ToggleGroupItem
                aria-label="Linha do tempo"
                className={PROFILE_CHOICE_CLASS_NAME}
                value="timeline"
              >
                <GanttChartIcon />
              </ToggleGroupItem>
            </ToggleGroup>
          </ProfileSetting>

          {/* Show Instagram Sidebar by Default Toggle */}
          <ProfileSetting
            title="Sidebar do Instagram por Padrão"
            description="Decida se o painel do feed do Instagram inicia aberto nas páginas dos clientes."
          >
            <div className="flex flex-col gap-4">
              <ToggleGroup
                aria-label="Sidebar do Instagram por padrão"
                className="w-full"
                variant="outline"
                value={[showInstagramSidebar ? "show" : "hide"]}
                onValueChange={(values) => {
                  const val = values[0];
                  if (val !== undefined)
                    setShowInstagramSidebar(val === "show");
                }}
              >
                <ToggleGroupItem
                  className={PROFILE_CHOICE_CLASS_NAME}
                  value="hide"
                >
                  Não mostrar sidebar do Instagram
                </ToggleGroupItem>
                <ToggleGroupItem
                  className={PROFILE_CHOICE_CLASS_NAME}
                  value="show"
                >
                  Mostrar sidebar do Instagram
                </ToggleGroupItem>
              </ToggleGroup>

              <PartnerPageMockup showSidebar={showInstagramSidebar} />
            </div>
          </ProfileSetting>
          <AppBarSpacer />
        </TabsContent>

        <TabsContent
          value="ai"
          keepMounted
          data-tab-id="ai"
          className={PROFILE_PANEL_CLASS_NAME}
        >
          <div className="flex w-full flex-col gap-4 md:max-w-2xl lg:gap-6">
            <h2 className="sr-only">Uso de IA</h2>
            {/* Personal monthly AI allowance */}
            <ProfileSetting
              title="Meu uso de IA"
              badge={aiUsage?.period ? aiUsage.period : null}
              description="O seu uso individual faz parte da franquia mensal de IA
                  compartilhada pela agência."
            >
              <div className="grid gap-3 pt-2">
                {isLoadingAIUsage ? (
                  <div className="h-20 w-full animate-pulse rounded-2xl bg-muted" />
                ) : isAIUsageError ? (
                  <div
                    className="flex items-center justify-between gap-3 text-xs text-muted-foreground"
                    role="status"
                  >
                    <span>Não foi possível consultar o consumo de IA.</span>
                    <Button
                      size="xs"
                      type="button"
                      variant="ghost"
                      onClick={() => void refetchAIUsage()}
                    >
                      Tentar novamente
                    </Button>
                  </div>
                ) : aiUsage ? (
                  <UAIAllowanceMeter percentage={aiUsage.percentage}>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        {aiUsage.total_generations}{" "}
                        {aiUsage.total_generations === 1
                          ? "geração registrada"
                          : "gerações registradas"}
                      </span>
                      <span>Renova às 00h UTC no dia 1</span>
                    </div>
                    {aiUsage.has_pending && (
                      <p
                        className="text-xs text-muted-foreground"
                        role="status"
                      >
                        Há gerações com saldo reservado aguardando conciliação.
                      </p>
                    )}
                    {aiUsage.incomplete_generations > 0 && (
                      <p
                        className="text-xs text-muted-foreground"
                        role="status"
                      >
                        {aiUsage.incomplete_generations} geração(ões) sem dados
                        completos de consumo.
                      </p>
                    )}
                  </UAIAllowanceMeter>
                ) : (
                  <div className="rounded-2xl border bg-card p-4 text-xs text-muted-foreground">
                    Consumo de IA ainda não medido neste mês.
                  </div>
                )}
              </div>
            </ProfileSetting>

            <ProfileSetting
              title="Modelos de IA por tarefa"
              description="Defina quais modelos ficam disponíveis para cada tarefa e escolha o modelo padrão. Na gaveta da ação, somente os modelos selecionados aparecerão."
            >
              <div className="grid gap-4">
                <div
                  aria-hidden="true"
                  className="hidden text-xs font-medium text-muted-foreground lg:grid lg:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1fr)] lg:gap-3"
                >
                  <span>Função</span>
                  <span>Modelos disponíveis</span>
                  <span>Modelo padrão</span>
                </div>
                {(
                  [
                    {
                      id: "strategy" as const,
                      label: "Criar estratégia",
                      name: "estratégia",
                      models: strategyModelsDraft ?? preferences.strategyModels,
                      value:
                        strategyModelDraft ??
                        preferences.defaultStrategyModel ??
                        lunaModelId,
                    },
                    {
                      id: "content" as const,
                      label: "Gerar conteúdo",
                      name: "conteúdo",
                      models: contentModelsDraft ?? preferences.contentModels,
                      value:
                        contentModelDraft ??
                        preferences.defaultContentModel ??
                        lunaModelId,
                    },
                    {
                      id: "caption" as const,
                      label: "Gerar legenda",
                      name: "legenda",
                      models: captionModelsDraft ?? preferences.captionModels,
                      value:
                        captionModelDraft ??
                        preferences.defaultCaptionModel ??
                        lunaModelId,
                    },
                    {
                      id: "planning" as const,
                      label: "Planejamento",
                      name: "planejamento",
                      models: planningModelsDraft ?? preferences.planningModels,
                      value:
                        planningModelDraft ??
                        preferences.defaultPlanningModel ??
                        lunaModelId,
                    },
                  ] as const
                ).map((task) => {
                  const availableOptions = getAvailableAIModels(task.models);
                  const selectedOptions = actionAIModels.filter((model) =>
                    task.models.includes(model.id),
                  );
                  return (
                    <div
                      key={task.id}
                      className="grid gap-2 lg:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-3"
                    >
                      <span className="text-sm font-medium text-foreground">
                        {task.label}
                      </span>
                      <Select
                        multiple
                        value={task.models}
                        disabled={isSubmitting}
                        onValueChange={(keys) => {
                          const next = new Set(keys.map(String));
                          for (const model of actionAIModels) {
                            const was = task.models.includes(model.id);
                            const now = next.has(model.id);
                            if (was !== now) {
                              handleToggleTaskModel(task.id, model.id, now);
                            }
                          }
                        }}
                      >
                        <SelectTrigger
                          aria-label={`Modelos disponíveis para ${task.name}`}
                          size="sm"
                          className="w-full min-w-0 bg-secondary"
                        >
                          <SelectValue>
                            {() => (
                              <span
                                className="flex min-w-0 items-center gap-2"
                                title={selectedOptions
                                  .map((model) => model.name)
                                  .join(", ")}
                              >
                                <span className="flex shrink-0 -space-x-1.5">
                                  {selectedOptions.slice(0, 3).map((model) => (
                                    <span
                                      key={model.id}
                                      className="rounded-lg bg-secondary ring-2 ring-secondary"
                                    >
                                      <AIModelIcon model={model} compact />
                                    </span>
                                  ))}
                                </span>
                                <span className="truncate">
                                  {selectedOptions.length === 1
                                    ? selectedOptions[0]?.name
                                    : `${selectedOptions.length} modelos`}
                                </span>
                              </span>
                            )}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {actionAIModels.map((model) => (
                            <SelectItem key={model.id} value={model.id}>
                              <span className="flex items-center gap-2">
                                <AIModelIcon model={model} compact />
                                <span>{model.name}</span>
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <div className="flex min-w-0 items-center gap-1">
                        <UAIModelSelect
                          ariaLabel={`Modelo padrão para ${task.label.toLowerCase()}`}
                          models={availableOptions}
                          value={task.value}
                          onChange={(id) => {
                            if (isActionAIModelId(id)) {
                              handleSelectTaskDefault(task.id, id);
                            }
                          }}
                          showText
                          size="sm"
                          variant="secondary"
                          className="min-w-0 flex-1 justify-start"
                          isDisabled={isSubmitting}
                        />
                        {task.value !== lunaModelId && (
                          <Button
                            aria-label={`Voltar ao modelo padrão de ${task.name}`}
                            variant="ghost"
                            size="icon-sm"
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => handleResetTaskDefault(task.id)}
                          >
                            <RefreshCwIcon />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ProfileSetting>

            <AppBarSpacer />
          </div>
        </TabsContent>

        {person.admin && (
          <TabsContent
            value="connections"
            data-tab-id="connections"
            className={PROFILE_PANEL_CLASS_NAME}
          >
            <McpConnections supabase={supabase} userId={person.user_id} />
            <AppBarSpacer />
          </TabsContent>
        )}
      </form>
    </Tabs>
  );
}
