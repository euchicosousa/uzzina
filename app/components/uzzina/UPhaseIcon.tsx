import { PHASES, type SIZE, type PHASE_TYPE } from "~/lib/CONSTANTS";
import { cn } from "~/lib/utils";
import { CheckIcon } from "lucide-react";
import { UIcons } from "~/components/uzzina/UIcons";

export interface UPhaseIconProps {
  phase: PHASE_TYPE;
  size?: (typeof SIZE)[keyof typeof SIZE] | "dot";
  variant?: "progress" | "icon";
}

export function UPhaseIcon({
  phase,
  size = "sm",
  variant = "progress",
}: UPhaseIconProps) {
  const sizeClasses = {
    xs: "size-3",
    sm: "size-4",
    md: "size-5",
    lg: "size-6",
    xl: "size-8",
    "2xl": "size-12",
    dot: "size-2",
  }[size];

  // Se variant for "icon", retorna o ícone temático definido no UIcons
  if (variant === "icon") {
    return (
      <UIcons
        className={cn(sizeClasses, "transition-colors duration-200 ease-out")}
        color={phase.color}
        slug={phase.slug}
      />
    );
  }

  // Se concluído, mostra o círculo preenchido com check
  const isFinished = phase.slug === PHASES.finished.slug;
  if (size === "dot") {
    return (
      <div
        key={phase.color}
        className="phase-dot size-2 shrink-0 animate-pop rounded-full"
        style={{
          backgroundColor: phase.color,
        }}
      ></div>
    );
  }
  if (isFinished) {
    return (
      <div
        className={cn(
          "phase-check grid aspect-square shrink-0 place-content-center rounded-full",
          sizeClasses,
          "animate-pop",
        )}
        style={{
          backgroundColor: phase.color,
        }}
      >
        <CheckIcon
          className={cn(
            sizeClasses,
            "phase-check-icon shrink-0 scale-70 text-white",
          )}
        />
      </div>
    );
  }
  return (
    <div className={cn("relative shrink-0", sizeClasses)}>
      {/* Background circle (shadow) */}
      <svg
        className="absolute inset-0 size-full stroke-2 opacity-10"
        stroke="currentColor"
        viewBox="0 0 20 20"
      >
        <title>Progresso Fundo</title>
        <circle cx="10" cy="10" fill="none" r="8" />
      </svg>
      {/* Progress circle */}
      <svg
        className="phase-ring size-full -rotate-90 stroke-2 transition-colors duration-500 ease-(--ease-out)"
        style={{
          color: phase.color,
        }}
        viewBox="0 0 20 20"
      >
        <title>Progresso</title>
        <circle
          className="transition-[stroke-dasharray] duration-500 ease-(--ease-out)"
          cx="10"
          cy="10"
          fill="none"
          r="8"
          stroke="currentColor"
          strokeDasharray={`${Math.floor(phase.order * 8.37)},51`}
        />
      </svg>
    </div>
  );
}
