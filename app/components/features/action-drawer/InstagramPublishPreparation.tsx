import { FileNameLabel, fileNameFromUrl } from "../media/FileNameLabel";
import { getCloudinaryVideoPosterUrl } from "../media/FilePreviewPanel";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentProps,
} from "react";
import { ptBR } from "date-fns/locale/pt-BR";
import { toast } from "sonner";
import { cn } from "~/lib/utils";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button, buttonVariants } from "~/components/ui/button";
import { ButtonGroup } from "~/components/ui/button-group";
import { Calendar } from "~/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { Separator } from "~/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { DATE_TIME_DISPLAY } from "~/lib/CONSTANTS";
import { getFormattedDateTime } from "~/utils/date";
import {
  instagramCancelScheduleRequest,
  instagramScheduleRequest,
  instagramPublishRequest,
  InstagramPublishError,
  type PublishInput,
  type PublishSchedule,
  type PublishState,
} from "~/models/instagram-publish";
import {
  getInstagramPublishMediaKind,
  instagramPublishMediaError,
} from "~/lib/instagram-publish-media";
import {
  getScheduleShortcuts,
  pickPartnerPostTime,
} from "~/lib/instagram-schedule-shortcuts";
import {
  AlertTriangleIcon,
  CalendarIcon,
  CopyIcon,
  GripVerticalIcon,
  PlayIcon,
  RotateCcwIcon,
  XIcon,
} from "lucide-react";

type Format = PublishInput["format"];
type PublishMode = "publish" | "schedule";
const MIN_SCHEDULE_LEAD_MS = 5 * 60_000;

function getAttemptStatus(status: string) {
  switch (status) {
    case "published":
      return {
        label: "Publicado",
        variant: "secondary" as const,
        className: "bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
      };
    case "pending":
      return {
        label: "Em andamento",
        variant: "secondary" as const,
        className: "bg-sky-500/10 dark:bg-sky-500/15 text-sky-700 dark:text-sky-400",
      };
    case "failed":
      return {
        label: "Falhou",
        variant: "destructive" as const,
        className: undefined,
      };
    case "partial":
      return {
        label: "Parcial",
        variant: "secondary" as const,
        className: "bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400",
      };
    default:
      return {
        label: "Conferir",
        variant: "secondary" as const,
        className: "bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400",
      };
  }
}

function getScheduleStatus(status: string) {
  switch (status) {
    case "scheduled":
      return {
        label: "Programado",
        variant: "secondary" as const,
        className: "bg-sky-500/10 dark:bg-sky-500/15 text-sky-700 dark:text-sky-400",
      };
    case "preparing":
      return {
        label: "Preparando",
        variant: "secondary" as const,
        className: "bg-sky-500/10 dark:bg-sky-500/15 text-sky-700 dark:text-sky-400",
      };
    case "processing":
      return {
        label: "Publicando",
        variant: "secondary" as const,
        className: "bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400",
      };
    case "published":
      return {
        label: "Publicado",
        variant: "secondary" as const,
        className: "bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
      };
    case "failed":
      return {
        label: "Falhou",
        variant: "destructive" as const,
        className: undefined,
      };
    case "partial":
      return {
        label: "Parcial",
        variant: "secondary" as const,
        className: "bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400",
      };
    case "cancelled":
      return {
        label: "Cancelado",
        variant: "secondary" as const,
        className: undefined,
      };
    default:
      return {
        label: "Conferir",
        variant: "secondary" as const,
        className: "bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400",
      };
  }
}

