import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { UserPreferences } from "~/lib/preferences";
import {
  APPEARANCE_STORAGE_KEY,
  DEFAULT_APPEARANCE,
  applyAppearanceToDocument,
  normalizeAppearance,
  persistAppearance,
  readStoredAppearance,
  type AppearanceConfig,
} from "~/lib/shadcn-appearance";
import { createSupabaseBrowserClient } from "~/lib/supabase.client";
import { updateMyPreferences } from "~/models/people";

const SYSTEM_DARK_QUERY = "(prefers-color-scheme: dark)";

function getSystemDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia(SYSTEM_DARK_QUERY).matches;
}

async function persistAppearanceToDatabase(
  config: AppearanceConfig,
): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const supabase = createSupabaseBrowserClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) return;

    try {
      await updateMyPreferences(supabase, {
        theme: config.mode,
        themeColor: config.primaryColor,
        themeBase: config.baseColor,
        menuAppearance: config.menuAppearance,
      });
    } catch (error) {
      // Graceful fallback when production update_my_preferences does not yet accept themeBase/menuAppearance.
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes("Unknown preference key")) {
        await updateMyPreferences(supabase, {
          theme: config.mode,
          themeColor: config.primaryColor,
        });
      }
    }
  } catch {
    // Non-blocking: localStorage already persisted the change locally.
  }
}

type AppearanceContextValue = {
  appearance: AppearanceConfig;
  resolvedMode: "light" | "dark";
  isDark: boolean;
  setAppearance: (next: AppearanceConfig) => void;
  updateAppearance: (patch: Partial<AppearanceConfig>) => void;
  previewAppearance: (next: AppearanceConfig) => void;
  commitAppearance: (next: AppearanceConfig) => void;
  resetAppearance: () => void;
  syncFromPreferences: (
    userId: string,
    prefs: Pick<
      UserPreferences,
      "theme" | "themeColor" | "themeBase" | "menuAppearance"
    >,
  ) => void;
};

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export function AppearanceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [appearance, setAppearanceState] =
    useState<AppearanceConfig>(readStoredAppearance);
  const [systemDark, setSystemDark] = useState<boolean>(getSystemDark);
  const syncedUserRef = useRef<string | null>(null);

  const isDark =
    appearance.mode === "system" ? systemDark : appearance.mode === "dark";
  const resolvedMode: "light" | "dark" = isDark ? "dark" : "light";

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const media = window.matchMedia(SYSTEM_DARK_QUERY);
    const onChange = (event: MediaQueryListEvent) =>
      setSystemDark(event.matches);
    setSystemDark(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useLayoutEffect(() => {
    applyAppearanceToDocument(appearance, isDark);
  }, [appearance, isDark]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === APPEARANCE_STORAGE_KEY) {
        setAppearanceState(readStoredAppearance());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setAppearance = useCallback((next: AppearanceConfig) => {
    const normalized = normalizeAppearance(next);
    setAppearanceState(normalized);
    persistAppearance(normalized);
    void persistAppearanceToDatabase(normalized);
  }, []);

  const updateAppearance = useCallback((patch: Partial<AppearanceConfig>) => {
    setAppearanceState((prev) => {
      const next = normalizeAppearance({ ...prev, ...patch });
      persistAppearance(next);
      void persistAppearanceToDatabase(next);
      return next;
    });
  }, []);

  const previewAppearance = useCallback((next: AppearanceConfig) => {
    setAppearanceState(normalizeAppearance(next));
  }, []);

  const commitAppearance = useCallback((next: AppearanceConfig) => {
    const normalized = normalizeAppearance(next);
    setAppearanceState(normalized);
    persistAppearance(normalized);
  }, []);

  const resetAppearance = useCallback(() => {
    const next = { ...DEFAULT_APPEARANCE };
    setAppearanceState(next);
    persistAppearance(next);
    void persistAppearanceToDatabase(next);
  }, []);

  const syncFromPreferences = useCallback(
    (
      userId: string,
      prefs: Pick<
        UserPreferences,
        "theme" | "themeColor" | "themeBase" | "menuAppearance"
      >,
    ) => {
      if (syncedUserRef.current === userId) return;
      syncedUserRef.current = userId;
      const next = normalizeAppearance({
        mode: prefs.theme,
        baseColor: prefs.themeBase,
        primaryColor: prefs.themeColor,
        menuAppearance: prefs.menuAppearance,
      });
      setAppearanceState(next);
      persistAppearance(next);
    },
    [],
  );

  const value = useMemo<AppearanceContextValue>(
    () => ({
      appearance,
      resolvedMode,
      isDark,
      setAppearance,
      updateAppearance,
      previewAppearance,
      commitAppearance,
      resetAppearance,
      syncFromPreferences,
    }),
    [
      appearance,
      resolvedMode,
      isDark,
      setAppearance,
      updateAppearance,
      previewAppearance,
      commitAppearance,
      resetAppearance,
      syncFromPreferences,
    ],
  );

  return (
    <AppearanceContext.Provider value={value}>
      {children}
    </AppearanceContext.Provider>
  );
}

const FALLBACK_APPEARANCE_VALUE: AppearanceContextValue = {
  appearance: DEFAULT_APPEARANCE,
  resolvedMode: "light",
  isDark: false,
  setAppearance: () => {},
  updateAppearance: () => {},
  previewAppearance: () => {},
  commitAppearance: () => {},
  resetAppearance: () => {},
  syncFromPreferences: () => {},
};

export function useAppearance(): AppearanceContextValue {
  const ctx = useContext(AppearanceContext);
  return ctx ?? FALLBACK_APPEARANCE_VALUE;
}
