import type { Action, Partner } from "~/types";
import { isToday } from "date-fns";
import { PlusIcon } from "lucide-react";
import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { DATE_TIME_DISPLAY, SIZE } from "~/lib/CONSTANTS";
import { createActionDraft } from "~/utils";
import { useAppContext } from "~/contexts/AppContext";
import { ActionContainer } from "../features/ActionContainer";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";
import { UAvatar } from "../uzzina/UAvatar";

export function PartnersBoard({
  actions,
  isLoading,
  currentDay,
}: {
  actions: Action[];
  isLoading?: boolean;
  currentDay: Date;
}) {
  const { partners } = useAppContext();

  // Descobre todos os parceiros presentes nas ações do dia
  const activePartners = useMemo(() => {
    const slugSet = new Set(actions.flatMap((a) => a.partners));
    return partners.filter((p: Partner) => slugSet.has(p.slug));
  }, [actions, partners]);
  return (
    <div className="w-full">
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 pt-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
        {isLoading &&
          activePartners.length === 0 &&
          Array.from({ length: 12 }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: Static skeleton placeholders.
            <div key={i} className="flex w-full flex-col gap-2">
              <div className="flex items-center gap-2">
                <Skeleton className="size-8 shrink-0 rounded-full" />
                <Skeleton className="h-4 w-full" />
              </div>
            </div>
          ))}
        {!isLoading && activePartners.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed bg-card py-16 text-center text-sm text-secondary-foreground squircle">
            {isToday(currentDay)
              ? "Nenhuma ação para hoje."
              : "Nenhuma ação para este dia."}
          </div>
        )}
        {activePartners.map((partner) => {
          const partnerActions = actions.filter((a) =>
            a.partners.includes(partner.slug),
          );
          return (
            <PartnerColumn
              key={partner.id}
              actions={partnerActions}
              partner={partner}
              currentDay={currentDay}
            />
          );
        })}
      </div>
    </div>
  );
}
function PartnerColumn({
  partner,
  actions,
  currentDay,
}: {
  partner: Partner;
  actions: Action[];
  currentDay: Date;
}) {
  const { person, setPrimaryAction } = useAppContext();
  return (
    <div className="group/column flex flex-col overflow-hidden">
      {/* Header do parceiro */}
      <div className="flex items-center justify-between gap-4 overflow-hidden p-2 pb-4">
        <Link
          className="group flex items-center gap-2 overflow-hidden outline-none"
          params={{
            slug: partner.slug,
          }}
          to="/app/partner/$slug"
        >
          <UAvatar
            id={partner.id}
            fallback={partner.short}
            image={partner.image}
            backgroundColor={partner.colors[0]}
            color={partner.colors[1]}
            size={SIZE.md}
          />
          <span className="truncate text-sm font-medium tracking-tight underline-offset-3 group-hover:underline">
            {partner.title}
          </span>
        </Link>

        <Button
          aria-label={`Criar ação para ${partner.title}`}
          className="opacity-0 group-hover/column:opacity-100 focus-visible:opacity-100"
          onClick={() =>
            setPrimaryAction(
              createActionDraft({
                userId: person.user_id,
                partners: [partner.slug],
                date: currentDay,
                responsibles: partner.users_ids,
              }),
            )
          }
          size="icon-xs"
          variant="secondary"
        >
          <PlusIcon />
        </Button>
      </div>

      {/* Lista de ações */}

      <ActionContainer
        actions={actions}
        dateTimeDisplay={DATE_TIME_DISPLAY.TimeOnly}
        displayFlags={{
          showLate: true,
          showCategory: true,
        }}
        orderBy="date"
      />
    </div>
  );
}
