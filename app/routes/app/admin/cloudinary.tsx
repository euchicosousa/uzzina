import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  CloudIcon,
  ExternalLinkIcon,
  FileIcon,
  ImageIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  Trash2Icon,
  VideoIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AdminGuard } from "~/components/features/AdminGuard";
import { CloudinaryDeleteConfirmDialog } from "~/components/features/CloudinaryDeleteConfirmDialog";
import { FileNameLabel } from "~/components/features/media/FileNameLabel";
import { AppBarSpacer } from "~/components/layout/AppBarSpacer";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button, buttonVariants } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { Input } from "~/components/ui/input";
import { Separator } from "~/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { ULoader } from "~/components/uzzina/ULoader";
import { useAppContext } from "~/contexts/AppContext";
import {
  type CloudinaryAssetOrigin,
  type CloudinaryAssetReferenceSource,
  type CloudinaryAuditAsset,
  type CloudinaryAuditResponse,
  type CloudinaryDeleteResponse,
  type CloudinaryDeleteSkipReason,
  type CloudinaryResourceType,
  CLOUDINARY_PERMANENT_CONFIRMATION,
  MAX_CLOUDINARY_PERMANENT_BATCH,
} from "~/lib/cloudinary-audit-contract";
import { QUERY_KEYS } from "~/lib/query-keys";
import { createSupabaseBrowserClient } from "~/lib/supabase.client";
import {
  CloudinaryAuditApiError,
  deleteCloudinaryAssets,
  getCloudinaryAudit,
} from "~/models/cloudinary";

export const Route = createFileRoute("/app/admin/cloudinary")({
  component: AdminCloudinaryPageWrapper,
});

function AdminCloudinaryPageWrapper() {
  return (
    <AdminGuard>
      <AdminCloudinaryPage />
    </AdminGuard>
  );
}

type AuditTabKey =
  "orphans" | "in_use" | "recent" | "unknown" | "former" | "backups";
type TypeFilter = "all" | CloudinaryResourceType;
type SortOrder = "size_desc" | "size_asc" | "date_desc" | "date_asc";

const PAGE_LIMIT = 100;

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  const formatted =
    index === 0
      ? String(Math.round(value))
      : value.toFixed(value >= 10 ? 1 : 2);
  return `${formatted.replace(".", ",")} ${units[index]}`;
}

function formatDateTimePtBr(value: string): string {
  if (!value) return "Data desconhecida";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

function originBadge(origin: CloudinaryAssetOrigin): {
  label: string;
  className?: string;
} {
  if (origin === "uzzina_folder") {
    return {
      label: "Pasta uzzina",
      className:
        "border-sky-500/30 bg-sky-500/10 dark:bg-sky-500/15 text-sky-700 dark:text-sky-400",
    };
  }
  if (origin === "partner_legacy_folder") {
    return { label: "Pasta de parceiro" };
  }
  if (origin === "former_client_folder")
    return {
      label: "Ex-cliente",
      className:
        "border-amber-500/30 bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400",
    };
  return {
    label: "Origem desconhecida",
    className:
      "border-amber-500/30 bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400",
  };
}

function resourceTypeLabel(resourceType: CloudinaryResourceType): string {
  if (resourceType === "image") return "Imagem";
  if (resourceType === "video") return "Vídeo";
  return "Arquivo";
}

function AssetThumbnail({ asset }: { asset: CloudinaryAuditAsset }) {
  const [failed, setFailed] = useState(false);

  if (asset.previewUrl && !failed) {
    return (
      <img
        alt={asset.publicId}
        className="size-14 shrink-0 rounded-xl border border-border bg-background object-cover squircle"
        loading="lazy"
        onError={() => setFailed(true)}
        src={asset.previewUrl}
      />
    );
  }

  const Icon =
    asset.resourceType === "video"
      ? VideoIcon
      : asset.resourceType === "image"
        ? ImageIcon
        : FileIcon;

  return (
    <div className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-secondary-foreground squircle">
      <Icon className="size-6" />
    </div>
  );
}

function SummaryCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint: string;
  tone?: "default" | "info" | "warning";
}) {
  const valueClass =
    tone === "info"
      ? "text-sky-700 dark:text-sky-400"
      : tone === "warning"
        ? "text-amber-700 dark:text-amber-400"
        : "text-foreground";

  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-4 squircle">
      <span className="text-xs text-secondary-foreground">{label}</span>
      <span className={`text-2xl font-bold tabular-nums ${valueClass}`}>
        {value}
      </span>
      <span className="text-xs text-secondary-foreground">{hint}</span>
    </div>
  );
}

function skipReasonLabel(reason: CloudinaryDeleteSkipReason): string {
  if (reason === "now_referenced") return "passou a ter vínculo no banco";
  if (reason === "protected_reference") {
    return "uso fora de arquivos de ação (logotipo, avatar ou texto)";
  }
  if (reason === "recent_upload") return "enviado há menos de 24h";
  if (reason === "unknown_origin") return "origem desconhecida";
  return "não encontrado no catálogo";
}

const purposeOptions = [
  ["all", "Todos os usos"],
  ["action", "Arquivos de ação"],
  ["profile", "Imagens de perfil"],
  ["logo", "Logotipos"],
  ["other", "Outros vínculos"],
] as const;
type AssetPurpose = Exclude<(typeof purposeOptions)[number][0], "all">;

function assetPurposes(asset: CloudinaryAuditAsset): Set<AssetPurpose> {
  return new Set(
    (
      asset.usageSources ??
      asset.references?.map(({ source }) => source) ??
      []
    ).map((source): AssetPurpose => {
      if (
        source === "action_work_files" ||
        source === "action_content_files" ||
        source === "action_text"
      )
        return "action";
      if (source === "person_image" || source === "client_image")
        return "profile";
      if (source === "partner_image") return "logo";
      return "other";
    }),
  );
}

