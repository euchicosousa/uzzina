import {
  CalendarIcon,
  CheckIcon,
  PencilIcon,
  Undo2Icon,
  SparklesIcon,
  XIcon,
} from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import type {
  PlanSuggestion,
  PlanSuggestionStatus,
} from "~/lib/social-planning/types";
import { cn } from "~/lib/utils";
import { PLANNING_FORMAT_LABELS } from "./PlanningPreview";

export const FILTER_LABELS = {
  all: "Todas",
  pending: "Pendentes",
  approved: "Aprovadas",
  rejected: "Descartadas",
  finalized: "Finalizadas",
};
export const FILTERS = [
  "all",
  "pending",
  "approved",
  "rejected",
  "finalized",
] as const;
export type SuggestionFilter = (typeof FILTERS)[number];

/** A suggestion that already became an action is "finalized". */
export const isSuggestionFinalized = (suggestion: PlanSuggestion) =>
  Boolean(suggestion.created_action_id);

export function countSuggestions(suggestions: PlanSuggestion[]) {
  const counts: Record<SuggestionFilter, number> = {
    all: suggestions.length,
    pending: 0,
    approved: 0,
    rejected: 0,
    finalized: 0,
  };
  for (const suggestion of suggestions) {
    if (isSuggestionFinalized(suggestion)) counts.finalized++;
    else counts[suggestion.status]++;
  }
  return counts;
}

/** Falls back to "all" when the chosen filter has nothing left to show. */
export function resolveSuggestionFilter(
  filter: SuggestionFilter,
  counts: Record<SuggestionFilter, number>,
): SuggestionFilter {
  return filter !== "all" && counts[filter] === 0 ? "all" : filter;
}

