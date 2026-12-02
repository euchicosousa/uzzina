import { Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { ULoader } from "~/components/uzzina/ULoader";
import type { PartnerDeletePreview } from "~/lib/partner-delete-contract";

interface PartnerDeleteConfirmDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  preview: PartnerDeletePreview;
  isDeleting: boolean;
  errorMessage: string | null;
  onConfirm: () => void;
}

export function PartnerDeleteConfirmDialog({
  isOpen,
  onOpenChange,
  preview,
  isDeleting,
  errorMessage,
  onConfirm,
}: PartnerDeleteConfirmDialogProps) {
  const [typedSlug, setTypedSlug] = useState("");
  const expectedSlug = preview.partner.slug;
  const matchesSlug = typedSlug.trim() === expectedSlug;

  useEffect(() => {
    if (!isOpen) {
      setTypedSlug("");
    }
  }, [isOpen]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!matchesSlug || isDeleting) return;
    onConfirm();
  };

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!isDeleting) onOpenChange(open);
      }}
      open={isOpen}
    >
      <DialogContent className="sm:max-w-lg" showCloseButton={!isDeleting}>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              Excluir "{preview.partner.title}" definitivamente?
            </DialogTitle>
            <DialogDescription>
              Esta operação é permanente e não pode ser desfeita depois de
              confirmada.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border border-border bg-card p-4 text-sm squircle">
              <ul className="grid gap-1.5 text-secondary-foreground">
                <li>
                  <strong className="text-foreground">Serão excluídos:</strong>{" "}
                  {preview.exclusiveActions.length} ação(ões) exclusiva(s),{" "}
                  {preview.exclusiveClients.length} conta(s) de cliente,{" "}
                  {preview.topics.length} tópico(s),{" "}
                  {preview.planning.socialPlansCount} proposta(s) de
                  planejamento.
                </li>
                <li>
                  <strong className="text-foreground">Serão mantidos:</strong>{" "}
                  {preview.sharedActions.length} ação(ões) compartilhada(s) e{" "}
                  {preview.sharedClients.length} conta(s) de cliente com outros
                  parceiros (apenas desvinculados desta marca).
                </li>
                <li>
                  <strong className="text-foreground">Cloudinary:</strong>{" "}
                  nenhum arquivo será apagado agora (
                  {preview.media.orphanCandidatesCount} candidato(s) ficarão sem
                  vínculo para a limpeza separada).
                </li>
              </ul>
            </div>

            {errorMessage && (
              <Alert variant="destructive">
                <AlertTitle>Não foi possível concluir</AlertTitle>
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <div className="grid gap-2">
              <Label htmlFor="confirm-partner-slug">
                Para confirmar, digite{" "}
                <code className="rounded bg-card px-1.5 py-0.5 font-mono text-xs text-foreground">
                  {expectedSlug}
                </code>
              </Label>
              <Input
                autoComplete="off"
                disabled={isDeleting}
                id="confirm-partner-slug"
                onChange={(event) => setTypedSlug(event.target.value)}
                placeholder={expectedSlug}
                value={typedSlug}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              disabled={isDeleting}
              onClick={() => onOpenChange(false)}
              type="button"
              variant="outline"
            >
              Cancelar
            </Button>
            <Button
              disabled={!matchesSlug || isDeleting}
              type="submit"
              variant="destructive"
            >
              {isDeleting ? (
                <>
                  Excluindo...
                  <ULoader className="size-4" />
                </>
              ) : (
                <>
                  Excluir definitivamente
                  <Trash2Icon />
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
