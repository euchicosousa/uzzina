import { afterEach, describe, expect, it } from "bun:test";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConfirmDialogHost } from "../app/components/uzzina/ConfirmDialogHost";
import { RichTextEditor } from "../app/components/features/RichTextEditor";

Object.assign(globalThis, { KeyboardEvent: window.KeyboardEvent });
// React Aria menus escape ids with CSS.escape, which jsdom does not provide.
if (!("CSS" in globalThis))
  Object.assign(globalThis, { CSS: { escape: (value: string) => value } });
Object.assign(window.Range.prototype, {
  getClientRects: () => [],
  getBoundingClientRect: () => new window.DOMRect(),
});
afterEach(cleanup);

async function mountEditor(disabled = false) {
  const mounted = render(
    <RichTextEditor content="<p>Hello</p>" disabled={disabled} />,
  );
  await screen.findByRole("toolbar", { name: "Formatação do texto" });
  const editor = mounted.container.querySelector<HTMLElement>(".tiptap");
  if (!editor) throw new Error("Editor did not mount");
  const toolbar = screen.getByRole("toolbar", { name: "Formatação do texto" });
  return { ...mounted, editor, toolbar, user: userEvent.setup() };
}

it("shortcut focuses formatting and arrows move without editing text", async () => {
  const { editor, toolbar, user } = await mountEditor();
  act(() => editor.focus());
  const before = editor.innerHTML;
  await user.keyboard("{Alt>}{Shift>}{F10}{/Shift}{/Alt}");
  expect(toolbar.contains(document.activeElement)).toBe(true);
  await user.keyboard("{ArrowRight}");
  expect(
    document.activeElement ===
      within(toolbar).getByRole("button", { name: "Título 2" }),
  ).toBe(true);
  await user.keyboard("{ArrowLeft}");
  expect(
    document.activeElement ===
      within(toolbar).getByRole("button", { name: "Título 1" }),
  ).toBe(true);
  expect(editor.innerHTML).toBe(before);
});

it("Tab from any formatting command goes directly back to the editor", async () => {
  const { editor, toolbar, user } = await mountEditor();
  act(() => within(toolbar).getByRole("button", { name: "Itálico" }).focus());
  await user.tab();
  expect(document.activeElement === editor).toBe(true);
});

