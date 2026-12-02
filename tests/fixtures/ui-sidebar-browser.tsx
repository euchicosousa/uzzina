import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { Route as GalleryRoute } from "~/routes/design-system";
import { AppearanceProvider } from "~/contexts/AppearanceContext";
import { Toaster } from "~/components/ui/sonner";
import "~/styles/shadcn.css";

const rootRoute = createRootRoute({
  component: () => (
    <AppearanceProvider>
      <Outlet />
      <Toaster />
    </AppearanceProvider>
  ),
});
const uiRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/design-system",
  component: GalleryRoute.options.component,
});
// Browser history and restoration are essential to reproduce competing hash scrolls.
const router = createRouter({
  routeTree: rootRoute.addChildren([uiRoute]),
  scrollRestoration: true,
});
const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
}
