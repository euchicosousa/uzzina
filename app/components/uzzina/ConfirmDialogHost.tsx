import { useRef, useSyncExternalStore } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import {
  confirmDialogStore,
  type ConfirmDialogRequest,
} from "~/lib/confirm-dialog";

/** Single place that renders the questions asked through confirmDialog(). */
export function ConfirmDialogHost() {
  const request = useSyncExternalStore(
    confirmDialogStore.subscribe,
    confirmDialogStore.getSnapshot,
  );
  // Keeps the text on screen while the dialog animates out.
  const shownRef = useRef<ConfirmDialogRequest | null>(null);
  if (request) shownRef.current = request;
  const shown = shownRef.current;

  return (
    <AlertDialog
      open={request !== null}
      onOpenChange={(open) => {
        if (!open) request?.settle(false);
      }}
    >
      <AlertDialogContent
        finalFocus={() => shown?.returnFocusTo?.() ?? undefined}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          // Escape answers only this question; the action or search behind
          // listens on the document and would close as well.
          event.preventDefault();
          event.stopPropagation();
          request?.settle(false);
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{shown?.title}</AlertDialogTitle>
          {shown?.description && (
            <AlertDialogDescription className="text-base">
              {shown.description}
            </AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>
            {shown?.cancelLabel ?? "Cancelar"}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => request?.settle(true)}
            type="button"
            variant={shown?.destructive ? "destructive" : "default"}
          >
            {shown?.confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
