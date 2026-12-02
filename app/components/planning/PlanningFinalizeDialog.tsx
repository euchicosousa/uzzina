import { CheckCircle2Icon } from "lucide-react";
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
import { plannedActionTimeLabel } from "~/lib/social-planning/dates";
import type { PlanSuggestion } from "~/lib/social-planning/types";
import { PLANNING_FORMAT_LABELS } from "./PlanningPreview";

interface PlanningFinalizeDialogProps {
  suggestions: PlanSuggestion[];
  partnerTitle?: string;
  isDisabled: boolean;
  isFinalizing: boolean;
  onConfirm: () => void;
}

/**
 * Confirmation step before Finalizar: shows what will be created and when, and
 * sends nothing until the person confirms. Suggestions that already became an
 * action are not part of it.
 */
export function PlanningFinalizeDialog({
  suggestions,
  partnerTitle,
  isDisabled,
  isFinalizing,
  onConfirm,
}: PlanningFinalizeDialogProps) {
  const toCreate = suggestions.filter(
    (suggestion) =>
      suggestion.status === "approved" && !suggestion.created_action_id,
  );
  const pending = suggestions.filter(
    (suggestion) =>
      suggestion.status === "pending" && !suggestion.created_action_id,
  ).length;
  const rejected = suggestions.filter(
    (suggestion) => suggestion.status === "rejected",
  ).length;
  const undated = toCreate.filter((suggestion) => !suggestion.scheduled_date);
  const count = toCreate.length;

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            className="min-w-0 shrink border-success-strong bg-success-strong text-success-strong-foreground hover:bg-success-strong-hover"
            disabled={isDisabled}
            size="sm"
          />
        }
      >
        <span className="truncate">
          {isFinalizing
            ? "Criando ações…"
            : `Finalizar ${count} ${count === 1 ? "ação" : "ações"}`}
        </span>
        <CheckCircle2Icon data-icon="inline-end" />
      </DialogTrigger>
      <DialogContent className="flex max-h-[85vh] flex-col overflow-hidden">
        <DialogHeader className="shrink-0 border-b border-border pb-4">
          <DialogTitle>
            Criar {count} {count === 1 ? "ação" : "ações"}?
          </DialogTitle>
          <DialogDescription className="text-base">
            {partnerTitle ? `${partnerTitle} · ` : ""}
            na fase Fazer, com você como responsável.
          </DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-col gap-3 overflow-auto py-4 text-base [&>*]:shrink-0">
          <ul className="grid gap-2">
            {toCreate.map((suggestion) => (
              <li className="grid" key={suggestion.id}>
                <span className="font-medium">{suggestion.title}</span>
                <span className="text-sm text-secondary-foreground">
                  {PLANNING_FORMAT_LABELS[suggestion.format]} ·{" "}
                  {suggestion.scheduled_date
                    ? plannedActionTimeLabel(suggestion.scheduled_date)
                    : "sem data"}
                </span>
              </li>
            ))}
          </ul>
          {undated.length > 0 && (
            <p className="text-error" role="alert">
              {undated.length === 1
                ? "Uma sugestão aprovada está sem data."
                : `${undated.length} sugestões aprovadas estão sem data.`}{" "}
              Defina a data na edição antes de finalizar.
            </p>
          )}
          <p className="text-sm text-secondary-foreground">
            {pending > 0
              ? `${pending} ${pending === 1 ? "pendente continua" : "pendentes continuam"} na proposta. `
              : ""}
            {rejected > 0
              ? `${rejected} ${rejected === 1 ? "descartada não vira" : "descartadas não viram"} ação.`
              : ""}
          </p>
        </div>
        <DialogFooter className="shrink-0 border-t border-border pt-4">
          <DialogClose render={<Button variant="outline" />}>
            Cancelar
          </DialogClose>
          <DialogClose
            render={
              <Button
                className="border-success-strong bg-success-strong text-success-strong-foreground hover:bg-success-strong-hover"
                disabled={undated.length > 0 || count === 0}
                onClick={onConfirm}
              />
            }
          >
            Criar {count} {count === 1 ? "ação" : "ações"}
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