function referenceSourceLabel(source: CloudinaryAssetReferenceSource): string {
  if (source === "action_work_files") return "Arquivos de trabalho";
  if (source === "action_content_files") return "Mídias do Instagram";
  if (source === "action_text") return "Texto/legenda da ação";
  if (source === "partner_image") return "Logotipo do parceiro";
  if (source === "person_image") return "Avatar da equipe";
  if (source === "client_image") return "Avatar de cliente";
  if (source === "comment") return "Comentário";
  if (source === "social_plan") return "Planejamento";
  if (source === "instagram_schedule") return "Publicação pendente";
  return "Lead";
}

function sortAssets(
  items: CloudinaryAuditAsset[],
  sortOrder: SortOrder,
): CloudinaryAuditAsset[] {
  return [...items].sort((a, b) => {
    if (sortOrder === "size_desc") {
      return b.bytes - a.bytes || b.createdAt.localeCompare(a.createdAt);
    }
    if (sortOrder === "size_asc") {
      return a.bytes - b.bytes || b.createdAt.localeCompare(a.createdAt);
    }
    const timeA = Date.parse(a.createdAt) || 0;
    const timeB = Date.parse(b.createdAt) || 0;
    if (sortOrder === "date_desc") {
      return timeB - timeA || b.bytes - a.bytes;
    }
    return timeA - timeB || b.bytes - a.bytes;
  });
}

function SelectionActionBar({
  selectableCount,
  selectedCount,
  selectedBytes,
  affectedActionsCount = 0,
  isDeleting,
  actionLabel,
  onSelectVisibleBatch,
  onClearSelection,
  onRequestDelete,
  onRequestBackupOnly,
}: {
  selectableCount: number;
  selectedCount: number;
  selectedBytes: number;
  affectedActionsCount?: number;
  isDeleting: boolean;
  actionLabel: string;
  onSelectVisibleBatch: () => void;
  onClearSelection: () => void;
  onRequestDelete: () => void;
  onRequestBackupOnly?: () => void;
}) {
  if (selectableCount === 0 && selectedCount === 0) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3.5 squircle">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={
            selectableCount === 0 ||
            selectedCount >= MAX_CLOUDINARY_PERMANENT_BATCH
          }
          onClick={onSelectVisibleBatch}
          size="sm"
          type="button"
          variant="outline"
        >
          Selecionar até {MAX_CLOUDINARY_PERMANENT_BATCH} visíveis
        </Button>
        <Button
          disabled={selectedCount === 0}
          onClick={onClearSelection}
          size="sm"
          type="button"
          variant="ghost"
        >
          Limpar seleção
        </Button>
        <span className="text-xs text-secondary-foreground">
          <strong className="text-foreground">{selectedCount}</strong>{" "}
          selecionado(s) · {formatBytes(selectedBytes)} estimados
          {affectedActionsCount > 0 &&
            ` · ${affectedActionsCount} ação(ões) afetada(s)`}
          {selectedCount >= MAX_CLOUDINARY_PERMANENT_BATCH &&
            ` (limite de ${MAX_CLOUDINARY_PERMANENT_BATCH} por lote)`}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {onRequestBackupOnly && (
          <Button
            disabled={selectedCount === 0 || isDeleting}
            onClick={onRequestBackupOnly}
            size="sm"
            type="button"
            variant="outline"
          >
            Apagar só backups
          </Button>
        )}
        <Button
          disabled={selectedCount === 0 || isDeleting}
          onClick={onRequestDelete}
          size="sm"
          type="button"
          variant="destructive"
        >
          {actionLabel}
          <Trash2Icon />
        </Button>
      </div>
    </div>
  );
}

