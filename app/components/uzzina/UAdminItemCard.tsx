import { Link } from "@tanstack/react-router";
import { UAvatar } from "./UAvatar";
import { cn } from "~/lib/utils";
interface AdminItemCardProps {
  to: string;
  image?: string | null;
  fallback: string;
  title: string;
  subtitle?: React.ReactNode;
  avatarBgColor?: string;
  avatarColor?: string;
  badge?: React.ReactNode;
  className?: string;
}
export function UAdminItemCard({
  to,
  image,
  fallback,
  title,
  subtitle,
  avatarBgColor,
  avatarColor,
  badge,
  className,
}: AdminItemCardProps) {
  return (
    <Link
      className={cn(
        "flex items-center gap-4 rounded-(--u-radius-md) border-t border-white/50 bg-card p-4 shadow-xs dark:border-white/15",
        "z-0 ring-1 ring-foreground/10 transition-[color,background-color,box-shadow] duration-150 ease-(--ease-out) hover:z-10 hover:bg-secondary hover:shadow-lg motion-reduce:transition-none",
        "min-w-0 flex-1 outline-none",
        className,
      )}
      to={to}
    >
      <UAvatar
        backgroundColor={avatarBgColor}
        color={avatarColor}
        fallback={fallback}
        image={image ?? undefined}
        size="lg"
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <div className="flex-1 truncate font-medium">{title}</div>
          {badge}
        </div>
        {subtitle && (
          <div className="truncate text-xs opacity-50">{subtitle}</div>
        )}
      </div>
    </Link>
  );
}