for (const key of ["{Enter}", " "]) {
  it(`${key} formats the selected text and returns focus to typing`, async () => {
    const { editor, toolbar, user } = await mountEditor();
    act(() => editor.focus());
    await user.keyboard("{Control>}a{/Control}");
    await user.keyboard("{Alt>}{Shift>}{F10}{/Shift}{/Alt}");
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(
      document.activeElement ===
        within(toolbar).getByRole("button", { name: "Negrito" }),
    ).toBe(true);
    await user.keyboard(key);
    await waitFor(() => expect(document.activeElement === editor).toBe(true));
    expect(editor.querySelector("strong")?.textContent).toBe("Hello");
    expect(
      within(toolbar)
        .getByRole("button", { name: "Negrito" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
  });
}

it("history commands react to edits and keep their keyboard behavior", async () => {
  const { editor, toolbar, user } = await mountEditor();
  const undo = within(toolbar).getByRole("button", { name: "Desfazer" });
  const redo = within(toolbar).getByRole("button", { name: "Refazer" });
  expect(undo.hasAttribute("disabled")).toBe(true);
  expect(redo.hasAttribute("disabled")).toBe(true);
  act(() => editor.focus());
  await user.keyboard("{Alt>}{Shift>}{F10}{/Shift}{/Alt}");
  await user.keyboard("{Enter}");
  await waitFor(() => expect(editor.querySelector("h1")).not.toBeNull());
  await waitFor(() => expect(document.activeElement === editor).toBe(true));
  expect(undo.hasAttribute("disabled")).toBe(false);
  await user.keyboard("{Alt>}{Shift>}{F10}{/Shift}{/Alt}");
  for (let step = 0; step < 15 && document.activeElement !== undo; step++) {
    await user.keyboard("{ArrowRight}");
  }
  expect(document.activeElement === undo).toBe(true);
  await user.keyboard("{Enter}");
  await waitFor(() => expect(editor.querySelector("h1")).toBeNull());
  await waitFor(() => expect(document.activeElement === editor).toBe(true));
  expect(redo.hasAttribute("disabled")).toBe(false);
  await user.keyboard("{Alt>}{Shift>}{F10}{/Shift}{/Alt}");
  for (let step = 0; step < 15 && document.activeElement !== redo; step++) {
    await user.keyboard("{ArrowRight}");
  }
  expect(document.activeElement === redo).toBe(true);
  await user.keyboard(" ");
  await waitFor(() => expect(editor.querySelector("h1")).not.toBeNull());
});

it("a disabled editor exposes no executable formatting commands", async () => {
  const { toolbar, user, editor } = await mountEditor(true);
  for (const button of within(toolbar).getAllByRole("button")) {
    expect(button.hasAttribute("disabled")).toBe(true);
  }
  const before = editor.innerHTML;
  await user.click(within(toolbar).getByRole("button", { name: "Negrito" }));
  expect(editor.innerHTML).toBe(before);
});

it("standalone editors have one toolbar stop before the text", async () => {
  const { editor, toolbar, user } = await mountEditor();
  await user.tab();
  expect(toolbar.contains(document.activeElement)).toBe(true);
  await user.tab();
  expect(document.activeElement === editor).toBe(true);
});

it("the contextual toolbar is reachable without losing the text selection", async () => {
  const { editor, user } = await mountEditor();
  act(() => editor.focus());
  await user.keyboard("{Control>}a{/Control}");
  const context = await screen.findByRole("toolbar", {
    name: "Formatação da seleção",
  });
  await user.keyboard("{Alt>}{Shift>}{F9}{/Shift}{/Alt}");
  expect(context.contains(document.activeElement)).toBe(true);
  await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{Enter}");
  await waitFor(() => expect(document.activeElement === editor).toBe(true));
  expect(editor.querySelector("strong")?.textContent).toBe("Hello");
});

it("table commands remain keyboard accessible in their contextual toolbar", async () => {
  const mounted = render(
    <RichTextEditor content="<table><tbody><tr><td><p>Cell</p></td></tr></tbody></table>" />,
  );
  await screen.findByRole("toolbar", { name: "Formatação do texto" });
  const editor = mounted.container.querySelector<HTMLElement>(".tiptap");
  const text = editor?.querySelector("td p")?.firstChild;
  if (!editor || !text) throw new Error("Missing table editor");
  act(() => {
    editor.focus();
    const range = document.createRange();
    range.selectNodeContents(text);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    fireEvent(document, new window.Event("selectionchange"));
  });
  const context = await screen.findByRole("toolbar", {
    name: "Formatação da tabela",
  });
  const user = userEvent.setup();
  await user.keyboard("{Alt>}{Shift>}{F9}{/Shift}{/Alt}");
  expect(
    document.activeElement ===
      within(context).getByRole("button", { name: "Inserir Linha Abaixo" }),
  ).toBe(true);
  await user.keyboard("{Enter}");
  await waitFor(() => expect(editor.querySelectorAll("tr").length).toBe(2));
  await waitFor(() => expect(document.activeElement === editor).toBe(true));
});

it("the table button inserts the chosen size", async () => {
  const { editor, toolbar, user } = await mountEditor();
  await user.click(within(toolbar).getByRole("button", { name: "Tabela" }));
  await user.click(
    await screen.findByRole("button", { name: "4 colunas × 2 linhas" }),
  );
  expect(editor.querySelectorAll("tr").length).toBe(2);
  expect(editor.querySelectorAll("th").length).toBe(4);
  await waitFor(() => expect(document.activeElement === editor).toBe(true));
});

it("with the cursor in a table, the button edits its rows and columns", async () => {
  const mounted = render(
    <RichTextEditor content="<table><tbody><tr><td><p>One</p></td><td><p>Two</p></td></tr></tbody></table>" />,
  );
  await screen.findByRole("toolbar", { name: "Formatação do texto" });
  const editor = mounted.container.querySelector<HTMLElement>(".tiptap");
  const text = editor?.querySelector("td p")?.firstChild;
  if (!editor || !text) throw new Error("Missing table editor");
  act(() => {
    editor.focus();
    window.getSelection()?.collapse(text, 1);
    fireEvent(document, new window.Event("selectionchange"));
  });
  // The bar needs only the cursor, not selected text.
  await screen.findByRole("toolbar", { name: "Formatação da tabela" });
  // user-event moves the DOM selection on mousedown, unlike a real button.
  fireEvent.click(screen.getByRole("button", { name: "Tabela" }));
  const popover = await screen.findByRole("dialog", { name: "Editar tabela" });
  const press = (name: string) =>
    fireEvent.click(within(popover).getByRole("button", { name }));
  press("Inserir Linha Abaixo");
  press("Inserir Linha Abaixo");
  press("Excluir Coluna Atual");
  expect(editor.querySelectorAll("tr").length).toBe(3);
  expect(editor.querySelectorAll("td").length).toBe(3);
  expect(editor.textContent).not.toContain("One");
});

it("deleting a table asks in the app dialog and cancel keeps it", async () => {
  const mounted = render(
    <>
      <RichTextEditor content="<table><tbody><tr><td><p>One</p></td></tr></tbody></table>" />
      <ConfirmDialogHost />
    </>,
  );
  await screen.findByRole("toolbar", { name: "Formatação do texto" });
  const editor = mounted.container.querySelector<HTMLElement>(".tiptap");
  const text = editor?.querySelector("td p")?.firstChild;
  if (!editor || !text) throw new Error("Missing table editor");
  act(() => {
    editor.focus();
    window.getSelection()?.collapse(text, 1);
    fireEvent(document, new window.Event("selectionchange"));
  });
  const bar = await screen.findByRole("toolbar", {
    name: "Formatação da tabela",
  });
  const remove = within(bar).getByRole("button", { name: "Excluir Tabela" });
  fireEvent.click(remove);
  fireEvent.click(await screen.findByRole("button", { name: "Cancelar" }));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  expect(editor.querySelector("table")).not.toBeNull();
  fireEvent.click(remove);
  fireEvent.click(
    await screen.findByRole("button", { name: "Excluir tabela" }),
  );
  await waitFor(() => expect(editor.querySelector("table")).toBeNull());
});

it("the link popover applies the address to the selected text", async () => {
  const { editor, toolbar, user } = await mountEditor();
  act(() => editor.focus());
  await user.keyboard("{Control>}a{/Control}");
  fireEvent.click(within(toolbar).getByRole("button", { name: "Link" }));
  const input = await screen.findByLabelText("Endereço do link");
  fireEvent.change(input, { target: { value: "https://example.com" } });
  fireEvent.keyDown(input, { key: "Enter" });
  await waitFor(() =>
    expect(editor.querySelector("a")?.getAttribute("href")).toBe(
      "https://example.com",
    ),
  );
  expect(editor.textContent).toBe("Hello");
});

it("arrows choose the table size and Enter inserts it", async () => {
  const { editor, toolbar, user } = await mountEditor();
  act(() => within(toolbar).getByRole("button", { name: "Tabela" }).focus());
  await user.keyboard("{Enter}");
  const initial = await screen.findByRole("button", {
    name: "3 colunas × 3 linhas",
  });
  await waitFor(() => expect(document.activeElement === initial).toBe(true));
  await user.keyboard("{ArrowRight}{ArrowUp}{Enter}");
  await waitFor(() => expect(editor.querySelectorAll("tr").length).toBe(2));
  expect(editor.querySelectorAll("th").length).toBe(4);
});

describe("formatting toolbar", () => {
  const ALL_COMMANDS = [
    "Título 1",
    "Título 2",
    "Título 3",
    "Negrito",
    "Itálico",
    "Tachado",
    "Lista com Marcadores",
    "Lista Numerada",
    "Citação",
    "Link",
    "Linha Divisória",
    "Tabela",
    "Remover Formatação",
    "Desfazer",
    "Refazer",
  ];
  const names = (elements: HTMLElement[]) =>
    elements.map(
      (element) =>
        element.getAttribute("aria-label") ?? element.textContent ?? "",
    );

  it("the full editor keeps every command in its toolbar and no extra menu", async () => {
    const { toolbar } = await mountEditor();
    expect(names(within(toolbar).getAllByRole("button"))).toEqual(ALL_COMMANDS);
    expect(
      within(toolbar).queryByRole("button", { name: "Mais formatação" }),
    ).toBeNull();
  });
});
