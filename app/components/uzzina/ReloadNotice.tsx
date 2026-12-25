import { lazy, useEffect, type ComponentType, type ReactNode } from "react";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "~/components/ui/button";
import { reloadIfOutdated } from "~/lib/app-version";

function ReloadButton() {
  return (
    <Button onClick={() => window.location.reload()}>Atualizar página</Button>
  );
}

/** Takes the place of a part that failed to load, keeping the rest of the page usable. */
function MissingPartNotice() {
  return (
    <div className="flex flex-col items-start gap-4 p-6" role="alert">
      <p className="text-base">
        Esta parte do app não carregou. Salve o que estiver aberto e atualize a
        página para continuar.
      </p>
      <ReloadButton />
    </div>
  );
}

/** `React.lazy` for app parts: a missing file never takes the whole screen down. */
export function lazyPart<Module, Props>(
  load: () => Promise<Module>,
  pick: (module: Module) => (props: Props) => ReactNode,
) {
  return lazy<ComponentType<Props>>(async () => {
    try {
      return { default: pick(await load()) };
    } catch (error) {
      console.error("Falha ao carregar parte do app:", error);
      // Keep the loading state on screen while the page reloads.
      if (await reloadIfOutdated()) return new Promise(() => {});
      return { default: MissingPartNotice };
    }
  });
}

/** Screen for errors that no part of the page handled. */
export function AppErrorScreen({ error }: ErrorComponentProps) {
  useEffect(() => {
    void reloadIfOutdated({ pageLoaded: false });
  }, []);
  return (
    <div
      className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-6 text-center"
      role="alert"
    >
      <h1 className="text-2xl font-medium">Algo não carregou direito</h1>
      <p className="max-w-md text-base">
        Atualize a página para continuar. Se acontecer de novo, envie uma imagem
        desta tela.
      </p>
      <ReloadButton />
      <p className="max-w-md text-xs break-words text-muted-foreground">
        {error instanceof Error ? error.message : String(error)}
      </p>
    </div>
  );
}
