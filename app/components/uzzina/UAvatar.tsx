import { SIZE } from "~/lib/CONSTANTS";
import { cn } from "~/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { UPartnerMonogram } from "./UPartnerMonogram";

export type UAvatarItem = {
  id?: string;
  fallback: string;
  image?: string | null | undefined;
  alt?: string;
  className?: string;
  size?: (typeof SIZE)[keyof typeof SIZE];
  backgroundColor?: string;
  color?: string;
};

function toShadcnAvatarSize(
  size: (typeof SIZE)[keyof typeof SIZE],
): "xs" | "sm" | "default" | "lg" {
  switch (size) {
    case SIZE.xs:
      return "xs";
    case SIZE.sm:
      return "sm";
    case SIZE.lg:
    case SIZE.xl:
    case SIZE["2xl"]:
      return "lg";
    default:
      return "default";
  }
}

export function UAvatar({
  id,
  fallback,
  image,
  alt,
  className,
  size = SIZE.md,
  backgroundColor,
  color,
}: UAvatarItem) {
  const fallbackText = (
    size === SIZE.xs
      ? fallback[0] || ""
      : size === SIZE.sm
        ? fallback.substring(0, 2)
        : fallback
  ).toUpperCase();

  const extraSizeClass =
    size === SIZE.lg
      ? "size-12"
      : size === SIZE.xl
        ? "size-18"
        : size === SIZE["2xl"]
          ? // Must outrank the primitive's own data-[size=lg]:size-10.
            "data-[size=lg]:size-24"
          : undefined;

  const styles =
    backgroundColor && color
      ? {
          backgroundColor,
          color,
        }
      : undefined;

  return (
    <Avatar
      size={toShadcnAvatarSize(size)}
      className={cn("@container p-0", extraSizeClass, className)}
      id={id}
    >
      {image && <AvatarImage alt={alt || ""} src={image} />}
      <AvatarFallback
        className="grid place-content-center bg-muted text-center text-muted-foreground"
        style={styles}
      >
        <UPartnerMonogram fitContainer text={fallbackText} />
      </AvatarFallback>
    </Avatar>
  );
}
