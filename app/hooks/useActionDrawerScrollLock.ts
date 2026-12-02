import { useLayoutEffect, type RefObject } from "react";

let bodyLockCount = 0;
let savedBodyOverflow: { value: string; priority: string } | null = null;

function lockBodyScroll() {
  if (typeof document === "undefined") return () => {};
  const { body } = document;
  if (bodyLockCount === 0) {
    savedBodyOverflow = {
      value: body.style.getPropertyValue("overflow"),
      priority: body.style.getPropertyPriority("overflow"),
    };
    body.style.setProperty("overflow", "hidden");
  }
  bodyLockCount += 1;
  return () => {
    bodyLockCount = Math.max(0, bodyLockCount - 1);
    if (bodyLockCount === 0 && savedBodyOverflow) {
      body.style.setProperty(
        "overflow",
        savedBodyOverflow.value,
        savedBodyOverflow.priority,
      );
      savedBodyOverflow = null;
    }
  };
}

/** Keep the app's independent scroll area still for the entire editing session. */
export function useActionDrawerScrollLock(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
) {
  useLayoutEffect(() => {
    if (!active) return;
    const releaseBody = lockBodyScroll();
    const scroller = ref.current;
    if (!scroller) return releaseBody;
    const { scrollTop, scrollLeft } = scroller;
    const properties = ["overflow-x", "overflow-y"] as const;
    const styles = properties.map((property) => ({
      property,
      value: scroller.style.getPropertyValue(property),
      priority: scroller.style.getPropertyPriority(property),
    }));
    for (const property of properties)
      scroller.style.setProperty(property, "hidden");
    return () => {
      for (const { property, value, priority } of styles)
        scroller.style.setProperty(property, value, priority);
      scroller.scrollTop = scrollTop;
      scroller.scrollLeft = scrollLeft;
      releaseBody();
    };
  }, [active, ref]);
}
