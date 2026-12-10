import {
  CheckIcon,
  MonitorIcon,
  MoonIcon,
  RotateCcwIcon,
  SunIcon,
} from "lucide-react";
import { useAppearance } from "~/contexts/AppearanceContext";
import {
  DEFAULT_APPEARANCE,
  MENU_APPEARANCES,
  type AppearanceConfig,
  type ColorMode,
  type MenuAppearance,
} from "~/lib/shadcn-appearance";
import {
  UZZINA_BASES,
  UZZINA_PRIMARIES,
  getThemeBase,
  getThemePrimary,
  type ThemeBaseId,
  type ThemePrimaryId,
} from "~/lib/uzzina-themes";
import { cn } from "~/lib/utils";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";

const MENU_APPEARANCE_LABELS: Record<MenuAppearance, string> = {
  solid: "Sólido",
  translucent: "Translúcido",
};

const CARD_TOGGLE_CLASS =
  "h-auto w-full flex-col items-stretch justify-start gap-2 rounded-(--radius-base) border border-border bg-background p-2.5 text-left font-normal whitespace-normal transition-[border-color,box-shadow,background-color] duration-150 ease-(--ease-out) hover:bg-muted/50 data-pressed:border-primary data-pressed:bg-background data-pressed:ring-2 data-pressed:ring-primary/25";

function Section({
  title,
  description,
  badge,
  children,
}: {
  title: string;
  description?: string;
  badge?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="grid gap-0.5">
          <h5 className="text-sm font-semibold">{title}</h5>
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
        </div>
        {badge && (
          <Badge variant="secondary" className="shrink-0">
            {badge}
          </Badge>
        )}
      </div>
      {children}
    </div>
  );
}

export interface UAppearancePanelProps {
  value?: AppearanceConfig;
  onChange?: (next: AppearanceConfig) => void;
  onReset?: () => void;
}

