import { filterOperationalActions } from "~/utils/partner-visibility";
import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  startOfMonth,
  startOfWeek,
} from "date-fns";

import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { useQuery } from "@tanstack/react-query";
import { ORDER_BY } from "~/lib/CONSTANTS";
import { sortActions } from "~/utils";

import { HomeCalendarView } from "~/components/features/home/HomeCalendarView";
import { HomeLateView } from "~/components/features/home/HomeLateView";
import { HomePartnersView } from "~/components/features/home/HomePartnersView";
import { HomeSprintView } from "~/components/features/home/HomeSprintView";
import { HomeTodayView } from "~/components/features/home/HomeTodayView";

import { QUERY_KEYS } from "~/lib/query-keys";
import { fetchAllLateActions, fetchHomeActions } from "~/lib/supabase.queries";
import { Footer } from "~/components/layout/Footer";

import { AlertTriangleIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";

export const Route = createFileRoute("/app/")({
  component: AppHome,
});

import { useAppContext } from "~/contexts/AppContext";
import type { Partner } from "~/types";

function AppHome() {
  const { person, partners } = useAppContext();

  const partnerSlugs = partners.map((p) => p.slug).sort();
  const now = new Date();

  const startDateISO = startOfWeek(startOfMonth(now)).toISOString();
  const endDateISO = endOfDay(endOfWeek(endOfMonth(now))).toISOString();
  const todayEndISO = endOfDay(now).toISOString();

  // Busca as ações no client usando TanStack Query
  const {
    data: currentActions = [],
    isLoading: isLoadingHomeActions,
    isError: isHomeActionsError,
    refetch: refetchHomeActions,
  } = useQuery({
    queryKey: QUERY_KEYS.actions.list(
      "home",
      person.user_id,
      person.admin,
      partnerSlugs,
      startDateISO,
      endDateISO,
    ),
    queryFn: () =>
      fetchHomeActions(
        person.user_id,
        startDateISO,
        endDateISO,
        todayEndISO,
        partners.map((p: Partner) => p.slug),
      ),
  });

  // Busca as lateActions no client usando TanStack Query
  const {
    data: currentLateActions = [],
    isError: isLateActionsError,
    refetch: refetchLateActions,
  } = useQuery({
    queryKey: QUERY_KEYS.actions.list(
      "late",
      person.user_id,
      person.admin,
      partnerSlugs,
    ),
    queryFn: () =>
      fetchAllLateActions(
        person.user_id,
        person.admin,
        partners.map((p: Partner) => p.slug),
      ),
  });

  const { setPrimaryAction, partnerFilters } = useAppContext();

  const filteredActions = useMemo(() => {
    const operational = filterOperationalActions(currentActions, partners);
    if (partnerFilters.length === 0) return operational;
    return operational.filter((action) =>
      action.partners?.some((p) => partnerFilters.includes(p)),
    );
  }, [currentActions, partnerFilters, partners]);

  const filteredLateActions = useMemo(() => {
    const operational = filterOperationalActions(currentLateActions, partners);
    if (partnerFilters.length === 0) return operational;
    return operational.filter((action) =>
      action.partners?.some((p) => partnerFilters.includes(p)),
    );
  }, [currentLateActions, partnerFilters, partners]);

  const sprintActions = useMemo(
    () =>
      sortActions(
        filteredActions.filter((action) =>
          action.sprints?.includes(person.user_id),
        ),
        ORDER_BY.phase,
      ),
    [filteredActions, person.user_id],
  );

  if (isLoadingHomeActions && !isHomeActionsError) {
    return (
      <div
        aria-busy="true"
        aria-label="Carregando painel inicial"
        className="mx-2 flex min-h-[calc(100dvh-4rem)] flex-col border-x lg:mx-8"
      >
        <div className="border_after relative grid gap-5 px-3 py-8 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-10 w-36 rounded-xl" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-9 w-28 rounded-xl" />
              <Skeleton className="h-9 w-9 rounded-xl" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
          </div>
        </div>

        <div className="border_after relative grid gap-4 px-3 py-8 lg:px-8">
          <Skeleton className="h-9 w-44 rounded-xl" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-7">
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
          </div>
        </div>

        <div className="border_after relative grid gap-4 px-3 py-8 lg:px-8">
          <Skeleton className="h-9 w-36 rounded-xl" />
          <div className="grid grid-cols-3 gap-3 md:grid-cols-6 lg:grid-cols-8">
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="enter-page">
      {(isHomeActionsError || isLateActionsError) && (
        <div className="px-6 pt-4 pb-2">
          <Alert variant="destructive">
            <AlertTriangleIcon />
            <AlertTitle>Erro ao carregar dados do painel</AlertTitle>
            <AlertDescription className="mt-1 flex items-center justify-between gap-4">
              <span>
                Não foi possível carregar algumas ações da sua conta. Verifique
                sua conexão com a internet.
              </span>
              <Button
                size="default"
                type="button"
                variant="ghost"
                onClick={() => {
                  if (isHomeActionsError) refetchHomeActions();
                  if (isLateActionsError) refetchLateActions();
                }}
              >
                Tentar novamente
              </Button>
            </AlertDescription>
          </Alert>
        </div>
      )}

      {sprintActions.length > 0 && <HomeSprintView actions={sprintActions} />}

      <HomeTodayView
        linkTitle
        actions={filteredActions}
        isLoading={false}
      />
      {/* <div className="-mx-8 h-2 border-b"></div> */}
      <HomeCalendarView
        actions={filteredActions}
        setPrimaryAction={setPrimaryAction}
      />
      <HomePartnersView actions={filteredLateActions} />
      <HomeLateView actions={filteredLateActions} />
      <Footer />
    </div>
  );
}
