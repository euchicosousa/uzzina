import { useState } from "react";
import { Badge } from "~/components/ui/badge";
import { cn } from "~/lib/utils";
interface ActionTitleInputProps {
  title: string;
  onChange: (title: string) => void;
  onBlur: (title: string) => void;
  tabIndex?: number;
  className?: string;
  textareaClassName?: string;
  autoFocus?: boolean;
}
export function ActionTitleInput({
  title,
  onBlur,
  onChange,
  tabIndex,
  className,
  textareaClassName,
  autoFocus = false,
}: ActionTitleInputProps) {
  const [overrideTitle, setOverrideTitle] = useState<string | null>(null);
  const localTitle = overrideTitle !== null ? overrideTitle : title;
  return (
    <div className={cn("relative flex flex-col border-b", className)}>
      <textarea
        aria-label="Título da ação"
        data-focus-indicator="background"
        autoFocus={autoFocus}
        className={cn(
          "wrap-break-words w-full shrink-0 resize-none overflow-hidden bg-transparent px-4 py-3 leading-none outline-none focus-visible:bg-muted/50",
          textareaClassName ||
            (localTitle.length > 70
              ? "text-2xl text-destructive sm:text-4xl"
              : "text-3xl sm:text-5xl"),
        )}
        maxLength={100}
        onBlur={(e) => {
          onBlur(e.target.value);
          setOverrideTitle(null);
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setOverrideTitle(e.target.value);
        }}
        placeholder="Título"
        style={{
          fieldSizing: "content",
        }}
        tabIndex={tabIndex}
        value={localTitle}
      />
      {localTitle.length > 70 && !textareaClassName && (
        <div className="absolute right-0 bottom-0">
          <Badge
            variant={localTitle.length > 100 ? "destructive" : "secondary"}
            className={
              localTitle.length <= 100
                ? "bg-amber-500/10 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                : undefined
            }
          >
            {localTitle.length}
          </Badge>
        </div>
      )}
    </div>
  );
}
