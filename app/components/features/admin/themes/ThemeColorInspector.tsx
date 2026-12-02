import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { TokenSwatch, type ColorTokenItem } from "./ThemeEditorControls";

const SURFACE_TOKENS: readonly ColorTokenItem[] = [
  {
    label: "Fundo",
    token: "--background",
    cssVar: "--background",
    foregroundVar: "--foreground",
  },
  {
    label: "Card",
    token: "--card",
    cssVar: "--card",
    foregroundVar: "--card-foreground",
  },
  {
    label: "Popover",
    token: "--popover",
    cssVar: "--popover",
    foregroundVar: "--popover-foreground",
  },
  {
    label: "Principal",
    token: "--primary",
    cssVar: "--primary",
    foregroundVar: "--primary-foreground",
  },
  {
    label: "Secundário",
    token: "--secondary",
    cssVar: "--secondary",
    foregroundVar: "--secondary-foreground",
  },
  {
    label: "Suave (Muted)",
    token: "--muted",
    cssVar: "--muted",
    foregroundVar: "--muted-foreground",
  },
  {
    label: "Destaque (Accent)",
    token: "--accent",
    cssVar: "--accent",
    foregroundVar: "--accent-foreground",
  },
  {
    label: "Destrutivo",
    token: "--destructive",
    cssVar: "--destructive",
    foregroundVar: "--destructive-foreground",
  },
  {
    label: "Borda",
    token: "--border",
    cssVar: "--border",
  },
  {
    label: "Campo (Input)",
    token: "--input",
    cssVar: "--input",
  },
  {
    label: "Anel de foco",
    token: "--ring",
    cssVar: "--ring",
  },
];

const CHART_TOKENS: readonly ColorTokenItem[] = [
  { label: "Gráfico 1", token: "--chart-1", cssVar: "--chart-1" },
  { label: "Gráfico 2", token: "--chart-2", cssVar: "--chart-2" },
  { label: "Gráfico 3", token: "--chart-3", cssVar: "--chart-3" },
  { label: "Gráfico 4", token: "--chart-4", cssVar: "--chart-4" },
  { label: "Gráfico 5", token: "--chart-5", cssVar: "--chart-5" },
];

export function ThemeColorInspector() {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Tokens Semânticos</CardTitle>
          <CardDescription>
            Variáveis CSS ativas no tema atual do shadcn/ui.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SURFACE_TOKENS.map((item) => (
            <TokenSwatch key={item.token} {...item} />
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Paleta de Gráficos</CardTitle>
          <CardDescription>
            Cores aplicadas a séries e visualizações de dados.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {CHART_TOKENS.map((item) => (
            <div
              key={item.token}
              className="flex flex-col overflow-hidden rounded-lg border border-border bg-card"
            >
              <div
                className="h-14 w-full"
                style={{ backgroundColor: `var(${item.cssVar})` }}
              />
              <div className="p-2.5">
                <div className="text-xs font-medium text-foreground">
                  {item.label}
                </div>
                <div className="text-muted-foreground font-mono text-[11px]">
                  {item.token}
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
