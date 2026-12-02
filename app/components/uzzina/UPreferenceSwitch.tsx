import { Label } from "~/components/ui/label";
import { Switch } from "~/components/ui/switch";
import { cn } from "~/lib/utils";

interface PreferenceSwitchProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  className?: string;
}

export function UPreferenceSwitch({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  className,
}: PreferenceSwitchProps) {
  return (
    <div
      // Flows on the page background (no card box), per the surfaces rule;
      // the switch carries the on/off state.
      className={cn("flex items-center justify-between gap-4", className)}
    >
      <div className="flex flex-col gap-0.5">
        <Label className="cursor-pointer text-sm font-semibold" htmlFor={id}>
          {label}
        </Label>
        <span className="pr-4 text-xs text-secondary-foreground">
          {description}
        </span>
      </div>
      <Switch
        checked={checked}
        className="shrink-0"
        id={id}
        onCheckedChange={(nextChecked) => onCheckedChange(nextChecked)}
      />
    </div>
  );
}
