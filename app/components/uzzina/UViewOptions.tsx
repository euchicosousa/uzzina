import {
  ArrowDownAZIcon,
  ArrowUpAZIcon,
  ChevronDownIcon,
  ChevronsUpDownIcon,
  ClockIcon,
  Columns2Icon,
  Columns3Icon,
  Columns4Icon,
  EyeIcon,
  HeartHandshakeIcon,
  ImageIcon,
  LayoutListIcon,
  ListOrderedIcon,
  Rows2Icon,
  Rows3Icon,
  SignalIcon,
  SquareCheckIcon,
  TagIcon,
  UsersIcon,
} from "lucide-react";
import { useState } from "react";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { UCategoriesCombobox } from "~/components/uzzina/UCategoriesCombobox";
import { UPhaseCombobox } from "~/components/uzzina/UPhaseCombobox";
import { ORDER_BY, VARIANT } from "~/lib/CONSTANTS";
import { cn } from "~/lib/utils";

export type UViewOptions = {
  variant?: (typeof VARIANT)[keyof typeof VARIANT];
  columns?: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  limitHeight?: boolean;
  responsibles?: boolean;
  priority?: boolean;
  category?: boolean;
  late?: boolean;
  partner?: boolean;
  order?: (typeof ORDER_BY)[keyof typeof ORDER_BY];
  ascending?: boolean;
  sprint?: boolean;
  filter_category?: string[];
  filter_phase?: string[];
  filter_responsible?: string[];
  showOptions: {
    variant?: boolean;
    columns?: boolean;
    limitHeight?: boolean;
    responsibles?: boolean;
    priority?: boolean;
    category?: boolean;
    partner?: boolean;
    order?: boolean;
    ascending?: boolean;
    sprint?: boolean;
    filter_category?: boolean;
    filter_phase?: boolean;
    filter_responsible?: boolean;
  };
};

/** Defaults internos — não expostos fora deste módulo */
const DEFAULT_VIEW_OPTIONS = {
  variant: VARIANT.line,
  columns: 4,
  limitHeight: false,
  ascending: true,
  order: ORDER_BY.date,
  category: true,
  late: true,
  partner: false,
  sprint: false,
  responsibles: false,
  priority: false,
} satisfies Omit<
  UViewOptions,
  | "instagram"
  | "showOptions"
  | "filter_category"
  | "filter_phase"
  | "filter_responsible"
>;

/**
 * Hook que inicializa UViewOptions com defaults aplicados automaticamente.
 * Passe apenas o que difere do padrão — showOptions é obrigatório.
 */
export function useUViewOptions(
  overrides: Partial<UViewOptions> & Pick<UViewOptions, "showOptions">,
) {
  return useState<UViewOptions>({
    ...DEFAULT_VIEW_OPTIONS,
    ...overrides,
  });
}

type ViewMenuProps = {
  viewOptions: UViewOptions;
  setViewOptions: (viewOptions: UViewOptions) => void;
  /** Optional context that keeps the accessible names unique on the page. */
  context?: string;
};

function withContext(base: string, context?: string) {
  return context ? `${base} (${context})` : base;
}

