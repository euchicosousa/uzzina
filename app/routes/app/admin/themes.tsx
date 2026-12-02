import { createFileRoute, Link } from "@tanstack/react-router";
import { PaletteIcon, SparklesIcon } from "lucide-react";
import { AdminGuard } from "~/components/features/AdminGuard";
import { ThemeColorInspector } from "~/components/features/admin/themes/ThemeColorInspector";
import { ThemePreviewPane } from "~/components/features/admin/themes/ThemePreviewPane";
import { Button } from "~/components/ui/button";
import { Separator } from "~/components/ui/separator";
import { UAppearancePanel } from "~/components/uzzina/UAppearancePanel";

export const Route = createFileRoute("/app/admin/themes")({
  component: AdminThemesPageWrapper,
});

function AdminThemesPageWrapper() {
  return (
    <AdminGuard>
      <AdminThemesPage />
    </AdminGuard>
  );
}

function AdminThemesPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 p-6 pb-20">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <PaletteIcon className="size-5 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Estúdio de Aparência
            </h1>
          </div>
          <p className="text-muted-foreground text-sm">
            Personalize estilo, cores, tipografia, bordas e menus do design
            system shadcn/ui com prévia em tempo real.
          </p>
        </div>

        <Button
          nativeButton={false}
          render={<Link to="/ui" />}
          size="sm"
          variant="outline"
        >
          <SparklesIcon />
          Abrir Playground /ui
        </Button>
      </header>

      <UAppearancePanel />

      <Separator />

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Prévia ao Vivo
          </h2>
          <p className="text-muted-foreground text-sm">
            Componentes interativos respondendo instantaneamente às suas
            escolhas.
          </p>
        </div>
        <ThemePreviewPane />
      </section>

      <Separator />

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Inspetor de Tokens
          </h2>
          <p className="text-muted-foreground text-sm">
            Amostras das cores semânticas e de gráficos ativas no documento.
          </p>
        </div>
        <ThemeColorInspector />
      </section>
    </div>
  );
}
