import { AppBarSpacer } from "~/components/layout/AppBarSpacer";
import { useIsDesktop } from "~/hooks/useIsDesktop";
import { useSelectionContext } from "~/hooks/useMultiSelection";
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
import { parseU } from "~/utils/date";
import {
  CalendarRangeIcon,
  Grid3X3Icon,
  SearchIcon,
  SettingsIcon,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, createFileRoute } from "@tanstack/react-router";
import { PartnerCalendarBoard } from "~/components/features/PartnerCalendarBoard";
import { ActionContainer } from "~/components/features/ActionContainer";
import { InstagramFeedSection } from "~/components/features/InstagramFeedSection";
import {
  UViewOptions,
  useUViewOptions,
} from "~/components/uzzina/UViewOptions";
import { UCalendarToolbar } from "~/components/uzzina/UCalendarToolbar";
import { Badge } from "~/components/ui/badge";
import { Button, buttonVariants } from "~/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "~/components/ui/input-group";
import {
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverHeader,
  PopoverTrigger,
} from "~/components/ui/popover";
import { Toggle } from "~/components/ui/toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { UAvatar } from "~/components/uzzina/UAvatar";
import { PHASES, SIZE } from "~/lib/CONSTANTS";
import { filterActions, getInstagramFeedActions } from "~/utils";
import { getUserPreferences } from "~/lib/preferences";
import { cn } from "~/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "~/lib/query-keys";
import {
  fetchAllLateActions,
  fetchPartnerActions,
} from "~/lib/supabase.queries";
import { z } from "zod";
const partnerSearchSchema = z.object({
  date: z.string().optional(),
  skip_actions: z.string().optional(),
});
export const Route = createFileRoute("/app/partner/$slug")({
  validateSearch: partnerSearchSchema,
  component: PartnerPage,
});
import { useAppContext, useLeaveOpenActions } from "~/contexts/AppContext";
import type { Partner } from "~/types";
function PartnerPage() {
  const { slug } = Route.useParams();
  const showsSideBySide = useIsDesktop(768);
  const { person, partners } = useAppContext();
  const partnerSlugs = partners.map((p) => p.slug).sort();
  const partner = partners.find((p: Partner) => p.slug === slug);
  const partnerSlug = partner?.slug || "";
  const searchParams = Route.useSearch();
  let dateParam = searchParams.date;
  const skipActions = searchParams.skip_actions === "true";
  if (!dateParam) {
    dateParam = format(new Date().setDate(15), "yyyy-MM-dd");
  } else {
    dateParam = isValid(new Date(dateParam))
      ? format(parseU(dateParam).setDate(15), "yyyy-MM-dd")
      : format(new Date().setDate(15), "yyyy-MM-dd");
  }
  const start = startOfDay(startOfWeek(startOfMonth(parseU(dateParam))));
  const end = endOfDay(endOfWeek(endOfMonth(parseU(dateParam))));
  const startDateFormatted = format(start, "yyyy-MM-dd HH:mm:ss");
  const endDateFormatted = format(end, "yyyy-MM-dd HH:mm:ss");
  const { data: currentActions = [] } = useQuery({
    queryKey: QUERY_KEYS.actions.list(
      "partner",
      person.user_id,
      person.admin,
      partnerSlug ? [partnerSlug] : [],
      startDateFormatted,
      endDateFormatted,
    ),
    queryFn: () =>
      fetchPartnerActions(
        partnerSlug,
        person.user_id,
        person.admin,
        startDateFormatted,
        endDateFormatted,
      ),
    enabled: !skipActions && !!partnerSlug,
  });

  // LateActions do parceiro — client-side via React Query (reutilizando cache global do Header)
  const { data: currentLateActions = [] } = useQuery({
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
        partners.map((p: Partner) => p.slug),
      ),
    select: (allLateActions) =>
      allLateActions.filter((action) => action.partners?.includes(partnerSlug)),
    enabled: !skipActions && !!partnerSlug,
  });
  const leaveOpenActions = useLeaveOpenActions();
  const { setPrimaryAction } = useAppContext();
  const currentDay = parseU(dateParam);
  const [query, setQuery] = useState("");
  const preferences = getUserPreferences(person);
  const [viewOptions, setViewOptions] = useUViewOptions({
    sprint: true,
    variant: preferences.defaultViewVariant,
    showOptions: {
      variant: true,
      limitHeight: true,
      responsibles: true,
      priority: true,
      category: true,
      partner: true,
      order: true,
      ascending: true,
      filter_category: true,
      filter_phase: true,
      filter_responsible: true,
    },
  });
  const filteredActions = filterActions(currentActions, viewOptions, query);
  const feedActions = getInstagramFeedActions(filteredActions).filter(
    (action) => action.phase !== PHASES.idea.slug,
  );
  const lateCount = currentLateActions.length;
  const navigate = useNavigate({
    from: "/app/partner/$slug",
  });
  const [view, setView] = useState<"calendar" | "feed">(
    preferences.showInstagramSidebar ? "feed" : "calendar",
  );
  useSelectionContext(JSON.stringify([viewOptions, query, view]));
  if (!partner) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-card text-muted-foreground">
        Parceiro não encontrado ou acesso não autorizado.
      </div>
    );
  }
  return (
    <div className="page-height flex min-h-0 flex-col overflow-hidden">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between border-b lg:flex-nowrap lg:gap-4 lg:p-2">
        {/* Mobile Top */}
        <div className="order-1 flex w-full shrink-0 items-center justify-between gap-4 overflow-hidden border-b p-2 lg:contents">
          <div className="flex shrink-0 items-center justify-between gap-2 overflow-hidden">
            <UAvatar
              backgroundColor={partner.colors[0]}
              color={partner.colors[1]}
              fallback={partner.short}
              image={partner.image}
              size={SIZE.md}
            />
            {lateCount > 0 && (
              <Popover>
                <PopoverTrigger
                  render={
                    <Button
                      className="isolate -mt-4 -ml-4 h-auto cursor-pointer p-0 outline-none select-none hover:bg-transparent"
                      variant="ghost"
                    />
                  }
                >
                  <Badge>{lateCount}</Badge>
                </PopoverTrigger>
                <PopoverContent align="start" side="bottom" size="xl">
                  <PopoverHeader>Ações Atrasadas ({lateCount})</PopoverHeader>
                  <PopoverBody className="max-h-100 overflow-y-auto">
                    <ActionContainer
                      actions={currentLateActions}
                      onClick={(action) => setPrimaryAction?.(action)}
                      variant="line"
                    />
                  </PopoverBody>
                </PopoverContent>
              </Popover>
            )}
            <div className="hidden truncate p-0 py-2 text-lg font-medium sm:block">
              {partner.title}
            </div>
            {person.admin && person.visible && (
              <Button
                aria-label={`Planejar conteúdo para ${partner.title}`}
                className="shrink-0"
                onClick={async () => {
                  if (!(await leaveOpenActions())) return;
                  await navigate({
                    to: "/app/planejamento",
                    search: { partner: partner.slug },
                  });
                }}
                size="icon-sm"
                variant="ghost"
              >
                <CalendarRangeIcon />
              </Button>
            )}
            <Link
              params={{
                slug: partner.slug,
              }}
              to="/app/admin/partner/$slug"
              className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
            >
              {person.admin && <SettingsIcon className="size-5" />}
            </Link>
          </div>

          <UCalendarToolbar
            currentDay={currentDay}
            days={30}
            setCurrentDay={(day: Date) => {
              navigate({
                search: (old) => ({
                  ...old,
                  date: format(day, "yyyy-MM-dd"),
                }),
              });
            }}
            showDate
          />

          <InputGroup className="w-auto">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar ação..."
              value={query}
            />
          </InputGroup>
        </div>
        {/* Mobile Bottom */}
        <div className="order-3 w-full overflow-hidden p-2 lg:contents">
          {/* Organização */}
          <UViewOptions
            className="lg:contents"
            endComponents={
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Toggle
                        aria-label="Alternar Visão Feed"
                        onPressedChange={(pressed) => {
                          setView(pressed ? "feed" : "calendar");
                        }}
                        pressed={view === "feed"}
                        size="sm"
                      />
                    }
                  >
                    <Grid3X3Icon />
                  </TooltipTrigger>
                  <TooltipContent>Feed do Instagram</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            }
            setViewOptions={setViewOptions}
            viewOptions={viewOptions}
          />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div
          className={cn(
            "flex min-h-0 w-full min-w-0 flex-col overflow-y-auto",
            view === "calendar" ? "" : "hidden md:flex",
          )}
        >
          {(view === "calendar" || showsSideBySide) && (
            <PartnerCalendarBoard
              actions={filteredActions}
              currentDay={currentDay}
              viewOptions={viewOptions}
            />
          )}
        </div>
        <div
          className={cn(
            "min-h-0 overflow-y-auto border-l",
            view === "feed"
              ? "flex min-w-full flex-col md:w-135 md:min-w-auto md:shrink-0"
              : "hidden",
          )}
        >
          <InstagramFeedSection
            actions={feedActions}
            currentPartner={partner}
            onActionClick={(action) => {
              setPrimaryAction?.(action);
            }}
          />
          <AppBarSpacer />
        </div>
      </div>
    </div>
  );
}
