import { useState } from "react";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import { UAvatar } from "~/components/uzzina/UAvatar";
import type { Person } from "~/lib/supabase.queries";

interface BulkSprintDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  people: Person[];
  selectedCount: number;
  onApply: (sprints: string[] | null) => void;
}

export function BulkSprintDialog({
  open,
  onOpenChange,
  people,
  selectedCount,
  onApply,
}: BulkSprintDialogProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const handleApply = () => {
    onApply(selectedIds.length > 0 ? selectedIds : null);
    setSelectedIds([]);
    onOpenChange(false);
  };

  const handleClearSprints = () => {
    onApply(null);
    setSelectedIds([]);
    onOpenChange(false);
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setSelectedIds([]);
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog onOpenChange={handleOpenChange} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Alterar Sprints</DialogTitle>
          <DialogDescription>
            Atribua a sprint de usuários às {selectedCount} ação(ões)
            selecionada(s) ou limpe todas as sprints.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-80 overflow-y-auto py-1">
          <ToggleGroup
            aria-label="Seleção de Sprints"
            className="grid w-full grid-cols-3 gap-3 sm:grid-cols-4"
            multiple
            onValueChange={setSelectedIds}
            value={selectedIds}
            variant="outline"
          >
            {people.map((person: Person) => (
              <ToggleGroupItem
                key={person.user_id}
                className="flex h-auto min-w-0 flex-col items-center justify-center gap-2 rounded-xl p-3 squircle"
                value={person.user_id}
              >
                <UAvatar
                  fallback={person.initials}
                  image={person.image ?? undefined}
                  size="md"
                />
                <span className="truncate leading-tight">{person.name}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <DialogFooter className="sm:justify-between">
          <Button onClick={handleClearSprints} size="sm" variant="destructive">
            Remover das Sprints
          </Button>
          <div className="flex gap-2">
            <Button
              onClick={() => handleOpenChange(false)}
              size="sm"
              variant="ghost"
            >
              Cancelar
            </Button>
            <Button
              disabled={selectedIds.length === 0}
              onClick={handleApply}
              size="sm"
            >
              Aplicar ({selectedIds.length})
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
