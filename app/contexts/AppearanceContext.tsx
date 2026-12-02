import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import {
  APPEARANCE_STORAGE_KEY,
  DEFAULT_APPEARANCE,
  applyAppearanceToDocument,
  normalizeAppearance,
  persistAppearance,
  readStoredAppearance,
  type AppearanceConfig,
} from "~/lib/shadcn-appearance";

const SYSTEM_DARK_QUERY = "(prefers-color-scheme: dark)";

function getSystemDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia(SYSTEM_DARK_QUERY).matches;
}

type AppearanceContextValue = {
  appearance: AppearanceConfig;
  resolvedMode: "light" | "dark";
  isDark: boolean;
  setAppearance: (next: AppearanceConfig) => void;
  updateAppearance: (patch: Partial<AppearanceConfig>) => void;
  resetAppearance: () => void;
};

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export function AppearanceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [appearance, setAppearanceState] = useState<AppearanceConfig>(
    readStoredAppearance,
  );
  const [systemDark, setSystemDark] = useState<boolean>(getSystemDark);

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
  }, []);

  const updateAppearance = useCallback((patch: Partial<AppearanceConfig>) => {
    setAppearanceState((prev) => {
      const next = normalizeAppearance({ ...prev, ...patch });
      persistAppearance(next);
      return next;
    });
  }, []);

  const resetAppearance = useCallback(() => {
    const next = { ...DEFAULT_APPEARANCE };
    setAppearanceState(next);
    persistAppearance(next);
  }, []);

  const value = useMemo<AppearanceContextValue>(
    () => ({
      appearance,
      resolvedMode,
      isDark,
      setAppearance,
      updateAppearance,
      resetAppearance,
    }),
    [
      appearance,
      resolvedMode,
      isDark,
      setAppearance,
      updateAppearance,
      resetAppearance,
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
  resetAppearance: () => {},
};

export function useAppearance(): AppearanceContextValue {
  const ctx = useContext(AppearanceContext);
  return ctx ?? FALLBACK_APPEARANCE_VALUE;
}
