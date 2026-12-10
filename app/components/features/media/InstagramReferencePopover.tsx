import { LinkIcon } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { normalizeInstagramReference } from "~/lib/instagram-reference";
import type { ReferenceContext } from "~/models/instagram-reference";

export type ReferenceTarget = {
  actionId?: string;
  partners: readonly { slug: string; title: string }[];
};

const INVALID_LINK_MESSAGE =
  "Cole um link público de post (/p/) ou Reel (/reel/) do Instagram.";

export function InstagramReferencePopover({
  target,
  busy,
  start,
  onOpenChange,
}: {
  target: ReferenceTarget;
  busy: boolean;
  start: (
    context: ReferenceContext,
    url: string,
    onPrepared: () => void,
  ) => Promise<string | null>;
  onOpenChange: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState("");
  const helpId = useId();
  const errorId = useId();
  const linkId = useId();
  const partnerSelectId = useId();
  const normalizedUrl = normalizeInstagramReference(url);
  const partnerSlug =
    target.partners.length === 1
      ? target.partners[0]?.slug
      : target.partners.some((partner) => partner.slug === selected)
        ? selected
        : "";
  function showInvalidLinkError() {
    if (url.trim().length > 0 && !normalizedUrl) {
      setError(INVALID_LINK_MESSAGE);
    }
  }
  function changeOpen(value: boolean) {
    setOpen(value);
    onOpenChange(value);
    if (value) setError(null);
  }

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger
        render={
          <Button
            aria-label="Importar arquivos por link"
            size="icon-sm"
            type="button"
            variant="secondary"
          />
        }
      >
        <LinkIcon />
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        aria-label="Importar arquivos por link"
        size="lg"
      >
        {!target.actionId || !target.partners.length ? (
          <p>Salve a ação com um parceiro para importar arquivos por link.</p>
        ) : (
          <form
            noValidate
            className="flex flex-col gap-2"
            onSubmit={async (event) => {
              event.preventDefault();
              event.stopPropagation();
              if (busy || !target.actionId) return;
              if (!normalizedUrl) {
                setError(INVALID_LINK_MESSAGE);
                return;
              }
              if (!partnerSlug) {
                setError("Escolha o parceiro que receberá os arquivos.");
                return;
              }
              setError(null);
              const failure = await start(
                { actionId: target.actionId, partnerSlug },
                normalizedUrl,
                () => {
                  setUrl("");
                  changeOpen(false);
                },
              );
              if (failure) setError(failure);
            }}
          >
            <Label htmlFor={linkId}>Link público</Label>
            <Input
              autoFocus
              id={linkId}
              type="url"
              value={url}
              placeholder="https://www.instagram.com/..."
              onBlur={showInvalidLinkError}
              onChange={(event) => {
                setUrl(event.target.value);
                setError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Tab") {
                  showInvalidLinkError();
                  return;
                }
                if (
                  event.key === "Enter" &&
                  url.trim().length > 0 &&
                  !normalizedUrl
                ) {
                  event.preventDefault();
                  setError(INVALID_LINK_MESSAGE);
                }
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${helpId} ${errorId}` : helpId}
            />

            {target.partners.length > 1 && (
              <div className="flex w-full flex-col gap-1">
                <Label htmlFor={partnerSelectId} className="text-sm">
                  Parceiro de destino
                </Label>
                <Select
                  disabled={busy}
                  items={target.partners.map((partner) => ({
                    value: partner.slug,
                    label: partner.title,
                  }))}
                  value={partnerSlug || null}
                  onValueChange={(value) => {
                    setSelected(value ? String(value) : "");
                    setError(null);
                  }}
                >
                  <SelectTrigger
                    id={partnerSelectId}
                    size="sm"
                    className="w-full"
                  >
                    <SelectValue placeholder="Escolha o parceiro" />
                  </SelectTrigger>
                  <SelectContent>
                    {target.partners.map((partner) => (
                      <SelectItem key={partner.slug} value={partner.slug}>
                        {partner.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {error && (
              <p id={errorId} role="alert" className="text-xs text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" disabled={busy || !normalizedUrl} size="sm">
              {busy ? "Consultando…" : "Importar"}
            </Button>
          </form>
        )}
      </PopoverContent>
    </Popover>
  );
}
