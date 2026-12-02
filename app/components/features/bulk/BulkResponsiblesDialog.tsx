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

interface BulkResponsiblesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  people: Person[];
  selectedCount: number;
  onApply: (responsibles: string[]) => void;
}

export function BulkResponsiblesDialog({
  open,
  onOpenChange,
  people,
  selectedCount,
  onApply,
}: BulkResponsiblesDialogProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setSelectedIds([]);
    }
    onOpenChange(isOpen);
  };

  const handleApply = () => {
    onApply(selectedIds);
    setSelectedIds([]);
    onOpenChange(false);
  };

  return (
    <Dialog onOpenChange={handleOpenChange} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Alterar Responsáveis</DialogTitle>
          <DialogDescription>
            Selecione quem será responsável por {selectedCount} ação(ões).
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-80 overflow-y-auto py-1">
          <ToggleGroup
            aria-label="Seleção de Responsáveis"
            className="grid w-full grid-cols-2 gap-1 sm:grid-cols-4"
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
                  size="lg"
                />
                <span className="w-full truncate leading-tight">
                  {person.name}
                </span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <DialogFooter>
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
            Aplicar ({selectedIds.length} selecionado
            {selectedIds.length !== 1 ? "s" : ""})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