export function UAppearancePanel({
  value,
  onChange,
  onReset,
}: UAppearancePanelProps = {}) {
  const {
    appearance: contextAppearance,
    resolvedMode,
    updateAppearance,
    resetAppearance,
  } = useAppearance();
  const appearance = value ?? contextAppearance;
  const handlePatch = (patch: Partial<AppearanceConfig>) => {
    if (onChange) {
      onChange({ ...appearance, ...patch });
    } else {
      updateAppearance(patch);
    }
  };
  const handleReset = () => {
    if (onReset) {
      onReset();
    } else if (onChange) {
      onChange({ ...DEFAULT_APPEARANCE });
    } else {
      resetAppearance();
    }
  };
  const currentBase = getThemeBase(appearance.baseColor);
  const currentPrimary = getThemePrimary(appearance.primaryColor);

  return (
    <div className="grid gap-8">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="grid gap-0.5">
          <h4 className="text-base font-semibold">Aparência</h4>
          <p className="text-sm text-muted-foreground">
            {onChange
              ? "As alterações entram em prévia na hora e são salvas ao clicar em Salvar."
              : "Escolha visualmente cada detalhe — as alterações entram em tempo real."}
          </p>
        </div>
        <Button variant="outline" size="sm" type="button" onClick={handleReset}>
          <RotateCcwIcon />
          Restaurar padrão
        </Button>
      </div>

      {/* 1. Modo de cor */}
      <Section
        title="Modo de cor"
        description="Alterna entre claro, escuro ou acompanha o sistema."
      >
        <ToggleGroup
          value={[appearance.mode]}
          onValueChange={(values) => {
            const next = values[0] as ColorMode | undefined;
            if (next) handlePatch({ mode: next });
          }}
          className="grid w-full grid-cols-3 gap-2"
        >
          {(
            [
              {
                value: "light",
                label: "Claro",
                icon: SunIcon,
                bg: "bg-white",
                card: "bg-neutral-100",
                bar: "bg-neutral-900",
              },
              {
                value: "dark",
                label: "Escuro",
                icon: MoonIcon,
                bg: "bg-neutral-950",
                card: "bg-neutral-800",
                bar: "bg-neutral-100",
              },
              {
                value: "system",
                label: "Sistema",
                icon: MonitorIcon,
                bg: "bg-gradient-to-r from-white from-50% to-neutral-950 to-50%",
                card: "bg-neutral-400/50",
                bar: "bg-primary",
              },
            ] as const
          ).map(({ value, label, icon: Icon, bg, card, bar }) => (
            <ToggleGroupItem
              key={value}
              value={value}
              aria-label={label}
              className={CARD_TOGGLE_CLASS}
            >
              <div
                className={cn(
                  "flex h-12 w-full flex-col justify-between overflow-hidden rounded-(--u-radius-sm) border border-border/70 p-2",
                  bg,
                )}
              >
                <div className="flex items-center gap-1">
                  <span className={cn("h-1.5 w-6 rounded-full", bar)} />
                  <span className={cn("h-1.5 w-3 rounded-full", card)} />
                </div>
                <div className="flex gap-1">
                  <span className={cn("h-3 flex-1 rounded-sm", card)} />
                  <span className={cn("h-3 w-5 rounded-sm", bar)} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-1 px-0.5">
                <span className="flex items-center gap-1.5 text-xs font-medium">
                  <Icon className="size-3.5" />
                  {label}
                </span>
                {appearance.mode === value && (
                  <CheckIcon className="size-3.5 text-primary" />
                )}
              </div>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Section>

      {/* 2. Base neutra (8) */}
      <Section
        title="Base neutra"
        description="Define fundo, cartões, popovers, bordas e botões secundários."
        badge={currentBase.label}
      >
        <ToggleGroup
          value={[appearance.baseColor]}
          onValueChange={(values) => {
            const next = values[0] as ThemeBaseId | undefined;
            if (next) handlePatch({ baseColor: next });
          }}
          className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {UZZINA_BASES.map((base) => {
            const vars = base[resolvedMode];
            const isActive = appearance.baseColor === base.id;
            return (
              <ToggleGroupItem
                key={base.id}
                value={base.id}
                aria-label={base.label}
                className={CARD_TOGGLE_CLASS}
              >
                <div
                  className="flex h-11 w-full items-center gap-1.5 rounded-(--u-radius-sm) border p-1.5"
                  style={{
                    backgroundColor: vars.background,
                    borderColor: vars.border,
                  }}
                >
                  <span
                    className="h-full flex-1 rounded-sm border"
                    style={{
                      backgroundColor: vars.card,
                      borderColor: vars.border,
                    }}
                  />
                  <span
                    className="h-full w-4 rounded-sm"
                    style={{ backgroundColor: vars.secondary }}
                  />
                  <span
                    className="h-full w-4 rounded-sm border"
                    style={{
                      backgroundColor: vars.popover,
                      borderColor: vars.border,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between gap-1 px-0.5">
                  <span className="truncate text-xs font-medium">
                    {base.label}
                  </span>
                  {isActive && (
                    <CheckIcon className="size-3.5 shrink-0 text-primary" />
                  )}
                </div>
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
      </Section>

      {/* 3. Cor principal (10) */}
      <Section
        title="Cor principal"
        description="Cor de destaque para botões principais, seleções e anel de foco."
        badge={currentPrimary.label}
      >
        <ToggleGroup
          value={[appearance.primaryColor]}
          onValueChange={(values) => {
            const next = values[0] as ThemePrimaryId | undefined;
            if (next) handlePatch({ primaryColor: next });
          }}
          className="grid w-full grid-cols-2 gap-2 sm:grid-cols-5"
        >
          {UZZINA_PRIMARIES.map((primary) => {
            const vars = primary[resolvedMode];
            const isActive = appearance.primaryColor === primary.id;
            return (
              <ToggleGroupItem
                key={primary.id}
                value={primary.id}
                aria-label={primary.label}
                className={CARD_TOGGLE_CLASS}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="flex size-7 shrink-0 items-center justify-center rounded-full border border-foreground/15"
                    style={{
                      backgroundColor: vars.primary,
                      color: vars["primary-foreground"],
                    }}
                  >
                    {isActive && <CheckIcon className="size-3.5" />}
                  </span>
                  <span className="truncate text-xs font-medium">
                    {primary.label}
                  </span>
                </div>
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
      </Section>

      {/* 4. Menus flutuantes */}
      <Section
        title="Menus flutuantes"
        description="Aparência de menus suspensos e seletores."
        badge={MENU_APPEARANCE_LABELS[appearance.menuAppearance]}
      >
        <ToggleGroup
          value={[appearance.menuAppearance]}
          onValueChange={(values) => {
            const next = values[0] as MenuAppearance | undefined;
            if (next) handlePatch({ menuAppearance: next });
          }}
          className="grid w-full grid-cols-2 gap-2 sm:max-w-sm"
        >
          {MENU_APPEARANCES.map((opt) => (
            <ToggleGroupItem
              key={opt}
              value={opt}
              aria-label={MENU_APPEARANCE_LABELS[opt]}
              className={CARD_TOGGLE_CLASS}
            >
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-xs font-medium">
                  {MENU_APPEARANCE_LABELS[opt]}
                </span>
                {appearance.menuAppearance === opt && (
                  <CheckIcon className="size-3.5 text-primary" />
                )}
              </div>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Section>
    </div>
  );
}
