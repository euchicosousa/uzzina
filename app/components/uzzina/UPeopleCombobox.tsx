import { useQuery } from "@tanstack/react-query";
import { User2Icon, ZapIcon } from "lucide-react";
import { useRef, useState } from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "~/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { useAppContext } from "~/contexts/AppContext";
import { QUERY_KEYS } from "~/lib/query-keys";
import { fetchPeople } from "~/lib/supabase.queries";
import { cn } from "~/lib/utils";
import type { Partner, Person } from "~/types";
import { getFormattedPeopleName } from "~/utils";
import { AvatarGroup, AvatarGroupCount } from "~/components/ui/avatar";
import { UAvatar } from "./UAvatar";
import {
  UComboboxTrigger,
  getTriggerAvatarPadding,
  getTriggerAvatarSize,
  getTriggerContentSizeClass,
  type UComboboxTriggerProps,
} from "./UComboboxTrigger";

export type PeopleComboboxMode = "responsibles" | "sprint";

type PeopleComboboxPlacement =
  | "top"
  | "top start"
  | "top end"
  | "bottom"
  | "bottom start"
  | "bottom end"
  | "left"
  | "left top"
  | "left bottom"
  | "right"
  | "right top"
  | "right bottom";

function parsePopoverPlacement(placement?: PeopleComboboxPlacement): {
  side: "top" | "bottom" | "left" | "right";
  align: "start" | "center" | "end";
} {
  if (!placement) return { side: "bottom", align: "center" };
  const [rawSide, rawAlign] = placement.split(" ");
  const side =
    rawSide === "top" ||
    rawSide === "bottom" ||
    rawSide === "left" ||
    rawSide === "right"
      ? rawSide
      : "bottom";
  const align =
    rawAlign === "start" || rawAlign === "top"
      ? "start"
      : rawAlign === "end" || rawAlign === "bottom"
        ? "end"
        : "center";
  return { side, align };
}

export interface UPeopleComboboxProps {
  /**
   * Operational mode:
   * - "responsibles": multi-select keeps popover open and updates the responsibles list.
   * - "sprint": selection closes popover; adding someone outside responsibles adds to both;
   *   removing from sprint preserves responsibility; Shift makes only sprint exclusive.
   */
  mode?: PeopleComboboxMode;
  /** Shorthand boolean equivalent for mode="sprint" */
  isSprint?: boolean;

  /** Active partners used to filter available people */
  currentPartners?: Partner[];

  /** Selected user IDs in active mode (sprints in sprint mode, responsibles in responsibles mode) */
  selected?: string[];
  /** Explicit alias for selected in responsibles mode */
  selectedResponsibles?: string[];
  /** Explicit alias for selected in sprint mode */
  selectedSprints?: string[];

  /**
   * Responsibles list.
   * Used in sprint mode to categorize users and update responsibles when adding sprint users.
   */
  responsibles?: string[];

  /**
   * Selection callback:
   * - Responsibles mode: called with (newResponsibles, newResponsibles).
   * - Sprint mode: called with (newSprints, newResponsibles).
   */
  onSelect?: (
    selected: string[],
    responsibles: string[],
  ) => void | Promise<void>;

  disabled?: boolean;
  tabIndex?: number;
  variant?: UComboboxTriggerProps["variant"];
  size?: UComboboxTriggerProps["size"];
  className?: string;
  placement?: PeopleComboboxPlacement;
  placeholder?: string;
  "aria-label"?: string;
  title?: string;
  clampAt?: number;
}

