import { confirmDialog } from "~/lib/confirm-dialog";
import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { TableMap } from "@tiptap/pm/tables";
import {
  Minus,
  Plus,
  Table as TableIcon,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";
import { Button } from "~/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { Separator } from "~/components/ui/separator";
import { cn } from "~/lib/utils";

const MAX_COLUMNS = 6;
const MAX_ROWS = 8;
const DEFAULT_SIZE = { columns: 3, rows: 3 };

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function sizeLabel(columns: number, rows: number) {
  return `${plural(columns, "coluna", "colunas")} × ${plural(rows, "linha", "linhas")}`;
}

/** Size and position of the table that holds the selection, if any. */
export function getSelectedTable(editor: Editor) {
  const { $from } = editor.state.selection;
  for (let depth = $from.depth; depth > 0; depth--) {
    const node = $from.node(depth);
    if (node.type.spec.tableRole !== "table") continue;
    const map = TableMap.get(node);
    return { columns: map.width, rows: map.height, pos: $from.before(depth) };
  }
  return null;
}

function StepButton({
  icon: Icon,
  label,
  disabled,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      size="icon-sm"
      title={label}
      type="button"
      variant="ghost"
    >
      <Icon />
    </Button>
  );
}

/** Row and column counters for the table that holds the cursor. */
export function EditorTableControls({
  editor,
  layout,
  onDelete,
}: {
  editor: Editor;
  /** The bar returns focus to the text; the popover keeps it, to stay open. */
  layout: "bar" | "popover";
  onDelete?: () => void;
}) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const table = getSelectedTable(e);
      return {
        columns: table?.columns ?? 0,
        rows: table?.rows ?? 0,
        editable: e.isEditable,
      };
    },
  });
  const isBar = layout === "bar";
  const chain = () => (isBar ? editor.chain().focus() : editor.chain());
  const steppers = [
    {
      name: "Linhas",
      count: state.rows,
      removeLabel: "Excluir Linha Atual",
      addLabel: "Inserir Linha Abaixo",
      remove: () => chain().deleteRow().run(),
      add: () => chain().addRowAfter().run(),
    },
    {
      name: "Colunas",
      count: state.columns,
      removeLabel: "Excluir Coluna Atual",
      addLabel: "Inserir Coluna à Direita",
      remove: () => chain().deleteColumn().run(),
      add: () => chain().addColumnAfter().run(),
    },
  ];
  const deleteTable = async () => {
    onDelete?.();
    const confirmed = await confirmDialog({
      title: "Excluir a tabela?",
      description: "A tabela inteira sai do texto, com tudo o que há nela.",
      confirmLabel: "Excluir tabela",
      destructive: true,
      returnFocusTo: () => editor.view.dom,
    });
    if (confirmed && !editor.isDestroyed)
      editor.chain().focus().deleteTable().run();
  };

  return (
    <div className={cn("flex", isBar ? "items-center gap-1" : "flex-col")}>
      {steppers.map((stepper) => (
        <div
          key={stepper.name}
          role="group"
          aria-label={stepper.name}
          className={cn(
            "flex items-center",
            isBar ? "pl-2" : "justify-between pl-3",
          )}
        >
          <span className="text-sm">{stepper.name}</span>
          <div className="flex items-center">
            <StepButton
              icon={Minus}
              label={stepper.removeLabel}
              disabled={!state.editable || stepper.count <= 1}
              onClick={stepper.remove}
            />
            <span
              aria-live="polite"
              className="min-w-5 text-center text-sm tabular-nums"
            >
              {stepper.count}
            </span>
            <StepButton
              icon={Plus}
              label={stepper.addLabel}
              disabled={!state.editable}
              onClick={stepper.add}
            />
          </div>
        </div>
      ))}
      {isBar ? (
        <>
          <Separator className="mx-1 h-4 self-center" orientation="vertical" />
          <StepButton
            icon={Trash2}
            label="Excluir Tabela"
            disabled={!state.editable}
            onClick={deleteTable}
          />
        </>
      ) : (
        <Button
          className="mt-2"
          disabled={!state.editable}
          onClick={deleteTable}
          size="sm"
          type="button"
          variant="destructive"
        >
          <Trash2 />
          Excluir Tabela
        </Button>
      )}
    </div>
  );
}

