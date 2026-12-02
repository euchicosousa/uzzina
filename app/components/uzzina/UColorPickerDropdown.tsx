import {
  Fragment,
  isValidElement,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import type { VariantProps } from "class-variance-authority";
import { Button, type buttonVariants } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { Separator } from "~/components/ui/separator";
import { cn } from "~/lib/utils";
import type { Partner } from "~/types";
import { normalizeHexColor, safeColor } from "~/utils/uzzina-utils";

export type ColorFormat = "hex" | "rgb" | "hsl" | "hsb";

export interface ColorSwatchGroup {
  id: string;
  label?: string;
  colors: string[];
}

type ButtonStyleProps = VariantProps<typeof buttonVariants>;

export interface UColorPickerDropdownProps {
  /** Cor confirmada (ex: #2563EB) */
  value?: string;
  defaultValue?: string;
  /** Chamado apenas quando uma cor válida diferente da anterior for confirmada */
  onChange?: (color: string) => void;
  /** Grupos de swatches por parceiro ou categoria */
  groups?: ColorSwatchGroup[];
  /** Parceiros da ação (atalho de conveniência que gera os grupos automaticamente) */
  partners?: Partner[];
  /** Trigger personalizado (se não informado, usa Button padrão) */
  trigger?: ReactNode;
  variant?: ButtonStyleProps["variant"];
  size?: ButtonStyleProps["size"];
  popoverSize?: "sm" | "default" | "lg";
  disabled?: boolean;
  tabIndex?: number;
  "aria-label"?: string;
  className?: string;
}

const HEX_PATTERN = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

function toUpperHex(hexStr?: string | null): string {
  return safeColor(hexStr ?? "#2563EB").toUpperCase();
}

function getSwatchSizeClass(size: ButtonStyleProps["size"]) {
  return size === "xs"
    ? "size-3"
    : size === "sm" || size === "icon-sm" || size === "icon-xs"
      ? "size-4"
      : "size-5";
}

function getPopoverWidthClass(popoverSize: "sm" | "default" | "lg") {
  if (popoverSize === "sm") return "w-56";
  if (popoverSize === "lg") return "w-80";
  return "w-64";
}

export function UColorPickerDropdown({
  value,
  defaultValue,
  onChange,
  groups,
  partners,
  trigger,
  variant = "ghost",
  size = "sm",
  popoverSize = "default",
  disabled,
  tabIndex,
  "aria-label": ariaLabel = "Seletor de cor",
  className,
}: UColorPickerDropdownProps) {
  const normalizedIncoming = useMemo(
    () => toUpperHex(value ?? defaultValue ?? "#2563EB"),
    [value, defaultValue],
  );

  const [colorHex, setColorHex] = useState<string>(normalizedIncoming);
  const [hexDraft, setHexDraft] = useState<string>(normalizedIncoming);
  const [isDraftInvalid, setIsDraftInvalid] = useState(false);

  const prevIncomingRef = useRef(normalizedIncoming);
  const lastEmittedHexRef = useRef<string>(normalizedIncoming);

  // Sync when the external value changes
  if (normalizedIncoming !== prevIncomingRef.current) {
    prevIncomingRef.current = normalizedIncoming;
    lastEmittedHexRef.current = normalizedIncoming;
    setColorHex(normalizedIncoming);
    setHexDraft(normalizedIncoming);
    setIsDraftInvalid(false);
  }

  const activeHexLower = colorHex.toLowerCase();

  // Groups derived from partners or passed directly
  const effectiveGroups = useMemo<ColorSwatchGroup[]>(() => {
    if (groups) return groups;
    if (partners) {
      return partners
        .filter((p) => p.colors && p.colors.length > 0)
        .map((p) => ({
          id: p.id || p.slug,
          label: p.short || p.title || "Parceiro",
          colors: (p.colors ?? []).map((c) => safeColor(c)),
        }));
    }
    return [];
  }, [groups, partners]);

  // Valid groups (ignores partner without colors)
  const validGroups = useMemo(
    () =>
      effectiveGroups
        .map((g) => ({
          ...g,
          colors: (g.colors ?? []).filter((c) => Boolean(c?.trim())),
        }))
        .filter((g) => g.colors.length > 0),
    [effectiveGroups],
  );

  // Commit color: only emits if valid and different from last emitted value
  const commitHex = (rawHex: string) => {
    const nextHex = toUpperHex(rawHex);
    setColorHex(nextHex);
    setHexDraft(nextHex);
    setIsDraftInvalid(false);
    if (nextHex !== lastEmittedHexRef.current) {
      lastEmittedHexRef.current = nextHex;
      onChange?.(nextHex);
    }
  };

  const handleHexInputChange = (rawText: string) => {
    setHexDraft(rawText);
    const trimmed = rawText.trim();
    const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
    if (HEX_PATTERN.test(withHash)) {
      const normalized = normalizeHexColor(withHash).toUpperCase();
      setColorHex(normalized);
      setIsDraftInvalid(false);
      if (normalized !== lastEmittedHexRef.current) {
        lastEmittedHexRef.current = normalized;
        onChange?.(normalized);
      }
    } else {
      setIsDraftInvalid(true);
    }
  };

  const handleHexInputBlur = () => {
    if (isDraftInvalid) {
      setHexDraft(colorHex);
      setIsDraftInvalid(false);
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setHexDraft(colorHex);
      setIsDraftInvalid(false);
      if (colorHex !== lastEmittedHexRef.current) {
        lastEmittedHexRef.current = colorHex;
        onChange?.(colorHex);
      }
    }
  };

  const isIconOnly = size ? size.startsWith("icon") : false;

  return (
    <Popover onOpenChange={handleOpenChange}>
      {trigger ? (
        isValidElement(trigger) ? (
          <PopoverTrigger
            disabled={disabled}
            render={trigger as ReactElement}
          />
        ) : (
          <PopoverTrigger disabled={disabled}>{trigger}</PopoverTrigger>
        )
      ) : (
        <PopoverTrigger
          disabled={disabled}
          render={
            <Button
              aria-label={ariaLabel}
              className={cn(
                "cursor-pointer",
                className,
                size === "icon-xs" && "w-auto min-w-6 px-1",
                size === "icon-sm" && "w-auto min-w-8 px-2",
                size === "icon" && "w-auto min-w-10 px-2",
                size === "icon-lg" && "w-auto min-w-12 px-2",
              )}
              disabled={disabled}
              size={size}
              tabIndex={tabIndex}
              type="button"
              variant={variant}
            />
          }
        >
          {isIconOnly ? (
            <div
              className={cn(
                getSwatchSizeClass(size),
                "rounded-full border border-border shadow-xs",
              )}
              style={{ backgroundColor: colorHex }}
            />
          ) : (
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  getSwatchSizeClass(size),
                  "rounded-full border border-border shadow-xs",
                )}
                style={{ backgroundColor: colorHex }}
              />
              <span className="font-mono text-xs text-foreground uppercase">
                {colorHex}
              </span>
            </div>
          )}
        </PopoverTrigger>
      )}

      <PopoverContent
        className={cn(
          "flex flex-col gap-3 p-3",
          getPopoverWidthClass(popoverSize),
        )}
      >
        {/* 1. Partner color swatches grouped with vertical separators */}
        {validGroups.length > 0 && (
          <div
            aria-label="Cores dos parceiros"
            className="flex w-full flex-wrap items-center gap-1"
            role="group"
          >
            {validGroups.map((group, groupIdx) => (
              <Fragment key={group.id}>
                {groupIdx > 0 && (
                  <Separator
                    className="mx-1 h-5 self-center"
                    orientation="vertical"
                  />
                )}
                {group.colors.map((hex, idx) => {
                  const swatchId = `${group.id}__${idx}__${hex}`;
                  const isActive = hex.toLowerCase() === activeHexLower;
                  return (
                    <Button
                      key={swatchId}
                      aria-label={`Cor ${hex}`}
                      aria-pressed={isActive}
                      onClick={() => commitHex(hex)}
                      size="icon-sm"
                      type="button"
                      variant={isActive ? "secondary" : "ghost"}
                    >
                      <span
                        className={cn(
                          "size-5 rounded-full border border-border",
                          isActive && "ring-2 ring-primary ring-offset-1",
                        )}
                        style={{ backgroundColor: hex }}
                      />
                    </Button>
                  );
                })}
              </Fragment>
            ))}
          </div>
        )}

        {/* 2. Native color picker + Hex Input */}
        <div
          className={cn(
            "flex items-center gap-2",
            validGroups.length > 0 && "border-t border-border pt-3",
          )}
        >
          <input
            aria-label="Selecionar cor"
            className="h-9 w-11 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
            onChange={(e) => commitHex(e.target.value)}
            type="color"
            value={colorHex}
          />
          <Input
            aria-invalid={isDraftInvalid ? "true" : undefined}
            aria-label="Código Hex da Cor"
            className="h-9 flex-1 font-mono text-xs uppercase"
            maxLength={7}
            onBlur={handleHexInputBlur}
            onChange={(e) => handleHexInputChange(e.target.value)}
            placeholder="#000000"
            type="text"
            value={hexDraft}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
