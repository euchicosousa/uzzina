import {
  Outlet,
  createRootRouteWithContext,
  useRouterState,
} from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { AppThemeProvider } from "~/hooks/useAppTheme";
import { Toaster } from "~/components/ui/sonner";
export interface RouterContext {
  queryClient: QueryClient;
}
export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
});
function RootComponent() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const isPublic =
    pathname === "/" || pathname === "/dash" || pathname.startsWith("/dash/");
  return (
    <AppThemeProvider isPublic={isPublic}>
      <Outlet />
      <Toaster richColors />
    </AppThemeProvider>
  );
}
