import { useSelectionActions } from "~/hooks/useMultiSelection";
import type { Action } from "~/types";
import { useMemo } from "react";
import type { DATE_TIME_DISPLAY, ORDER_BY } from "~/lib/CONSTANTS";
import { VARIANT } from "~/lib/CONSTANTS";
import { sortActions } from "~/utils";
import { cn } from "~/lib/utils";
import { getGridClasses } from "~/utils/uzzina-utils";
import { ActionItem, type ActionDisplayFlags } from "./ActionItem";
type ActionContainerProps = {
  actions: Action[];
  variant?: (typeof VARIANT)[keyof typeof VARIANT];
  columns?: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  displayFlags?: ActionDisplayFlags;
  dateTimeDisplay?: (typeof DATE_TIME_DISPLAY)[keyof typeof DATE_TIME_DISPLAY];
  orderBy?: (typeof ORDER_BY)[keyof typeof ORDER_BY];
  ascending?: boolean;
  scrollable?: boolean;
  isDraggable?: boolean;
  onClick?: (action: Action) => void;
};
const DEFAULT_DISPLAY_FLAGS: ActionDisplayFlags = {};
export function ActionContainer({
  actions,
  variant = VARIANT.line,
  columns = 1,
  displayFlags = DEFAULT_DISPLAY_FLAGS,
  dateTimeDisplay,
  orderBy,
  ascending,
  scrollable = true,
  isDraggable,
  onClick,
}: ActionContainerProps) {
  const renderedActions = sortActions(actions, orderBy, ascending);
  useSelectionActions(renderedActions);

  // Lógica de Gaps (Variantes)
  const gapClasses = useMemo(() => {
    const map = {
      block: "gap-2",
      content: "gap-x-4 gap-y-6",
    };
    return map[variant as keyof typeof map] ?? "gap-1";
  }, [variant]);

  // Lógica de Grid (Responsivo ou Automático)
  const gridClasses = useMemo(() => {
    return getGridClasses(columns);
  }, [columns]);

  return (
    <div
      className={cn(
        "relative",
        scrollable
          ? "scroll-fade scroll-fade-6 h-full overflow-y-auto px-2 pt-1 pb-6"
          : "p-1 pb-6",
      )}
    >
      <div className={cn(gapClasses, gridClasses, "relative")}>
        {renderedActions.map((action) => (
          <ActionItem
            key={action.id}
            action={action}
            dateTimeDisplay={dateTimeDisplay}
            displayFlags={displayFlags}
            isDraggable={isDraggable}
            onClick={onClick}
            variant={variant}
          />
        ))}
      </div>
    </div>
  );
}
