import { CelebrationDialog } from "./CelebrationDialog";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type { Action, Partner } from "~/types";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "~/components/ui/command";
import { Toggle } from "~/components/ui/toggle";
import { DATE_TIME_DISPLAY, PHASES, type PHASE } from "~/lib/CONSTANTS";
import { createSupabaseBrowserClient } from "~/lib/supabase.client";
import { searchActionsByTitle } from "~/models/actions";
import { getFormattedDateTime } from "~/utils/date";
import { UAvatar } from "../uzzina/UAvatar";
import { UPartnersCombobox } from "~/components/uzzina/UPartnersCombobox";
import { UPhaseIcon } from "~/components/uzzina/UPhaseIcon";
import {
  ArchiveIcon,
  PlusIcon,
  UserIcon,
  SunIcon,
  MoonIcon,
  LaptopIcon,
  HomeIcon,
  CalendarIcon,
  PaletteIcon,
  CalendarRangeIcon,
  CloudIcon,
  BellIcon,
  UsersIcon,
  HelpCircleIcon,
  LogOutIcon,
  BriefcaseIcon,
  UserPlusIcon,
  SettingsIcon,
  RotateCcwIcon,
} from "lucide-react";
import { PALLETE } from "~/lib/palettes";
import { UThemeSwatch } from "~/components/uzzina/UThemeSwatch";
import {
  Theme,
  useAppThemeContext,
  type ThemePreference,
} from "~/hooks/useAppTheme";
import { usePreferencePersistence } from "~/hooks/usePreferencePersistence";
import { useAppContext } from "~/contexts/AppContext";
import { useAppearance } from "~/contexts/AppearanceContext";
import { createActionDraft, resolveDraftPartners } from "~/utils/factory";
type GlobalSearchCommandProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  partners: Partner[];
  setPrimaryAction: (action: Action) => Promise<boolean>;
  setSecondaryAction: (action: Action) => Promise<boolean>;
  onBeforeLeave: () => Promise<boolean>;
};
export function GlobalSearchCommand({
  open,
  ...props
}: GlobalSearchCommandProps) {
  const [creatingCelebration, setCreatingCelebration] = useState<
    "closed" | "pending" | "open"
  >("closed");
  const location = useLocation();
  const { person } = useAppContext();
  useEffect(() => {
    if (creatingCelebration !== "pending" || open) return;
    // Let the search restore its trigger before the next modal takes focus.
    const frame = requestAnimationFrame(() => setCreatingCelebration("open"));
    return () => cancelAnimationFrame(frame);
  }, [creatingCelebration, open]);
  const { setTheme, themePreference, primaryColorId, setPrimaryColorId } =
    useAppThemeContext();
  const { updateAppearance } = useAppearance();
  // Keep the persistence owner mounted when a command closes the search.
  const { queuePreference, hasError, retry } = usePreferencePersistence(person);
  const initialPartnerSlug =
    location.pathname.match(/^\/app\/partner\/([^/]+)\/?$/)?.[1] ?? null;
  return (
    <>
      <CommandDialog
        title="Busca global"
        description="Busque parceiros, ações ou execute comandos"
        onOpenChange={props.onOpenChange}
        open={open}
      >
        {open && (
          <GlobalSearchContent
            {...props}
            onCreateCelebration={() => setCreatingCelebration("pending")}
            initialPartnerSlug={initialPartnerSlug}
            themePreference={themePreference}
            onThemeChange={(theme) => {
              setTheme(theme);
              updateAppearance({ mode: theme });
              queuePreference({ theme });
            }}
            paletteId={primaryColorId}
            onPaletteChange={(id) => {
              setPrimaryColorId(id);
              queuePreference({ themeColor: id });
            }}
            preferenceError={hasError}
            retryPreferences={retry}
          />
        )}
      </CommandDialog>
      {creatingCelebration === "open" && person.admin && (
        <CelebrationDialog
          key={person.user_id}
          onClose={() => setCreatingCelebration("closed")}
        />
      )}
    </>
  );
}