export function UPeopleCombobox({
  mode = "responsibles",
  isSprint = false,
  currentPartners,
  selected,
  selectedResponsibles,
  selectedSprints,
  responsibles,
  onSelect,
  disabled = false,
  tabIndex,
  variant,
  size,
  className,
  placement,
  placeholder,
  "aria-label": ariaLabelProp,
  title: titleProp,
  clampAt,
}: UPeopleComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const shiftKeyRef = useRef(false);
  const { person } = useAppContext();
  const isSprintMode = mode === "sprint" || Boolean(isSprint);

  const { data: allPeople = [] } = useQuery({
    queryKey: QUERY_KEYS.people(person?.user_id ?? ""),
    queryFn: fetchPeople,
    staleTime: 30 * 60 * 1000,
    enabled: Boolean(person?.user_id),
  });

  const availablePeople = currentPartners
    ? allPeople.filter((p: Person) =>
        currentPartners.some((partner) =>
          partner.users_ids?.includes(p.user_id),
        ),
      )
    : allPeople;

  const rawSelected = isSprintMode
    ? (selectedSprints ?? selected ?? [])
    : (selectedResponsibles ?? selected ?? []);
  const selectedUnique = Array.from(new Set(rawSelected));

  const responsiblesList = Array.from(
    new Set(responsibles ?? (isSprintMode ? [] : selectedUnique)),
  );

  const responsiblePeople = availablePeople.filter((p: Person) =>
    responsiblesList.includes(p.user_id),
  );
  const nonResponsiblePeople = availablePeople.filter(
    (p: Person) => !responsiblesList.includes(p.user_id),
  );

  const currentSelectedPeople = selectedUnique
    .map((userId) => allPeople.find((p: Person) => p.user_id === userId))
    .filter((p): p is Person => p !== undefined);

  const isIconOnly = typeof size === "string" && size.startsWith("icon");
  const avatarSize = getTriggerAvatarSize(size);
  const contentSizeClass = getTriggerContentSizeClass(size);
  const Icon = isSprintMode ? ZapIcon : User2Icon;
  const defaultLabel = isSprintMode ? "Sprints" : "Responsáveis";
  const defaultTitle =
    currentSelectedPeople.length > 0
      ? getFormattedPeopleName(currentSelectedPeople)
      : defaultLabel;

  const inputPlaceholder =
    placeholder ??
    (isSprintMode
      ? "Procurar usuário para sprint..."
      : "Procurar responsável...");
  const emptyText = isSprintMode
    ? "Nenhum usuário encontrado."
    : "Nenhum responsável encontrado.";

  const effectiveVariant = variant ?? (isSprintMode ? "ghost" : "link");
  const triggerPadding =
    effectiveVariant === "link" || isIconOnly
      ? undefined
      : getTriggerAvatarPadding(size);

  const { side, align } = parsePopoverPlacement(
    placement ?? (isSprintMode ? "bottom end" : undefined),
  );

  const handleSelect = (userId: string, isShiftPressed: boolean) => {
    if (isSprintMode) {
      if (isShiftPressed) {
        const nextSprints = [userId];
        const nextResponsibles = responsiblesList.includes(userId)
          ? responsiblesList
          : [...responsiblesList, userId];
        onSelect?.(nextSprints, nextResponsibles);
        setIsOpen(false);
      } else {
        let nextSprints = [...selectedUnique];
        const nextResponsibles = [...responsiblesList];
        if (nextSprints.includes(userId)) {
          nextSprints = nextSprints.filter((id) => id !== userId);
        } else {
          nextSprints.push(userId);
          if (!nextResponsibles.includes(userId)) {
            nextResponsibles.push(userId);
          }
        }
        onSelect?.(nextSprints, nextResponsibles);
        setIsOpen(false);
      }
    } else {
      let nextResponsibles: string[];
      if (isShiftPressed) {
        nextResponsibles = [userId];
        setIsOpen(false);
      } else {
        nextResponsibles = selectedUnique.includes(userId)
          ? selectedUnique.filter((slug) => slug !== userId)
          : [...selectedUnique, userId];
      }
      onSelect?.(nextResponsibles, nextResponsibles);
    }
  };

  const renderCommandItem = (targetPerson: Person) => {
    const isSelected = selectedUnique.includes(targetPerson.user_id);
    const itemLabel = isSprintMode
      ? `${targetPerson.name}${targetPerson.surname ? ` ${targetPerson.surname}` : ""}`
      : targetPerson.name;

    return (
      <CommandItem
        key={targetPerson.id}
        className="flex cursor-pointer items-center gap-2"
        data-checked={isSelected ? "true" : undefined}
        value={`${targetPerson.name} ${targetPerson.surname ?? ""} ${targetPerson.id}`}
        onSelect={() => handleSelect(targetPerson.user_id, shiftKeyRef.current)}
      >
        <UAvatar
          fallback={isSprintMode ? targetPerson.short : targetPerson.name}
          image={targetPerson.image}
          size="sm"
        />
        <span className="truncate">{itemLabel}</span>
      </CommandItem>
    );
  };

  return (
    <Popover
      open={isOpen && !disabled}
      onOpenChange={(open) => !disabled && setIsOpen(open)}
    >
      <PopoverTrigger
        render={
          <UComboboxTrigger
            aria-label={ariaLabelProp ?? defaultLabel}
            className={cn(triggerPadding, className)}
            disabled={disabled}
            size={size}
            tabIndex={tabIndex}
            title={titleProp ?? defaultTitle}
            variant={effectiveVariant}
          />
        }
      >
        {isIconOnly ? (
          currentSelectedPeople.length > 0 ? (
            <AvatarGroup
              title={currentSelectedPeople.map((p) => p.short).join(", ")}
            >
              {currentSelectedPeople.slice(0, clampAt ?? 2).map((p) => (
                <UAvatar
                  key={p.id}
                  id={p.id}
                  fallback={p.short}
                  image={p.image}
                  size={avatarSize}
                />
              ))}
              {currentSelectedPeople.length > (clampAt ?? 2) && (
                <AvatarGroupCount>
                  +{currentSelectedPeople.length - (clampAt ?? 2)}
                </AvatarGroupCount>
              )}
            </AvatarGroup>
          ) : (
            <Icon className={contentSizeClass} />
          )
        ) : (
          <div className="flex items-center gap-2 overflow-hidden">
            {currentSelectedPeople.length === 0 ? (
              <>
                <Icon className={contentSizeClass} />
                <span className="truncate">{defaultLabel}</span>
              </>
            ) : (
              <>
                <AvatarGroup
                  title={currentSelectedPeople.map((p) => p.short).join(", ")}
                >
                  {currentSelectedPeople
                    .slice(0, clampAt ?? currentSelectedPeople.length)
                    .map((p) => (
                      <UAvatar
                        key={p.id}
                        id={p.id}
                        fallback={p.short}
                        image={p.image}
                        size={avatarSize}
                      />
                    ))}
                  {clampAt !== undefined &&
                    currentSelectedPeople.length > clampAt && (
                      <AvatarGroupCount>
                        +{currentSelectedPeople.length - clampAt}
                      </AvatarGroupCount>
                    )}
                </AvatarGroup>
                <div className="truncate">
                  {currentSelectedPeople.length > 1
                    ? currentSelectedPeople.map((p) => p.name).join(", ")
                    : `${currentSelectedPeople[0]?.name} ${currentSelectedPeople[0]?.surname}`}
                </div>
              </>
            )}
          </div>
        )}
      </PopoverTrigger>

      <PopoverContent
        align={align}
        className="w-72 overflow-hidden p-0"
        side={side}
      >
        <Command
          onKeyDownCapture={(event) => {
            shiftKeyRef.current = event.shiftKey;
          }}
          onKeyUpCapture={(event) => {
            shiftKeyRef.current = event.shiftKey;
          }}
          onPointerDownCapture={(event) => {
            shiftKeyRef.current = event.shiftKey;
          }}
        >
          <CommandInput placeholder={inputPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            {isSprintMode ? (
              <>
                {responsiblePeople.length > 0 && (
                  <CommandGroup heading="Responsáveis">
                    {responsiblePeople.map((p) => renderCommandItem(p))}
                  </CommandGroup>
                )}

                {responsiblePeople.length > 0 &&
                  nonResponsiblePeople.length > 0 && <CommandSeparator />}

                {nonResponsiblePeople.length > 0 && (
                  <CommandGroup heading="Não estão na lista de responsáveis">
                    {nonResponsiblePeople.map((p) => renderCommandItem(p))}
                  </CommandGroup>
                )}
              </>
            ) : (
              <CommandGroup>
                {availablePeople.map((p) => renderCommandItem(p))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
