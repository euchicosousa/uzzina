import { addDays, format } from "date-fns";
import { ptBR } from "date-fns/locale/pt-BR";
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react";
import { useState } from "react";
import { Button } from "~/components/ui/button";
import { ButtonGroup } from "~/components/ui/button-group";
import { Calendar } from "~/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";

export type UCalendarToolbarVariant =
  "default" | "ghost" | "outline" | "secondary";

export type UCalendarToolbarSize = "xs" | "sm" | "default" | "lg";

export interface UCalendarToolbarProps {
  currentDay: Date;
  setCurrentDay: (day: Date) => void;
  days?: number;
  showDate?: boolean;
  variant?: UCalendarToolbarVariant;
  size?: UCalendarToolbarSize;
  className?: string;
}

const SIDE_BUTTON_SIZES = {
  xs: "icon-xs",
  sm: "icon-sm",
  default: "icon",
  lg: "icon-lg",
} as const;

export function UCalendarToolbar({
  currentDay,
  setCurrentDay,
  days = 1,
  showDate,
  variant = "secondary",
  size = "sm",
  className,
}: UCalendarToolbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const sideButtonSize = SIDE_BUTTON_SIZES[size];

  return (
    <ButtonGroup className={className}>
      <Button
        aria-label={days === 1 ? "Dia anterior" : `Voltar ${days} dias`}
        onClick={() => {
          setCurrentDay(addDays(currentDay, -days));
        }}
        size={sideButtonSize}
        variant={variant}
      >
        <ChevronLeftIcon />
      </Button>

      <Popover onOpenChange={setIsOpen} open={isOpen}>
        <PopoverTrigger
          render={
            <Button
              aria-label={`Escolher data, ${format(currentDay, showDate ? "MMMM/yy" : "dd/MM/yyyy", { locale: ptBR })}`}
              size={showDate ? size : sideButtonSize}
              variant={variant}
            />
          }
        >
          {showDate ? (
            <>
              <span className="hidden capitalize md:block lg:hidden xl:block">
                {format(currentDay, "MMMM/yy", {
                  locale: ptBR,
                })}
              </span>
              <span className="block capitalize md:hidden lg:block xl:hidden">
                {format(currentDay, "MM/yy", {
                  locale: ptBR,
                })}
              </span>
            </>
          ) : (
            <CalendarDaysIcon />
          )}
        </PopoverTrigger>
        <PopoverContent className="w-auto p-2" side="bottom">
          <Calendar
            captionLayout="dropdown"
            className="max-w-full"
            defaultMonth={currentDay}
            locale={ptBR}
            mode="single"
            onSelect={(day) => {
              if (day) {
                setCurrentDay(day);
                setIsOpen(false);
              }
            }}
            selected={currentDay}
          />
        </PopoverContent>
      </Popover>

      <Button
        aria-label={days === 1 ? "Próximo dia" : `Avançar ${days} dias`}
        onClick={() => {
          setCurrentDay(addDays(currentDay, days));
        }}
        size={sideButtonSize}
        variant={variant}
      >
        <ChevronRightIcon />
      </Button>
    </ButtonGroup>
  );
}
