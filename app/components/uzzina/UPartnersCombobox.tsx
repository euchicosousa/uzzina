import { useRef, useState } from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "~/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { useAppContext } from "~/contexts/AppContext";
import { cn } from "~/lib/utils";
import type { Partner } from "~/types";
import { getFormattedPartnersName } from "~/utils";
import { AvatarGroup, AvatarGroupCount } from "~/components/ui/avatar";
import { UAvatar } from "./UAvatar";
import {
  UComboboxTrigger,
  getTriggerAvatarPadding,
  getTriggerAvatarSize,
  type UComboboxTriggerProps,
} from "./UComboboxTrigger";

export interface UPartnersComboboxProps {
  selectedPartners?: string[];
  onSelect?: (partners: string[]) => void;
  tabIndex?: number;
  showText?: boolean;
  variant?: UComboboxTriggerProps["variant"];
  size?: UComboboxTriggerProps["size"];
  disabled?: boolean;
  allowAll?: boolean;
  selectionMode?: "single" | "multiple";
  availablePartners?: Partner[];
}

export function UPartnersCombobox({
  selectedPartners = [],
  onSelect,
  tabIndex,
  showText,
  variant,
  size,
  disabled = false,
  allowAll = false,
  selectionMode = "multiple",
  availablePartners,
}: UPartnersComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const shiftKeyRef = useRef(false);
  const { partners: contextPartners } = useAppContext();
  const partners = availablePartners ?? contextPartners;
  const currentPartners = selectedPartners
    .map((slug) => partners.find((partner) => partner.slug === slug))
    .filter((partner): partner is Partner => partner !== undefined);
  const hasSelection = currentPartners.length > 0;
  const footerAvatarSize = getTriggerAvatarSize(size);
  const emptyLabel =
    selectionMode === "single"
      ? "Escolher parceiro"
      : allowAll
        ? "Todos os parceiros"
        : "Parceiros";
  const selectionLabel =
    getFormattedPartnersName(currentPartners) || emptyLabel;

  const handleSelect = (slug: string, isShiftPressed: boolean) => {
    let newPartners: string[];
    if (selectionMode === "single" || isShiftPressed) {
      newPartners = [slug];
      setIsOpen(false);
    } else {
      newPartners = selectedPartners.includes(slug)
        ? selectedPartners.filter((s) => s !== slug)
        : [...selectedPartners, slug];
    }
    onSelect?.(newPartners);
  };

  return (
    <Popover
      open={isOpen && !disabled}
      onOpenChange={(open) => !disabled && setIsOpen(open)}
    >
      <PopoverTrigger
        render={
          <UComboboxTrigger
            aria-label={
              allowAll && !showText
                ? `Filtrar por parceiros: ${selectionLabel}`
                : selectionLabel
            }
            className={cn(
              allowAll &&
                showText &&
                (variant ?? "ghost") === "ghost" &&
                "w-40 max-w-full min-w-0 shrink gap-3",
              getTriggerAvatarPadding(size),
            )}
            disabled={disabled}
            tabIndex={tabIndex}
            title={selectionLabel}
            size={size}
            variant={variant}
          />
        }
      >
        {hasSelection ? (
          <AvatarGroup
            title={currentPartners.map((p) => p.short).join(", ")}
          >
            {currentPartners.slice(0, 2).map((partner) => (
              <UAvatar
                key={partner.id}
                id={partner.id}
                fallback={partner?.short}
                image={partner.image}
                backgroundColor={partner?.colors[0]}
                color={partner?.colors[1]}
                size={footerAvatarSize}
              />
            ))}
            {currentPartners.length > 2 && (
              <AvatarGroupCount>+{currentPartners.length - 2}</AvatarGroupCount>
            )}
          </AvatarGroup>
        ) : (
          <UAvatar fallback="P" size={footerAvatarSize} />
        )}
        {showText && (
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">
            {hasSelection
              ? getFormattedPartnersName(currentPartners)
              : emptyLabel}
          </div>
        )}
      </PopoverTrigger>

      <PopoverContent className="w-72 overflow-hidden p-0">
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
          <CommandInput placeholder="Procurar parceiro..." />
          <CommandList>
            <CommandEmpty>Nenhum parceiro encontrado.</CommandEmpty>
            <CommandGroup>
              {allowAll && (
                <CommandItem
                  value="Todos os parceiros"
                  data-checked={
                    selectedPartners.length === 0 ? "true" : undefined
                  }
                  onSelect={() => {
                    onSelect?.([]);
                    setIsOpen(false);
                  }}
                >
                  Todos os parceiros
                </CommandItem>
              )}
              {partners.map((partner) => (
                <CommandItem
                  key={partner.id}
                  className="flex cursor-pointer items-center gap-2"
                  data-checked={
                    selectedPartners.includes(partner.slug) ? "true" : undefined
                  }
                  value={`${partner.title} ${partner.slug}`}
                  onSelect={() =>
                    handleSelect(partner.slug, shiftKeyRef.current)
                  }
                >
                  <UAvatar
                    backgroundColor={partner.colors[0]}
                    color={partner.colors[1]}
                    fallback={partner.short}
                    image={partner.image}
                    size="sm"
                  />
                  <span className="truncate">{partner.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
