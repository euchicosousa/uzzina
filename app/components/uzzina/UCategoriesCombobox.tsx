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
import { UIcons } from "~/components/uzzina/UIcons";
import { AREAS, CATEGORIES } from "~/lib/CONSTANTS";
import { getCategoryDefaultTime } from "~/utils/factory";
import { formatActionDuration } from "~/utils/format";
import {
  UComboboxTrigger,
  type UComboboxTriggerProps,
} from "./UComboboxTrigger";

const AREA_ORDER = ["all", "instagram", "creative", "account", "adm"];

export interface UCategoriesComboboxProps {
  selectedCategories: string[];
  onSelect?: ({
    category,
    categories,
  }: {
    category: string;
    categories: string[];
  }) => void;
  isMulti?: boolean;
  showInstagramGroup?: boolean;
  tabIndex?: number;
  showText?: boolean;
  /** Shows each category's default duration next to its name on hover/focus/selection. */
  showTime?: boolean;
  variant?: UComboboxTriggerProps["variant"];
  size?: UComboboxTriggerProps["size"];
}

export function UCategoriesCombobox({
  selectedCategories,
  onSelect,
  isMulti,
  showInstagramGroup,
  tabIndex,
  showText = true,
  showTime = false,
  variant,
  size,
}: UCategoriesComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const shiftKeyRef = useRef(false);
  const CATEGORIES_LIST = Object.values(CATEGORIES);
  let categoriesList = showInstagramGroup
    ? [
        {
          color: "#666",
          slug: "instagram",
          title: "Feed do Instagram",
        },
        ...CATEGORIES_LIST,
      ]
    : CATEGORIES_LIST;
  categoriesList = isMulti
    ? [
        {
          color: "#666",
          slug: "all",
          title: "Todas as categorias",
        },
        ...categoriesList,
      ]
    : categoriesList;
  const currentCategories = categoriesList.filter(
    (category) =>
      selectedCategories.find((slug) => slug === category.slug) !== undefined,
  );

  // Group by area
  const groupedCategories = categoriesList.reduce(
    (acc, category) => {
      let area =
        (
          category as {
            area?: string;
          }
        ).area || "other";
      if (category.slug === "all") area = "all";

      // Move posting items into the Instagram group
      if (
        category.slug === "instagram" ||
        ["post", "reels", "carousel", "stories"].includes(category.slug)
      ) {
        area = "instagram";
      }
      if (!acc[area]) acc[area] = [];
      acc[area].push(category);
      return acc;
    },
    {} as Record<string, typeof categoriesList>,
  );
  const hasSelection =
    currentCategories.length > 0 && currentCategories[0].slug !== "all";
  const effectiveVariant = variant ?? "ghost";

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      {isMulti && effectiveVariant === "ghost" && (size ?? "sm") === "sm" ? (
        <PopoverTrigger
          render={
            <UComboboxTrigger
              data-state={hasSelection ? "on" : undefined}
              tabIndex={tabIndex}
              title={
                currentCategories.length === 0 ||
                currentCategories[0].slug === "all"
                  ? "Escolha a categoria"
                  : currentCategories
                      .map((category) => category.title)
                      .join(" • ")
              }
              size="sm"
              variant="ghost"
            />
          }
        >
          {currentCategories.length === 0 ||
          currentCategories[0].slug === "all" ? (
            <>
              <UIcons slug="categories" />
              <span>Categorias</span>
            </>
          ) : (
            currentCategories.map((category) => (
              <UIcons
                key={category.slug}
                color={category.color}
                slug={category.slug}
              />
            ))
          )}
        </PopoverTrigger>
      ) : (
        <PopoverTrigger
          render={
            <UComboboxTrigger
              aria-label={
                !showText
                  ? `Categoria: ${currentCategories[0]?.title || "Selecione"}`
                  : undefined
              }
              tabIndex={tabIndex}
              title={currentCategories[0]?.title || "Categoria"}
              size={size}
              variant={variant}
            />
          }
        >
          <UIcons
            color={currentCategories[0]?.color}
            slug={currentCategories[0]?.slug || "categories"}
          />
          {showText && (
            <div className="overflow-hidden text-ellipsis whitespace-nowrap">
              {currentCategories[0]?.title || "Selecione..."}
            </div>
          )}
        </PopoverTrigger>
      )}
      <PopoverContent className="w-64 overflow-hidden p-0">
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
          <CommandInput placeholder="Procurar categoria..." />

          <CommandList>
            <CommandEmpty>Nenhuma categoria encontrada.</CommandEmpty>
            {AREA_ORDER.map((areaSlug) => {
              const items = groupedCategories[areaSlug];
              if (!items || items.length === 0) return null;
              const areaTitle =
                areaSlug === "all"
                  ? "Filtros"
                  : areaSlug === "instagram"
                    ? "Instagram"
                    : AREAS[areaSlug as keyof typeof AREAS]?.title || "Outros";
              return (
                <CommandGroup key={areaSlug} heading={areaTitle}>
                  {items.map((category) => {
                    const isSelected =
                      category.slug === "instagram"
                        ? selectedCategories.filter(
                            (s) =>
                              s === "post" || s === "reels" || s === "carousel",
                          ).length === 3
                        : selectedCategories.includes(category.slug);

                    return (
                      <CommandItem
                        key={category.slug}
                        data-checked={isSelected ? "true" : undefined}
                        value={`${category.title} ${category.slug}`}
                        onSelect={() => {
                          const shiftKey = shiftKeyRef.current;
                          if (isMulti) {
                            let newCategories = selectedCategories;
                            if (category.slug === "all") {
                              newCategories = ["all"];
                            } else if (category.slug === "instagram") {
                              newCategories = ["post", "reels", "carousel"];
                            } else {
                              if (shiftKey) {
                                newCategories = [category.slug];
                              } else {
                                newCategories = selectedCategories.filter(
                                  (slug) => slug !== "all",
                                );
                                if (newCategories.includes(category.slug)) {
                                  newCategories = newCategories.filter(
                                    (slug) => slug !== category.slug,
                                  );
                                } else {
                                  newCategories = [
                                    ...newCategories,
                                    category.slug,
                                  ];
                                }
                              }
                              newCategories =
                                newCategories.length === 0
                                  ? ["all"]
                                  : newCategories;
                            }
                            onSelect?.({
                              categories: newCategories,
                              category: "",
                            });
                          } else {
                            onSelect?.({
                              category: category.slug,
                              categories: [],
                            });
                          }
                          setIsOpen(false);
                        }}
                      >
                        <UIcons
                          className="size-4"
                          color={category.color}
                          slug={category.slug}
                        />
                        <span>{category.title}</span>
                        {showTime &&
                          Object.hasOwn(CATEGORIES, category.slug) && (
                            <span className="text-xs text-secondary-foreground tabular-nums opacity-0 group-hover/command-item:opacity-100 group-data-[checked=true]/command-item:opacity-100 group-data-[selected=true]/command-item:opacity-100">
                              {formatActionDuration(
                                getCategoryDefaultTime(category.slug),
                              )}
                            </span>
                          )}
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              );
            })}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