function ViewMenuTrigger({
  icon,
  label,
  accessibleName,
}: {
  icon: React.ReactNode;
  label: string;
  /** Stable accessible name; must contain the visible label (WCAG 2.5.3). */
  accessibleName: string;
}) {
  return (
    <Tooltip>
      <DropdownMenuTrigger
        render={
          <TooltipTrigger
            render={
              <Button
                aria-label={accessibleName}
                size="default"
                variant="ghost"
              />
            }
          />
        }
      >
        {icon}
        <span className="hidden md:block lg:hidden xl:block">{label}</span>
        <ChevronDownIcon className="hidden md:block lg:hidden xl:block" />
      </DropdownMenuTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * Which "Visualizar" groups the screen allows right now. The menu button is
 * rendered only when at least one group is visible, so it never opens empty.
 */
export function getVisualizeGroups(viewOptions: UViewOptions) {
  const { showOptions } = viewOptions;
  const isContent = viewOptions.variant === VARIANT.content;
  return {
    variant: !!showOptions.variant,
    limitHeight: !!showOptions.limitHeight,
    columns: !!showOptions.columns && isContent,
  };
}

/** "Visualizar": layout variant, height limit and number of columns. */
function VisualizeMenu({
  viewOptions,
  setViewOptions,
  context,
}: ViewMenuProps) {
  const groups = getVisualizeGroups(viewOptions);
  return (
    <DropdownMenu>
      <ViewMenuTrigger
        accessibleName={withContext("Visualizar ações", context)}
        icon={<LayoutListIcon />}
        label="Visualizar"
      />
      <DropdownMenuContent>
        {groups.variant && (
          <DropdownMenuGroup>
            <DropdownMenuLabel>Modo de exibição</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              aria-label="Modo de Exibição"
              onValueChange={(value) => {
                setViewOptions({
                  ...viewOptions,
                  variant: value as (typeof VARIANT)[keyof typeof VARIANT],
                });
              }}
              value={viewOptions.variant ?? VARIANT.line}
            >
              <DropdownMenuRadioItem closeOnClick value={VARIANT.line}>
                <Rows3Icon /> Linha
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem closeOnClick value={VARIANT.block}>
                <Rows2Icon /> Bloco
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem closeOnClick value={VARIANT.content}>
                <ImageIcon /> Conteúdo
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        )}
        {groups.limitHeight && (
          <>
            {groups.variant && <DropdownMenuSeparator />}
            <DropdownMenuGroup aria-label="Altura">
              <DropdownMenuCheckboxItem
                checked={!!viewOptions.limitHeight}
                onCheckedChange={(checked) =>
                  setViewOptions({
                    ...viewOptions,
                    limitHeight: checked,
                  })
                }
              >
                <ChevronsUpDownIcon /> Limitar altura dos dias
              </DropdownMenuCheckboxItem>
            </DropdownMenuGroup>
          </>
        )}
        {groups.columns && (
          <>
            {groups.variant && <DropdownMenuSeparator />}
            <DropdownMenuGroup>
              <DropdownMenuLabel>Colunas</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                aria-label="Número de Colunas"
                onValueChange={(value) => {
                  setViewOptions({
                    ...viewOptions,
                    columns: Number(value) as 4 | 6 | 7,
                  });
                }}
                value={String(viewOptions.columns ?? 4)}
              >
                <DropdownMenuRadioItem closeOnClick value="4">
                  <Columns2Icon /> 4 colunas
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem closeOnClick value="6">
                  <Columns3Icon /> 6 colunas
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem closeOnClick value="7">
                  <Columns4Icon /> 7 colunas
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** "Ordenar": criterion (date or phase) and direction. */
function SortMenu({ viewOptions, setViewOptions, context }: ViewMenuProps) {
  const { showOptions } = viewOptions;
  return (
    <DropdownMenu>
      <ViewMenuTrigger
        accessibleName={withContext("Ordenar ações", context)}
        icon={<ListOrderedIcon />}
        label="Ordenar"
      />
      <DropdownMenuContent>
        {showOptions.order && (
          <DropdownMenuGroup>
            <DropdownMenuLabel>Ordenar por</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              aria-label="Critério de Ordenação"
              onValueChange={(value) => {
                setViewOptions({
                  ...viewOptions,
                  order: value as (typeof ORDER_BY)[keyof typeof ORDER_BY],
                });
              }}
              value={viewOptions.order ?? ""}
            >
              <DropdownMenuRadioItem closeOnClick value={ORDER_BY.date}>
                <ClockIcon /> Data
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem closeOnClick value={ORDER_BY.phase}>
                <SquareCheckIcon /> Fase
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        )}
        {showOptions.order && showOptions.ascending && (
          <DropdownMenuSeparator />
        )}
        {showOptions.ascending && (
          <DropdownMenuGroup>
            <DropdownMenuLabel>Direção</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              aria-label="Direção"
              onValueChange={(value) => {
                setViewOptions({
                  ...viewOptions,
                  ascending: value === "ascending",
                });
              }}
              value={viewOptions.ascending ? "ascending" : "descending"}
            >
              <DropdownMenuRadioItem closeOnClick value="ascending">
                <ArrowUpAZIcon /> Crescente
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem closeOnClick value="descending">
                <ArrowDownAZIcon /> Decrescente
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** "Exibir": which metadata fields each action shows. */
function DisplayMenu({ viewOptions, setViewOptions, context }: ViewMenuProps) {
  const { showOptions } = viewOptions;
  return (
    <DropdownMenu>
      <ViewMenuTrigger
        accessibleName={withContext("Exibir campos", context)}
        icon={<EyeIcon />}
        label="Exibir"
      />
      <DropdownMenuContent>
        <DropdownMenuGroup aria-label="Exibição de Campos">
          <DropdownMenuLabel>Mostrar em cada ação</DropdownMenuLabel>
          {showOptions.responsibles && (
            <DropdownMenuCheckboxItem
              checked={!!viewOptions.responsibles}
              onCheckedChange={(checked) =>
                setViewOptions({ ...viewOptions, responsibles: checked })
              }
            >
              <UsersIcon /> Responsáveis
            </DropdownMenuCheckboxItem>
          )}
          {showOptions.priority && (
            <DropdownMenuCheckboxItem
              checked={!!viewOptions.priority}
              onCheckedChange={(checked) =>
                setViewOptions({ ...viewOptions, priority: checked })
              }
            >
              <SignalIcon /> Prioridade
            </DropdownMenuCheckboxItem>
          )}
          {showOptions.category && (
            <DropdownMenuCheckboxItem
              checked={!!viewOptions.category}
              onCheckedChange={(checked) =>
                setViewOptions({ ...viewOptions, category: checked })
              }
            >
              <TagIcon /> Categoria
            </DropdownMenuCheckboxItem>
          )}
          {showOptions.partner && (
            <DropdownMenuCheckboxItem
              checked={!!viewOptions.partner}
              onCheckedChange={(checked) =>
                setViewOptions({ ...viewOptions, partner: checked })
              }
            >
              <HeartHandshakeIcon /> Parceiro
            </DropdownMenuCheckboxItem>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export interface UViewOptionsProps {
  viewOptions: UViewOptions;
  setViewOptions: (viewOptions: UViewOptions) => void;
  startComponents?: React.ReactNode;
  endComponents?: React.ReactNode;
  className?: string;
  /** Distinguishes menu names when more than one UViewOptions is on a page. */
  context?: string;
}

export function UViewOptions({
  viewOptions,
  setViewOptions,
  startComponents,
  endComponents,
  className,
  context,
}: UViewOptionsProps) {
  viewOptions.variant ||= VARIANT.line;
  const { showOptions } = viewOptions;
  const menuProps = { viewOptions, setViewOptions, context };
  const showVisualize = Object.values(getVisualizeGroups(viewOptions)).some(
    Boolean,
  );
  const showSort = showOptions.order || showOptions.ascending;
  const showDisplay =
    showOptions.responsibles ||
    showOptions.priority ||
    showOptions.partner ||
    showOptions.category;
  return (
    <div
      className={cn(
        "flex w-full shrink flex-wrap items-center justify-between gap-x-2 gap-y-2",
        className,
      )}
    >
      {/* Componentes no começo */}
      {startComponents}

      {(showVisualize || showSort || showDisplay) && (
        <TooltipProvider>
          <div className="flex flex-wrap gap-1">
            {showVisualize && <VisualizeMenu {...menuProps} />}
            {showSort && <SortMenu {...menuProps} />}
            {showDisplay && <DisplayMenu {...menuProps} />}
          </div>
        </TooltipProvider>
      )}

      {(showOptions.filter_category ||
        showOptions.filter_phase ||
        showOptions.filter_responsible) && (
        <div className="flex gap-1">
          {showOptions.filter_category && (
            <UCategoriesCombobox
              isMulti
              onSelect={({ categories }) => {
                setViewOptions({
                  ...viewOptions,
                  filter_category:
                    categories[0] === "all" ? undefined : categories,
                });
              }}
              selectedCategories={viewOptions.filter_category || ["all"]}
              showInstagramGroup
            />
          )}
          {showOptions.filter_phase && (
            <UPhaseCombobox
              isMulti={true}
              onSelect={({ phases }) => {
                setViewOptions({
                  ...viewOptions,
                  filter_phase: phases[0] === "all" ? undefined : phases,
                });
              }}
              selectedPhases={viewOptions.filter_phase ?? ["all"]}
            />
          )}
        </div>
      )}
      {endComponents}
    </div>
  );
}