function formatTimeInputValue(value: Date | undefined): string {
  if (!value) return "";
  const hours = String(value.getHours()).padStart(2, "0");
  const minutes = String(value.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function ScheduleDateTimePicker({
  ariaLabel,
  date,
  className,
  minimumLeadMinutes,
  placeholder,
  variant,
  size = "default",
  onSelect,
}: {
  ariaLabel: string;
  date?: Date;
  className?: string;
  minimumLeadMinutes: number;
  placeholder: string;
  variant: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  onSelect: (date: Date) => void;
}) {
  const timeInputId = useId();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(date);
  const getInitialDate = () => {
    const timestamp = Date.now() + minimumLeadMinutes * 60_000;
    return new Date(Math.ceil(timestamp / 60_000) * 60_000);
  };
  const timeValue = selectedDate ?? getInitialDate();
  const handleCalendarSelect = (newDate: Date | undefined) => {
    if (!newDate) return;
    const current = selectedDate ? new Date(selectedDate) : getInitialDate();
    current.setFullYear(
      newDate.getFullYear(),
      newDate.getMonth(),
      newDate.getDate(),
    );
    setSelectedDate(current);
  };
  const handleTimeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    if (!raw) return;
    const [hoursStr, minutesStr] = raw.split(":");
    const hours = Number(hoursStr);
    const minutes = Number(minutesStr);
    if (Number.isNaN(hours) || Number.isNaN(minutes)) return;
    const next = selectedDate ? new Date(selectedDate) : getInitialDate();
    next.setHours(hours, minutes, 0, 0);
    setSelectedDate(next);
  };
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      setSelectedDate(date);
    } else if (selectedDate && selectedDate.getTime() !== date?.getTime()) {
      onSelect(selectedDate);
    }
  };
  return (
    <Popover onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            aria-label={ariaLabel}
            className={cn("justify-start font-normal", className)}
            size={size}
            type="button"
            variant={variant}
          />
        }
      >
        <CalendarIcon />
        {date
          ? getFormattedDateTime(date, DATE_TIME_DISPLAY.DayDateMonthTime)
          : placeholder}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2">
        <Calendar
          defaultMonth={selectedDate}
          locale={ptBR}
          mode="single"
          onSelect={handleCalendarSelect}
          selected={selectedDate}
        />
        <Separator className="my-2" />
        <div className="flex items-center justify-between gap-2 px-1">
          <Label
            className="text-muted-foreground text-xs"
            htmlFor={timeInputId}
          >
            Defina a hora
          </Label>
          <Input
            className="h-8 w-auto"
            id={timeInputId}
            onChange={handleTimeChange}
            type="time"
            value={formatTimeInputValue(timeValue)}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

function usernameWithoutAt(username: string | null) {
  return username?.replace(/^@+/, "") ?? "";
}

const categoryOptions = [
  { id: "post", label: "Post" },
  { id: "carousel", label: "Carrossel" },
  { id: "reels", label: "Reel" },
  { id: "stories", label: "Stories" },
] as const;

function getFormat(category: string, files: string[]): Format | null {
  if (category === "post") {
    return files.length === 1 &&
      getInstagramPublishMediaKind(files[0]) === "video"
      ? "video"
      : "feed";
  }
  if (category === "carousel") return "feed";
  if (category === "reels") return "reel";
  if (category === "stories") return "stories";
  return null;
}

function SortablePublishFile({
  fileIndex,
  index,
  url,
  busy,
  onRemove,
}: {
  fileIndex: number;
  index: number;
  url: string;
  busy: boolean;
  onRemove: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: fileIndex });

  const isImage = getInstagramPublishMediaKind(url) === "image";
  const poster = isImage ? url : getCloudinaryVideoPosterUrl(url);
  const [failedPreview, setFailedPreview] = useState<string | null>(null);

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(
        "flex min-w-0 items-center gap-2 rounded-xl bg-card p-2 squircle",
        isDragging && "z-10 opacity-60",
      )}
    >
      <Button
        {...attributes}
        {...listeners}
        aria-label={`Arrastar arquivo ${index + 1} para reordenar`}
        className="shrink-0 touch-none"
        disabled={busy}
        size="icon-sm"
        type="button"
        variant="ghost"
      >
        <GripVerticalIcon />
      </Button>
      <span
        aria-hidden="true"
        className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-card squircle"
      >
        {poster && poster !== failedPreview && (
          <img
            src={poster}
            alt=""
            className="size-full object-cover"
            onError={() => setFailedPreview(poster)}
          />
        )}
        {!isImage && (
          <PlayIcon
            className={cn(
              "absolute size-4",
              poster && poster !== failedPreview && "image-icon text-white",
            )}
          />
        )}
      </span>
      <FileNameLabel
        name={fileNameFromUrl(url)}
        prefix={`${index + 1}. `}
        className="flex-1 text-sm"
      />
      <Button
        size="sm"
        type="button"
        variant="ghost"
        disabled={busy}
        onClick={onRemove}
      >
        Remover
      </Button>
    </div>
  );
}

