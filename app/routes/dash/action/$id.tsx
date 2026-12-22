import { confirmDialog } from "~/lib/confirm-dialog";
import { getQuerySessionGeneration } from "~/lib/query-client";
import { ULoader } from "~/components/uzzina/ULoader";
import {
  retryPortalQuery,
  usePortalSessionError,
} from "~/hooks/usePortalSessionError";
import { format } from "date-fns";
import { parseU } from "~/utils/date";
import { ptBR } from "date-fns/locale";
import {
  ArrowLeftIcon,
  PlusIcon,
  AlertCircleIcon,
  SlidersHorizontalIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Badge } from "~/components/ui/badge";
import { Button, buttonVariants } from "~/components/ui/button";
import { CommentInput } from "~/components/features/ActionComments/CommentInput";
import { CommentList } from "~/components/features/ActionComments/CommentList";
import { FileManagerDialog } from "~/components/features/media/FileManagerDialog";
import { UPhaseIcon } from "~/components/uzzina/UPhaseIcon";
import { CloudinaryUpload } from "~/components/features/media/CloudinaryUpload";
import { InstagramPreview } from "~/components/features/media/InstagramPreview";
import { CATEGORIES, PHASES, type CATEGORY, type PHASE } from "~/lib/CONSTANTS";
import { UIcons } from "~/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useDashContext } from "~/contexts/DashContext";
import { toast } from "sonner";
import { sanitizeHtml } from "~/utils/sanitize";
import { PortalHttpError } from "~/services/portal-http";
import {
  fetchDashAction,
  fetchDashComments,
  createDashComment,
  updateDashComment,
  deleteDashComment,
  updateDashWorkFiles,
  type DashActionDto,
} from "~/services/dash-client";
export const Route = createFileRoute("/dash/action/$id")({
  component: DashActionRoute,
});
function DashActionRoute() {
  const { id } = Route.useParams();
  return <DashActionDetail key={id} actionId={id} />;
}
function DashActionDetail({ actionId }: { actionId: string }) {
  const { clientId, cloudName, uploadPreset } = useDashContext();
  const queryClient = useQueryClient();
  const generation = useRef(getQuerySessionGeneration(queryClient)).current;
  const isCurrentSession = () =>
    generation === getQuerySessionGeneration(queryClient);

  // Query para a Ação via endpoint autorizado do servidor
  const {
    data: action,
    isLoading: isLoadingAction,
    isError: isActionError,
    error: actionError,
    refetch: refetchAction,
  } = useQuery<DashActionDto | null>({
    queryKey: ["dashAction", clientId, actionId],
    queryFn: async () => {
      if (!actionId) return null;
      const data = await fetchDashAction(actionId);
      if (!data) throw new Error("Ação não encontrada ou não autorizada.");
      return data;
    },
    enabled: !!actionId,
    retry: retryPortalQuery,
  });

  usePortalSessionError(actionError);

  // Query para os Comentários Públicos (bloqueada até a ação ser autorizada e carregada)
  const {
    data: comments = [],
    error: commentsError,
    isLoading: isLoadingComments,
    refetch: refetchComments,
  } = useQuery({
    queryKey: ["dashComments", clientId, actionId || ""],
    queryFn: () => fetchDashComments(actionId),
    retry: retryPortalQuery,
    enabled: !!actionId && !!action,
  });

  // Mutação para Atualizar arquivos anexos (work_files)
  const updateWorkFilesMutation = useMutation({
    scope: { id: `dash-work-files:${clientId}:${actionId}` },
    onMutate: () =>
      queryClient.cancelQueries({
        queryKey: ["dashAction", clientId, actionId],
      }),
    mutationFn: (files: string[]) => {
      if (!isCurrentSession())
        throw new Error("A sessão mudou. Entre novamente.");
      return updateDashWorkFiles(actionId, files, workFilesVersionRef.current);
    },
    onSuccess: ({ work_files: files, updated_at }, requested) => {
      if (!isCurrentSession()) return;
      workFilesVersionRef.current = updated_at;
      confirmedWorkFilesRef.current = files;
      setWorkFiles(files);
      if (workFilesRef.current === requested) workFilesRef.current = files;
      queryClient.setQueryData<DashActionDto>(
        ["dashAction", clientId, actionId],
        (current) =>
          current ? { ...current, work_files: files, updated_at } : current,
      );
      toast.success("Arquivos atualizados com sucesso!");
    },
    onError: (error, requested) => {
      if (!isCurrentSession()) return;
      if (workFilesRef.current === requested) {
        workFilesRef.current = confirmedWorkFilesRef.current;
        setWorkFiles(confirmedWorkFilesRef.current);
        setWorkFilesResetVersion((version) => version + 1);
      }
      console.error("Erro ao salvar arquivos:", error);
      if (error instanceof PortalHttpError && error.status === 409) {
        toast.error("Esta ação mudou. Recarregue antes de salvar.");
        return;
      }
      toast.error("Não foi possível salvar os arquivos.");
    },
  });

  // Mutações de Comentários
  const createCommentMutation = useMutation({
    mutationFn: (content: string) => createDashComment(actionId, content),
    onSuccess: (_comment, submitted) => {
      setNewComment((current) => (current === submitted ? "" : current));
      if (actionId) {
        queryClient.invalidateQueries({
          queryKey: ["dashComments", clientId, actionId],
        });
        queryClient.invalidateQueries({
          queryKey: ["comments"],
        });
      }
    },
    onError: (error) => {
      if (!isCurrentSession()) return;
      console.error("Erro ao criar comentário:", error);
      toast.error("Não foi possível salvar o comentário.");
    },
  });
  const updateCommentMutation = useMutation({
    mutationFn: async ({
      commentId,
      content,
    }: {
      commentId: string;
      content: string;
    }) => {
      return updateDashComment(actionId, commentId, content);
    },
    onSuccess: () => {
      if (!isCurrentSession()) return;
      if (actionId) {
        queryClient.invalidateQueries({
          queryKey: ["dashComments", clientId, actionId],
        });
        queryClient.invalidateQueries({
          queryKey: ["comments"],
        });
      }
    },
    onError: (error) => {
      if (!isCurrentSession()) return;
      console.error("Erro ao editar comentário:", error);
      toast.error("Não foi possível salvar a alteração.");
    },
  });
  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId: string) => {
      await deleteDashComment(actionId, commentId);
    },
    onSuccess: () => {
      if (!isCurrentSession()) return;
      if (actionId) {
        queryClient.invalidateQueries({
          queryKey: ["dashComments", clientId, actionId],
        });
        queryClient.invalidateQueries({
          queryKey: ["comments"],
        });
      }
    },
    onError: (error) => {
      if (!isCurrentSession()) return;
      console.error("Erro ao deletar comentário:", error);
      toast.error("Não foi possível excluir o comentário.");
    },
  });
  const [newComment, setNewComment] = useState("");
  const [workFiles, setWorkFiles] = useState<string[]>([]);
  const [workFilesOpen, setWorkFilesOpen] = useState(false);
  const [workFilesResetVersion, setWorkFilesResetVersion] = useState(0);

  const workFilesRef = useRef<string[]>([]);
  const workFilesVersionRef = useRef("");
  const confirmedWorkFilesRef = useRef<string[]>([]);
  const isSavingWorkFilesRef = useRef(false);
  isSavingWorkFilesRef.current = updateWorkFilesMutation.isPending;
  useEffect(() => {
    const files = action?.work_files || [];
    confirmedWorkFilesRef.current = files;
    setWorkFiles(files);
    if (!isSavingWorkFilesRef.current && !workFilesOpen) {
      workFilesRef.current = files;
      workFilesVersionRef.current = action?.updated_at ?? "";
    }
  }, [action?.work_files, action?.updated_at, workFilesOpen]);
  usePortalSessionError(commentsError);
  usePortalSessionError(createCommentMutation.error);
  usePortalSessionError(updateCommentMutation.error);
  usePortalSessionError(deleteCommentMutation.error);
  usePortalSessionError(updateWorkFilesMutation.error);
  const workFilesMetaRef = useRef<
    Record<
      string,
      {
        name: string;
        addedAt: number;
      }
    >
  >({});
  const handleUpload = (
    url: string,
    meta: {
      originalFilename?: string;
    },
  ) => {
    if (workFilesRef.current.length >= 100) return;
    const now = Date.now();
    workFilesMetaRef.current[url] = {
      name: meta.originalFilename || url,
      addedAt: now,
    };
    let next = [...workFilesRef.current, url];
    const splitIndex = next.findIndex((u) => {
      const m = workFilesMetaRef.current[u];
      return m && m.addedAt > now - 5000;
    });
    if (splitIndex !== -1) {
      const oldUrls = next.slice(0, splitIndex);
      const recentUrls = next.slice(splitIndex);
      recentUrls.sort((a, b) => {
        const nameA = workFilesMetaRef.current[a]?.name || a;
        const nameB = workFilesMetaRef.current[b]?.name || b;
        return nameA.localeCompare(nameB);
      });
      next = [...oldUrls, ...recentUrls];
    }
    workFilesRef.current = next;
    if (workFilesOpen) {
      setWorkFiles(next);
      setWorkFilesResetVersion((version) => version + 1);
    }
    updateWorkFilesMutation.mutate(next);
  };
  const currentPhase = useMemo(() => {
    if (!action) return PHASES.idea;
    return PHASES[(action.phase as PHASE) || "idea"];
  }, [action?.phase, action]);
  const currentCategory = useMemo(() => {
    if (!action) return CATEGORIES.design;
    return CATEGORIES[action.category as CATEGORY];
  }, [action?.category, action]);
  if (isLoadingAction) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4">
        <ULoader size="2xl" className="text-primary" />
        <p className="animate-pulse text-sm font-medium text-muted-foreground">
          Carregando detalhes...
        </p>
      </div>
    );
  }

  if (isActionError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-8 text-center">
        <div className="rounded-full bg-destructive/10 p-3 text-destructive dark:bg-destructive/20">
          <AlertCircleIcon className="size-8" />
        </div>
        <h2 className="text-lg font-semibold">Falha ao carregar ação</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          Ocorreu um erro ao buscar os dados desta ação no servidor.
        </p>
        <div className="flex items-center gap-3">
          <Link
            className={buttonVariants({ variant: "ghost", size: "sm" })}
            to="/dash"
          >
            Voltar ao painel
          </Link>
          <Button size="sm" onClick={() => refetchAction()}>
            Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  if (!action) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="text-sm text-muted-foreground">
          Ação não encontrada ou você não possui permissão para acessá-la.
        </p>
        <Link
          className={buttonVariants({ variant: "default", size: "sm" })}
          to="/dash"
        >
          Voltar ao painel
        </Link>
      </div>
    );
  }
  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      {/* Voltar */}
      <Link
        className="flex items-center gap-2 p-4 text-sm text-muted-foreground transition-colors hover:text-foreground"
        to="/dash"
      >
        <ArrowLeftIcon className="size-4" />
        Voltar ao calendário
      </Link>
      <div className="w-full overflow-y-auto p-4 pt-0">
        <div className="mx-auto flex max-w-2xl flex-col gap-8">
          <h1 className="p-0 leading-none font-semibold">{action.title}</h1>
          {/* Mídias do Post */}
          <div className="mx-auto w-full sm:max-w-sm">
            <InstagramPreview files={action.content_files} />
          </div>
          <div className="flex justify-between gap-4 text-sm">
            <div className="flex flex-col gap-1">
              <div className="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Data de publicar
              </div>
              <div className="font-medium">
                {format(parseU(action.date), "d 'de' MMMM 'às' HH:mm", {
                  locale: ptBR,
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Categoria
              </div>
              <div className="flex items-center gap-1 font-medium capitalize">
                <UIcons
                  className="size-4"
                  slug={currentCategory.slug}
                  style={{
                    color: currentCategory.color,
                  }}
                />
                <span>{action.category}</span>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <div className="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Fase
              </div>
              <div className="flex items-center gap-2">
                <UPhaseIcon phase={currentPhase} variant="icon" />
                <Badge
                  style={{
                    backgroundColor: `color-mix(in oklab, ${currentPhase?.color} 13.33%, transparent)`,
                    color: currentPhase?.color,
                  }}
                  variant="secondary"
                >
                  {currentPhase?.title ?? action.phase}
                </Badge>
              </div>
            </div>
          </div>
          {action.description && (
            <div>
              <div className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Descrição
              </div>
              <div
                className="rounded-xl border bg-card p-4"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: safe rich text description sanitized
                dangerouslySetInnerHTML={{
                  __html: sanitizeHtml(action.description),
                }}
              />
            </div>
          )}
          {/* Legenda */}

          <div className="mb-8 space-y-3">
            <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Legenda
            </div>
            {action.instagram_caption ? (
              <div className="min-h-50 w-full resize-none whitespace-pre-wrap">
                {action.instagram_caption}
              </div>
            ) : (
              <div className="text-muted-foreground italic">
                Sem legenda criada
              </div>
            )}
          </div>

          {/* Anexos (Work Files) do Cliente */}
          <div className="mb-8 space-y-3">
            <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Seus Anexos e Materiais
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <CloudinaryUpload
                cloudName={cloudName}
                folder="uzzina/work"
                multiple
                onUpload={handleUpload}
                outputWidth={1200}
                resourceType="auto"
                size="xs"
                uploadPreset={uploadPreset}
                variant="secondary"
              >
                Adicionar arquivos
                <PlusIcon aria-hidden="true" className="size-3.5 shrink-0" />
              </CloudinaryUpload>

              {workFiles.length > 0 && (
                <Button
                  aria-label={`Gerenciar arquivos, ${workFiles.length} arquivo${workFiles.length !== 1 ? "s" : ""}`}
                  disabled={updateWorkFilesMutation.isPending}
                  onClick={() => setWorkFilesOpen(true)}
                  size="xs"
                  variant="ghost"
                >
                  {`${workFiles.length} arquivo${workFiles.length !== 1 ? "s" : ""}`}
                  <SlidersHorizontalIcon className="size-3.5" />
                </Button>
              )}
            </div>
          </div>

          <FileManagerDialog
            cloudName={cloudName}
            files={workFiles}
            onChange={(next) => {
              workFilesMetaRef.current = {};
              workFilesRef.current = next;
              updateWorkFilesMutation.mutate(next);
            }}
            onOpenChange={setWorkFilesOpen}
            open={workFilesOpen}
            resetVersion={workFilesResetVersion}
            uploadPreset={uploadPreset}
            workFiles
          />

          {updateWorkFilesMutation.isPending && (
            <p role="status">Salvando anexos...</p>
          )}
          {updateWorkFilesMutation.isError && (
            <p role="alert">
              Não foi possível salvar os anexos. A lista mostra os arquivos
              confirmados.
            </p>
          )}
          {/* Comentários */}

          <div className="flex flex-col gap-4">
            <div className="mb-4 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
              Observações ({comments.length})
            </div>

            <div className="mb-4 flex min-h-0 flex-1 flex-col overflow-y-auto">
              {isLoadingComments ? (
                <p>Carregando observações...</p>
              ) : commentsError ? (
                <div role="alert">
                  <p>Não foi possível carregar as observações.</p>
                  <Button onClick={() => refetchComments()}>
                    Tentar novamente
                  </Button>
                </div>
              ) : (
                <CommentList
                  comments={comments}
                  currentUserId={clientId}
                  emptyMessage="Nenhuma observação ainda."
                  isUser={false}
                  onDelete={async (commentId) => {
                    if (
                      await confirmDialog({
                        title: "Excluir esta observação?",
                        confirmLabel: "Excluir",
                        destructive: true,
                      })
                    ) {
                      deleteCommentMutation.mutate(commentId);
                    }
                  }}
                  onUpdate={(commentId, content) => {
                    return updateCommentMutation.mutateAsync({
                      commentId,
                      content,
                    });
                  }}
                />
              )}
            </div>

            {createCommentMutation.isError && (
              <p role="alert">
                Não foi possível salvar a observação. Seu texto foi mantido.
              </p>
            )}
            {updateCommentMutation.isError && (
              <p role="alert">Não foi possível salvar a alteração.</p>
            )}
            {deleteCommentMutation.isError && (
              <p role="alert">Não foi possível excluir a observação.</p>
            )}
            {/* Formulário de novo comentário */}
            <div className="border-t pt-4">
              <CommentInput
                isSubmitting={createCommentMutation.isPending}
                onChange={setNewComment}
                onSend={(content) => {
                  if (!content.trim() || createCommentMutation.isPending)
                    return;
                  createCommentMutation.mutate(content);
                }}
                value={newComment}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
