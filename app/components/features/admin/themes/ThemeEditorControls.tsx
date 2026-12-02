import { Badge } from "~/components/ui/badge";
import { cn } from "~/lib/utils";

export interface ColorTokenItem {
  label: string;
  token: string;
  cssVar: string;
  foregroundVar?: string;
}

export function TokenSwatch({
  label,
  token,
  cssVar,
  foregroundVar,
  className,
}: ColorTokenItem & { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-lg border border-border bg-card p-2.5",
        className,
      )}
    >
      <div
        className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border/80 text-xs font-semibold shadow-xs"
        style={{
          backgroundColor: `var(${cssVar})`,
          color: foregroundVar ? `var(${foregroundVar})` : undefined,
        }}
      >
        {foregroundVar ? "Aa" : null}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-foreground">
          {label}
        </div>
        <Badge className="mt-0.5 font-mono text-[10px]" variant="secondary">
          {token}
        </Badge>
      </div>
    </div>
  );
}