export function InstagramPublishPreparation({
  actionId,
  files,
  caption,
  actionCategory,
  partnerSlugs,
}: {
  actionId: string | null | undefined;
  files: string[];
  caption: string | null;
  actionCategory: string;
  partnerSlugs: string[];
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<PublishMode>("publish");
  const [selected, setSelected] = useState<number[]>([]);
  const [state, setState] = useState<PublishState | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [scheduleBusy, setScheduleBusy] = useState(false);
  const scheduleLock = useRef(false);
  const [cancellingScheduleId, setCancellingScheduleId] = useState<
    string | null
  >(null);
  const [retryingScheduleId, setRetryingScheduleId] = useState<string | null>(
    null,
  );
  const [uncertain, setUncertain] = useState(false);
  const [scheduleDates, setScheduleDates] = useState<(Date | null)[]>([null]);
  const sendLock = useRef(false);
  const pendingNoticeShown = useRef(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function handleFileDragEnd(event: DragEndEvent) {
    const activeId = event.active.id;
    const overId = event.over?.id;
    if (overId === undefined || activeId === overId) return;
    if (typeof activeId !== "number" || typeof overId !== "number") return;

    setSelected((current) => {
      const from = current.indexOf(activeId);
      const to = current.indexOf(overId);
      if (from < 0 || to < 0) return current;
      return arrayMove(current, from, to);
    });
  }

  const refresh = useCallback(
    async (silent = false) => {
      if (!actionId) return;
      try {
        const next = await instagramPublishRequest(actionId);
        setState(next);
      } catch (error) {
        setState(null);
        if (!silent)
          toast.error(
            error instanceof Error
              ? error.message
              : "Não foi possível consultar os perfis.",
          );
      }
    },
    [actionId],
  );

  useEffect(() => {
    if (!actionId) return;
    let active = true;
    void instagramPublishRequest(actionId, undefined, "connection")
      .then((next) => {
        if (active) setState(next);
      })
      .catch(() => {
        // An unavailable check keeps the entry point hidden.
      });
    return () => {
      active = false;
    };
  }, [actionId]);

  const connectedPartners =
    state?.partners.filter(
      (item) => partnerSlugs.includes(item.slug) && item.username,
    ) ?? [];
  const partner = connectedPartners.length === 1 ? connectedPartners[0] : null;
  const format = getFormat(
    actionCategory,
    selected.map((index) => files[index]),
  );
  const categorySelected = categoryOptions.some(
    (option) => option.id === actionCategory,
  );
  const mediaError =
    actionCategory === "post" && selected.length > 1
      ? "Post estático aceita um arquivo. Para vários arquivos, use a categoria Carrossel."
      : format
        ? instagramPublishMediaError(
            format,
            selected.map((index) => files[index]),
          )
        : "A categoria desta ação não corresponde a um formato publicável.";
  const blocked = state?.attempts.some(
    (item) =>
      item.partner_id === partner?.id &&
      ["pending", "uncertain", "partial"].includes(item.status),
  );
  useEffect(() => {
    if (!open || loading || busy || !blocked || pendingNoticeShown.current)
      return;
    pendingNoticeShown.current = true;
    toast(
      "Há um envio pendente ou parcial. Confira o Instagram antes de tentar novamente.",
    );
  }, [blocked, busy, loading, open]);
  const scheduleHasInvalidDate = scheduleDates.some(
    (date) =>
      date !== null && date.getTime() < Date.now() + MIN_SCHEDULE_LEAD_MS,
  );
  const firstEmptyIndex = scheduleDates.findIndex((date) => date === null);
  const scheduleShortcuts = getScheduleShortcuts({
    now: new Date(),
    postTime: pickPartnerPostTime(format, partner ?? {}),
    minimumLeadMs: MIN_SCHEDULE_LEAD_MS,
  });
  const scheduledCount = scheduleDates.filter((date) => date !== null).length;

  function openDialog() {
    setSelected(files.map((_, index) => index));
    setMode("publish");
    setUncertain(false);
    pendingNoticeShown.current = false;
    setOpen(true);
    setLoading(true);
    void refresh().finally(() => setLoading(false));
  }

  function updateScheduleDate(index: number, date: Date) {
    setScheduleDates((previous) => {
      const next = [...previous];
      next[index] = date;
      if (next.length < 10 && next[next.length - 1] !== null) next.push(null);
      return next;
    });
  }

  function removeScheduleDate(index: number) {
    setScheduleDates((previous) => {
      const next = previous.filter((_, itemIndex) => itemIndex !== index);
      if (next.length === 0) return [null];
      if (next.length < 10 && next[next.length - 1] !== null) next.push(null);
      return next;
    });
  }

  async function publish() {
    if (
      !actionId ||
      !partner?.username ||
      !format ||
      mediaError ||
      blocked ||
      busy ||
      uncertain ||
      sendLock.current
    )
      return;
    sendLock.current = true;
    pendingNoticeShown.current = true;
    setBusy(true);
    try {
      await instagramPublishRequest(actionId, {
        actionId,
        partnerSlug: partner.slug,
        profileUsername: partner.username,
        format,
        files: selected.map((index) => files[index]),
        caption: caption ?? "",
        confirmed: true,
      });
      toast.success("Publicação enviada ao Instagram.");
    } catch (error) {
      setUncertain(
        !(error instanceof InstagramPublishError) ||
          (error.status >= 500 && error.outcome !== "failed"),
      );
      toast.error(
        error instanceof Error
          ? error.message
          : "Resultado incerto. Confira o Instagram antes de tentar novamente.",
      );
    } finally {
      await refresh(true);
      setBusy(false);
      sendLock.current = false;
    }
  }

  async function schedulePublication() {
    const dates = scheduleDates
      .filter((date): date is Date => date !== null)
      .map((date) => date.toISOString());
    if (
      !actionId ||
      !partner?.username ||
      !format ||
      mediaError ||
      dates.length === 0 ||
      scheduleHasInvalidDate ||
      scheduleBusy ||
      scheduleLock.current
    )
      return;
    scheduleLock.current = true;
    setScheduleBusy(true);
    try {
      await instagramScheduleRequest({
        operation: "schedule",
        actionId,
        partnerSlug: partner.slug,
        profileUsername: partner.username,
        format,
        files: selected.map((index) => files[index]),
        caption: format === "stories" ? "" : (caption ?? ""),
        scheduledAt: dates,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      toast.success("Programação salva.");
      await refresh(true);
      setScheduleDates([null]);
      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar a programação.",
      );
    } finally {
      scheduleLock.current = false;
      setScheduleBusy(false);
    }
  }

  async function retrySchedule(scheduleId: string) {
    if (
      !actionId ||
      !partner?.username ||
      !format ||
      mediaError ||
      selected.length === 0 ||
      scheduleBusy ||
      scheduleLock.current
    )
      return;
    scheduleLock.current = true;
    setScheduleBusy(true);
    setRetryingScheduleId(scheduleId);
    try {
      await instagramScheduleRequest({
        operation: "schedule",
        actionId,
        partnerSlug: partner.slug,
        profileUsername: partner.username,
        format,
        files: selected.map((index) => files[index]),
        caption: format === "stories" ? "" : (caption ?? ""),
        scheduledAt: [
          new Date(Date.now() + MIN_SCHEDULE_LEAD_MS).toISOString(),
        ],
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      toast.success("Nova programação salva para daqui a alguns minutos.");
      await refresh(true);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível tentar novamente.",
      );
    } finally {
      scheduleLock.current = false;
      setScheduleBusy(false);
      setRetryingScheduleId(null);
    }
  }

  async function copySchedule(item: PublishSchedule) {
    const when = new Date(item.scheduled_at).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const lines = [
      `Formato: ${item.instagram_schedule_batches.format}`,
      `Perfil: @${usernameWithoutAt(item.instagram_schedule_batches.profile_username)}`,
      `Data: ${when}`,
      `Status: ${getScheduleStatus(item.status).label}`,
    ];
    if (item.instagram_schedule_batches.format !== "stories" && caption)
      lines.push("", caption);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success("Programação copiada.");
    } catch {
      toast.error("Não foi possível copiar para a área de transferência.");
    }
  }

  async function cancelSchedule(scheduleId: string) {
    if (!actionId || cancellingScheduleId) return;
    setCancellingScheduleId(scheduleId);
    try {
      await instagramCancelScheduleRequest(actionId, scheduleId);
      toast.success("Programação cancelada.");
      await refresh(true);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível cancelar a programação.",
      );
    } finally {
      setCancellingScheduleId(null);
    }
  }

  const hasConnectedProfile = connectedPartners.length > 0;
  if (!actionId || (!hasConnectedProfile && !open)) return null;

  return (
    <>
      {hasConnectedProfile && (
        <section className="flex flex-col gap-2 pt-4">
          <p className="font-medium">Publicação</p>
          <Button
            className="w-full"
            disabled={files.length === 0}
            size="sm"
            type="button"
            variant="secondary"
            onClick={openDialog}
          >
            Publicar ou programar
          </Button>
        </section>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[85dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
          <DialogHeader className="shrink-0 border-b px-6 py-4">
            <DialogTitle>Instagram</DialogTitle>
          </DialogHeader>
          <Tabs
            className="flex min-h-0 min-w-0 flex-1 flex-col"
            value={mode}
            onValueChange={(value) => {
              if (value === "publish" || value === "schedule") setMode(value);
            }}
          >
            <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-4">
              {loading && (
                <p className="text-secondary-foreground">Consultando perfil…</p>
              )}
              {connectedPartners.length > 1 ? (
                <p className="text-base text-destructive">
                  Esta ação está vinculada a mais de um Instagram conectado.
                  Para evitar publicar no perfil errado, vincule-a a um único
                  parceiro antes de continuar.
                </p>
              ) : partner ? (
                <div className="flex items-center gap-3 rounded-2xl bg-card p-3 squircle">
                  {partner.avatarUrl ? (
                    <img
                      src={partner.avatarUrl}
                      alt=""
                      className="size-12 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-base font-medium">
                      {usernameWithoutAt(partner.username)
                        .slice(0, 1)
                        .toUpperCase() || "@"}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-base font-medium">
                      @{usernameWithoutAt(partner.username)}
                    </p>
                    <p className="text-sm text-secondary-foreground">
                      Perfil conectado
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-base text-destructive">
                  Não foi possível confirmar um perfil conectado para esta ação.
                </p>
              )}

              {!categorySelected && (
                <p className="text-base text-destructive">
                  A categoria desta ação não permite publicação no Instagram.
                </p>
              )}

              <div className="flex flex-col gap-2">
                <p className="text-base font-medium">Arquivos da ação</p>
                {selected.length === 0 && (
                  <p className="text-base">Nenhum arquivo selecionado.</p>
                )}
                <DndContext
                  collisionDetection={closestCenter}
                  onDragEnd={handleFileDragEnd}
                  sensors={sensors}
                >
                  <SortableContext
                    items={selected}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="flex flex-col gap-2">
                      {selected.map((fileIndex, index) => (
                        <SortablePublishFile
                          busy={busy}
                          fileIndex={fileIndex}
                          index={index}
                          key={fileIndex}
                          onRemove={() =>
                            setSelected((current) =>
                              current.filter((item) => item !== fileIndex),
                            )
                          }
                          url={files[fileIndex]}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              </div>

              {actionCategory !== "stories" && (
                <div>
                  <p className="text-base font-medium">Legenda</p>
                  <p className="whitespace-pre-wrap">
                    {caption || (
                      <span className="text-secondary-foreground">
                        Sem legenda.
                      </span>
                    )}
                  </p>
                </div>
              )}

              {partner &&
                (state?.attempts.filter(
                  (item) => item.partner_id === partner.id,
                ).length ?? 0) > 0 && (
                  <div className="mb-4 flex flex-col gap-2">
                    <p className="text-base font-medium">
                      Histórico de envios desta ação
                    </p>
                    {state?.attempts
                      .filter((item) => item.partner_id === partner.id)
                      .map((item) => {
                        const status = getAttemptStatus(item.status);
                        const dateLabel = new Date(
                          item.created_at,
                        ).toLocaleString("pt-BR", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        });
                        return (
                          <div
                            key={item.id}
                            className="flex w-full items-center justify-between gap-2 text-sm whitespace-nowrap"
                          >
                            <time dateTime={item.created_at}>{dateLabel}</time>
                            <Badge
                              className={status.className}
                              variant={status.variant}
                            >
                              {status.label}
                            </Badge>
                            {item.status === "scheduled" && (
                              <Button
                                disabled={
                                  cancellingScheduleId !== null || scheduleBusy
                                }
                                size="xs"
                                type="button"
                                variant="ghost"
                                onClick={() => void cancelSchedule(item.id)}
                              >
                                {cancellingScheduleId === item.id
                                  ? "Cancelando…"
                                  : "Cancelar"}
                              </Button>
                            )}
                            {item.results.map(
                              (result, resultIndex) =>
                                result.permalink && (
                                  <a
                                    className={cn(
                                      buttonVariants({
                                        variant: "ghost",
                                        size: "xs",
                                      }),
                                    )}
                                    href={result.permalink}
                                    key={result.id}
                                    rel="noreferrer"
                                    target="_blank"
                                  >
                                    {item.results.length > 1
                                      ? `Ver publicação ${resultIndex + 1}`
                                      : "Ver publicação"}
                                  </a>
                                ),
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}
              {mediaError && (
                <p className="text-base text-destructive">{mediaError}</p>
              )}
            </div>
            <TabsList
              aria-label="Modo de publicação"
              className="h-10 w-full shrink-0 rounded-none border-y p-0"
              variant="line"
            >
              <TabsTrigger className="rounded-none" value="publish">
                Publicar
              </TabsTrigger>
              <TabsTrigger className="rounded-none" value="schedule">
                Programar
              </TabsTrigger>
            </TabsList>
            <TabsContent value="publish" className="w-full shrink-0 p-4">
              <Button
                className="w-full"
                disabled={
                  loading ||
                  busy ||
                  !partner?.username ||
                  !format ||
                  selected.length === 0 ||
                  !!mediaError ||
                  !!blocked ||
                  uncertain
                }
                type="button"
                onClick={() => void publish()}
              >
                {busy ? "Publicando…" : "Publicar agora"}
              </Button>
            </TabsContent>

            <TabsContent value="schedule" className="shrink-0">
              <div className="flex max-h-[45dvh] flex-col gap-4 overflow-y-auto p-4">
                {scheduleDates.map((date, index) => (
                  <ButtonGroup key={index} className="w-full">
                    <ScheduleDateTimePicker
                      ariaLabel={`Data e hora da publicação ${index + 1}`}
                      date={date ?? undefined}
                      className="w-full flex-1"
                      minimumLeadMinutes={MIN_SCHEDULE_LEAD_MS / 60_000}
                      placeholder="Escolher data e hora"
                      variant={date ? "secondary" : "outline"}
                      onSelect={(nextDate) =>
                        updateScheduleDate(index, nextDate)
                      }
                      size="default"
                    />
                    {date !== null ? (
                      <Button
                        aria-label={`Remover data ${index + 1}`}
                        size="icon"
                        type="button"
                        variant="secondary"
                        onClick={() => removeScheduleDate(index)}
                      >
                        <XIcon />
                      </Button>
                    ) : (
                      firstEmptyIndex !== -1 &&
                      scheduleShortcuts.map((shortcut) => (
                        <Button
                          key={shortcut.id}
                          type="button"
                          variant="outline"
                          onClick={() =>
                            updateScheduleDate(firstEmptyIndex, shortcut.date)
                          }
                        >
                          {shortcut.label}
                        </Button>
                      ))
                    )}
                  </ButtonGroup>
                ))}

                {scheduledCount === 10 && (
                  <Alert className="border-amber-500/30/30 bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400">
                    <AlertTriangleIcon />
                    <AlertDescription>
                      Limite de 10 programações por vez.
                    </AlertDescription>
                  </Alert>
                )}
                <p className="text-xs text-secondary-foreground">
                  O mesmo conteúdo
                  {format === "stories" ? " " : ", com a legenda atual, "}será
                  programado para cada data e hora. Fuso horário:{" "}
                  {Intl.DateTimeFormat().resolvedOptions().timeZone}.
                </p>
                {(state?.schedules.filter(
                  (item) =>
                    item.instagram_schedule_batches.partner_id === partner?.id,
                ).length ?? 0) > 0 && (
                  <div className="flex flex-col gap-2">
                    <p className="text-base font-medium">
                      Publicações programadas desta ação
                    </p>
                    {state?.schedules
                      .filter(
                        (item) =>
                          item.instagram_schedule_batches.partner_id ===
                          partner?.id,
                      )
                      .map((item) => {
                        const status = getScheduleStatus(item.status);
                        return (
                          <div
                            className="flex items-center justify-between gap-2 text-sm"
                            key={item.id}
                          >
                            <time dateTime={item.scheduled_at}>
                              {new Date(item.scheduled_at).toLocaleString(
                                "pt-BR",
                                {
                                  day: "2-digit",
                                  month: "2-digit",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                },
                              )}
                            </time>
                            <div className="ml-auto flex items-center gap-1">
                              {item.status === "failed" && (
                                <Button
                                  aria-label="Tentar novamente com os mesmos dados"
                                  disabled={scheduleBusy || !!mediaError}
                                  size="icon-sm"
                                  type="button"
                                  variant="ghost"
                                  onClick={() => void retrySchedule(item.id)}
                                >
                                  <RotateCcwIcon />
                                </Button>
                              )}
                              <Button
                                aria-label="Copiar programação"
                                size="icon-sm"
                                type="button"
                                variant="ghost"
                                onClick={() => void copySchedule(item)}
                              >
                                <CopyIcon />
                              </Button>
                              <Badge
                                className={status.className}
                                variant={status.variant}
                              >
                                {status.label}
                              </Badge>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
                {scheduleHasInvalidDate ? (
                  <Alert className="border-amber-500/30/30 bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400">
                    <AlertTriangleIcon />
                    <AlertDescription>
                      Escolha horários com pelo menos 5 minutos de antecedência.
                    </AlertDescription>
                  </Alert>
                ) : (
                  mediaError && (
                    <p className="text-base text-destructive">{mediaError}</p>
                  )
                )}
                <Button
                  disabled={
                    loading ||
                    scheduleBusy ||
                    !partner?.username ||
                    !format ||
                    selected.length === 0 ||
                    !!mediaError ||
                    scheduledCount === 0 ||
                    scheduleHasInvalidDate
                  }
                  type="button"
                  onClick={() => void schedulePublication()}
                >
                  {scheduleBusy ? "Salvando…" : "Salvar programação"}
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </>
  );
}
