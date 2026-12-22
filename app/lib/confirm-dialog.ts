export interface ConfirmDialogOptions {
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Red button, for answers that delete or discard something. */
  destructive?: boolean;
  /** Element that receives focus afterwards; default: the previous one. */
  returnFocusTo?: () => HTMLElement | null;
}

export interface ConfirmDialogRequest extends ConfirmDialogOptions {
  settle: (confirmed: boolean) => void;
}

let current: ConfirmDialogRequest | null = null;
const listeners = new Set<() => void>();

function publish(next: ConfirmDialogRequest | null) {
  current = next;
  for (const listener of listeners) listener();
}

export const confirmDialogStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot: () => current,
};

/**
 * Asks a yes/no question in the app's own dialog instead of window.confirm.
 * Rendered by the ConfirmDialogHost mounted in the root route.
 */
export function confirmDialog(options: ConfirmDialogOptions): Promise<boolean> {
  current?.settle(false);
  return new Promise((resolve) => {
    const request: ConfirmDialogRequest = {
      ...options,
      settle: (confirmed) => {
        if (current === request) publish(null);
        resolve(confirmed);
      },
    };
    publish(request);
  });
}