/** Filter tabs: filters with nothing in them are hidden, "Todas" always shows. */
export function PlanningFilterTabs({
  counts,
  filter,
  onChange,
}: {
  counts: Record<SuggestionFilter, number>;
  filter: SuggestionFilter;
  onChange: (filter: SuggestionFilter) => void;
}) {
  return (
    <ToggleGroup
      aria-label="Filtrar sugestões"
      className="min-w-0 flex-1"
      onValueChange={(values) => {
        const next = FILTERS.find((key) => values.includes(key));
        if (next) onChange(next);
      }}
      size="sm"
      value={[filter]}
      variant="default"
    >
      {FILTERS.filter((key) => key === "all" || counts[key] > 0).map((key) => (
        <ToggleGroupItem className="shrink" key={key} value={key}>
          <span className="truncate">
            {FILTER_LABELS[key]} {counts[key]}
          </span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

const STATUS_LABELS = {
  pending: "Pendente",
  approved: "Aprovada",
  rejected: "Descartada",
} satisfies Record<PlanSuggestionStatus, string>;

interface PlanningSuggestionsListProps {
  filter: SuggestionFilter;
  suggestions: PlanSuggestion[];
  onEditSuggestion: (suggestion: PlanSuggestion) => void;
  onChangeStatus: (id: string, status: PlanSuggestionStatus) => void;
  onApproveAllPending: () => void;
  onRelease: (suggestionId: string) => void;
  isSaving: boolean;
  isFinalizing: boolean;
}

export function PlanningSuggestionsList({
  filter,
  suggestions,
  onEditSuggestion,
  onChangeStatus,
  onApproveAllPending,
  onRelease,
  isSaving,
  isFinalizing,
}: PlanningSuggestionsListProps) {
  const isFinalized = isSuggestionFinalized;
  const pendingCount = countSuggestions(suggestions).pending;
  const visibleSuggestions = suggestions.filter((suggestion) => {
    if (filter === "all") return true;
    if (filter === "finalized") return isFinalized(suggestion);
    return !isFinalized(suggestion) && suggestion.status === filter;
  });
  const isBusy = isSaving || isFinalizing;

  return (
    <div className="flex flex-col">
      {filter === "pending" && pendingCount > 0 && (
        <div className="flex px-6 pt-3">
          <Button
            className="min-w-0 shrink"
            disabled={isBusy}
            onClick={onApproveAllPending}
            size="sm"
            variant="outline"
          >
            <span className="truncate">Aprovar todas as pendentes</span>
            <CheckIcon data-icon="inline-end" />
          </Button>
        </div>
      )}

      {visibleSuggestions.length === 0 ? (
        <p className="px-6 py-4 text-base text-secondary-foreground">
          Nenhuma sugestão para este filtro.
        </p>
      ) : (
        <ul className="divide-y divide-border px-6">
          {visibleSuggestions.map((suggestion) => {
            const finalized = isFinalized(suggestion);
            const isApproved = suggestion.status === "approved";
            const isRejected = suggestion.status === "rejected";

            return (
              <li
                className={cn("grid gap-2 py-4", finalized && "opacity-70")}
                key={suggestion.id}
              >
                <div className="flex flex-wrap items-center gap-2 text-sm text-secondary-foreground">
                  <span>{PLANNING_FORMAT_LABELS[suggestion.format]}</span>
                  {suggestion.scheduled_date && (
                    <time
                      className="inline-flex items-center gap-1"
                      dateTime={suggestion.scheduled_date}
                    >
                      <CalendarIcon className="size-3" />
                      {suggestion.scheduled_date.split("-").reverse().join("/")}
                    </time>
                  )}
                  {suggestion.is_commemorative && (
                    <span className="inline-flex items-center gap-1">
                      <SparklesIcon className="size-3" />
                      {suggestion.celebration_title || "Data comemorativa"}
                    </span>
                  )}
                  <Badge
                    className={cn(
                      finalized &&
                        "border-sky-500/30 bg-sky-500/10 dark:bg-sky-500/15 text-sky-700 dark:text-sky-400",
                      !finalized &&
                        isApproved &&
                        "border-emerald-500/30 bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
                      !finalized &&
                        isRejected &&
                        "border-destructive/30 bg-destructive/10 dark:bg-destructive/20 text-destructive",
                    )}
                    variant={
                      finalized || isApproved || isRejected
                        ? "secondary"
                        : "outline"
                    }
                  >
                    {finalized
                      ? "Virou ação"
                      : STATUS_LABELS[suggestion.status]}
                  </Badge>
                </div>
                <h4>{suggestion.title}</h4>
                {suggestion.objective && (
                  <p className="text-base text-secondary-foreground">
                    {suggestion.objective}
                  </p>
                )}
                {suggestion.briefing && (
                  <p className="text-base whitespace-pre-line">
                    {suggestion.briefing}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-1">
                  <Button
                    disabled={isBusy || finalized}
                    onClick={() => onEditSuggestion(suggestion)}
                    size="sm"
                    variant="ghost"
                  >
                    Editar
                    <PencilIcon data-icon="inline-end" />
                  </Button>
                  {finalized ? (
                    <Dialog>
                      <DialogTrigger
                        render={
                          <Button disabled={isBusy} size="sm" variant="ghost" />
                        }
                      >
                        Liberar para aprovar de novo
                        <Undo2Icon data-icon="inline-end" />
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Liberar esta sugestão?</DialogTitle>
                          <DialogDescription className="text-base">
                            {suggestion.title}
                          </DialogDescription>
                        </DialogHeader>
                        <div className="py-2 text-base">
                          <p>
                            A sugestão volta a Aprovada e pode ser finalizada de
                            novo, criando uma nova ação. A ação que já existe
                            não é alterada nem apagada.
                          </p>
                        </div>
                        <DialogFooter>
                          <DialogClose render={<Button variant="outline" />}>
                            Cancelar
                          </DialogClose>
                          <DialogClose
                            render={
                              <Button
                                onClick={() => onRelease(suggestion.id)}
                                variant="default"
                              />
                            }
                          >
                            Liberar
                          </DialogClose>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  ) : (
                    <>
                      <Button
                        aria-pressed={isApproved}
                        disabled={isBusy}
                        onClick={() =>
                          onChangeStatus(
                            suggestion.id,
                            isApproved ? "pending" : "approved",
                          )
                        }
                        size="sm"
                        variant="ghost"
                      >
                        {isApproved ? "Desfazer aprovação" : "Aprovar"}
                        <CheckIcon data-icon="inline-end" />
                      </Button>
                      <Button
                        aria-pressed={isRejected}
                        disabled={isBusy}
                        onClick={() =>
                          onChangeStatus(
                            suggestion.id,
                            isRejected ? "pending" : "rejected",
                          )
                        }
                        size="sm"
                        variant="ghost"
                      >
                        {isRejected ? "Desfazer descarte" : "Descartar"}
                        <XIcon data-icon="inline-end" />
                      </Button>
                    </>
                  )}
                </div>
                {finalized && (
                  <p className="text-sm text-secondary-foreground">
                    A ação já foi criada. Para mudar o conteúdo, edite a ação.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
