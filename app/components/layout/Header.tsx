import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from "@tanstack/react-router";
import { cn } from "~/lib/utils";
import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  isValid,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import {
  BellIcon,
  BriefcaseIcon,
  Building2Icon,
  CalendarIcon,
  CalendarRangeIcon,
  CheckCircle2Icon,
  CloudIcon,
  HelpCircleIcon,
  LaptopIcon,
  LogOutIcon,
  MoonIcon,
  PaletteIcon,
  PlusIcon,
  SunIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import {
  type MouseEvent,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { useAppContext } from "~/contexts/AppContext";
import { useAppearance } from "~/contexts/AppearanceContext";
import {
  Theme,
  type ThemePreference,
  useAppThemeContext,
} from "~/hooks/useAppTheme";
import { useNotifications } from "~/hooks/useNotifications";
import { usePreferencePersistence } from "~/hooks/usePreferencePersistence";
import { UThemeSwatch } from "~/components/uzzina/UThemeSwatch";
import { SIZE } from "~/lib/CONSTANTS";
import { PALLETE } from "~/lib/palettes";
import { getQuerySessionGeneration } from "~/lib/query-client";
import { QUERY_KEYS } from "~/lib/query-keys";
import { createSupabaseBrowserClient } from "~/lib/supabase.client";
import {
  fetchAllLateActions,
  fetchHomeActions,
  fetchPartnerActions,
} from "~/lib/supabase.queries";
import { getActionById } from "~/models/actions";
import type { Notification } from "~/types";
import { parseU } from "~/utils/date";
import { filterOperationalActions } from "~/utils/partner-visibility";
import { notificationExcerptText } from "~/utils/sanitize";
import { DashboardMetrics } from "../features/home/DashboardMetrics";
import { UZZINALogo } from "../logo";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { UAvatar } from "../uzzina/UAvatar";
const DEFAULT_PARTNER_FILTERS: string[] = [];
type LeaveTarget = { kind: "page"; to: string } | { kind: "signOut" };
const samePath = (a: string, b: string) =>
  (a.replace(/\/+$/, "") || "/") === (b.replace(/\/+$/, "") || "/");
export function Header({
  person,
  setPrimaryAction,
  onBeforeLeave,
  partnerFilters = DEFAULT_PARTNER_FILTERS,
  scrollContainerRef,
}: {
  person: Person;
  setPrimaryAction: (action: Action | null) => Promise<boolean>;
  /** Requests closing every open action through its guard; false keeps the page. */
  onBeforeLeave: () => Promise<boolean>;
  partnerFilters?: string[];
  scrollContainerRef?: RefObject<HTMLDivElement | null>;
}) {
  const [scrollbarWidth, setScrollbarWidth] = useState(0);
  useEffect(() => {
    const scroller = scrollContainerRef?.current;
    if (!scroller) return;
    const measure = () =>
      setScrollbarWidth(
        Math.max(0, scroller.offsetWidth - scroller.clientWidth),
      );
    measure();
    const observer =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(measure);
    observer?.observe(scroller);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [scrollContainerRef]);
  const { notifications, unreadCount, markAsRead, markAllAsRead } =
    useNotifications();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  // Each notification click or page change supersedes earlier pending requests.
  const intentRef = useRef(0);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      intentRef.current++;
    };
  }, []);
  const pathname = location.pathname;
  const lastPathnameRef = useRef(pathname);
  useEffect(() => {
    // A page change (including Back/Forward) makes pending notification loads obsolete.
    if (lastPathnameRef.current === pathname) return;
    lastPathnameRef.current = pathname;
    intentRef.current++;
  }, [pathname]);
  // One leave runs at a time; later requests only retarget it (sign-out outranks a page).
  const pendingLeaveRef = useRef<LeaveTarget | null>(null);
  const requestLeave = useCallback(
    async (target: LeaveTarget) => {
      setNotificationsOpen(false);
      const pending = pendingLeaveRef.current;
      if (pending) {
        if (pending.kind !== "signOut") pendingLeaveRef.current = target;
        return;
      }
      // Asking for the page already shown is a no-op that keeps open actions.
      if (target.kind === "page" && samePath(target.to, pathname)) return;
      pendingLeaveRef.current = target;
      const intent = ++intentRef.current;
      try {
        const allowed = await onBeforeLeave();
        const latest = pendingLeaveRef.current;
        if (
          !allowed ||
          !latest ||
          !mountedRef.current ||
          intent !== intentRef.current
        )
          return;
        if (latest.kind === "page") {
          const [pathname, queryString] = latest.to.split("?", 2);
          if (pathname === "/app/profile" && queryString) {
            const tab = new URLSearchParams(queryString).get("tab");
            if (tab === "appearance") {
              await navigate({ to: "/app/profile", search: { tab } });
              window.dispatchEvent(new Event("uzzina-profile-tab"));
            }
          } else if (pathname === "/app/planejamento" && queryString) {
            const partner = new URLSearchParams(queryString).get("partner");
            await navigate({
              to: "/app/planejamento",
              search: partner ? { partner } : {},
            });
          } else {
            await navigate({ to: latest.to });
          }
          return;
        }
        try {
          const { error } = await createSupabaseBrowserClient().auth.signOut();
          if (error) throw error;
        } catch {
          if (mountedRef.current)
            toast.error("Não foi possível sair. Tente novamente.");
        }
      } finally {
        pendingLeaveRef.current = null;
      }
    },
    [navigate, onBeforeLeave, pathname],
  );
  const leaveTo = useCallback(
    (to: string) => requestLeave({ kind: "page", to }),
    [requestLeave],
  );
  const signOut = useCallback(
    () => requestLeave({ kind: "signOut" }),
    [requestLeave],
  );
  // Plain clicks go through the action guards; modified clicks keep browser link behavior.
  const guardLinkClick =
    (to: string) => (event: MouseEvent<HTMLAnchorElement>) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      event.preventDefault();
      void leaveTo(to);
    };
  const params = useParams({
    strict: false,
  });
  const search = location.search as Record<string, unknown>;
  const cleanPath = location.pathname.replace(/\/$/, "");
  const isHome = cleanPath === "/app";
  const isPartner = cleanPath.startsWith("/app/partner");
  const showMetrics = isHome || isPartner;

  // Get partners list from AppContext
  const { partners } = useAppContext();
  const partnerSlugs = partners.map((p) => p.slug).sort();
  const planningContextSlug =
    location.pathname.match(/^\/app\/partner\/([^/]+)\/?$/)?.[1] ??
    (location.pathname === "/app/planejamento" &&
    typeof location.search.partner === "string"
      ? location.search.partner
      : undefined);
  const planningPartnerSlug = partners.some(
    (partner) => partner.slug === planningContextSlug,
  )
    ? planningContextSlug
    : undefined;
  const planningTo = planningPartnerSlug
    ? `/app/planejamento?partner=${encodeURIComponent(planningPartnerSlug)}`
    : "/app/planejamento";

  // 1. Queries for Home page actions
  const now = new Date();
  const homeStartISO = startOfWeek(startOfMonth(now)).toISOString();
  const homeEndISO = endOfDay(endOfWeek(endOfMonth(now))).toISOString();
  const todayEndISO = endOfDay(now).toISOString();
  const { data: homeActions = [] as Action[] } = useQuery({
    queryKey: QUERY_KEYS.actions.list(
      "home",
      person.user_id,
      person.admin,
      partnerSlugs,
      homeStartISO,
      homeEndISO,
    ),
    queryFn: () =>
      fetchHomeActions(
        person.user_id,
        homeStartISO,
        homeEndISO,
        todayEndISO,
        partners.map((p) => p.slug),
      ),
    enabled: isHome,
  });
  const { data: homeLateActions = [] as Action[] } = useQuery({
    queryKey: QUERY_KEYS.actions.list(
      "late",
      person.user_id,
      person.admin,
      partnerSlugs,
    ),
    queryFn: () =>
      fetchAllLateActions(
        person.user_id,
        person.admin,
        partners.map((p) => p.slug),
      ),
    enabled: isHome,
  });

  // 2. Queries for Partner page actions
  const slug = (params as Record<string, string | undefined>).slug;
  let partnerDate = typeof search?.date === "string" ? search.date : undefined;
  if (!partnerDate) {
    partnerDate = format(new Date().setDate(15), "yyyy-MM-dd");
  } else {
    partnerDate = isValid(new Date(partnerDate))
      ? format(parseU(partnerDate).setDate(15), "yyyy-MM-dd")
      : format(new Date().setDate(15), "yyyy-MM-dd");
  }
  const pStart = startOfDay(startOfWeek(startOfMonth(parseU(partnerDate))));
  const pEnd = endOfDay(endOfWeek(endOfMonth(parseU(partnerDate))));
  const pStartStr = format(pStart, "yyyy-MM-dd HH:mm:ss");
  const pEndStr = format(pEnd, "yyyy-MM-dd HH:mm:ss");
  const { data: partnerActions = [] as Action[] } = useQuery({
    queryKey: QUERY_KEYS.actions.list(
      "partner",
      person.user_id,
      person.admin,
      slug ? [slug] : [],
      pStartStr,
      pEndStr,
    ),
    queryFn: () =>
      fetchPartnerActions(
        slug || "",
        person.user_id,
        person.admin,
        pStartStr,
        pEndStr,
      ),
    enabled: isPartner && !!slug,
  });
  const { data: partnerAllLateActions = [] as Action[] } = useQuery({
    queryKey: QUERY_KEYS.actions.list(
      "late",
      person.user_id,
      person.admin,
      partnerSlugs,
    ),
    queryFn: () =>
      fetchAllLateActions(
        person.user_id,
        person.admin,
        partners.map((p) => p.slug),
      ),
    enabled: isPartner && !!slug,
  });
  const partnerLateActions = useMemo(() => {
    if (!slug) return [];
    return partnerAllLateActions.filter((action) =>
      action.partners?.includes(slug),
    );
  }, [partnerAllLateActions, slug]);
  const referenceDate = isPartner && partnerDate ? parseU(partnerDate) : now;
  const filteredActions = useMemo(() => {
    const active = isHome ? homeActions : isPartner ? partnerActions : [];
    const operational = filterOperationalActions(active, partners);
    if (partnerFilters.length === 0) return operational;
    return operational.filter((action: Action) =>
      action.partners?.some((p: string) => partnerFilters.includes(p)),
    );
  }, [
    isHome,
    homeActions,
    isPartner,
    partnerActions,
    partnerFilters,
    partners,
  ]);
  const filteredLateActions = useMemo(() => {
    const active = isHome
      ? homeLateActions
      : isPartner
        ? partnerLateActions
        : [];
    const operational = filterOperationalActions(active, partners);
    if (partnerFilters.length === 0) return operational;
    return operational.filter((action: Action) =>
      action.partners?.some((p: string) => partnerFilters.includes(p)),
    );
  }, [
    isHome,
    homeLateActions,
    isPartner,
    partnerLateActions,
    partnerFilters,
    partners,
  ]);
  const handleNotificationClick = async (notif: Notification) => {
    const intent = ++intentRef.current;
    const generation = getQuerySessionGeneration(queryClient);
    const isCurrent = () =>
      mountedRef.current &&
      intent === intentRef.current &&
      generation === getQuerySessionGeneration(queryClient);
    // The popover must not cover the action while its detail loads.
    setNotificationsOpen(false);
    const supabase = createSupabaseBrowserClient();
    if (!notif.read_at) {
      markAsRead([notif.id]);
    }
    try {
      const actionData = await getActionById(supabase, notif.action_id);
      if (!isCurrent()) return;
      if (actionData) {
        await setPrimaryAction(actionData);
      }
    } catch (err) {
      if (!isCurrent()) return;
      console.error("Erro ao carregar ação mencionada:", err);
      toast.error("Não foi possível carregar o detalhe da ação.");
    }
  };
  return (
    <div
      className="border_after mx-2 flex items-center justify-between border-x border-transparent lg:mx-8"
      style={{ paddingRight: scrollbarWidth }}
    >
      <div className="flex items-center gap-2 py-4">
        {/* Logo */}
        <Link
          aria-label="Ir para o início da UZZINA"
          onClick={guardLinkClick("/app")}
          to="/app"
        >
          <UZZINALogo className="hidden h-8 sm:block" />
          <UZZINALogo className="h-8 sm:hidden" model="logo" />
        </Link>
      </div>

      {/* Central space for future stats */}
      <div className="flex-1 px-4 lg:px-8">
        {showMetrics && (
          <DashboardMetrics
            actions={filteredActions}
            lateActions={filteredLateActions}
            referenceDate={referenceDate}
            showToday={isHome}
          />
        )}
      </div>

      <div className="flex items-center gap-2">
        <Popover open={notificationsOpen} onOpenChange={setNotificationsOpen}>
          <PopoverTrigger
            render={
              <Button
                aria-label={
                  unreadCount > 0
                    ? `Notificações (${unreadCount} não lidas)`
                    : "Notificações"
                }
                className="relative"
                size="icon-sm"
                variant="ghost"
              />
            }
          >
            <BellIcon className="size-5" />
            {unreadCount > 0 ? (
              <Badge className="absolute -top-1 -right-1 h-4 min-w-4 rounded-full px-1 text-[10px]">
                {unreadCount}
              </Badge>
            ) : null}
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="w-80 overflow-hidden p-0 sm:w-96"
            side="bottom"
          >
            <div className="flex items-center justify-between border-b bg-card px-4 py-3">
              <h5 className="text-sm font-semibold">Notificações</h5>
              {unreadCount > 0 && (
                <Button
                  className="h-auto p-0 font-normal"
                  onClick={() => markAllAsRead()}
                  size="xs"
                  variant="link"
                >
                  Marcar todas como lidas
                </Button>
              )}
            </div>
            <div className="max-h-75 divide-y divide-border overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-sm text-secondary-foreground">
                  Nenhuma notificação nova.
                </div>
              ) : (
                notifications.map((notif) => {
                  const createdAtDate = new Date(notif.created_at);
                  const formattedDate = isValid(createdAtDate)
                    ? format(createdAtDate, "HH'h'mm 'de' dd/MM/yyyy")
                    : "";
                  return (
                    <button
                      key={notif.id}
                      type="button"
                      className={cn(
                        "flex w-full cursor-pointer flex-col items-start gap-1 px-4 py-2 text-left font-normal transition hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                        !notif.read_at && "bg-card hover:bg-secondary-hover",
                      )}
                      onClick={() => void handleNotificationClick(notif)}
                    >
                      <div className="flex w-full items-start justify-between gap-1">
                        <span className="text-sm tracking-tight">
                          <span className="font-bold">{notif.author_name}</span>{" "}
                          mencionou você na ação{" "}
                          <span className="font-bold">
                            {notif.action_title}
                          </span>{" "}
                          {formattedDate ? `às ${formattedDate}` : ""}
                        </span>
                        {!notif.read_at && (
                          <span className="mt-1 size-2 shrink-0 rounded-full bg-primary" />
                        )}
                      </div>

                      <p className="mt-1 line-clamp-2 border-l pl-2 text-sm text-secondary-foreground">
                        {notificationExcerptText(notif.comment_excerpt)}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
            <div className="border-t bg-card p-2 text-center">
              <Link
                className="block w-full py-1 text-sm hover:underline"
                onClick={guardLinkClick("/app/notifications")}
                to="/app/notifications"
              >
                Ver todas as notificações →
              </Link>
            </div>
          </PopoverContent>
        </Popover>

        <HeaderMenu
          onNavigate={(to) => void leaveTo(to)}
          onSignOut={() => void signOut()}
          planningTo={planningTo}
          person={person}
        />
      </div>
    </div>
  );
}
const THEME_OPTIONS: {
  id: ThemePreference;
  label: string;
  Icon: typeof SunIcon;
}[] = [
  { id: Theme.LIGHT, label: "Claro", Icon: SunIcon },
  { id: Theme.DARK, label: "Escuro", Icon: MoonIcon },
  { id: "system", label: "do sistema", Icon: LaptopIcon },
];

export const HeaderMenu = ({
  person,
  onNavigate,
  onSignOut,
  planningTo = "/app/planejamento",
}: {
  person: Person;
  /** Client-side page change after the open actions agree to close. */
  onNavigate: (to: string) => void;
  onSignOut: () => void;
  planningTo?: string;
}) => {
  const {
    theme,
    themePreference,
    setTheme,
    setPrimaryColorId,
    primaryColorId,
  } = useAppThemeContext();
  const { updateAppearance } = useAppearance();
  const { queuePreference, retry, hasError } = usePreferencePersistence(person);
  const changeTheme = (newTheme: ThemePreference) => {
    setTheme(newTheme);
    updateAppearance({ mode: newTheme });
    queuePreference({ theme: newTheme });
  };
  const changeColor = (id: string) => {
    setPrimaryColorId(id);
    queuePreference({ themeColor: id });
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label="Menu do perfil do usuário"
            className="relative cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        }
      >
        <UAvatar fallback={person.short} image={person.image} size={SIZE.md} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 p-0" side="bottom">
        <DropdownMenuGroup className="p-1">
          {hasError && (
            <DropdownMenuItem onClick={retry}>
              Tentar salvar preferências
            </DropdownMenuItem>
          )}
          {THEME_OPTIONS.map(({ id, label, Icon }) => (
            <DropdownMenuItem key={id} onClick={() => changeTheme(id)}>
              <Icon className="size-4" />
              <span>{`Tema ${label.toLowerCase()}`}</span>
              {themePreference === id ? (
                <CheckCircle2Icon className="ml-auto size-4" />
              ) : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup
          aria-label="Paleta de cores"
          className="grid grid-cols-5 gap-1 px-2 py-1"
        >
          {PALLETE.map((paletteConfig) => {
            const isSelected = primaryColorId === paletteConfig.id;
            return (
              <DropdownMenuItem
                key={paletteConfig.id}
                aria-label={
                  isSelected
                    ? `${paletteConfig.label}, selecionada`
                    : paletteConfig.label
                }
                className="mx-auto h-7 w-auto min-w-0 justify-center rounded-2xl px-1.5 py-1 transition-opacity squircle"
                closeOnClick={false}
                label={paletteConfig.label}
                onClick={() => changeColor(paletteConfig.id)}
              >
                <UThemeSwatch
                  mode={theme === Theme.DARK ? "dark" : "light"}
                  palette={paletteConfig}
                  selected={isSelected}
                  size="sm"
                />
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup className="p-1">
          <DropdownMenuItem onClick={() => onNavigate("/app/leads")}>
            <UsersIcon className="size-4" />
            Leads
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onNavigate("/app/instagram")}>
            <CalendarRangeIcon className="size-4" />
            Publicações do Instagram
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => onNavigate("/app/profile")}>
            <UserIcon className="size-4" />
            Minha Conta
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => onNavigate("/app/help")}>
            <HelpCircleIcon className="size-4" />
            Ajuda & Documentação
          </DropdownMenuItem>

          <DropdownMenuItem onClick={onSignOut} variant="destructive">
            <LogOutIcon className="size-4" />
            Sair
          </DropdownMenuItem>
        </DropdownMenuGroup>

        {person.admin && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup className="relative -mt-2 bg-card p-1">
              <DropdownMenuLabel>Admin</DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() => onNavigate("/app/admin/partners")}
              >
                <BriefcaseIcon className="size-4" />
                Parceiros
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onNavigate("/app/admin/partner/new")}
              >
                <PlusIcon className="size-4" />
                Novo Parceiro
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onNavigate("/app/admin/users")}>
                <UsersIcon className="size-4" />
                Usuários
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onNavigate("/app/admin/user/new")}
              >
                <PlusIcon className="size-4" />
                Novo Usuário
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onNavigate("/app/admin/clients")}
              >
                <Building2Icon className="size-4" />
                Clientes
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onNavigate("/app/admin/client/new")}
              >
                <PlusIcon className="size-4" />
                Novo Cliente
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onNavigate("/app/admin/celebrations")}
              >
                <CalendarIcon className="size-4" />
                Datas Comemorativas
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onNavigate(planningTo)}>
                <CalendarRangeIcon className="size-4" />
                Planejamento
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onNavigate("/app/admin/themes")}>
                <PaletteIcon className="size-4" />
                Cores dos temas
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onNavigate("/app/admin/cloudinary")}
              >
                <CloudIcon className="size-4" />
                Cloudinary
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