function AssetList({
  items,
  emptyMessage,
  notice,
  visibleLimit,
  onShowMore,
  selection,
}: {
  items: CloudinaryAuditAsset[];
  emptyMessage: string;
  notice: string;
  visibleLimit: number;
  onShowMore: () => void;
  selection?: {
    selectedKeys: ReadonlySet<string>;
    maxReached: boolean;
    isSelectable?: (asset: CloudinaryAuditAsset) => boolean;
    onToggle: (assetKey: string, selected: boolean) => void;
  };
}) {
  const visibleItems = items.slice(0, visibleLimit);

  return (
    <div className="flex flex-col gap-4 pt-4">
      <p className="text-sm text-secondary-foreground">{notice}</p>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-6 text-sm text-secondary-foreground squircle">
          {emptyMessage}
        </div>
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            {visibleItems.map((asset) => {
              const badge = originBadge(asset.origin);
              const isSelected = Boolean(
                selection?.selectedKeys.has(asset.assetKey),
              );
              const canSelect = selection
                ? (selection.isSelectable?.(asset) ?? true)
                : false;
              const references = asset.references ?? [];
              const purposes = assetPurposes(asset);

              return (
                <li
                  className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-3.5 text-sm squircle"
                  key={asset.assetKey}
                >
                  {selection && (
                    <Checkbox
                      aria-label={`Selecionar ${asset.publicId}`}
                      checked={isSelected}
                      disabled={
                        !canSelect || (!isSelected && selection.maxReached)
                      }
                      onCheckedChange={(checked) =>
                        selection.onToggle(asset.assetKey, checked === true)
                      }
                    />
                  )}

                  <AssetThumbnail asset={asset} />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileNameLabel
                        className="max-w-full font-mono text-xs font-medium"
                        extension={asset.format}
                        name={asset.publicId}
                      />
                      <Badge className={badge.className} variant="secondary">
                        {badge.label}
                      </Badge>
                      {asset.backupOnly && (
                        <Badge variant="secondary">Só backup</Badge>
                      )}
                      {purposes.has("action") && (
                        <Badge variant="secondary">Arquivo de ação</Badge>
                      )}
                      {purposes.has("profile") && (
                        <Badge variant="secondary">Imagem de perfil</Badge>
                      )}
                      {purposes.has("logo") && (
                        <Badge variant="secondary">Logotipo</Badge>
                      )}
                      <Badge variant="secondary">
                        {resourceTypeLabel(asset.resourceType)}
                      </Badge>
                      {asset.status === "in_use" &&
                        !asset.canUnlinkFromActions && (
                          <Badge
                            className="border-amber-500/30 bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400"
                            variant="secondary"
                          >
                            Protegido (uso fora de arquivos de ação)
                          </Badge>
                        )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-secondary-foreground">
                      <span className="wrap-anywhere">
                        Pasta: {asset.folder}
                      </span>
                      <span>Tamanho: {formatBytes(asset.bytes)}</span>
                      {asset.width && asset.height && (
                        <span>
                          {asset.width}×{asset.height}px
                        </span>
                      )}
                      <span>
                        Enviado em: {formatDateTimePtBr(asset.createdAt)}
                      </span>
                    </div>

                    {references.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {references.slice(0, 4).map((ref) => {
                          const isActionFile =
                            ref.source === "action_work_files" ||
                            ref.source === "action_content_files";
                          const partnerSuffix =
                            ref.partners && ref.partners.length > 0
                              ? ` (${ref.partners.join(", ")})`
                              : "";
                          return (
                            <Badge
                              className={
                                isActionFile
                                  ? "border-sky-500/30 bg-sky-500/10 dark:bg-sky-500/15 text-sky-700 dark:text-sky-400"
                                  : "border-amber-500/30 bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400"
                              }
                              key={`${ref.source}:${ref.entityId}`}
                              variant="secondary"
                            >
                              {referenceSourceLabel(ref.source)}: {ref.label}
                              {partnerSuffix}
                            </Badge>
                          );
                        })}
                        {references.length > 4 && (
                          <Badge variant="secondary">
                            +{references.length - 4} vínculo(s)
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>

                  {asset.secureUrl && !asset.backupOnly && (
                    <a
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                      href={asset.secureUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      Abrir
                      <ExternalLinkIcon />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>

          {items.length > visibleItems.length && (
            <div className="flex justify-center">
              <Button onClick={onShowMore} size="sm" variant="outline">
                Mostrar mais ({items.length - visibleItems.length} restantes)
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function reconcileConfirmedDeletions(
  report: CloudinaryAuditResponse,
  deleted: ReadonlyMap<string, string>,
): CloudinaryAuditResponse {
  const summary = { ...report.summary };
  function remaining(
    assets: CloudinaryAuditAsset[],
    count:
      | "orphanCandidatesCount"
      | "inUseCount"
      | "protectedRecentCount"
      | "protectedUnknownCount",
    bytes:
      | "recoverableBytes"
      | "inUseBytes"
      | "protectedRecentBytes"
      | "protectedUnknownBytes",
  ) {
    return assets.filter((asset) => {
      if (deleted.get(asset.assetKey) !== asset.createdAt) return true;
      summary[count] -= 1;
      summary[bytes] -= asset.bytes;
      summary.totalCatalogCount -= 1;
      summary.totalCatalogBytes -= asset.bytes;
      return false;
    });
  }

  return {
    ...report,
    backups: report.backups?.filter(
      (asset) => deleted.get(asset.assetKey) !== asset.createdAt,
    ),
    summary,
    orphanCandidates: remaining(
      report.orphanCandidates,
      "orphanCandidatesCount",
      "recoverableBytes",
    ),
    inUseAssets: remaining(
      report.inUseAssets ?? [],
      "inUseCount",
      "inUseBytes",
    ),
    protectedRecent: remaining(
      report.protectedRecent,
      "protectedRecentCount",
      "protectedRecentBytes",
    ),
    protectedUnknown: remaining(
      report.protectedUnknown,
      "protectedUnknownCount",
      "protectedUnknownBytes",
    ),
  };
}

function AdminCloudinaryPage() {
  const { person } = useAppContext();
  const queryClient = useQueryClient();
  const supabase = createSupabaseBrowserClient();

  const [purpose, setPurpose] =
    useState<(typeof purposeOptions)[number][0]>("all");
  const [activeTab, setActiveTab] = useState<AuditTabKey>("orphans");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("size_desc");
  const [search, setSearch] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(PAGE_LIMIT);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(
    () => new Set(),
  );
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [liveBackupOnly, setLiveBackupOnly] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const openBackupOnly = () => {
    setDeleteError(null);
    setLiveBackupOnly(true);
    setIsDeleteOpen(true);
  };
  const [lastDeleteResult, setLastDeleteResult] =
    useState<CloudinaryDeleteResponse | null>(null);

  const [confirmedDeletions, setConfirmedDeletions] = useState<{
    userId: string;
    reportAtDeletion: number;
    items: ReadonlyMap<string, string>;
    pendingBackupKeys: ReadonlySet<string>;
  }>();
  const {
    data: report,
    dataUpdatedAt,
    isLoading,
    isFetching,
    isRefetchError,
    error,
    refetch,
  } = useQuery<CloudinaryAuditResponse, Error>({
    queryKey: ["cloudinary-audit", person.user_id],
    queryFn: () => getCloudinaryAudit(supabase),
    enabled: false,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: Infinity,
  });

  const currentDeletions =
    confirmedDeletions?.userId === person.user_id ? confirmedDeletions : null;
  const hasNewCatalog = currentDeletions
    ? dataUpdatedAt > currentDeletions.reportAtDeletion
    : false;
  const reconciled = useMemo(
    () =>
      report && currentDeletions
        ? reconcileConfirmedDeletions(report, currentDeletions.items)
        : report,
    [report, currentDeletions],
  );
  const data = hasNewCatalog ? report : reconciled;
  const pendingBackupKeys = !hasNewCatalog
    ? currentDeletions?.pendingBackupKeys
    : undefined;
  const awaitingFullReview = Boolean(currentDeletions && !hasNewCatalog);
  const catalogDisagrees =
    hasNewCatalog &&
    report &&
    reconciled &&
    reconciled.summary.totalCatalogCount < report.summary.totalCatalogCount;

  useEffect(() => {
    if (!data) return;
    const validKeys = new Set<string>([
      ...(data.backups ?? []).map((item) => item.assetKey),
      ...data.orphanCandidates.map((item) => item.assetKey),
      ...(data.inUseAssets ?? [])
        .filter((item) => item.canUnlinkFromActions === true)
        .map((item) => item.assetKey),
    ]);
    setSelectedKeys((prev) => {
      if (prev.size === 0) return prev;
      const next = new Set<string>();
      for (const key of prev) {
        if (validKeys.has(key)) next.add(key);
      }
      return next.size === prev.size ? prev : next;
    });
  }, [data]);

  const deleteMutation = useMutation({
    mutationFn: async ({
      items,
      allowReferencedInActions,
      liveBackupOnly,
    }: {
      items: CloudinaryAuditAsset[];
      allowReferencedInActions: boolean;
      liveBackupOnly: boolean;
    }) =>
      deleteCloudinaryAssets(supabase, {
        items: items.map((item) => ({
          publicId: item.publicId,
          resourceType: item.resourceType,
          assetKey: item.assetKey,
          providerAssetId: item.providerAssetId,
          ...(item.backupOnly ? { backupOnly: true } : {}),
        })),
        permanentConfirmation: CLOUDINARY_PERMANENT_CONFIRMATION,
        ...(liveBackupOnly ? { backupOnlyWithOriginal: true } : {}),
        ...(allowReferencedInActions ? { allowReferencedInActions: true } : {}),
      }),
    onSuccess: (result, { items, liveBackupOnly }) => {
      if (
        !liveBackupOnly &&
        (result.deleted.length > 0 || result.backupVerificationPending?.length)
      ) {
        const sent = new Map(
          items.map((asset) => [asset.assetKey, asset.createdAt]),
        );
        setConfirmedDeletions((previous) => {
          const confirmed = new Map(
            previous?.userId === person.user_id &&
              previous.reportAtDeletion === dataUpdatedAt
              ? previous.items
              : undefined,
          );
          for (const asset of result.deleted) {
            const createdAt = sent.get(asset.assetKey);
            if (createdAt !== undefined)
              confirmed.set(asset.assetKey, createdAt);
          }
          const pendingBackupKeys = new Set(
            previous?.userId === person.user_id &&
              previous.reportAtDeletion === dataUpdatedAt
              ? previous.pendingBackupKeys
              : undefined,
          );
          for (const asset of result.deleted)
            pendingBackupKeys.delete(asset.assetKey);
          for (const item of result.backupVerificationPending ?? [])
            pendingBackupKeys.add(item.assetKey);
          return {
            userId: person.user_id,
            reportAtDeletion: dataUpdatedAt,
            items: confirmed,
            pendingBackupKeys,
          };
        });
      }
      setIsDeleteOpen(false);
      setLiveBackupOnly(false);
      setDeleteError(null);
      setSelectedKeys(new Set());
      setLastDeleteResult(result);
      if (result.unlinkedActionsCount > 0) {
        void queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.actions.all(),
        });
      }
      if (result.backupVerificationPending?.length) {
        toast.warning("Há backups pendentes de conferência.");
      } else if (result.failed.length > 0) {
        toast.warning("Parte da limpeza precisa de revisão.");
      } else if (
        result.deletedCount > 0 &&
        result.originalsAndDerivativesRemoved === 0
      ) {
        toast.success(
          "Limpeza de backups conferida. Os originais existentes foram preservados.",
        );
      } else if (result.deletedCount > 0 && result.unlinkedActionsCount > 0) {
        toast.success(
          `${result.deletedCount} arquivo(s) excluído(s) (${formatBytes(result.freedBytes)} liberados) e ${result.unlinkedActionsCount} ação(ões) atualizada(s).`,
        );
      } else if (result.deletedCount > 0) {
        toast.success(
          `${result.deletedCount} arquivo(s) excluído(s) (${formatBytes(result.freedBytes)} liberados).`,
        );
      } else {
        toast.info("Nenhum arquivo foi excluído após a rechecagem.");
      }
    },
    onError: (err) => {
      setDeleteError(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir os arquivos selecionados.",
      );
    },
  });

  const filterAndSortItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (items: CloudinaryAuditAsset[]) => {
      const filtered = items.filter((item) => {
        if (typeFilter !== "all" && item.resourceType !== typeFilter) {
          return false;
        }
        if (!query) return true;
        if (
          item.publicId.toLowerCase().includes(query) ||
          item.folder.toLowerCase().includes(query) ||
          item.format.toLowerCase().includes(query)
        ) {
          return true;
        }
        return (item.references ?? []).some(
          (ref) =>
            ref.label.toLowerCase().includes(query) ||
            (ref.partners ?? []).some((partner) =>
              partner.toLowerCase().includes(query),
            ),
        );
      });
      return sortAssets(filtered, sortOrder);
    };
  }, [search, typeFilter, sortOrder]);

  const filteredOrphans = useMemo(
    () =>
      data
        ? filterAndSortItems(
            data.orphanCandidates.filter(
              (item) => item.origin !== "former_client_folder",
            ),
          )
        : [],
    [data, filterAndSortItems],
  );
  const filteredInUse = useMemo(
    () =>
      filterAndSortItems(
        (data?.inUseAssets ?? []).filter(
          (item) => purpose === "all" || assetPurposes(item).has(purpose),
        ),
      ),
    [data, filterAndSortItems, purpose],
  );
  const filteredRecent = useMemo(
    () => (data ? filterAndSortItems(data.protectedRecent) : []),
    [data, filterAndSortItems],
  );
  const filteredUnknown = useMemo(
    () => (data ? filterAndSortItems(data.protectedUnknown) : []),
    [data, filterAndSortItems],
  );

  const filteredFormer = useMemo(
    () =>
      filterAndSortItems([
        ...(data?.orphanCandidates ?? []).filter(
          (item) => item.origin === "former_client_folder",
        ),
        ...(data?.backups ?? []).filter(
          (item) => item.origin === "former_client_folder",
        ),
      ]),
    [data, filterAndSortItems],
  );
  const filteredBackups = useMemo(
    () =>
      filterAndSortItems(
        (data?.backups ?? []).filter(
          (item) => item.origin !== "former_client_folder",
        ),
      ),
    [data, filterAndSortItems],
  );

  const selectionPool = (
    activeTab === "in_use"
      ? filteredInUse.filter((item) => item.canUnlinkFromActions)
      : activeTab === "former"
        ? filteredFormer
        : activeTab === "backups"
          ? filteredBackups
          : activeTab === "orphans"
            ? filteredOrphans
            : []
  ).filter(
    (item) => item.providerAssetId && !pendingBackupKeys?.has(item.assetKey),
  );
  const selectedAssets = selectionPool.filter((item) =>
    selectedKeys.has(item.assetKey),
  );

  const selectedBytes = useMemo(
    () => selectedAssets.reduce((sum, item) => sum + item.bytes, 0),
    [selectedAssets],
  );

  const affectedActionsCount = useMemo(() => {
    if (activeTab !== "in_use" || selectedAssets.length === 0) return 0;
    const actionIds = new Set<string>();
    for (const asset of selectedAssets) {
      for (const ref of asset.references ?? []) {
        if (
          ref.source === "action_work_files" ||
          ref.source === "action_content_files"
        ) {
          actionIds.add(ref.entityId);
        }
      }
    }
    return actionIds.size;
  }, [activeTab, selectedAssets]);

  const toggleAsset = (assetKey: string, checked: boolean) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (checked) {
        if (next.size >= MAX_CLOUDINARY_PERMANENT_BATCH) return prev;
        next.add(assetKey);
      } else {
        next.delete(assetKey);
      }
      return next;
    });
  };

  const selectVisibleBatch = () => {
    const visibleItems = selectionPool.slice(0, visibleLimit);
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      for (const item of visibleItems) {
        if (next.size >= MAX_CLOUDINARY_PERMANENT_BATCH) break;
        next.add(item.assetKey);
      }
      return next;
    });
  };

  const selectableInUseCount = useMemo(
    () =>
      filteredInUse.filter(
        (item) => item.canUnlinkFromActions && item.providerAssetId,
      ).length,
    [filteredInUse],
  );

  const apiError = error instanceof CloudinaryAuditApiError ? error : null;
  const missingCredentials = apiError?.code === "CLOUDINARY_NOT_CONFIGURED";

  return (
    <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-6 p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <CloudIcon className="size-6 text-secondary-foreground" />
            <h1 className="pb-0 text-2xl font-bold text-foreground">
              Arquivos no Cloudinary
            </h1>
          </div>
          <p className="text-sm text-secondary-foreground">
            Compara o catálogo completo do Cloudinary com todas as referências
            salvas na UZZINA. Exclua arquivos sem vínculo (&gt; 24h) ou remova
            mídias em uso ligadas a ações limpando os anexos automaticamente.
          </p>
        </div>

        <Button
          disabled={isFetching || deleteMutation.isPending}
          onClick={() => {
            setVisibleLimit(PAGE_LIMIT);
            void refetch();
          }}
          variant="secondary"
        >
          {isFetching
            ? "Analisando..."
            : data
              ? "Atualizar análise"
              : "Carregar análise"}
          <RefreshCwIcon className={isFetching ? "animate-spin" : undefined} />
        </Button>
      </div>

      {isLoading ? (
        <div
          className="flex min-h-60 items-center justify-center gap-4 rounded-2xl border border-border bg-card p-8 squircle"
          role="status"
        >
          <ULoader className="text-primary" size="2xl" />
          <p className="animate-pulse text-sm font-medium text-secondary-foreground">
            Consultando catálogo do Cloudinary e referências no banco...
          </p>
        </div>
      ) : !data && !error ? (
        <p className="text-base text-secondary-foreground">
          Carregar a análise consulta o catálogo do Cloudinary.
        </p>
      ) : !data ? (
        <div className="flex flex-col gap-4">
          <Alert
            className={
              missingCredentials
                ? "border-amber-500/30/40 bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400"
                : undefined
            }
            variant={missingCredentials ? "default" : "destructive"}
          >
            <AlertTriangleIcon />
            <AlertTitle>
              {missingCredentials
                ? "Credenciais do Cloudinary necessárias no servidor"
                : "Não foi possível auditar o Cloudinary"}
            </AlertTitle>
            <AlertDescription>
              {missingCredentials
                ? "Adicione CLOUDINARY_API_KEY e CLOUDINARY_API_SECRET nas variáveis de ambiente privadas do servidor (.env.production.local e Vercel) para listar o catálogo com segurança."
                : apiError?.message ||
                  error?.message ||
                  "Erro inesperado ao consultar o catálogo."}
            </AlertDescription>
          </Alert>
          <div>
            <Button onClick={() => void refetch()} variant="outline">
              Tentar novamente
            </Button>
          </div>
        </div>
      ) : (
        <>
          {isRefetchError && (
            <Alert className="border-amber-500/30/40 bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400">
              <AlertTriangleIcon />
              <AlertTitle>Não foi possível atualizar a análise</AlertTitle>
              <AlertDescription>
                A tela mostra a última leitura com as exclusões confirmadas já
                descontadas. Use Atualizar análise para conferir o catálogo
                novamente.
              </AlertDescription>
            </Alert>
          )}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <SummaryCard
              hint={`Total: ${formatBytes(data.summary.totalCatalogBytes)}`}
              label="Catálogo no Cloudinary"
              value={data.summary.totalCatalogCount}
            />
            <SummaryCard
              hint={`Em uso: ${formatBytes(data.summary.inUseBytes)}`}
              label="Em uso na UZZINA"
              tone="info"
              value={data.summary.inUseCount}
            />
            <SummaryCard
              hint={`Recuperável estimado: ${formatBytes(data.summary.recoverableBytes)}`}
              label="Sem vínculo (inclui ex-clientes)"
              tone={
                data.summary.orphanCandidatesCount > 0 ? "warning" : "default"
              }
              value={data.summary.orphanCandidatesCount}
            />
            <SummaryCard
              hint={`${data.summary.protectedRecentCount} recentes · ${data.summary.protectedUnknownCount} origem desconhecida`}
              label="Protegidos fora da exclusão"
              value={
                data.summary.protectedRecentCount +
                data.summary.protectedUnknownCount
              }
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-xs text-secondary-foreground squircle">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheckIcon className="size-4 text-emerald-700 dark:text-emerald-400" />
              <span>
                Conta:{" "}
                <strong className="text-foreground">
                  {data.coverage.cloudName}
                </strong>
              </span>
              <span>·</span>
              <span>
                Referências únicas no banco:{" "}
                <strong className="text-foreground">
                  {data.coverage.referencedAssetsCount}
                </strong>
              </span>
              <span>·</span>
              <span>
                Páginas lidas:{" "}
                <strong className="text-foreground">
                  {data.coverage.pagesScanned}
                </strong>
              </span>
              <span>·</span>
              <span>
                Proteção para envios recentes:{" "}
                <strong className="text-foreground">
                  {data.coverage.recentGraceHours}h
                </strong>
              </span>
            </div>
            <span>
              Última leitura: {formatDateTimePtBr(data.coverage.scannedAt)}
            </span>
          </div>

          {awaitingFullReview && (
            <Alert
              className={
                pendingBackupKeys?.size
                  ? "border-amber-500/30/40 bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400"
                  : "border-sky-500/30/40 bg-sky-500/10 dark:bg-sky-500/15 text-sky-700 dark:text-sky-400"
              }
            >
              <AlertTitle>
                {pendingBackupKeys?.size
                  ? `${pendingBackupKeys.size} backup(s) pendentes de conferência`
                  : "Lista atualizada com as exclusões confirmadas"}
              </AlertTitle>
              <AlertDescription>
                {pendingBackupKeys?.size
                  ? "O Cloudinary ainda não confirmou todos os itens. Confira o resultado da limpeza antes de iniciar outro lote."
                  : "Os totais já refletem as exclusões confirmadas nesta sessão."}
              </AlertDescription>
            </Alert>
          )}
          {catalogDisagrees && (
            <Alert className="border-amber-500/30/40 bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400">
              <AlertTriangleIcon />
              <AlertTitle>
                O catálogo ainda mostra arquivos da última limpeza
              </AlertTitle>
              <AlertDescription>
                Os totais refletem a última leitura do catálogo do Cloudinary.
              </AlertDescription>
            </Alert>
          )}
          {lastDeleteResult && (
            <Alert
              className={
                lastDeleteResult.failed.length > 0 ||
                Boolean(lastDeleteResult.backupVerificationPending?.length) ||
                catalogDisagrees ||
                lastDeleteResult.deletedCount === 0
                  ? "border-amber-500/30/40 bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400"
                  : "border-emerald-500/30/40 bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
              }
            >
              <CheckCircle2Icon />
              <AlertAction>
                <Button
                  onClick={() => setLastDeleteResult(null)}
                  size="xs"
                  variant="ghost"
                >
                  Fechar
                </Button>
              </AlertAction>
              <AlertTitle>
                {lastDeleteResult.originalsAndDerivativesRemoved === 0
                  ? `Resultado dos backups (${lastDeleteResult.backupsCleared ?? 0} arquivo(s) com limpeza confirmada)`
                  : `Resultado da limpeza (${lastDeleteResult.deletedCount} excluído(s) · ${formatBytes(lastDeleteResult.freedBytes)} em originais`}
                {lastDeleteResult.unlinkedActionsCount > 0
                  ? ` · ${lastDeleteResult.unlinkedActionsCount} ação(ões) atualizada(s)`
                  : ""}
                {lastDeleteResult.originalsAndDerivativesRemoved !== 0 && ")"}
              </AlertTitle>
              <AlertDescription>
                {lastDeleteResult.originalsAndDerivativesRemoved !==
                  undefined && (
                  <p>
                    {lastDeleteResult.originalsAndDerivativesRemoved}{" "}
                    original(is) com derivados removidos.{" "}
                    {lastDeleteResult.backupsCleared ?? 0} arquivo(s) com
                    limpeza de backup confirmada.
                  </p>
                )}
                {Boolean(
                  lastDeleteResult.backupVerificationPending?.length,
                ) && (
                  <p>
                    {Array.from(
                      new Set(
                        lastDeleteResult.backupVerificationPending?.map(
                          (item) => item.message,
                        ),
                      ),
                    ).join(" ")}{" "}
                    {lastDeleteResult.backupVerificationPending
                      ?.slice(0, 3)
                      .map((item) => item.publicId)
                      .join(", ")}
                    .
                  </p>
                )}
                {lastDeleteResult.skipped.length > 0 && (
                  <span>
                    {lastDeleteResult.skipped.length} arquivo(s) preservado(s)
                    na rechecagem (
                    {Array.from(
                      new Set(
                        lastDeleteResult.skipped.map((item) =>
                          skipReasonLabel(item.reason),
                        ),
                      ),
                    ).join(", ")}
                    ).
                  </span>
                )}
                {lastDeleteResult.failed.length > 0 && (
                  <span>
                    {lastDeleteResult.failed.length} arquivo(s) falharam:{" "}
                    {lastDeleteResult.failed
                      .slice(0, 3)
                      .map((item) => item.message)
                      .filter(
                        (message, index, messages) =>
                          messages.indexOf(message) === index,
                      )
                      .join(" ")}
                  </span>
                )}
                {!catalogDisagrees &&
                  !lastDeleteResult.backupVerificationPending?.length &&
                  lastDeleteResult.deletedCount > 0 &&
                  lastDeleteResult.skipped.length === 0 &&
                  lastDeleteResult.failed.length === 0 && (
                    <span>
                      {lastDeleteResult.unlinkedActionsCount > 0
                        ? `Arquivos removidos do Cloudinary e links limpos em ${lastDeleteResult.unlinkedActionsCount} ação(ões).`
                        : lastDeleteResult.originalsAndDerivativesRemoved === 0
                          ? "Os itens selecionados estão sem backup. Os originais existentes foram preservados."
                          : "Todos os arquivos selecionados foram removidos do Cloudinary."}
                    </span>
                  )}
              </AlertDescription>
            </Alert>
          )}

          {data.coverage.truncated && (
            <Alert className="border-amber-500/30/40 bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400">
              <AlertTriangleIcon />
              <AlertTitle>Varredura parcial do catálogo</AlertTitle>
              <AlertDescription>
                A conta atingiu o limite de páginas desta consulta. Alguns
                arquivos podem não aparecer nesta listagem.
              </AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-60 flex-1 sm:max-w-sm">
                <Input
                  aria-label="Filtrar arquivos por pasta, nome ou ação vinculada"
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setVisibleLimit(PAGE_LIMIT);
                  }}
                  placeholder="Buscar por pasta, nome, formato ou ação..."
                  value={search}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: "all", label: "Todos" },
                    { id: "image", label: "Imagens" },
                    { id: "video", label: "Vídeos" },
                    { id: "raw", label: "Outros" },
                  ] as const
                ).map((option) => (
                  <Button
                    key={option.id}
                    onClick={() => {
                      setTypeFilter(option.id);
                      setVisibleLimit(PAGE_LIMIT);
                    }}
                    size="sm"
                    type="button"
                    variant={typeFilter === option.id ? "default" : "outline"}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-secondary-foreground">
                Ordenar por:
              </span>
              {(
                [
                  { id: "size_desc", label: "Maior tamanho" },
                  { id: "size_asc", label: "Menor tamanho" },
                  { id: "date_desc", label: "Mais recentes" },
                  { id: "date_asc", label: "Mais antigos" },
                ] as const
              ).map((option) => (
                <Button
                  key={option.id}
                  onClick={() => {
                    setSortOrder(option.id);
                    setVisibleLimit(PAGE_LIMIT);
                  }}
                  size="sm"
                  type="button"
                  variant={sortOrder === option.id ? "default" : "outline"}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>

          <Separator />

          <Tabs
            onValueChange={(value) => {
              setActiveTab(String(value) as AuditTabKey);
              setSelectedKeys(new Set());
              setVisibleLimit(PAGE_LIMIT);
            }}
            value={activeTab}
          >
            <TabsList
              aria-label="Categorias da auditoria do Cloudinary"
              className="max-w-full overflow-x-auto overscroll-x-contain text-sm [&>[role=tab]]:shrink-0 [&>[role=tab]]:px-3"
            >
              <TabsTrigger value="orphans">
                Candidatos sem vínculo ({filteredOrphans.length})
              </TabsTrigger>
              <TabsTrigger value="in_use">
                Em uso na UZZINA ({filteredInUse.length})
              </TabsTrigger>
              <TabsTrigger value="recent">
                Recentes &lt; {data.coverage.recentGraceHours}h (
                {filteredRecent.length})
              </TabsTrigger>
              <TabsTrigger value="former">
                Ex-clientes ({filteredFormer.length})
              </TabsTrigger>
              <TabsTrigger value="backups">
                Backups ({filteredBackups.length})
              </TabsTrigger>
              <TabsTrigger value="unknown">
                Origem desconhecida ({filteredUnknown.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="orphans">
              <SelectionActionBar
                actionLabel="Excluir selecionados"
                isDeleting={deleteMutation.isPending}
                onRequestBackupOnly={openBackupOnly}
                onClearSelection={() => setSelectedKeys(new Set())}
                onRequestDelete={() => {
                  setDeleteError(null);
                  setIsDeleteOpen(true);
                }}
                onSelectVisibleBatch={selectVisibleBatch}
                selectableCount={filteredOrphans.length}
                selectedBytes={selectedBytes}
                selectedCount={selectedAssets.length}
              />

              <AssetList
                emptyMessage="Nenhum candidato sem vínculo encontrado com os filtros atuais."
                items={filteredOrphans}
                notice="Arquivos em pastas da UZZINA ou de parceiros conhecidos que não têm nenhuma referência no banco e foram enviados há mais de 24 horas."
                onShowMore={() => setVisibleLimit((prev) => prev + PAGE_LIMIT)}
                selection={{
                  isSelectable: (asset) =>
                    Boolean(
                      asset.providerAssetId &&
                      !pendingBackupKeys?.has(asset.assetKey),
                    ),
                  maxReached:
                    selectedAssets.length >= MAX_CLOUDINARY_PERMANENT_BATCH,
                  onToggle: toggleAsset,
                  selectedKeys,
                }}
                visibleLimit={visibleLimit}
              />
            </TabsContent>

            <TabsContent value="in_use">
              <div
                role="group"
                aria-label="Filtrar pelo uso do arquivo"
                className="flex flex-wrap gap-2 py-3"
              >
                {purposeOptions.map(([key, label]) => (
                  <Button
                    aria-pressed={purpose === key}
                    key={key}
                    size="sm"
                    variant={purpose === key ? "default" : "outline"}
                    onClick={() => {
                      setPurpose(key);
                      setSelectedKeys(new Set());
                      setVisibleLimit(PAGE_LIMIT);
                    }}
                  >
                    {label}
                  </Button>
                ))}
              </div>
              <SelectionActionBar
                actionLabel="Excluir e limpar ações"
                affectedActionsCount={affectedActionsCount}
                isDeleting={deleteMutation.isPending}
                onClearSelection={() => setSelectedKeys(new Set())}
                onRequestDelete={() => {
                  setDeleteError(null);
                  setIsDeleteOpen(true);
                }}
                onSelectVisibleBatch={selectVisibleBatch}
                selectableCount={selectableInUseCount}
                selectedBytes={selectedBytes}
                selectedCount={selectedAssets.length}
              />

              <AssetList
                emptyMessage="Nenhum arquivo em uso encontrado com os filtros atuais."
                items={filteredInUse}
                notice="Arquivos referenciados na UZZINA. Arquivos ligados apenas a anexos ou mídias do Instagram em ações podem ser selecionados para exclusão e limpeza automática dos links. Logotipos, avatares e citações em texto permanecem protegidos."
                onShowMore={() => setVisibleLimit((prev) => prev + PAGE_LIMIT)}
                selection={{
                  isSelectable: (asset) =>
                    Boolean(
                      asset.canUnlinkFromActions && asset.providerAssetId,
                    ),
                  maxReached:
                    selectedAssets.length >= MAX_CLOUDINARY_PERMANENT_BATCH,
                  onToggle: toggleAsset,
                  selectedKeys,
                }}
                visibleLimit={visibleLimit}
              />
            </TabsContent>

            <TabsContent value="recent">
              <AssetList
                emptyMessage="Nenhum arquivo recente sem vínculo no momento."
                items={filteredRecent}
                notice="Arquivos enviados nas últimas 24 horas ficam automaticamente protegidos contra exclusão para não interferir em uploads em andamento."
                onShowMore={() => setVisibleLimit((prev) => prev + PAGE_LIMIT)}
                visibleLimit={visibleLimit}
              />
            </TabsContent>

            {(
              [
                [
                  "former",
                  filteredFormer,
                  "Arquivos sem vínculo de Execute Tecnologia e Ana Arcanjo Odontologia, incluindo os que só têm backup.",
                ],
                [
                  "backups",
                  filteredBackups,
                  "Versões recuperáveis de arquivos já excluídos, sem vínculo conhecido na UZZINA.",
                ],
              ] as const
            ).map(([tab, items, notice]) => (
              <TabsContent key={tab} value={tab}>
                <SelectionActionBar
                  actionLabel="Excluir definitivamente"
                  isDeleting={deleteMutation.isPending}
                  onRequestBackupOnly={
                    tab === "former" ? openBackupOnly : undefined
                  }
                  onClearSelection={() => setSelectedKeys(new Set())}
                  onRequestDelete={() => {
                    setDeleteError(null);
                    setIsDeleteOpen(true);
                  }}
                  onSelectVisibleBatch={selectVisibleBatch}
                  selectableCount={
                    items.filter((item) => item.providerAssetId).length
                  }
                  selectedBytes={selectedBytes}
                  selectedCount={selectedAssets.length}
                />
                <AssetList
                  emptyMessage="Nenhum arquivo encontrado com os filtros atuais."
                  items={items}
                  notice={notice}
                  onShowMore={() =>
                    setVisibleLimit((prev) => prev + PAGE_LIMIT)
                  }
                  selection={{
                    isSelectable: (asset) =>
                      Boolean(
                        asset.providerAssetId &&
                        !pendingBackupKeys?.has(asset.assetKey),
                      ),
                    maxReached:
                      selectedAssets.length >= MAX_CLOUDINARY_PERMANENT_BATCH,
                    onToggle: toggleAsset,
                    selectedKeys,
                  }}
                  visibleLimit={visibleLimit}
                />
              </TabsContent>
            ))}

            <TabsContent value="unknown">
              <AssetList
                emptyMessage="Nenhum arquivo em pasta desconhecida encontrado."
                items={filteredUnknown}
                notice="Arquivos fora da pasta uzzina/ e sem pasta correspondente a um parceiro da UZZINA. Permanecem bloqueados fora da exclusão até você confirmar se pertencem a outro projeto."
                onShowMore={() => setVisibleLimit((prev) => prev + PAGE_LIMIT)}
                visibleLimit={visibleLimit}
              />
            </TabsContent>
          </Tabs>
        </>
      )}

      <CloudinaryDeleteConfirmDialog
        permanent
        backupOnlyCount={
          liveBackupOnly
            ? selectedAssets.length
            : selectedAssets.filter((item) => item.backupOnly).length
        }
        affectedActionsCount={affectedActionsCount}
        errorMessage={deleteError}
        formattedTotalBytes={formatBytes(selectedBytes)}
        isDeleting={deleteMutation.isPending}
        isOpen={isDeleteOpen}
        onConfirm={() => {
          setDeleteError(null);
          deleteMutation.mutate({
            items: selectedAssets,
            allowReferencedInActions: activeTab === "in_use",
            liveBackupOnly,
          });
        }}
        onOpenChange={(open) => {
          if (!deleteMutation.isPending) {
            setIsDeleteOpen(open);
            if (!open) {
              setDeleteError(null);
              setLiveBackupOnly(false);
            }
          }
        }}
        selectedCount={selectedAssets.length}
      />

      <AppBarSpacer />
    </div>
  );
}
