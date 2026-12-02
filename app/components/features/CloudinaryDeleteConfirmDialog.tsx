import { CLOUDINARY_PERMANENT_CONFIRMATION } from "~/lib/cloudinary-audit-contract";
import { AlertTriangleIcon, Trash2Icon } from "lucide-react";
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

interface CloudinaryDeleteConfirmDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  selectedCount: number;
  formattedTotalBytes: string;
  affectedActionsCount?: number;
  isDeleting: boolean;
  permanent?: boolean;
  backupOnlyCount?: number;
  errorMessage: string | null;
  onConfirm: () => void;
}

const CONFIRMATION_WORD = "EXCLUIR";

export function CloudinaryDeleteConfirmDialog({
  isOpen,
  onOpenChange,
  selectedCount,
  formattedTotalBytes,
  affectedActionsCount = 0,
  isDeleting,
  permanent = false,
  backupOnlyCount = 0,
  errorMessage,
  onConfirm,
}: CloudinaryDeleteConfirmDialogProps) {
  const [typedConfirmation, setTypedConfirmation] = useState("");
  const backupsOnly = selectedCount > 0 && backupOnlyCount === selectedCount;
  const confirmationWord = permanent
    ? CLOUDINARY_PERMANENT_CONFIRMATION
    : CONFIRMATION_WORD;
  const canConfirm =
    typedConfirmation.trim().toUpperCase() === confirmationWord;

  useEffect(() => {
    if (!isOpen) {
      setTypedConfirmation("");
    }
  }, [isOpen]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canConfirm || isDeleting) return;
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
              {backupsOnly
                ? `Apagar só os backups de ${selectedCount} arquivo(s)?`
                : `${permanent ? "Excluir definitivamente" : "Excluir"} ${selectedCount} arquivo(s) do Cloudinary?`}
            </DialogTitle>
            <DialogDescription>
              {backupsOnly
                ? "A limpeza remove as versões de backup dos arquivos sem vínculo. Os originais existentes e seus derivados ficam preservados."
                : permanent
                  ? `O Cloudinary removerá os originais, derivados e versões de backup dos arquivos selecionados. A exclusão das versões impede a restauração. Originais selecionados: ${formattedTotalBytes}.`
                  : affectedActionsCount > 0
                    ? `Esta ação remove os arquivos selecionados definitivamente do Cloudinary, limpa os links correspondentes em ${affectedActionsCount} ação(ões) da UZZINA e libera cerca de ${formattedTotalBytes}.`
                    : `Esta ação remove os arquivos selecionados definitivamente do Cloudinary e libera cerca de ${formattedTotalBytes}.`}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            {affectedActionsCount > 0 ? (
              <Alert className="border-amber-500/30/30 bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400">
                <AlertTriangleIcon />
                <AlertTitle>
                  Atenção: desvinculação automática em ações
                </AlertTitle>
                <AlertDescription className="text-amber-700 dark:text-amber-400/90">
                  Os arquivos excluídos serão removidos dos anexos e mídias de{" "}
                  <strong>{affectedActionsCount}</strong> ação(ões) da UZZINA.
                  Arquivos usados também em logotipos, avatares ou textos
                  continuam protegidos e serão pulados.
                </AlertDescription>
              </Alert>
            ) : (
              <div className="rounded-2xl border border-border bg-card p-4 text-sm text-secondary-foreground squircle">
                Antes de apagar cada arquivo, o servidor reconfere todas as
                tabelas da UZZINA, a regra das últimas 24 horas e a origem da
                pasta. Se algum arquivo tiver ganhado vínculo durante sua
                revisão, ele será pulado automaticamente e preservado.
              </div>
            )}

            {errorMessage && (
              <Alert variant="destructive">
                <AlertTitle>Não foi possível excluir</AlertTitle>
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <div className="grid gap-2">
              <Label htmlFor="confirm-cloudinary-delete">
                Para confirmar, digite{" "}
                <code className="rounded bg-card px-1.5 py-0.5 font-mono text-xs text-foreground">
                  {confirmationWord}
                </code>
              </Label>
              <Input
                autoComplete="off"
                disabled={isDeleting}
                id="confirm-cloudinary-delete"
                onChange={(event) => setTypedConfirmation(event.target.value)}
                placeholder={confirmationWord}
                value={typedConfirmation}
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
              disabled={!canConfirm || isDeleting}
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
                  {permanent
                    ? "Excluir definitivamente"
                    : "Excluir selecionados"}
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
