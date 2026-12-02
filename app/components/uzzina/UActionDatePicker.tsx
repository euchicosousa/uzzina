import { useId, useState, type ChangeEvent, type ComponentProps } from "react";
import { ptBR } from "date-fns/locale/pt-BR";
import { CalendarIcon } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Calendar } from "~/components/ui/calendar";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { Separator } from "~/components/ui/separator";
import { DATE_TIME_DISPLAY } from "~/lib/CONSTANTS";
import { cn } from "~/lib/utils";
import { getFormattedDateTime } from "~/utils/date";

function formatTimeInputValue(value: Date | undefined): string {
  if (!value) return "";
  const hours = String(value.getHours()).padStart(2, "0");
  const minutes = String(value.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function UActionDatePicker({
  onSelect,
  date,
  dateTimeDisplay = DATE_TIME_DISPLAY.DayDateMonthTime,
  ariaLabel = "Data e hora da ação",
  className,
  size = "sm",
  isLate,
  minimumLeadMinutes = 0,
  variant = "link",
  placeholder = "Escolha a data",
}: {
  onSelect?: (date: Date) => void;
  date?: Date;
  dateTimeDisplay?: (typeof DATE_TIME_DISPLAY)[keyof typeof DATE_TIME_DISPLAY];
  ariaLabel?: string;
  className?: string;
  size?: ComponentProps<typeof Button>["size"];
  isLate?: boolean;
  minimumLeadMinutes?: number;
  /** Button variant. Default: link. */
  variant?: ComponentProps<typeof Button>["variant"];
  placeholder?: string;
}) {
  const timeInputId = useId();
  const isButtonTrigger = variant !== "link";
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(date);
  const getInitialDate = () => {
    if (minimumLeadMinutes <= 0) return new Date();
    const timestamp = Date.now() + minimumLeadMinutes * 60_000;
    return new Date(Math.ceil(timestamp / 60_000) * 60_000);
  };
  const timeValue =
    selectedDate ?? (minimumLeadMinutes > 0 ? getInitialDate() : undefined);
  const handleCalendarSelect = (newDate: Date | undefined) => {
    if (newDate) {
      const current = selectedDate ? new Date(selectedDate) : getInitialDate();
      current.setFullYear(
        newDate.getFullYear(),
        newDate.getMonth(),
        newDate.getDate(),
      );
      setSelectedDate(current);
    }
  };
  const handleTimeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    if (!raw) return;
    const [hoursStr, minutesStr] = raw.split(":");
    const hours = Number(hoursStr);
    const minutes = Number(minutesStr);
    if (Number.isNaN(hours) || Number.isNaN(minutes)) return;
    const newDate = selectedDate ? new Date(selectedDate) : getInitialDate();
    newDate.setHours(hours, minutes);
    setSelectedDate(newDate);
  };
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      setSelectedDate(date);
    } else if (
      onSelect &&
      selectedDate &&
      selectedDate.getTime() !== date?.getTime()
    ) {
      onSelect(selectedDate);
    }
  };
  return (
    <Popover onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            aria-label={ariaLabel}
            className={cn(
              isButtonTrigger && "justify-start font-normal",
              isLate && "text-error-foreground",
              className,
            )}
            size={size}
            variant={variant}
          />
        }
      >
        {isButtonTrigger && <CalendarIcon />}
        {date ? getFormattedDateTime(date, dateTimeDisplay) : placeholder}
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
