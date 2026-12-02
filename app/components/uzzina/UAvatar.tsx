import { SIZE } from "~/lib/CONSTANTS";
import { cn } from "~/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";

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
      ? fallback[0]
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
          ? "size-24"
          : undefined;

  const textClasses =
    fallbackText.length <= 2
      ? {
          xs: "text-[8px]",
          sm: "text-[10px]",
          md: "text-[12px]",
          lg: "text-[18px]",
          xl: "text-[28px]",
          "2xl": "text-[38px]",
        }[size as keyof typeof SIZE]
      : fallbackText.length <= 4
        ? {
            xs: "",
            sm: "",
            md: "text-[9px] tracking-[1px]",
            lg: "text-[16px] tracking-[2px]",
            xl: "text-[24px] tracking-[2px]",
            "2xl": "text-[34px] tracking-[2px]",
          }[size as keyof typeof SIZE]
        : {
            xs: "",
            sm: "",
            md: "text-[8px] tracking-[1px]",
            lg: "text-[15px] tracking-[2px]",
            xl: "text-[20px] tracking-[2px]",
            "2xl": "text-[30px] tracking-[2px]",
          }[size as keyof typeof SIZE];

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
      className={cn(
        extraSizeClass,
        textClasses,
        "p-0 leading-none font-bold",
        className,
      )}
      id={id}
    >
      {image && <AvatarImage alt={alt || ""} src={image} />}
      <AvatarFallback
        className="grid place-content-center bg-muted text-center text-muted-foreground"
        style={styles}
      >
        {getShortText(fallbackText)}
      </AvatarFallback>
    </Avatar>
  );
}

export function getShortText(text: string) {
  return text.length <= 3 ? (
    text
  ) : (
    <div>
      <div>{text.substring(0, 2)}</div>
      <div>{text.substring(text.length - 2)}</div>
    </div>
  );
}
