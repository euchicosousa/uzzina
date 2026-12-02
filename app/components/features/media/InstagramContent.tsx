import { PlusIcon, SlidersHorizontalIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "~/components/ui/button";
import { ButtonGroup } from "~/components/ui/button-group";
import { FileManagerDialog } from "./FileManagerDialog";
export { InstagramPreview } from "./InstagramPreview";

// ---------------------------------------------------------------------------
// ContentFilesManager (toolbar compacta inline)
// ---------------------------------------------------------------------------

interface ContentFilesManagerProps {
  files: string[];
  onChange: (files: string[]) => void;
  cloudName: string;
  uploadPreset: string;
  onUploadActiveChange?: (active: boolean) => void;
}

/**
 * Barra de controle compacta que fica abaixo do InstagramPreview.
 */
export function ContentFilesManager({
  files,
  onChange,
  cloudName,
  uploadPreset,
  onUploadActiveChange,
}: ContentFilesManagerProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const openFiles = () => setDialogOpen(true);
  return (
    <>
      <div className="flex items-center py-2">
        {files.length === 0 ? (
          <Button
            onClick={openFiles}
            size="sm"
            type="button"
            variant="secondary"
          >
            Adicionar conteúdo
            <PlusIcon className="size-3.5" />
          </Button>
        ) : (
          <ButtonGroup aria-label="Arquivos do Instagram" className="w-full">
            <Button
              onClick={openFiles}
              size="sm"
              type="button"
              variant="secondary"
              className="flex-1"
            >
              <SlidersHorizontalIcon />
              Gerenciar arquivos
            </Button>
            <Button
              aria-label="Adicionar conteúdo"
              onClick={openFiles}
              size="icon-sm"
              type="button"
              variant="secondary"
              className="shrink-0"
            >
              <PlusIcon />
            </Button>
          </ButtonGroup>
        )}
      </div>

      <FileManagerDialog
        cloudName={cloudName}
        directUpload
        files={files}
        onUploadActiveChange={onUploadActiveChange}
        onChange={onChange}
        onOpenChange={setDialogOpen}
        open={dialogOpen}
        uploadPreset={uploadPreset}
      />
    </>
  );
}
