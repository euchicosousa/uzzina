import { useEditorState, type Editor } from "@tiptap/react";
import { Link as LinkIcon } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { Toggle } from "~/components/ui/toggle";

/** Toolbar button that adds, changes or removes the link at the selection. */
export function EditorLinkButton({ editor }: { editor: Editor }) {
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [hadLink, setHadLink] = useState(false);
  const returnToTextRef = useRef(false);
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      active: e.isActive("link"),
      editable: e.isEditable,
    }),
  });

  const apply = (href: string) => {
    returnToTextRef.current = true;
    setOpen(false);
    const chain = editor.chain().focus();
    if (hadLink) chain.extendMarkRange("link");
    if (href) chain.setLink({ href }).run();
    else chain.unsetLink().run();
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        returnToTextRef.current = false;
        if (next) {
          const href: unknown = editor.getAttributes("link").href;
          setUrl(typeof href === "string" ? href : "");
          setHadLink(editor.isActive("link"));
        }
        setOpen(next);
      }}
    >
      <PopoverTrigger
        render={
          <Toggle
            aria-label="Link"
            disabled={!state.editable}
            pressed={state.active}
            size="sm"
            title="Link"
          />
        }
      >
        <LinkIcon className="size-4" />
      </PopoverTrigger>
      <PopoverContent
        aria-label="Link"
        size="xl"
        finalFocus={() =>
          returnToTextRef.current ? editor.view.dom : undefined
        }
      >
        <div className="flex flex-col gap-3 p-2">
          <Label htmlFor={inputId}>Endereço do link</Label>
          <Input
            id={inputId}
            inputMode="url"
            placeholder="https://"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            onKeyDown={(event) => {
              // Not a <form>: it would submit the form around the editor.
              if (event.key !== "Enter" || event.nativeEvent.isComposing)
                return;
              event.preventDefault();
              event.stopPropagation();
              apply(url.trim());
            }}
          />
          <div className="flex justify-end gap-2">
            {hadLink && (
              <Button
                onClick={() => apply("")}
                size="sm"
                type="button"
                variant="ghost"
              >
                Remover link
              </Button>
            )}
            <Button
              disabled={!url.trim()}
              onClick={() => apply(url.trim())}
              size="sm"
              type="button"
            >
              Aplicar
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
