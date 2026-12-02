import { SendIcon, LockIcon, GlobeIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "~/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "~/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { Textarea } from "~/components/ui/textarea";
import { UAvatar, UAvatarGroup } from "~/components/uzzina/UAvatar";
import { SIZE } from "~/lib/CONSTANTS";
import { cn } from "~/lib/utils";
import { UserIcon } from "lucide-react";
import { getFormattedPeopleName } from "~/utils/format";

interface CommentInputProps {
  value: string;
  onCancel?: () => void;
  onChange: (val: string) => void;
  onSend: (content: string, mentions: string[], isInternal?: boolean) => void;
  isSubmitting?: boolean;
  mentionablePeople?: Person[];
  submitLabel?: string;
  allowAudienceToggle?: boolean;
  initialIsInternal?: boolean;
}
const DEFAULT_MENTIONABLE_PEOPLE: Person[] = [];
export function CommentInput({
  value,
  onChange,
  onSend,
  isSubmitting,
  mentionablePeople = DEFAULT_MENTIONABLE_PEOPLE,
  submitLabel,
  onCancel,
  allowAudienceToggle = false,
  initialIsInternal = true,
}: CommentInputProps) {
  const [selectedMentions, setSelectedMentions] = useState<string[]>([]);
  const [isInternal, setIsInternal] = useState(initialIsInternal);
  const [isOpen, setIsOpen] = useState(false);
  const handleSend = () => {
    if (!value.trim() || isSubmitting) return;
    onSend(value, selectedMentions, isInternal);
    setSelectedMentions([]);
  };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSend();
    }
  };
  const toggleMention = (userId: string) => {
    setSelectedMentions((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId],
    );
  };
  const selectedPeople = mentionablePeople.filter((p) =>
    selectedMentions.includes(p.user_id),
  );
  return (
    <div className="relative flex flex-col gap-2 bg-input px-5 py-4">
      <Textarea
        aria-label="Observação"
        className="min-h-20 w-full rounded-none border-0 p-0 text-sm shadow-none"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={isSubmitting}
        placeholder="Escreva uma observação..."
        value={value}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Seletor de Audiência e Notificação */}
        <div className="flex flex-wrap items-center gap-2">
          {allowAudienceToggle && (
            <Button
              size="sm"
              type="button"
              variant={isInternal ? "ghost" : "secondary"}
              className={cn(
                "gap-1.5 px-2 text-xs",
                isInternal
                  ? "text-secondary-foreground hover:text-foreground"
                  : "bg-amber-500/15 font-medium text-amber-700 hover:bg-amber-500/25 dark:text-amber-300",
              )}
              onClick={() => setIsInternal(!isInternal)}
            >
              {isInternal ? (
                <>
                  <span>Nota interna</span>
                  <LockIcon className="size-3 opacity-60" />
                </>
              ) : (
                <>
                  <span>Mensagem ao parceiro</span>
                  <GlobeIcon className="size-3" />
                </>
              )}
            </Button>
          )}

          <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger
              render={<Button size="sm" type="button" variant="ghost" />}
            >
              {selectedPeople.length === 0 ? (
                <>
                  <div className="grid size-4 place-content-center rounded-full bg-background">
                    <UserIcon className="size-3" />
                  </div>
                  <span>Notificar responsáveis</span>
                </>
              ) : (
                <UAvatarGroup
                  avatars={
                    selectedPeople.length > 0
                      ? selectedPeople.map((p) => ({
                          image: p.image,
                          id: p.user_id,
                          fallback: p.name.substring(0, 2).toUpperCase(),
                        }))
                      : [
                          {
                            id: "responsaveis",
                            fallback: "R",
                          },
                        ]
                  }
                  size={SIZE.xs}
                />
              )}
              {selectedPeople.length > 0 && (
                <span>{getFormattedPeopleName(selectedPeople)}</span>
              )}
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="w-64 overflow-hidden p-0"
              side="bottom"
            >
              <Command>
                <CommandInput placeholder="Procurar membro..." />
                <CommandList className="max-h-50">
                  <CommandEmpty className="py-3 text-center text-xs">
                    Nenhum membro encontrado.
                  </CommandEmpty>
                  {mentionablePeople.map((person) => {
                    const isSelected = selectedMentions.includes(
                      person.user_id,
                    );
                    return (
                      <CommandItem
                        key={person.user_id}
                        className="flex cursor-pointer items-center gap-2 px-2 py-1.5 text-xs"
                        data-checked={isSelected ? "true" : undefined}
                        value={`${person.name} ${person.surname ?? ""} ${person.user_id}`}
                        onSelect={() => toggleMention(person.user_id)}
                      >
                        <UAvatar
                          fallback={person.name}
                          image={person.image}
                          size="sm"
                        />
                        <span className="flex-1 truncate font-medium text-foreground">
                          {person.name}
                        </span>
                      </CommandItem>
                    );
                  })}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        {/* Ações */}
        <div className="flex items-center gap-2">
          <span className="mr-1 hidden text-[10px] font-medium tracking-wider text-secondary-foreground uppercase sm:inline">
            Cmd + Enter para {submitLabel === "Salvar" ? "salvar" : "enviar"}
          </span>
          {onCancel && (
            <Button
              size="sm"
              type="button"
              disabled={isSubmitting}
              onClick={onCancel}
              variant="ghost"
            >
              Cancelar
            </Button>
          )}
          <Button
            size="sm"
            type="button"
            disabled={isSubmitting || !value.trim()}
            onClick={handleSend}
          >
            {submitLabel || "Enviar"}
            <SendIcon className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
