import { format } from "date-fns";
import { ptBR } from "date-fns/locale/pt-BR";
import { useId, useState } from "react";
import { Button } from "~/components/ui/button";
import { Calendar } from "~/components/ui/calendar";
import { Checkbox } from "~/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { cn } from "~/lib/utils";

export type BulkDateTimeResult =
  | {
      mode: "datetime";
      date: string;
    } // "yyyy-MM-dd HH:mm:ss"
  | {
      mode: "date_only";
      dateOnly: string;
    } // "yyyy-MM-dd"
  | {
      mode: "time_only";
      timeOnly: string;
    }; // "HH:mm"

interface BulkDateTimeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApply: (result: BulkDateTimeResult) => void;
}

export function BulkDateTimeDialog({
  open,
  onOpenChange,
  onApply,
}: BulkDateTimeDialogProps) {
  const changeDateId = useId();
  const changeTimeId = useId();
  const timeInputId = useId();
  const [changeDate, setChangeDate] = useState(true);
  const [changeTime, setChangeTime] = useState(false);
  const [pickedDate, setPickedDate] = useState<Date | undefined>(undefined);
  const [pickedTime, setPickedTime] = useState("12:00");

  const resetState = () => {
    setChangeDate(true);
    setChangeTime(false);
    setPickedDate(undefined);
    setPickedTime("12:00");
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      resetState();
    }
    onOpenChange(isOpen);
  };

  const canApply = (changeDate || changeTime) && (!changeDate || !!pickedDate);

  const handleApply = () => {
    if (!canApply) return;
    if (changeDate && changeTime) {
      if (!pickedDate) return;
      onApply({
        mode: "datetime",
        date: `${format(pickedDate, "yyyy-MM-dd")} ${pickedTime}:00`,
      });
    } else if (changeDate) {
      if (!pickedDate) return;
      onApply({
        mode: "date_only",
        dateOnly: format(pickedDate, "yyyy-MM-dd"),
      });
    } else {
      onApply({
        mode: "time_only",
        timeOnly: pickedTime,
      });
    }
    resetState();
    onOpenChange(false);
  };

  return (
    <Dialog onOpenChange={handleOpenChange} open={open}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Alterar Data e Hora</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          {/* ── Seção: Mudar Data ────────────────────────────────────────── */}
          <div className="flex items-center gap-2.5">
            <Checkbox
              checked={changeDate}
              id={changeDateId}
              onCheckedChange={(checked) => setChangeDate(Boolean(checked))}
            />
            <Label
              className="cursor-pointer text-sm font-medium text-foreground select-none"
              htmlFor={changeDateId}
            >
              Mudar Data
            </Label>
          </div>

          <div
            inert={!changeDate}
            className={cn(
              "grid transition-[grid-template-rows,opacity] motion-reduce:transition-none",
              changeDate
                ? "grid-rows-[1fr] opacity-100 duration-motion-base ease-motion-standard"
                : "pointer-events-none grid-rows-[0fr] opacity-0 duration-motion-fast ease-motion-exit",
            )}
          >
            <div className="min-h-0 overflow-hidden">
              <div className="flex justify-center py-1">
                <Calendar
                  className="w-full"
                  locale={ptBR}
                  mode="single"
                  onSelect={(day) => setPickedDate(day)}
                  selected={pickedDate}
                />
              </div>
            </div>
          </div>

          {/* ── Seção: Mudar Hora ─────────────────────────────────────────── */}
          <div className="flex items-center gap-2.5">
            <Checkbox
              checked={changeTime}
              id={changeTimeId}
              onCheckedChange={(checked) => setChangeTime(Boolean(checked))}
            />
            <Label
              className="cursor-pointer text-sm font-medium text-foreground select-none"
              htmlFor={changeTimeId}
            >
              Mudar Hora
            </Label>
          </div>

          <div
            inert={!changeTime}
            className={cn(
              "grid transition-[grid-template-rows,opacity] motion-reduce:transition-none",
              changeTime
                ? "grid-rows-[1fr] opacity-100 duration-motion-base ease-motion-standard"
                : "pointer-events-none grid-rows-[0fr] opacity-0 duration-motion-fast ease-motion-exit",
            )}
          >
            <div className="min-h-0 overflow-hidden">
              <div className="flex items-center justify-between gap-3 py-1">
                <Label
                  className="text-muted-foreground shrink-0 text-xs font-semibold uppercase"
                  htmlFor={timeInputId}
                >
                  Nova hora
                </Label>
                <Input
                  aria-label="Nova hora"
                  className="h-8 w-auto"
                  id={timeInputId}
                  onChange={(e) => {
                    if (e.target.value) {
                      setPickedTime(e.target.value);
                    }
                  }}
                  type="time"
                  value={pickedTime}
                />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={() => handleOpenChange(false)} variant="ghost">
            Cancelar
          </Button>
          <Button disabled={!canApply} onClick={handleApply}>
            Aplicar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
