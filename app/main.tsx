import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppearanceProvider } from "./contexts/AppearanceContext";
import { queryClient } from "./lib/query-client";
import { getRouter } from "./router";
import { watchAppVersion } from "./lib/app-version";
import "./styles/shadcn.css";

const router = getRouter();
watchAppVersion();

const rootElement = document.getElementById("root");
if (rootElement && !rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <AppearanceProvider>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </AppearanceProvider>
    </React.StrictMode>,
  );
}
