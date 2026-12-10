import type { TodayViewMode } from "~/lib/preferences";
import { format, isSameDay, isToday } from "date-fns";
import { ptBR } from "date-fns/locale/pt-BR";
import {
  BlocksIcon,
  FlagIcon,
  GanttChartIcon,
  Grid3x3Icon,
  HeartHandshakeIcon,
  KanbanIcon,
} from "lucide-react";
import { useMemo } from "react";
import { ActionContainer } from "~/components/features/ActionContainer";
import { CategoriesBoard } from "~/components/layout/CategoriesBoard";
import KanbanPhasesBoard from "~/components/layout/KanbanPhasesBoard";
import { PartnersBoard } from "~/components/layout/PartnersBoard";
import { PriorityBoard } from "~/components/layout/PriorityBoard";
import { TimelineBoard } from "~/components/layout/TimelineBoard";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { VARIANT } from "~/lib/CONSTANTS";
import type { Action } from "~/types";
import { isInstagramFeed } from "~/utils";
import { parseU } from "~/utils/date";

// Building blocks shared by the Home "Hoje" block and the dedicated Today page.
export type { TodayViewMode } from "~/lib/preferences";

export const TODAY_VIEW_LABELS: Record<TodayViewMode, string> = {
  kanban: "Status das ações",
  categories: "Categorias",
  feed: "Feed do Instagram",
  partners: "Parceiros",
  priority: "Prioridade",
  timeline: "Linha do tempo",
};

export function useTodayActions(
  actions: Action[],
  view: TodayViewMode,
  currentDay: Date,
) {
  return useMemo(
    () =>
      actions.filter(
        (action) =>
          isSameDay(parseU(action.date), currentDay) &&
          (view !== "feed" || isInstagramFeed(action.category)),
      ),
    [actions, view, currentDay],
  );
}

export function useTodayTitle(currentDay: Date) {
  return useMemo(() => {
    if (isToday(currentDay)) return "Hoje";
    const formatted = format(currentDay, "eeee, dd 'de' MMMM", {
      locale: ptBR,
    });
    return formatted[0].toUpperCase() + formatted.slice(1);
  }, [currentDay]);
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Dedicated page heading: always names the selected date, adding the year only
// when it differs from the current one. Home keeps using useTodayTitle.
export function getTodayPageHeading(currentDay: Date, now: Date = new Date()) {
  const showYear = currentDay.getFullYear() !== now.getFullYear();
  const locale = { locale: ptBR };
  const wideDate = format(
    currentDay,
    showYear ? "d 'de' MMMM 'de' yyyy" : "d 'de' MMMM",
    locale,
  );
  if (isSameDay(currentDay, now)) {
    return `Hoje, ${format(currentDay, "eeee", locale)}, ${wideDate}`;
  }
  return `${capitalize(format(currentDay, "eeee", locale))}, ${wideDate}`;
}

export function useTodayPageHeading(currentDay: Date) {
  return useMemo(() => getTodayPageHeading(currentDay), [currentDay]);
}

export function TodayViewToggle({
  view,
  onViewChange,
}: {
  view: TodayViewMode;
  onViewChange: (view: TodayViewMode) => void;
}) {
  return (
    <TooltipProvider>
      <ToggleGroup
        aria-label="Opções de Visualização da Home"
        className="max-w-full flex-wrap"
        value={[view]}
        onValueChange={(values) => {
          const selected = values[0] as TodayViewMode | undefined;
          if (selected) onViewChange(selected);
        }}
        size="default"
      >
        <Tooltip>
          <TooltipTrigger
            render={
              <ToggleGroupItem aria-label="Visão por Kanban" value="kanban" />
            }
          >
            <KanbanIcon />
          </TooltipTrigger>
          <TooltipContent>{TODAY_VIEW_LABELS.kanban}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <ToggleGroupItem
                aria-label="Visão por Categorias"
                value="categories"
              />
            }
          >
            <Grid3x3Icon />
          </TooltipTrigger>
          <TooltipContent>{TODAY_VIEW_LABELS.categories}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <ToggleGroupItem aria-label="Visão por Feed" value="feed" />
            }
          >
            <BlocksIcon />
          </TooltipTrigger>
          <TooltipContent>{TODAY_VIEW_LABELS.feed}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <ToggleGroupItem
                aria-label="Visão por Parceiros"
                value="partners"
              />
            }
          >
            <HeartHandshakeIcon />
          </TooltipTrigger>
          <TooltipContent>{TODAY_VIEW_LABELS.partners}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <ToggleGroupItem
                aria-label="Visão por Prioridade"
                value="priority"
              />
            }
          >
            <FlagIcon />
          </TooltipTrigger>
          <TooltipContent>{TODAY_VIEW_LABELS.priority}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <ToggleGroupItem
                aria-label="Visão por Linha do tempo"
                value="timeline"
              />
            }
          >
            <GanttChartIcon />
          </TooltipTrigger>
          <TooltipContent>{TODAY_VIEW_LABELS.timeline}</TooltipContent>
        </Tooltip>
      </ToggleGroup>
    </TooltipProvider>
  );
}

export function TodayBoard({
  view,
  actions,
  isLoading,
  currentDay,
  fillHeight = false,
  showFeedTitle = true,
}: {
  view: TodayViewMode;
  actions: Action[];
  isLoading?: boolean;
  currentDay: Date;
  fillHeight?: boolean;
  showFeedTitle?: boolean;
}) {
  if (view === "kanban")
    return <KanbanPhasesBoard actions={actions} fillHeight={fillHeight} />;
  if (view === "priority")
    return <PriorityBoard actions={actions} fillHeight={fillHeight} />;
  if (view === "timeline")
    return (
      <TimelineBoard
        actions={actions}
        currentDay={currentDay}
        fillHeight={fillHeight}
      />
    );
  if (view === "feed")
    return (
      <div className="w-full max-w-full overflow-hidden">
        {showFeedTitle && <h5 className="pb-8">{TODAY_VIEW_LABELS.feed}</h5>}
        <div className="pb-8">
          <ActionContainer
            columns={6}
            actions={actions}
            variant={VARIANT.content}
            displayFlags={{ showCategory: true }}
          />
        </div>
      </div>
    );
  if (view === "categories") return <CategoriesBoard actions={actions} />;
  return (
    <PartnersBoard
      actions={actions}
      isLoading={isLoading}
      currentDay={currentDay}
    />
  );
}
