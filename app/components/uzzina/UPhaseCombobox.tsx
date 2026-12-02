import { FilterIcon } from "lucide-react";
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
import { PHASES, type PHASE_TYPE } from "~/lib/CONSTANTS";
import { cn } from "~/lib/utils";
import {
  UComboboxTrigger,
  getTriggerContentSizeClass,
  getTriggerPhaseIconSize,
  type UComboboxTriggerProps,
} from "./UComboboxTrigger";
import { UPhaseIcon } from "./UPhaseIcon";

const DEFAULT_SELECTED_PHASES: string[] = [];

function MultiPhaseTrigger({
  tabIndex,
  currentPhases,
  hasRealSelection,
  showText,
  disabled,
  variant,
  size,
  ...props
}: Omit<UComboboxTriggerProps, "children"> & {
  currentPhases: PHASE_TYPE[];
  hasRealSelection: boolean;
  showText?: boolean;
}) {
  return (
    <UComboboxTrigger
      disabled={disabled}
      tabIndex={tabIndex}
      title={
        !hasRealSelection
          ? "Filtrar por fase"
          : currentPhases.map((s) => s.title).join(" • ")
      }
      size={size}
      variant={variant}
      {...props}
    >
      {!hasRealSelection ? (
        <>
          <FilterIcon />
          {showText && (
            <span className="overflow-hidden text-ellipsis whitespace-nowrap">
              Fases
            </span>
          )}
        </>
      ) : (
        <>
          <div className="flex -space-x-2">
            {currentPhases.map((s) => (
              <div
                key={s.slug}
                className={cn(
                  getTriggerContentSizeClass(size),
                  "rounded-full border",
                )}
                style={{
                  backgroundColor: s.color,
                }}
              />
            ))}
          </div>
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">
            {currentPhases.map((s) => s.title).join(", ")}
          </div>
        </>
      )}
    </UComboboxTrigger>
  );
}

function SinglePhaseTrigger({
  tabIndex,
  showText,
  iconVariant,
  currentPhase,
  disabled,
  variant,
  size,
  ...props
}: Omit<UComboboxTriggerProps, "children"> & {
  showText?: boolean;
  iconVariant?: "progress" | "icon";
  currentPhase: PHASE_TYPE;
}) {
  return (
    <UComboboxTrigger
      aria-label={
        !showText ? `Fase: ${currentPhase?.title ?? "Sem fase"}` : undefined
      }
      disabled={disabled}
      tabIndex={tabIndex}
      title={`Fase: ${currentPhase?.title}`}
      size={size}
      variant={variant}
      {...props}
    >
      {!showText ? (
        <UPhaseIcon
          phase={currentPhase as PHASE_TYPE}
          size={getTriggerPhaseIconSize(size)}
          variant={iconVariant}
        />
      ) : (
        <>
          <div
            className={cn(
              size === "xs" ? "size-1.5" : "size-2",
              "rounded-full",
            )}
            style={{
              backgroundColor: currentPhase?.color,
            }}
          />
          {currentPhase?.title}
        </>
      )}
    </UComboboxTrigger>
  );
}

export interface UPhaseComboboxProps {
  selectedPhase?: string | null;
  selectedPhases?: string[];
  onSelect?: (value: { phase?: string; phases: string[] }) => void;
  isMulti?: boolean;
  tabIndex?: number;
  showText?: boolean;
  iconVariant?: "progress" | "icon";
  disabled?: boolean;
  variant?: UComboboxTriggerProps["variant"];
  size?: UComboboxTriggerProps["size"];
}

export function UPhaseCombobox({
  selectedPhase,
  selectedPhases = DEFAULT_SELECTED_PHASES,
  onSelect,
  isMulti = false,
  tabIndex,
  showText = true,
  iconVariant = "progress",
  disabled = false,
  variant,
  size,
}: UPhaseComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const shiftKeyRef = useRef(false);
  const PHASES_LIST = Object.values(PHASES);
  const phasesList = PHASES_LIST;

  // Determine current phase(s) for the trigger
  const hasRealSelection =
    isMulti && selectedPhases.length > 0 && !selectedPhases.includes("all");
  let currentPhases = phasesList.filter((phase) =>
    isMulti
      ? selectedPhases.includes(phase.slug)
      : selectedPhase === phase.slug,
  );

  // Fallback when none matches (e.g. initial state)
  if (currentPhases.length === 0 && !isMulti) {
    currentPhases = [PHASES_LIST[0]];
  }

  const handleSelect = (slug: string, isShiftPressed: boolean) => {
    if (isMulti) {
      if (slug === "all") {
        onSelect?.({
          phases: ["all"],
        });
      } else {
        if (isShiftPressed) {
          onSelect?.({
            phases: [slug],
          });
        } else {
          const activeSelections = selectedPhases.filter((s) => s !== "all");
          const next = activeSelections.includes(slug)
            ? activeSelections.filter((s) => s !== slug)
            : [...activeSelections, slug];
          onSelect?.({
            phases: next.length === 0 ? ["all"] : next,
          });
        }
      }
    } else {
      onSelect?.({
        phase: slug,
        phases: [slug],
      });
      setIsOpen(false);
    }
  };

  return (
    <Popover
      open={isOpen && !disabled}
      onOpenChange={(open) => !disabled && setIsOpen(open)}
    >
      <PopoverTrigger
        render={
          isMulti ? (
            <MultiPhaseTrigger
              currentPhases={currentPhases}
              disabled={disabled}
              hasRealSelection={hasRealSelection}
              showText
              size={size}
              tabIndex={tabIndex}
              variant={variant}
            />
          ) : (
            <SinglePhaseTrigger
              currentPhase={currentPhases[0]}
              disabled={disabled}
              iconVariant={iconVariant}
              showText={showText}
              tabIndex={tabIndex}
              size={size}
              variant={variant}
            />
          )
        }
      />
      <PopoverContent className="w-56 overflow-hidden p-0">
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
          <CommandInput placeholder="Procurar fase..." />

          <CommandList>
            <CommandEmpty>Nenhuma fase encontrada.</CommandEmpty>
            <CommandGroup>
              {isMulti && (
                <>
                  <CommandItem
                    value="Todas as fases"
                    data-checked={
                      selectedPhases.includes("all") ||
                      selectedPhases.length === 0
                        ? "true"
                        : undefined
                    }
                    onSelect={() => handleSelect("all", shiftKeyRef.current)}
                  >
                    <div className="size-4 rounded-full border bg-muted" />
                    <span className="truncate">Todas as fases</span>
                  </CommandItem>
                  <CommandSeparator />
                </>
              )}

              {phasesList.map((phase) => {
                const isSelected = isMulti
                  ? selectedPhases.includes(phase.slug)
                  : selectedPhase === phase.slug;

                return (
                  <CommandItem
                    key={phase.slug}
                    className="flex cursor-pointer items-center gap-2"
                    data-checked={isSelected ? "true" : undefined}
                    value={`${phase.title} ${phase.slug}`}
                    onSelect={() =>
                      handleSelect(phase.slug, shiftKeyRef.current)
                    }
                  >
                    <UPhaseIcon phase={phase as PHASE_TYPE} variant="icon" />
                    <span className="truncate">{phase.title}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
