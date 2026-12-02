import { SaveIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Textarea } from "~/components/ui/textarea";
import type { PlanFormat, PlanSuggestion } from "~/lib/social-planning/types";
import { PLANNING_FORMAT_LABELS } from "./PlanningPreview";

export type SavePlanningSuggestion = (
  id: string,
  patch: Partial<PlanSuggestion>,
) => Promise<string | null>;

interface PlanningSuggestionEditorProps {
  suggestion: PlanSuggestion;
  onClose: () => void;
  onSave: SavePlanningSuggestion;
}

export function PlanningSuggestionEditor({
  suggestion,
  onClose,
  onSave,
}: PlanningSuggestionEditorProps) {
  const [title, setTitle] = useState(suggestion.title);
  const [format, setFormat] = useState<PlanFormat>(suggestion.format);
  const [date, setDate] = useState(suggestion.scheduled_date ?? "");
  const [objective, setObjective] = useState(suggestion.objective ?? "");
  const [briefing, setBriefing] = useState(suggestion.briefing ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("O título do conteúdo é obrigatório.");
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError("A data prevista é obrigatória.");
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      const saveError = await onSave(suggestion.id, {
        title: trimmedTitle,
        format,
        scheduled_date: date,
        objective: objective.trim(),
        briefing: briefing.trim(),
      });
      if (saveError) {
        setError(saveError);
      } else {
        onClose();
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      disablePointerDismissal={isSaving}
      onOpenChange={(open) => {
        if (!open && !isSaving) onClose();
      }}
      open
    >
      <DialogContent className="sm:max-w-lg" showCloseButton={!isSaving}>
        <DialogHeader>
          <DialogTitle>Editar sugestão</DialogTitle>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={handleSave}>
          <div className="grid gap-4">
            {error && (
              <p className="text-base text-destructive" role="alert">
                {error}
              </p>
            )}
            <fieldset className="grid gap-4" disabled={isSaving}>
              <div className="grid gap-1.5">
                <Label htmlFor="edit-title">Título</Label>
                <Input
                  autoFocus
                  id="edit-title"
                  onChange={(event) => setTitle(event.target.value)}
                  value={title}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-1.5">
                  <Label>Formato</Label>
                  <Select
                    disabled={isSaving}
                    onValueChange={(value) => {
                      if (
                        value === "static" ||
                        value === "carousel" ||
                        value === "reels"
                      ) {
                        setFormat(value);
                      }
                    }}
                    value={format}
                  >
                    <SelectTrigger
                      aria-label="Formato do conteúdo"
                      className="w-full"
                    >
                      <SelectValue>
                        {PLANNING_FORMAT_LABELS[format]}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="static">
                        {PLANNING_FORMAT_LABELS.static}
                      </SelectItem>
                      <SelectItem value="carousel">
                        {PLANNING_FORMAT_LABELS.carousel}
                      </SelectItem>
                      <SelectItem value="reels">
                        {PLANNING_FORMAT_LABELS.reels}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="edit-date">Data prevista</Label>
                  <Input
                    id="edit-date"
                    onChange={(event) => setDate(event.target.value)}
                    required
                    type="date"
                    value={date}
                  />
                </div>
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="edit-objective">Objetivo</Label>
                <Input
                  id="edit-objective"
                  onChange={(event) => setObjective(event.target.value)}
                  value={objective}
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="edit-briefing">Briefing</Label>
                <Textarea
                  className="min-h-24"
                  id="edit-briefing"
                  onChange={(event) => setBriefing(event.target.value)}
                  value={briefing}
                />
              </div>
            </fieldset>
          </div>
          <DialogFooter>
            <Button
              disabled={isSaving}
              onClick={onClose}
              type="button"
              variant="ghost"
            >
              Cancelar
            </Button>
            <Button disabled={isSaving} type="submit">
              {isSaving ? "Salvando…" : "Salvar alterações"}
              <SaveIcon data-icon="inline-end" />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