function TableSizePicker({
  onPick,
}: {
  onPick: (columns: number, rows: number) => void;
}) {
  const [size, setSize] = useState(DEFAULT_SIZE);
  const gridRef = useRef<HTMLDivElement>(null);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = {
      ArrowRight: [1, 0],
      ArrowLeft: [-1, 0],
      ArrowDown: [0, 1],
      ArrowUp: [0, -1],
    }[event.key];
    if (!step) return;
    event.preventDefault();
    const columns = Math.min(MAX_COLUMNS, Math.max(1, size.columns + step[0]));
    const rows = Math.min(MAX_ROWS, Math.max(1, size.rows + step[1]));
    setSize({ columns, rows });
    gridRef.current
      ?.querySelector<HTMLButtonElement>(`[data-size="${columns}x${rows}"]`)
      ?.focus();
  }

  return (
    <div className="flex flex-col gap-2 p-2">
      <div
        ref={gridRef}
        role="group"
        aria-label="Tamanho da tabela"
        className="grid grid-cols-6"
        onKeyDown={handleKeyDown}
      >
        {Array.from({ length: MAX_ROWS * MAX_COLUMNS }, (_, index) => {
          const columns = (index % MAX_COLUMNS) + 1;
          const rows = Math.floor(index / MAX_COLUMNS) + 1;
          return (
            <button
              key={`${columns}x${rows}`}
              type="button"
              aria-label={sizeLabel(columns, rows)}
              data-size={`${columns}x${rows}`}
              tabIndex={columns === size.columns && rows === size.rows ? 0 : -1}
              className="group/cell p-0.5 outline-none"
              onClick={() => onPick(columns, rows)}
              onPointerEnter={() => setSize({ columns, rows })}
            >
              <span
                className={cn(
                  "block size-6 rounded-md border group-focus-visible/cell:ring-[3px] group-focus-visible/cell:ring-ring/50",
                  columns <= size.columns && rows <= size.rows
                    ? "border-primary bg-primary/20"
                    : "bg-input/30",
                )}
              />
            </button>
          );
        })}
      </div>
      <p className="text-center text-sm tabular-nums">
        {sizeLabel(size.columns, size.rows)}
      </p>
    </div>
  );
}

/** Toolbar button: picks the size of a new table or edits the current one. */
export function EditorTableButton({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  // Fixed while open, so the content does not swap during the exit animation.
  const [isEditing, setIsEditing] = useState(false);
  const focusAfterRef = useRef<"trigger" | "text" | "dialog">("trigger");
  const isEditable = useEditorState({
    editor,
    selector: ({ editor: e }) => e.isEditable,
  });
  const closeTo = (target: "text" | "dialog") => {
    focusAfterRef.current = target;
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        focusAfterRef.current = "trigger";
        if (next) setIsEditing(editor.isActive("table"));
        setOpen(next);
      }}
    >
      <PopoverTrigger
        render={
          <Button
            aria-label="Tabela"
            disabled={!isEditable}
            size="icon-sm"
            title="Tabela"
            type="button"
            variant="ghost"
          />
        }
      >
        <TableIcon />
      </PopoverTrigger>
      <PopoverContent
        aria-label={isEditing ? "Editar tabela" : "Inserir tabela"}
        size={isEditing ? "sm" : "auto"}
        finalFocus={() => {
          if (focusAfterRef.current === "text") return editor.view.dom;
          // The delete question takes the focus itself.
          return focusAfterRef.current === "dialog" ? false : undefined;
        }}
      >
        {isEditing ? (
          <EditorTableControls
            editor={editor}
            layout="popover"
            onDelete={() => closeTo("dialog")}
          />
        ) : (
          <TableSizePicker
            onPick={(columns, rows) => {
              closeTo("text");
              editor
                .chain()
                .focus()
                .insertTable({ rows, cols: columns, withHeaderRow: true })
                .run();
            }}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}
