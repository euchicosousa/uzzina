import { Fragment, useState } from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "~/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { cn } from "~/lib/utils";
import type { PartnerTopicGroup } from "~/utils/topics";
import { safeColor } from "~/utils/uzzina-utils";
import {
  UComboboxTrigger,
  getTriggerContentSizeClass,
  type UComboboxTriggerProps,
} from "./UComboboxTrigger";

export interface UTopicComboboxProps {
  /** Topics of every partner involved, grouped by partner (see `groupTopicsByPartner`). */
  groups: PartnerTopicGroup[];
  selectedTopicId?: string | null;
  /** Color shown on the trigger while there is no topic (the action's own color). */
  fallbackColor?: string | null;
  /** Receives the chosen topic ID, or null for "Sem tópico". */
  onSelect?: (topicId: string | null) => void;
  showText?: boolean;
  tabIndex?: number;
  disabled?: boolean;
  variant?: UComboboxTriggerProps["variant"];
  size?: UComboboxTriggerProps["size"];
}

function ColorDot({
  color,
  size,
}: {
  color: string;
  size?: UComboboxTriggerProps["size"];
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        getTriggerContentSizeClass(size),
        "shrink-0 rounded-full border border-border shadow-xs",
      )}
      style={{ backgroundColor: color }}
    />
  );
}

export function UTopicCombobox({
  groups,
  selectedTopicId = null,
  fallbackColor,
  onSelect,
  showText = false,
  tabIndex,
  disabled = false,
  variant,
  size,
}: UTopicComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const allTopics = groups.flatMap((group) => group.topics);
  const selected = allTopics.find((topic) => topic.id === selectedTopicId);
  const triggerColor = selected
    ? selected.color
    : safeColor(fallbackColor ?? undefined);
  const hasTopics = allTopics.length > 0;
  // Without topics there is nothing to choose: "Sem tópico" is the only state.
  const isDisabled = disabled || !hasTopics;
  const label = hasTopics
    ? `Tópico: ${selected?.title ?? "Sem tópico"}`
    : "Sem tópico: este parceiro ainda não tem tópicos (crie em Admin → Parceiro)";
  const showHeadings = groups.length > 1;

  const choose = (topicId: string | null) => {
    onSelect?.(topicId);
    setIsOpen(false);
  };

  return (
    <Popover
      open={isOpen && !isDisabled}
      onOpenChange={(open) => !isDisabled && setIsOpen(open)}
    >
      <PopoverTrigger
        render={
          <UComboboxTrigger
            aria-label={label}
            className={showText ? "gap-1.5" : undefined}
            disabled={isDisabled}
            size={size}
            tabIndex={tabIndex}
            title={label}
            variant={variant}
          />
        }
      >
        <ColorDot color={triggerColor} size={size} />
        {showText && (
          <span className="overflow-hidden text-ellipsis whitespace-nowrap">
            {selected?.title ?? "Sem tópico"}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-56 overflow-hidden p-0">
        <Command>
          {hasTopics && <CommandInput placeholder="Procurar tópico..." />}
          <CommandList>
            <CommandEmpty>Nenhum tópico encontrado.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                data-checked={!selected ? "true" : undefined}
                value="Sem tópico"
                onSelect={() => choose(null)}
              >
                <ColorDot color={safeColor(fallbackColor ?? undefined)} />
                <span className="truncate">Sem tópico</span>
              </CommandItem>
            </CommandGroup>
            {groups.map((group) => (
              <Fragment key={group.partner.id}>
                <CommandSeparator />
                <CommandGroup
                  heading={showHeadings ? group.partner.title : undefined}
                >
                  {group.topics.length === 0 ? (
                    <CommandItem
                      disabled
                      value={`${group.partner.title} sem tópicos ${group.partner.id}`}
                    >
                      <span className="truncate text-xs text-secondary-foreground">
                        {showHeadings ? "" : `${group.partner.title}: `}sem
                        tópicos (crie em Admin → Parceiro)
                      </span>
                    </CommandItem>
                  ) : (
                    group.topics.map((topic) => (
                      <CommandItem
                        key={topic.id}
                        data-checked={
                          topic.id === selectedTopicId ? "true" : undefined
                        }
                        value={`${group.partner.title} ${topic.title} ${topic.id}`}
                        onSelect={() => choose(topic.id)}
                      >
                        <ColorDot color={topic.color} />
                        <span className="truncate">{topic.title}</span>
                      </CommandItem>
                    ))
                  )}
                </CommandGroup>
              </Fragment>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