function GlobalSearchContent({
  onCreateCelebration,
  initialPartnerSlug,
  onOpenChange,
  partners,
  setPrimaryAction,
  setSecondaryAction,
  onBeforeLeave,
  themePreference,
  onThemeChange,
  paletteId,
  onPaletteChange,
  preferenceError,
  retryPreferences,
}: Omit<GlobalSearchCommandProps, "open"> & {
  initialPartnerSlug: string | null;
  onCreateCelebration: () => void;
  themePreference: ThemePreference;
  onThemeChange: (theme: ThemePreference) => void;
  paletteId?: string;
  onPaletteChange?: (id: string) => void;
  preferenceError: boolean;
  retryPreferences: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { person, partnerFilters } = useAppContext();
  const { theme } = useAppThemeContext();
  const navigatingResultsRef = useRef(false);
  const shiftKeyRef = useRef(false);
  const [searchResults, setSearchResults] = useState<{
    actions: Action[];
  } | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [query, setQuery] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [selectedPartners, setSelectedPartners] = useState<string[]>(() =>
    initialPartnerSlug &&
    partners.some((partner) => partner.slug === initialPartnerSlug)
      ? [initialPartnerSlug]
      : [],
  );

  // Debounce the search query to avoid spamming the database on every keystroke
  useEffect(() => {
    let isCurrent = true;
    const shouldSearch = query.length >= 3;
    const slugs = partners.map((p) => p.slug);
    setSearchError(false);
    if (shouldSearch) {
      setSearchResults(null);
      setIsSearching(true);
      const delayDebounceFn = setTimeout(async () => {
        setIsSearching(true);
        try {
          const supabase = createSupabaseBrowserClient();
          const actions = await searchActionsByTitle(supabase, {
            query,
            partnerSlugs: slugs,
            selectedPartnerSlugs: selectedPartners,
            includeArchived,
          });
          if (!isCurrent) return;
          setSearchResults({ actions });
        } catch (err) {
          if (!isCurrent) return;
          console.error("Erro na busca global:", err);
          setSearchResults(null);
          setSearchError(true);
        } finally {
          if (isCurrent) {
            setIsSearching(false);
          }
        }
      }, 300);
      return () => {
        isCurrent = false;
        clearTimeout(delayDebounceFn);
      };
    } else {
      setSearchResults(null);
      setIsSearching(false);
    }
  }, [query, selectedPartners, partners, includeArchived]);
  const filteredPartners =
    query.trim() === ""
      ? partners
      : partners.filter(
          (p) =>
            p.title.toLowerCase().includes(query.toLowerCase()) ||
            p.slug.toLowerCase().includes(query.toLowerCase()),
        );
  const searchedActions = searchResults?.actions || [];
  const openResult = async (action: Action, secondary: boolean) => {
    const opened = await (secondary
      ? setSecondaryAction(action)
      : setPrimaryAction(action));
    if (opened === false) return;
    onOpenChange(false);
    setQuery("");
    navigatingResultsRef.current = false;
  };
  const openDraft = (secondary: boolean) =>
    openResult(
      createActionDraft({
        userId: person.user_id,
        partners: resolveDraftPartners({
          pathname: location.pathname,
          partnerFilters,
        }),
      }),
      secondary,
    );
  const [commandError, setCommandError] = useState(false);
  const [commandPending, setCommandPending] = useState(false);
  const commandRunning = useRef(false);
  const contentMounted = useRef(true);
  useEffect(() => {
    contentMounted.current = true;
    return () => {
      contentMounted.current = false;
    };
  }, []);
  const navigateCommand = async (to: string) => {
    if (!(await onBeforeLeave()) || !contentMounted.current) return false;
    await navigate({ to });
    return true;
  };
  const planningContextSlug =
    location.pathname.match(/^\/app\/partner\/([^/]+)\/?$/)?.[1] ??
    (location.pathname === "/app/planejamento" &&
    typeof location.search.partner === "string"
      ? location.search.partner
      : null);
  const planningPartnerSlug = partners.some(
    (partner) => partner.slug === planningContextSlug,
  )
    ? planningContextSlug
    : undefined;
  const navigateToPlanning = async () => {
    if (!(await onBeforeLeave()) || !contentMounted.current) return false;
    await navigate({
      to: "/app/planejamento",
      search: planningPartnerSlug ? { partner: planningPartnerSlug } : {},
    });
    return true;
  };
  const commands = [
    {
      id: "account",
      label: "Minha conta",
      Icon: UserIcon,
      run: () => navigateCommand("/app/profile"),
    },
    ...(
      [
        { id: "light", label: "Tema claro", Icon: SunIcon },
        { id: "dark", label: "Tema escuro", Icon: MoonIcon },
        { id: "system", label: "Tema do sistema", Icon: LaptopIcon },
      ] as const
    ).map(({ id, label, Icon }) => ({
      id,
      label,
      Icon,
      selected: themePreference === id,
      run: () => {
        onThemeChange(id);
        return true;
      },
    })),
    ...PALLETE.map((palette) => ({
      id: `palette-${palette.id}`,
      label: `Usar paleta ${palette.label}`,
      palette,
      selected: paletteId === palette.id,
      run: () => {
        if (onPaletteChange) {
          onPaletteChange(palette.id);
        }
        return true;
      },
    })),
    {
      id: "home",
      label: "Ir para início",
      Icon: HomeIcon,
      run: () => navigateCommand("/app"),
    },
    {
      id: "today",
      label: "Ir para Hoje",
      Icon: CalendarIcon,
      run: () => navigateCommand("/app/today"),
    },
    ...(person.admin && person.visible
      ? [
          {
            id: "planning",
            label: "Planejamento",
            Icon: CalendarRangeIcon,
            run: navigateToPlanning,
          },
        ]
      : []),
    {
      id: "notifications",
      label: "Notificações",
      Icon: BellIcon,
      run: () => navigateCommand("/app/notifications"),
    },
    {
      id: "leads",
      label: "Leads",
      Icon: UsersIcon,
      run: () => navigateCommand("/app/leads"),
    },
    {
      id: "help",
      label: "Ajuda e documentação",
      Icon: HelpCircleIcon,
      run: () => navigateCommand("/app/help"),
    },
    ...(preferenceError
      ? [
          {
            id: "retry-preferences",
            label: "Tentar salvar preferências",
            Icon: RotateCcwIcon,
            run: () => {
              retryPreferences();
              return true;
            },
          },
        ]
      : []),
    {
      id: "logout",
      label: "Sair",
      Icon: LogOutIcon,
      run: async () => {
        if (!(await onBeforeLeave()) || !contentMounted.current) return false;
        const { error } = await createSupabaseBrowserClient().auth.signOut();
        if (error) throw error;
        return true;
      },
    },
  ];
  const adminCommands = person.admin
    ? [
        {
          id: "create-partner",
          label: "Criar parceiro",
          Icon: BriefcaseIcon,
          to: "/app/admin/partner/new",
        },
        {
          id: "create-client",
          label: "Criar cliente",
          Icon: UserPlusIcon,
          to: "/app/admin/client/new",
        },
        {
          id: "create-user",
          label: "Criar usuário",
          Icon: UserPlusIcon,
          to: "/app/admin/user/new",
        },
        {
          id: "create-celebration",
          label: "Criar data comemorativa",
          Icon: CalendarIcon,
          to: null,
        },
        {
          id: "manage-partners",
          label: "Gerenciar parceiros",
          Icon: SettingsIcon,
          to: "/app/admin/partners",
        },
        {
          id: "manage-clients",
          label: "Gerenciar clientes",
          Icon: SettingsIcon,
          to: "/app/admin/clients",
        },
        {
          id: "manage-users",
          label: "Gerenciar usuários",
          Icon: SettingsIcon,
          to: "/app/admin/users",
        },
        {
          id: "manage-celebrations",
          label: "Gerenciar datas comemorativas",
          Icon: CalendarIcon,
          to: "/app/admin/celebrations",
        },
        {
          id: "manage-themes",
          label: "Cores dos temas",
          Icon: PaletteIcon,
          to: "/app/admin/themes",
        },
        {
          id: "manage-cloudinary",
          label: "Arquivos no Cloudinary",
          Icon: CloudIcon,
          to: "/app/admin/cloudinary",
        },
      ].map(({ to, ...command }) => ({
        ...command,
        run: () => {
          if (to === null) {
            onCreateCelebration();
            return true;
          }
          return navigateCommand(to);
        },
      }))
    : [];
  const runExclusive = async (
    run: () => boolean | Promise<boolean>,
  ): Promise<void> => {
    if (commandRunning.current) return;
    commandRunning.current = true;
    setCommandPending(true);
    setCommandError(false);
    try {
      if ((await run()) && contentMounted.current) onOpenChange(false);
    } catch (error) {
      if (contentMounted.current) {
        console.error("Global search command failed:", error);
        setCommandError(true);
      }
    } finally {
      commandRunning.current = false;
      if (contentMounted.current) setCommandPending(false);
    }
  };
  const runCommand = async (id: string) => {
    const command = [...commands, ...adminCommands].find(
      (entry) => entry.id === id,
    );
    if (command) await runExclusive(command.run);
  };
  return (
    <div
      // Shrinks with the dialog so the result list scrolls above the keyboard.
      className="flex min-h-0 flex-col"
      onPointerDownCapture={(event) => {
        shiftKeyRef.current = event.shiftKey;
      }}
      onKeyDownCapture={(event) => {
        shiftKeyRef.current = event.shiftKey;
        if (
          !(event.target instanceof Node) ||
          !event.currentTarget.contains(event.target)
        )
          return;
        if (
          event.nativeEvent.isComposing ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey
        )
          return;
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          navigatingResultsRef.current = true;
          return;
        }
        const target = event.target;
        if (event.key === " " && target instanceof Element) {
          const focusedItem = target.closest(
            "[data-action-search-result], [data-action-create-command], [data-search-command]",
          );
          const activeId = target.getAttribute("aria-activedescendant");
          const activeItem = activeId
            ? document.getElementById(activeId)
            : null;
          const result =
            focusedItem || (navigatingResultsRef.current ? activeItem : null);
          if (result?.hasAttribute("data-action-create-command")) {
            event.preventDefault();
            event.stopPropagation();
            void openDraft(event.shiftKey);
            return;
          }
          const commandId = result?.getAttribute("data-search-command");
          if (commandId) {
            event.preventDefault();
            event.stopPropagation();
            void runCommand(commandId);
            return;
          }
          const actionId = result?.getAttribute("data-action-search-result");
          const action = actionId
            ? searchedActions.find((entry) => entry.id === actionId)
            : undefined;
          if (action) {
            event.preventDefault();
            event.stopPropagation();
            void openResult(action, event.shiftKey);
          }
        } else if (
          event.key.length === 1 &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.altKey
        ) {
          navigatingResultsRef.current = false;
        }
      }}
    >
      <Command>
        <div className="flex items-center gap-1 pr-2">
          <div className="min-w-0 flex-1">
            <CommandInput
              placeholder="Faça sua busca..."
              value={query}
              onValueChange={(value) => {
                navigatingResultsRef.current = false;
                setQuery(value);
              }}
            />
          </div>
          <div
            role="group"
            aria-label="Filtros da busca"
            className="flex shrink-0 items-center gap-1"
          >
            <UPartnersCombobox
              allowAll
              size="icon-sm"
              variant="ghost"
              selectedPartners={selectedPartners}
              onSelect={(value) => {
                navigatingResultsRef.current = false;
                setSelectedPartners(value);
              }}
            />
            <Toggle
              aria-label="Incluir arquivadas"
              size="sm"
              pressed={includeArchived}
              onPressedChange={(value) => {
                navigatingResultsRef.current = false;
                setIncludeArchived(value);
              }}
            >
              <ArchiveIcon className="size-4" />
            </Toggle>
          </div>
        </div>
        {commandError && (
          <div className="px-4 py-3 text-sm text-error" role="alert">
            Não foi possível executar o comando. Tente novamente.
          </div>
        )}
        {searchError && (
          <div className="px-4 py-3 text-sm text-error" role="alert">
            Não foi possível buscar ações. Tente novamente.
          </div>
        )}
        <CommandList>
          <CommandEmpty>
            {isSearching
              ? "Buscando..."
              : searchError
                ? "Altere a busca para tentar novamente."
                : "Nenhum item foi encontrado."}
          </CommandEmpty>
          {/* Parceiros */}
          {filteredPartners.length > 0 && (
            <CommandGroup aria-label="Parceiros" heading="Parceiros">
              {filteredPartners.map((partner) => (
                <CommandItem
                  key={partner.slug}
                  // A partner page is a page change, so open actions close through their guards first.
                  onSelect={() =>
                    void runExclusive(() =>
                      navigateCommand(`/app/partner/${partner.slug}`),
                    )
                  }
                  value={`${partner.title} ${partner.slug}`}
                >
                  <UAvatar
                    fallback={partner.short}
                    image={partner.image}
                    size="sm"
                  />
                  <span>{partner.title}</span>
                  <span className="ml-auto text-xs tracking-wide opacity-40">
                    @{partner.slug}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {/* Ações */}
          {searchedActions.length > 0 && (
            <CommandGroup aria-label="Ações" heading="Ações">
              {searchedActions.map((action) => {
                const phase = PHASES[action.phase as PHASE];
                const partner =
                  partners.find(
                    (p) =>
                      Array.isArray(action.partners) &&
                      action.partners.includes(p.slug),
                  ) ||
                  partners.find((p) => p.slug === action.partners?.[0]) ||
                  null;
                return (
                  <CommandItem
                    key={action.id}
                    className="w-full justify-between"
                    data-action-search-result={action.id}
                    onSelect={() => {
                      void openResult(action, shiftKeyRef.current);
                    }}
                    value={`${action.title} ${query}`}
                  >
                    <UAvatar
                      backgroundColor={partner?.colors?.[0]}
                      color={partner?.colors?.[1]}
                      fallback={
                        partner?.short ??
                        action.partners?.[0]?.substring(0, 2).toUpperCase() ??
                        "??"
                      }
                      image={partner?.image}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1 truncate">
                      {action.title}
                    </div>
                    {action.archived && (
                      <ArchiveIcon className="size-3 opacity-60" />
                    )}
                    <div className="text-xs opacity-40">
                      {getFormattedDateTime(
                        action.date,
                        DATE_TIME_DISPLAY.DateOnly,
                      )}
                    </div>
                    <div className="shrink-0">
                      <UPhaseIcon phase={phase} />
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          )}
          <CommandGroup aria-label="Comandos" heading="Comandos">
            <CommandItem
              value="Criar ação"
              data-action-create-command=""
              disabled={commandPending}
              onSelect={() => {
                void openDraft(shiftKeyRef.current);
              }}
            >
              <PlusIcon className="size-4" />
              <span>Criar ação</span>
            </CommandItem>
            {commands.map((command) => (
              <CommandItem
                key={command.id}
                id={command.id}
                value={command.label}
                data-search-command={command.id}
                disabled={commandPending}
                data-checked={
                  "selected" in command && command.selected ? "true" : undefined
                }
                onSelect={() => {
                  void runCommand(command.id);
                }}
              >
                {"palette" in command ? (
                  <UThemeSwatch
                    mode={theme === Theme.DARK ? "dark" : "light"}
                    palette={command.palette}
                    size="sm"
                  />
                ) : (
                  <command.Icon className="size-4" />
                )}
                <span>{command.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          {adminCommands.length > 0 && (
            <CommandGroup aria-label="Administração" heading="Administração">
              {adminCommands.map((command) => (
                <CommandItem
                  key={command.id}
                  id={command.id}
                  value={command.label}
                  data-search-command={command.id}
                  disabled={commandPending}
                  onSelect={() => {
                    void runCommand(command.id);
                  }}
                >
                  <command.Icon className="size-4" />
                  <span>{command.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </div>
  );
}
