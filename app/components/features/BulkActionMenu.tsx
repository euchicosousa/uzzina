import {
  ArchiveIcon,
  CalendarIcon,
  FlagIcon,
  KanbanIcon,
  PaletteIcon,
  TagIcon,
  UserIcon,
  XIcon,
} from "lucide-react";
import { ULoader } from "~/components/uzzina/ULoader";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { getTimeForCategoryChange } from "~/utils/factory";
import { toast } from "sonner";
import {
  BulkArchiveDialog,
  BulkDateTimeDialog,
  type BulkDateTimeResult,
  BulkResponsiblesDialog,
  BulkSprintDialog,
} from "~/components/features/bulk";
import { useAppContext } from "~/contexts/AppContext";
import { useActionMutations } from "~/hooks/useActionMutations";
import { useMultiSelection } from "~/hooks/useMultiSelection";
import { usePartnerTopics } from "~/hooks/usePartnerTopics";
import { getSharedPartnerSet, groupTopicsByPartner } from "~/utils/topics";
import { CATEGORIES, PHASES, PRIORITIES } from "~/lib/CONSTANTS";
import { QUERY_KEYS } from "~/lib/query-keys";
import { fetchPeople } from "~/lib/supabase.queries";
import type { BulkActionResult } from "~/lib/supabase.mutations";
import type { ActionPatchInput } from "~/utils/validation";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { UIcons } from "../uzzina/UIcons";

