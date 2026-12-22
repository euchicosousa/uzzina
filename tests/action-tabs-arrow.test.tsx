import { afterEach, expect, it, mock } from "bun:test";
import { Suspense } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterContextProvider,
} from "@tanstack/react-router";
import { ActionDrawerPanel } from "../app/components/features/action-drawer/ActionDrawerPanel";
import { AppContext } from "../app/contexts/AppContext";
import { AppearanceProvider } from "../app/contexts/AppearanceContext";
import {
  useActionPanels,
  type ActionPanels,
} from "../app/hooks/useActionPanels";
import { QUERY_KEYS } from "../app/lib/query-keys";
import type { Person } from "../app/types";
import { createActionDraft } from "../app/utils/factory";

Object.assign(globalThis, {
  localStorage: window.localStorage,
  KeyboardEvent: window.KeyboardEvent,
  MouseEvent: window.MouseEvent,
  PointerEvent: window.MouseEvent,
});

// Drafts never read or write; only the external client is replaced.
mock.module("~/lib/supabase.client", () => ({
  createSupabaseBrowserClient: () => ({}),
}));

afterEach(cleanup);

const person = {
  id: "test-person",
  user_id: "test-user",
  name: "User",
  surname: "Test",
  initials: "UT",
  short: "User",
  email: "user@test.invalid",
  admin: true,
  visible: true,
  image: null,
  areas: [],
  preferences: null,
  created_at: "2026-10-06T10:00:00Z",
} satisfies Person;

const draft = (title: string) => ({
  ...createActionDraft({ userId: person.user_id, partners: [] }),
  title,
});

let panels: ActionPanels | undefined;
function Harness() {
  const current = useActionPanels(draft("First"));
  panels = current;
  return (
    <Suspense fallback={null}>
      <ActionDrawerPanel panels={current} />
    </Suspense>
  );
}

it("arrows, Home and End on the open action tabs focus and activate, keeping edits", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(QUERY_KEYS.people(person.user_id), []);
  client.setQueryData(QUERY_KEYS.partnerTopics(person.user_id), []);
  const router = createRouter({
    routeTree: createRootRoute(),
    history: createMemoryHistory({ initialEntries: ["/app"] }),
  });
  render(
    <RouterContextProvider router={router}>
      <QueryClientProvider client={client}>
        <AppearanceProvider>
          <AppContext.Provider
            value={{
              person,
              partners: [],
              cloudName: "test",
              uploadPreset: "test",
              setPrimaryAction: () => {},
              partnerFilters: [],
              setPartnerFilters: () => {},
            }}
          >
            <Harness />
          </AppContext.Provider>
        </AppearanceProvider>
      </QueryClientProvider>
    </RouterContextProvider>,
  );
  const user = userEvent.setup();
  const title = () =>
    screen.getByRole<HTMLTextAreaElement>("textbox", {
      name: "Título da ação",
    });
  await screen.findByRole("textbox", { name: "Título da ação" });
  const firstTitle = title();
  await user.type(firstTitle, " edited");
  await act(async () => {
    await panels?.setSecondaryAction(draft("Second"));
  });
  await screen.findByRole("textbox", { name: "Título da ação" });
  const secondTitle = title();
  expect(secondTitle).not.toBe(firstTitle);

  const list = within(screen.getByRole("tablist", { name: "Ações abertas" }));
  const first = list.getByRole("tab", { name: /First/ });
  const second = list.getByRole("tab", { name: /Second/ });
  await user.click(first);

  const cases = [
    ["{ArrowRight}", second, secondTitle],
    ["{ArrowLeft}", first, firstTitle],
    ["{End}", second, secondTitle],
    ["{Home}", first, firstTitle],
  ] as const;
  for (const [key, tab, field] of cases) {
    await user.keyboard(key);
    expect(document.activeElement === tab).toBe(true);
    expect(tab.getAttribute("aria-selected")).toBe("true");
    expect(title()).toBe(field);
  }
  expect(firstTitle.value).toBe("First edited");
  expect(secondTitle.value).toBe("Second");
});
