import { cn } from "~/lib/utils";
import {
  BadgeCheckIcon,
  BinaryIcon,
  BrainIcon,
  CalendarIcon,
  CameraIcon,
  CircleCheckIcon,
  CircleFadingPlusIcon,
  CirclePlayIcon,
  ClipboardCheckIcon,
  CoinsIcon,
  FilterIcon,
  GalleryHorizontalIcon,
  HelpCircleIcon,
  ImageIcon,
  LayoutGridIcon,
  LightbulbIcon,
  MonitorIcon,
  MoonIcon,
  PaletteIcon,
  PenLineIcon,
  PenToolIcon,
  PlayIcon,
  PresentationIcon,
  PrinterIcon,
  SearchCheckIcon,
  SunIcon,
  UserCheckIcon,
  Volume2Icon,
  ZapIcon,
} from "lucide-react";
import { Theme } from "~/hooks/useAppTheme";
export interface UIconsProps {
  slug?: string;
  className?: string;
  style?: React.CSSProperties;
  color?: string;
}

export function UIcons({ slug, className, style, color }: UIconsProps) {
  // Tint in CSS (DS36): the color may be an oklch() string, which the `color`
  // library cannot parse. Chroma is cut to 70%, as the old desaturate(0.3).
  const tint = (alphaVar: string) =>
    `oklch(from ${color} l calc(c * var(--category-icon-chroma)) h / var(${alphaVar}))`;
  style = style
    ? style
    : color
      ? {
          color: tint("--category-icon-stroke-alpha"),
          fill: tint("--category-icon-fill-alpha"),
        }
      : undefined;
  switch (slug) {
    case "ads":
      return <Volume2Icon className={cn(className)} style={style} />;
    case "capture":
      return <CameraIcon className={cn(className)} style={style} />;
    case "carousel":
      return <GalleryHorizontalIcon className={cn(className)} style={style} />;
    case "design":
      return <PenToolIcon className={cn(className)} style={style} />;
    case "dev":
      return <BinaryIcon className={cn(className)} style={style} />;
    case "finance":
      return <CoinsIcon className={cn(className)} style={style} />;
    case "meeting":
      return <PresentationIcon className={cn(className)} style={style} />;
    case "post":
      return <ImageIcon className={cn(className)} style={style} />;
    case "print":
      return <PrinterIcon className={cn(className)} style={style} />;
    case "reels":
      return <PlayIcon className={cn(className)} style={style} />;
    case "sm":
      return <BadgeCheckIcon className={cn(className)} style={style} />;
    case "stories":
      return <CircleFadingPlusIcon className={cn(className)} style={style} />;
    case "todo":
      return <ClipboardCheckIcon className={cn(className)} style={style} />;
    case "sprint":
      return <ZapIcon className={cn(className)} style={style} />;
    case "categories":
      return <LayoutGridIcon className={cn(className)} style={style} />;
    case "filter":
      return <FilterIcon className={cn(className)} style={style} />;
    case "instagram":
      return (
        <svg
          aria-hidden="true"
          className={cn(className)}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          style={style}
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect height="20" rx="5" ry="5" width="20" x="2" y="2" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );

    // Fases
    case "idea":
      return <LightbulbIcon className={cn(className)} style={style} />;
    case "do":
      return <CirclePlayIcon className={cn(className)} style={style} />;
    case "doing":
      return <PenLineIcon className={cn(className)} style={style} />;
    case "review":
      return <SearchCheckIcon className={cn(className)} style={style} />;
    case "done":
      return <CircleCheckIcon className={cn(className)} style={style} />;
    case "finished":
      return <BadgeCheckIcon className={cn(className)} style={style} />;

    // Estações (Stations)
    case "flow":
      return <BrainIcon className={cn(className)} style={style} />;
    case "planning":
      return <CalendarIcon className={cn(className)} style={style} />;
    case "creation":
      return <PaletteIcon className={cn(className)} style={style} />;
    case "client":
      return <UserCheckIcon className={cn(className)} style={style} />;
    default:
      return <HelpCircleIcon className={cn(className)} style={style} />;
  }
}
export const getThemeIcon = (theme: Theme | null, className?: string) => {
  switch (theme) {
    case Theme.DARK:
      return <MoonIcon className={cn(className)} />;
    case Theme.LIGHT:
      return <SunIcon className={cn(className)} />;
    default:
      return <MonitorIcon className={cn(className)} />;
  }
};
