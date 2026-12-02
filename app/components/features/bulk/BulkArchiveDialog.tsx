import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";

interface BulkArchiveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedCount: number;
  onConfirm: () => void;
}

export function BulkArchiveDialog({
  open,
  onOpenChange,
  selectedCount,
  onConfirm,
}: BulkArchiveDialogProps) {
  const actionText = selectedCount === 1 ? "1 ação" : `${selectedCount} ações`;
  const selectedText =
    selectedCount === 1
      ? "1 ação selecionada"
      : `${selectedCount} ações selecionadas`;

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirmar arquivamento</DialogTitle>
          <DialogDescription>
            Você está prestes a arquivar {selectedText}.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)} size="sm" variant="ghost">
            Cancelar
          </Button>
          <Button onClick={onConfirm} size="sm" variant="destructive">
            Arquivar {actionText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
