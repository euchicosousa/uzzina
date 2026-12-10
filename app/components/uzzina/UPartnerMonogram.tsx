import { cn } from "~/lib/utils";

export interface UPartnerMonogramProps {
  text: string;
  /** Scales font size proportionally to the nearest `@container` ancestor (e.g. an Avatar). */
  fitContainer?: boolean;
  className?: string;
}

export function UPartnerMonogram({
  text,
  fitContainer = false,
  className,
}: UPartnerMonogramProps) {
  const normalized = text.trim().toUpperCase();
  const isStacked = normalized.length > 3;

  const containerSizeClass = fitContainer
    ? normalized.length <= 1
      ? "text-[50cqi] leading-none"
      : normalized.length === 2
        ? "text-[38cqi] leading-none"
        : normalized.length === 3
          ? "text-[30cqi] leading-none"
          : "text-[28cqi] leading-[0.95] tracking-[0.06em] pl-[0.06em]"
    : isStacked
      ? "leading-[0.95] tracking-[0.04em] pl-[0.04em]"
      : "leading-none";

  return (
    <span
      className={cn(
        "inline-flex flex-col items-center justify-center text-center font-bold uppercase select-none",
        containerSizeClass,
        className,
      )}
    >
      {isStacked ? (
        <>
          <span>{normalized.slice(0, 2)}</span>
          <span>{normalized.slice(-2)}</span>
        </>
      ) : (
        normalized
      )}
    </span>
  );
}
