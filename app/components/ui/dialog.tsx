"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { cva, type VariantProps } from "class-variance-authority";
import {
  useVisibleViewport,
  type VisibleViewport,
} from "~/hooks/useVisibleViewport";
import { cn } from "~/lib/utils";

import { Button } from "~/components/ui/button";
import { XIcon } from "lucide-react";

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-black/80 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className,
      )}
      {...props}
    />
  );
}

const dialogContentVariants = cva(
  "group/dialog-content fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-6 overflow-hidden rounded-(--radius-dialog) bg-popover p-(--pad-dialog) text-sm text-popover-foreground ring-1 ring-foreground/5 duration-100 outline-none has-data-[slot=dialog-body]:flex has-data-[slot=dialog-body]:max-h-[85dvh] has-data-[slot=dialog-body]:flex-col has-data-[slot=dialog-body]:gap-0 has-data-[slot=dialog-body]:p-0 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
  {
    variants: {
      size: {
        sm: "sm:max-w-sm",
        default: "sm:max-w-md",
        lg: "sm:max-w-lg",
        xl: "sm:max-w-xl",
        "2xl": "sm:max-w-2xl",
        "3xl": "sm:max-w-3xl",
        "6xl": "sm:max-w-6xl",
      },
    },
    defaultVariants: {
      size: "default",
    },
  },
);

// Outer margin kept around dialogs that follow the visible viewport.
const DIALOG_MARGIN = 16;
// Natural height of the top-aligned command dialog (field and full list).
const TOP_DIALOG_HEIGHT = 352;

type DialogPlacement = "center" | "top";

function getDialogFrame(
  { top, height }: VisibleViewport,
  placement: DialogPlacement,
): React.CSSProperties {
  // Top-aligned dialogs start at a third of the visible height while their
  // natural height still fits below; otherwise they move up to the margin.
  const insetTop =
    placement === "top"
      ? Math.min(
          height / 3,
          Math.max(DIALOG_MARGIN, height - TOP_DIALOG_HEIGHT - DIALOG_MARGIN),
        )
      : DIALOG_MARGIN;
  return {
    top,
    height,
    paddingTop: insetTop,
    paddingRight: DIALOG_MARGIN,
    paddingBottom: DIALOG_MARGIN,
    paddingLeft: DIALOG_MARGIN,
  };
}

// Mounted only while the dialog is open, so closed dialogs do not listen to
// viewport changes. Clicks beside the popup reach the overlay underneath.
function DialogVisibleViewport({
  placement,
  children,
}: {
  placement: DialogPlacement;
  children: React.ReactNode;
}) {
  const visible = useVisibleViewport();
  return (
    <DialogPrimitive.Viewport
      data-slot="dialog-viewport"
      className={cn(
        "pointer-events-none fixed inset-x-0 z-50 flex justify-center",
        placement === "top" ? "items-start" : "items-center",
      )}
      style={getDialogFrame(visible, placement)}
    >
      {children}
    </DialogPrimitive.Viewport>
  );
}

function DialogContent({
  className,
  overlayClassName,
  children,
  showCloseButton = true,
  size = "default",
  visibleViewportPlacement,
  ...props
}: DialogPrimitive.Popup.Props &
  VariantProps<typeof dialogContentVariants> & {
    overlayClassName?: string;
    showCloseButton?: boolean;
    /**
     * Keeps the dialog inside the area left visible by the iOS keyboard,
     * scrolling its content when it does not fit.
     */
    visibleViewportPlacement?: DialogPlacement;
  }) {
  const popup = (
    <DialogPrimitive.Popup
      data-slot="dialog-content"
      className={cn(
        dialogContentVariants({ size }),
        visibleViewportPlacement &&
          "pointer-events-auto relative top-auto left-auto flex max-h-full max-w-full translate-none flex-col has-data-[slot=dialog-body]:max-h-[min(85dvh,100%)]",
        className,
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close
          data-slot="dialog-close"
          render={
            <Button
              variant="ghost"
              className="absolute top-4 right-4"
              size="icon-sm"
            />
          }
        >
          <XIcon />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      )}
    </DialogPrimitive.Popup>
  );
  return (
    <DialogPortal>
      <DialogOverlay className={overlayClassName} />
      {visibleViewportPlacement ? (
        <DialogVisibleViewport placement={visibleViewportPlacement}>
          {popup}
        </DialogVisibleViewport>
      ) : (
        popup
      )}
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        "flex flex-col gap-2 group-has-data-[slot=dialog-body]/dialog-content:shrink-0 group-has-data-[slot=dialog-body]/dialog-content:border-b group-has-data-[slot=dialog-body]/dialog-content:px-(--pad-dialog) group-has-data-[slot=dialog-body]/dialog-content:py-4",
        className,
      )}
      {...props}
    />
  );
}

function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-body"
      className={cn(
        "min-h-0 flex-1 overflow-y-auto px-(--pad-dialog) py-4",
        className,
      )}
      {...props}
    />
  );
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 group-has-data-[slot=dialog-body]/dialog-content:shrink-0 group-has-data-[slot=dialog-body]/dialog-content:border-t group-has-data-[slot=dialog-body]/dialog-content:px-(--pad-dialog) group-has-data-[slot=dialog-body]/dialog-content:py-4 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          Close
        </DialogPrimitive.Close>
      )}
    </div>
  );
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-base leading-none font-medium", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  dialogContentVariants,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