export function BulkActionMenu() {
  // ─── Multi-seleção ───────────────────────────────────────────────────────────
  const {
    isSelectionMode,
    selectedIds,
    clearSelection,
    removeSelected,
    eligibleActions,
  } = useMultiSelection();
  const _queryClient = useQueryClient();
  const { handleBulkAction, handleBulkDateOnly, handleBulkTimeOnly } =
    useActionMutations();

  // ─── Dados globais do app loader ─────────────────────────────────────────────
  const { partners, person } = useAppContext();
  const { data: people = [] } = useQuery({
    queryKey: QUERY_KEYS.people(person.user_id),
    queryFn: fetchPeople,
    staleTime: 30 * 60 * 1000,
  });
  // Topics can change in bulk only when every selected action has the same partners.
  const { topics } = usePartnerTopics();
  const sharedPartnerSlugs = useMemo(
    () =>
      getSharedPartnerSet(
        eligibleActions.filter((action) => selectedIds.includes(action.id)),
      ),
    [selectedIds, eligibleActions],
  );
  const topicGroups = useMemo(
    () =>
      sharedPartnerSlugs
        ? groupTopicsByPartner(topics, partners, sharedPartnerSlugs)
        : [],
    [sharedPartnerSlugs, topics, partners],
  );

  // ─── Estados dos dialogs ─────────────────────────────────────────────────────
  const [dateTimeOpen, setDateTimeOpen] = useState(false);
  const [responsiblesOpen, setResponsiblesOpen] = useState(false);
  const [sprintOpen, setSprintOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const [conflictedIds, setConflictedIds] = useState<string[]>([]);

  // Early return: nada a mostrar fora do modo de seleção
  if (!isSelectionMode) return null;

  const targets = eligibleActions.filter((action) =>
    selectedIds.includes(action.id),
  );
  const effectiveCount = targets.length;
  const reloadConflicts = () => {
    void _queryClient
      .invalidateQueries(
        { queryKey: QUERY_KEYS.actions.all() },
        { throwOnError: true },
      )
      .then(() => setConflictedIds([]))
      .catch(() =>
        toast.error(
          "Não foi possível recarregar. Tente novamente antes de salvar.",
          { position: "top-center" },
        ),
      );
  };
  const finishBulk = (result: BulkActionResult) => {
    removeSelected(result.succeededIds);
    if (result.succeededIds.length > 0)
      toast.success(`${result.succeededIds.length} ação(ões) atualizada(s)!`, {
        position: "top-center",
      });
    setConflictedIds((previous) => [
      ...new Set([...previous, ...result.conflicts.map((item) => item.id)]),
    ]);
    const title = (id: string) =>
      targets.find((action) => action.id === id)?.title || id;
    const errors = [
      ...result.failed.map((item) => `${title(item.id)}: ${item.reason}`),
      ...result.conflicts.map(
        (item) =>
          `${title(item.id)}: mudou desde a seleção. Recarregue e confira antes de tentar novamente.`,
      ),
    ];
    if (errors.length > 0)
      toast.error(`${errors.length} ação(ões) não atualizada(s).`, {
        position: "top-center",
        description: errors.join("\n"),
        duration: 10000,
        ...(result.conflicts.length > 0
          ? {
              action: {
                label: "Recarregar ações",
                onClick: reloadConflicts,
              },
            }
          : {}),
      });
  };
  const runBulk = async (operation: () => Promise<BulkActionResult>) => {
    if (targets.length === 0 || isProcessing) return;
    if (targets.some((action) => conflictedIds.includes(action.id))) {
      toast.error(
        "Recarregue e confira as ações em conflito antes de tentar novamente.",
        {
          position: "top-center",
          action: { label: "Recarregar ações", onClick: reloadConflicts },
        },
      );
      return;
    }
    setIsProcessing(true);
    try {
      finishBulk(await operation());
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Falha ao atualizar ações em lote.",
      );
    } finally {
      setIsProcessing(false);
    }
  };
  const performBulkAction = (updates: ActionPatchInput) =>
    runBulk(() => handleBulkAction(targets, updates));
  const applyDateTime = (result: BulkDateTimeResult) =>
    runBulk(() => {
      if (result.mode === "datetime")
        return handleBulkAction(targets, { date: result.date });
      if (result.mode === "date_only")
        return handleBulkDateOnly(targets, result.dateOnly);
      return handleBulkTimeOnly(targets, result.timeOnly);
    });

  // ─── Handlers: Responsáveis ──────────────────────────────────────────────────
  const applyResponsibles = (responsibles: string[]) => {
    performBulkAction({
      responsibles,
    });
  };

  // ─── Handlers: Tópico ────────────────────────────────────────────────────────
  const applyTopic = (topic_id: string | null) => {
    performBulkAction({ topic_id });
  };

  // ─── Handlers: Sprints ───────────────────────────────────────────────────────
  const applySprints = (sprints: string[] | null) => {
    performBulkAction({
      sprints,
    });
  };

  // ─── Handlers: Arquivar ──────────────────────────────────────────────────────
  const applyArchive = async () => {
    setArchiveOpen(false);
    await performBulkAction({
      archived: true,
    });
  };

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <>
      {/* ── Dialogs Modulares ───────────────────────────────────────────────── */}
      <BulkDateTimeDialog
        onApply={applyDateTime}
        onOpenChange={setDateTimeOpen}
        open={dateTimeOpen}
      />

      <BulkResponsiblesDialog
        onApply={applyResponsibles}
        onOpenChange={setResponsiblesOpen}
        open={responsiblesOpen}
        people={people}
        selectedCount={effectiveCount}
      />

      <BulkSprintDialog
        onApply={applySprints}
        onOpenChange={setSprintOpen}
        open={sprintOpen}
        people={people}
        selectedCount={effectiveCount}
      />

      <BulkArchiveDialog
        onConfirm={applyArchive}
        onOpenChange={setArchiveOpen}
        open={archiveOpen}
        selectedCount={effectiveCount}
      />

      {/* ── Dropdown principal de ações em lote ───────────────────────────── */}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              disabled={effectiveCount === 0 || isProcessing}
              variant="secondary"
            />
          }
        >
          {isProcessing ? (
            <span className="flex items-center gap-1.5">
              <ULoader size="sm" inheritColor /> Atualizando...
            </span>
          ) : effectiveCount > 0 ? (
            `${effectiveCount} Selecionada${effectiveCount > 1 ? "s" : ""}`
          ) : (
            "Selecione as ações"
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top">
          <DropdownMenuGroup>
            {/* Fase */}
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <KanbanIcon /> Alterar Fase
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {Object.values(PHASES)
                  .sort((a, b) => a.order - b.order)
                  .map((phase) => (
                    <DropdownMenuItem
                      key={phase.slug}
                      onClick={() =>
                        performBulkAction({
                          phase: phase.slug,
                        })
                      }
                    >
                      <UIcons
                        slug={phase.slug}
                        style={{
                          color: phase.color,
                        }}
                      />
                      {phase.title}
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>

            {/* Categoria */}
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <TagIcon /> Alterar Categoria
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="max-h-72 overflow-y-auto">
                {Object.values(CATEGORIES)
                  .sort((a, b) => a.title.localeCompare(b.title))
                  .map((category) => (
                    <DropdownMenuItem
                      key={category.slug}
                      onClick={() =>
                        runBulk(() =>
                          handleBulkAction(targets, (action) => ({
                            category: category.slug,
                            time: getTimeForCategoryChange({
                              fromCategory: action.category,
                              toCategory: category.slug,
                              currentTime: action.time,
                            }),
                          })),
                        )
                      }
                    >
                      <UIcons
                        slug={category.slug}
                        style={{
                          color: category.color,
                        }}
                      />
                      {category.title}
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>

            {/* Prioridade */}
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <FlagIcon /> Alterar Prioridade
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {Object.values(PRIORITIES).map((priority) => {
                  const className =
                    priority.slug === "low"
                      ? "text-sky-700 dark:text-sky-400"
                      : priority.slug === "high"
                        ? "text-destructive"
                        : "text-amber-700 dark:text-amber-400";
                  return (
                    <DropdownMenuItem
                      key={priority.slug}
                      className={className}
                      onClick={() =>
                        performBulkAction({
                          priority: priority.slug,
                        })
                      }
                    >
                      <FlagIcon />
                      {priority.title}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuSubContent>
            </DropdownMenuSub>

            {/* Sprints — abre o dialog de atribuição de sprints */}
            <DropdownMenuItem onClick={() => setSprintOpen(true)}>
              <UIcons slug="sprint" /> Alterar Sprints
            </DropdownMenuItem>

            {/* Data e Hora */}
            <DropdownMenuItem onClick={() => setDateTimeOpen(true)}>
              <CalendarIcon /> Alterar Data e Hora
            </DropdownMenuItem>

            {/* Tópico — só para ações com exatamente os mesmos parceiros */}
            {sharedPartnerSlugs ? (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <PaletteIcon /> Alterar Tópico
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="max-h-72 overflow-y-auto">
                  <DropdownMenuItem onClick={() => applyTopic(null)}>
                    Sem tópico
                  </DropdownMenuItem>
                  {topicGroups.flatMap((group) =>
                    group.topics.map((topic) => (
                      <DropdownMenuItem
                        key={topic.id}
                        onClick={() => applyTopic(topic.id)}
                      >
                        <span
                          aria-hidden="true"
                          className="size-3 shrink-0 rounded-full border border-border"
                          style={{ backgroundColor: topic.color }}
                        />
                        <span className="truncate">
                          {topicGroups.length > 1
                            ? `${group.partner.title} · ${topic.title}`
                            : topic.title}
                        </span>
                      </DropdownMenuItem>
                    )),
                  )}
                  {topicGroups.every((group) => group.topics.length === 0) && (
                    <DropdownMenuItem disabled>
                      <span className="text-xs">
                        Os parceiros não têm tópicos. Crie em Admin → Parceiro.
                      </span>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            ) : (
              <DropdownMenuItem disabled>
                <PaletteIcon />
                <span className="flex min-w-0 flex-col">
                  <span>Alterar Tópico</span>
                  <span className="text-xs font-normal">
                    Só funciona com ações dos mesmos parceiros
                  </span>
                </span>
              </DropdownMenuItem>
            )}

            {/* Responsáveis — abre o dialog de seleção de pessoas */}
            <DropdownMenuItem onClick={() => setResponsiblesOpen(true)}>
              <UserIcon /> Alterar Responsáveis
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuGroup>
            {/* Arquivar — abre o dialog de confirmação */}
            <DropdownMenuItem onClick={() => setArchiveOpen(true)}>
              <ArchiveIcon /> Arquivar
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuGroup>
            {/* Limpar Seleção */}
            <DropdownMenuItem onClick={clearSelection}>
              <XIcon /> Limpar Seleção
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
