import { useMemo, useState } from "react";
import { SearchIcon, XIcon } from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "~/components/ui/input-group";
import { Label } from "~/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import type { Celebration } from "~/types";

const MONTHS = [
  { key: "all", name: "Todos", short: "Todos" },
  { key: "01", name: "Janeiro", short: "Jan" },
  { key: "02", name: "Fevereiro", short: "Fev" },
  { key: "03", name: "Março", short: "Mar" },
  { key: "04", name: "Abril", short: "Abr" },
  { key: "05", name: "Maio", short: "Mai" },
  { key: "06", name: "Junho", short: "Jun" },
  { key: "07", name: "Julho", short: "Jul" },
  { key: "08", name: "Agosto", short: "Ago" },
  { key: "09", name: "Setembro", short: "Set" },
  { key: "10", name: "Outubro", short: "Out" },
  { key: "11", name: "Novembro", short: "Nov" },
  { key: "12", name: "Dezembro", short: "Dez" },
];

export interface UPartnerCelebrationsSelectorProps {
  celebrations: Celebration[];
  selectedIds: string[];
  isLoading: boolean;
  onToggle: (id: string, isChecked: boolean) => void;
  onClear: () => void;
  saving?: boolean;
}

export function UPartnerCelebrationsSelector({
  celebrations,
  selectedIds,
  isLoading,
  onToggle,
  onClear,
  saving = false,
}: UPartnerCelebrationsSelectorProps) {
  const [activeMonth, setActiveMonth] = useState("all");
  const [search, setSearch] = useState("");

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const searchNormalized = search.trim().toLowerCase();

  const celebrationsByMonth = useMemo(() => {
    const map = new Map<string, Celebration[]>();
    for (const month of MONTHS) {
      if (month.key !== "all") map.set(month.key, []);
    }
    for (const celebration of celebrations) {
      map.get(celebration.date.slice(5, 7))?.push(celebration);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.date.localeCompare(b.date));
    }
    return map;
  }, [celebrations]);

  const visibleMonths = MONTHS.filter(
    (month) =>
      month.key !== "all" &&
      (activeMonth === "all" || month.key === activeMonth),
  )
    .map((month) => ({
      ...month,
      celebrations: (celebrationsByMonth.get(month.key) ?? []).filter(
        (celebration) =>
          celebration.title.toLowerCase().includes(searchNormalized) ||
          celebration.date.includes(searchNormalized),
      ),
    }))
    .filter((month) => month.celebrations.length > 0);

  if (isLoading) {
    return (
      <p className="py-6 text-sm text-secondary-foreground" role="status">
        Carregando datas comemorativas...
      </p>
    );
  }

  if (celebrations.length === 0) {
    return (
      <p className="py-6 text-sm text-secondary-foreground">
        Nenhuma data comemorativa cadastrada no sistema ainda.
      </p>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">
            {selectedIds.length} de {celebrations.length}{" "}
            {selectedIds.length === 1
              ? "data selecionada"
              : "datas selecionadas"}
          </span>
          {saving && (
            <span className="text-xs text-secondary-foreground" role="status">
              Salvando...
            </span>
          )}
        </div>
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
          <div className="min-w-0 flex-1 sm:w-64 sm:flex-none">
            <InputGroup>
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                aria-label="Filtrar datas comemorativas"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Filtrar por nome..."
                value={search}
              />
              {search && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    aria-label="Limpar filtro"
                    onClick={() => setSearch("")}
                    size="icon-xs"
                  >
                    <XIcon />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </InputGroup>
          </div>
          {selectedIds.length > 0 && (
            <Button disabled={saving} onClick={onClear} variant="link">
              Limpar todas
            </Button>
          )}
        </div>
      </div>

      <Tabs
        className="min-w-0"
        onValueChange={(value) => setActiveMonth(String(value))}
        value={activeMonth}
      >
        <TabsList
          aria-label="Filtrar por mês"
          className="h-10 w-full scrollbar-none justify-start overflow-x-auto [&::-webkit-scrollbar]:hidden"
        >
          {MONTHS.map((month) => {
            const dates =
              month.key === "all"
                ? celebrations
                : (celebrationsByMonth.get(month.key) ?? []);
            const selectedCount = dates.filter((date) =>
              selectedSet.has(date.id),
            ).length;
            return (
              <TabsTrigger
                aria-label={`${month.name}, ${selectedCount} selecionadas`}
                className="flex-none px-3"
                key={month.key}
                value={month.key}
              >
                {month.short}
                {selectedCount > 0 && (
                  <Badge variant="secondary">{selectedCount}</Badge>
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent
          className="flex max-h-80 min-h-36 flex-col gap-4 overflow-y-auto px-1 pt-0 pb-1"
          value={activeMonth}
        >
          {visibleMonths.length === 0 ? (
            <p className="py-6 text-sm text-secondary-foreground" role="status">
              {searchNormalized
                ? `Nenhuma data encontrada para "${search}".`
                : `Nenhuma data comemorativa cadastrada em ${MONTHS.find((month) => month.key === activeMonth)?.name}.`}
            </p>
          ) : (
            visibleMonths.map((month) => (
              <div className="flex flex-col gap-2" key={month.key}>
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-background py-2">
                  <span className="text-sm font-semibold">{month.name}</span>
                  {month.celebrations.some(
                    (celebration) => celebration.is_holiday,
                  ) && (
                    <Badge
                      className="bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400"
                      variant="secondary"
                    >
                      Feriado
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
                  {month.celebrations.map((celebration) => (
                    <Label
                      className="flex min-w-0 cursor-pointer items-center gap-2 py-2 font-normal"
                      key={celebration.id}
                    >
                      <Checkbox
                        checked={selectedSet.has(celebration.id)}
                        disabled={saving}
                        onCheckedChange={(checked) =>
                          onToggle(celebration.id, checked)
                        }
                      />
                      <span className="w-5 shrink-0 text-center text-sm text-secondary-foreground">
                        {celebration.date.slice(8, 10)}
                      </span>
                      <span
                        className="min-w-0 flex-1 truncate text-sm whitespace-nowrap"
                        title={celebration.title}
                      >
                        {celebration.title}
                      </span>
                    </Label>
                  ))}
                </div>
              </div>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
