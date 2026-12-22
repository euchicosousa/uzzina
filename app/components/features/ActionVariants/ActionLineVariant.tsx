import type { PRIORITY } from "~/lib/CONSTANTS";
import { INTENT } from "~/lib/CONSTANTS";
import { cn } from "~/lib/utils";
import { UIcons } from "~/utils";
import type { ActionVariantRendererProps } from "./types";
import { ActionItemTitleInput } from "../ActionItemTitleInput";
import { UPhaseIcon } from "~/components/uzzina/UPhaseIcon";
import {
  ActionItemDateTimeDisplay,
  ActionItemPartners,
  ActionItemPriority,
  ActionItemResponsibles,
  ActionItemSprint,
} from "../ActionItemDetails";
import { AlertCircleIcon } from "lucide-react";
export function ActionLineVariant({
  action,
  currentPhase,
  currentCategory,
  currentPartners,
  currentResponsibles,
  showCategory,
  showResponsibles,
  showPartner,
  showPriority,
  isEditing,
  isLateShown,
  handleSetIsEditing,
  dateTimeDisplay,
  handleAction,
}: ActionVariantRendererProps) {
  return (
    <div className="flex w-full items-center justify-between gap-2 overflow-x-hidden py-1">
      <div className="flex w-full items-center gap-2 overflow-hidden">
        <div className="flex items-center gap-2">
          {isLateShown ? (
            <AlertCircleIcon className="size-4" />
          ) : (
            <UPhaseIcon phase={currentPhase} size="dot" />
          )}
        </div>
        <ActionItemSprint action={action} />
        <ActionItemTitleInput
          className="w-full lg:text-sm xl:text-base"
          isEditing={isEditing}
          onBlur={(title) => {
            handleAction({
              intent: INTENT.update_action,
              id: action.id,
              expectedUpdatedAt: action.updated_at,
              title,
            });
          }}
          setIsEditing={handleSetIsEditing}
          title={action.title}
        />
      </div>
      <div
        className={cn(
          "items-center gap-1",
          isEditing ? "hidden @md:flex" : "flex",
          dateTimeDisplay
            ? "transition-[transform,opacity] duration-150 ease-(--ease-out) group-hover/action:-translate-x-3 group-hover/action:opacity-0 motion-reduce:transition-none"
            : "",
        )}
      >
        {(showPartner || currentPartners.length > 1) && (
          <ActionItemPartners action={action} partners={currentPartners} />
        )}
        {showResponsibles && (
          <ActionItemResponsibles
            action={action}
            responsibles={currentResponsibles}
            size="xs"
          />
        )}
        {showPriority && (
          <ActionItemPriority priority={action.priority as PRIORITY} />
        )}
        {showCategory && (
          <UIcons
            className="vivid-ink size-4"
            color={currentCategory.color}
            slug={currentCategory.slug}
          />
        )}
      </div>
      {dateTimeDisplay && !isEditing && (
        <div className="pointer-events-none absolute right-0 flex justify-end overflow-hidden opacity-0 transition-[transform,opacity] duration-150 ease-(--ease-out) group-hover/action:-translate-x-3 group-hover/action:opacity-100 motion-reduce:transition-none @md:w-22">
          <ActionItemDateTimeDisplay
            action={action}
            dateTimeDisplay={dateTimeDisplay}
          />
        </div>
      )}
    </div>
  );
}
