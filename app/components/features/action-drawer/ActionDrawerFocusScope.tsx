import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type KeyboardEventHandler,
} from "react";

const PRIMARY_TARGETS = [
  '[data-drawer-focus="title"] textarea',
  '[data-drawer-focus="description"] .tiptap[contenteditable="true"]',
  '[data-drawer-focus="control"] button',
].join(",");

const TABBABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(",");

function getTabbableElements(
  root: HTMLElement,
  accept: (node: Element) => boolean,
): HTMLElement[] {
  const candidates = root.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR);
  const result: HTMLElement[] = [];
  for (const element of candidates) {
    if (element.tabIndex < 0) continue;
    if (element.closest("[hidden], [inert], [aria-hidden='true']")) continue;
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") continue;
    if (!accept(element)) continue;
    result.push(element);
  }
  return result;
}

function focusRelative(
  root: HTMLElement,
  target: Element,
  direction: "next" | "previous",
  accept: (node: Element) => boolean,
): HTMLElement | null {
  const elements = getTabbableElements(root, accept);
  if (direction === "next") {
    const next = elements.find(
      (element) =>
        element !== target &&
        Boolean(
          target.compareDocumentPosition(element) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        ),
    );
    next?.focus();
    return next ?? null;
  }
  for (let index = elements.length - 1; index >= 0; index -= 1) {
    const element = elements[index];
    if (
      element !== target &&
      Boolean(
        target.compareDocumentPosition(element) &
        Node.DOCUMENT_POSITION_PRECEDING,
      )
    ) {
      element.focus();
      return element;
    }
  }
  return null;
}

function focusEdge(
  root: HTMLElement,
  edge: "first" | "last",
  accept: (node: Element) => boolean,
): HTMLElement | null {
  const elements = getTabbableElements(root, accept);
  const element =
    edge === "first" ? elements[0] : elements[elements.length - 1];
  element?.focus();
  return element ?? null;
}

interface ActionDrawerFocusScopeProps {
  children: ReactNode;
  className: string;
  enabled: boolean;
  onKeyDown?: KeyboardEventHandler<HTMLDivElement>;
}

export function ActionDrawerFocusScope({
  children,
  className,
  enabled,
  onKeyDown,
}: ActionDrawerFocusScopeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [opener] = useState(() =>
    typeof document !== "undefined" &&
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null,
  );
  useLayoutEffect(() => {
    const root = rootRef.current;
    return () => {
      // Restore only on close so closing returns focus to the triggering element.
      const active = document.activeElement;
      if (!root?.contains(active) && active !== document.body) return;
      queueMicrotask(() => {
        if (opener?.isConnected && document.activeElement === document.body) {
          opener.focus({ preventScroll: true });
        }
      });
    };
  }, [opener]);
  const [allControls, setAllControls] = useState(false);
  const hintId = useId();
  return (
    <div
      aria-describedby={enabled ? hintId : undefined}
      aria-label="Edição da ação"
      className={className}
      data-drawer-focus-scope
      ref={rootRef}
      onKeyDown={onKeyDown}
      onKeyDownCapture={(event) => {
        const target = event.target;
        // React portals bubble through this component even outside its DOM scope.
        if (
          !enabled ||
          !(target instanceof Element) ||
          !event.currentTarget.contains(target) ||
          target.closest('[role="dialog"], [data-slot="popover-content"]')
        ) {
          return;
        }
        if (
          event.key === "F10" &&
          event.altKey &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.shiftKey
        ) {
          event.preventDefault();
          event.stopPropagation();
          setAllControls((previous) => !previous);
          return;
        }
        // Toolbars manage their own arrow keys and single Tab exit, in either mode.
        if (target.closest('[role="toolbar"]')) return;
        if (
          event.key !== "Tab" ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.nativeEvent.isComposing
        ) {
          return;
        }
        const root = event.currentTarget;
        const inNavigation = !!target.closest("[data-drawer-navigation]");
        const isNavigation = (node: Element) =>
          root.contains(node) && !!node.closest("[data-drawer-navigation]");
        const accept = (node: Element) =>
          root.contains(node) &&
          !node.closest("[data-editor-context-toolbar]") &&
          (allControls ||
            node.matches(PRIMARY_TARGETS) ||
            (inNavigation && isNavigation(node)));
        let next = event.shiftKey
          ? focusRelative(root, target, "previous", accept)
          : focusRelative(root, target, "next", accept);
        if (!next && !event.shiftKey && target.matches(PRIMARY_TARGETS)) {
          next = focusEdge(root, "first", isNavigation);
        } else if (!next && event.shiftKey && inNavigation) {
          next = focusEdge(
            root,
            "last",
            (node) => root.contains(node) && node.matches(PRIMARY_TARGETS),
          );
        }
        if (next) {
          // Run before the editor can indent a list or move/create table cells.
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      role="region"
    >
      {children}
      {enabled && (
        <p aria-live="polite" hidden id={hintId}>
          {allControls ? "Tab: todos os controles" : "Tab: campos principais"}
          {" · Alt+F10 para alternar"}
        </p>
      )}
    </div>
  );
}
