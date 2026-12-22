import { type RefObject, useLayoutEffect } from "react";

/**
 * Keeps the selected tab fully visible in a horizontally scrolling TabsList.
 * Scrolls only the list: scrollIntoView would also move clipped page containers.
 */
export function useActiveTabInView(
  listRef: RefObject<HTMLElement | null>,
  value: string,
) {
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const reveal = () => {
      const tab = list.querySelector<HTMLElement>(
        `[role="tab"][data-value="${CSS.escape(value)}"]`,
      );
      if (!tab) return;
      const listRect = list.getBoundingClientRect();
      const tabRect = tab.getBoundingClientRect();
      const listCenter = listRect.left + listRect.width / 2;
      const tabCenter = tabRect.left + tabRect.width / 2;
      // Centering also leaves part of the neighboring tabs visible.
      list.scrollLeft += tabCenter - listCenter;
    };

    reveal();
    // The available width changes with the window and the side panels.
    const observer = new ResizeObserver(reveal);
    observer.observe(list);
    return () => observer.disconnect();
  }, [listRef, value]);
}
