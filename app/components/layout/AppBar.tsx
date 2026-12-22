import {
  CircleCheckBigIcon,
  FilterIcon,
  HandshakeIcon,
  HomeIcon,
  PlusIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from "@tanstack/react-router";
import { useState } from "react";
import { BulkActionMenu } from "~/components/features/BulkActionMenu";
import { Badge } from "~/components/ui/badge";
import { Button, buttonVariants } from "~/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "~/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { Toggle } from "~/components/ui/toggle";
import { useMultiSelection } from "~/hooks/useMultiSelection";
import { SIZE } from "~/lib/CONSTANTS";
import { createActionDraft, resolveDraftPartners } from "~/utils";
import { QUERY_KEYS } from "~/lib/query-keys";
import { fetchAllLateActions } from "~/lib/supabase.queries";
import { cn } from "~/lib/utils";
import type { Action, Partner, Person } from "~/types";
import { AvatarGroup, AvatarGroupCount } from "~/components/ui/avatar";
import { UAvatar } from "../uzzina/UAvatar";
export function AppBar({
  partners,
  person,
  setPrimaryAction,
  setOpenCmdK,
  partnerFilters,
  setPartnerFilters,
}: {
  partners: Partner[];
  person: Person;
  setPrimaryAction: (action: Action | null) => void;
  setOpenCmdK: (open: boolean) => void;
  partnerFilters: string[];
  setPartnerFilters: (slugs: string[]) => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams({
    strict: false,
  }) as Record<string, string | undefined>;
  const { isSelectionMode, toggleSelectionMode } = useMultiSelection();
  const isAtHome = location.pathname === "/app";
  const { data: lateActions = [] } = useQuery({
    queryKey: QUERY_KEYS.actions.list(
      "late",
      person.user_id,
      person.admin,
      partners.map((p) => p.slug),
    ),
    queryFn: () =>
      fetchAllLateActions(
        person.user_id,
        person.admin,
        partners.map((p) => p.slug),
      ),
  });
  const activePartners = partners.filter((p) =>
    partnerFilters.includes(p.slug),
  );
  const pagePartner = params.slug
    ? partners.find((p) => p.slug === params.slug)
    : null;
  return (
    <div className="fixed bottom-4 left-1/2 z-20 flex -translate-x-1/2 justify-center">
      <div className="flex items-center gap-2 rounded-(--u-radius-xl) border border-border bg-popover p-2 shadow-lg">
        {/* Home */}
        <Link
          aria-label="Início"
          className={buttonVariants({
            variant: "ghost",
            size: "icon",
          })}
          title="Home"
          to="/app"
        >
          <HomeIcon />
        </Link>
        <PartnerFilterPopover
          activePartners={activePartners}
          isAtHome={isAtHome}
          lateActions={lateActions}
          navigate={navigate}
          partner={pagePartner}
          partnerFilters={partnerFilters}
          partners={partners}
          setPartnerFilters={setPartnerFilters}
        />
        {/* Slot 3: Nova Ação OU BulkActionMenu */}
        <div className="flex items-center">
          {isSelectionMode ? (
            <div className="enter-from-bottom">
              <BulkActionMenu />
            </div>
          ) : (
            <Button
              onClick={() => {
                setPrimaryAction(
                  createActionDraft({
                    userId: person.user_id,
                    partners: resolveDraftPartners({
                      routeSlug: params.slug,
                      pathname: location.pathname,
                      partnerFilters,
                    }),
                  }),
                );
              }}
            >
              <span className="max-sm:hidden">Nova Ação</span>
              <span className="sm:hidden">Ação</span>
              <PlusIcon />
            </Button>
          )}
        </div>
        {/* Slot 3: Multi-seleção Toggle */}
        <div className="flex items-center">
          {isSelectionMode ? (
            <Button
              aria-label="Encerrar seleção de ações"
              onClick={() => {
                toggleSelectionMode();
              }}
              size="icon"
              variant="destructive"
            >
              <XIcon />
            </Button>
          ) : (
            <Button
              aria-label="Ativar seleção de ações"
              onClick={() => {
                toggleSelectionMode();
              }}
              size="icon"
              variant="ghost"
            >
              <CircleCheckBigIcon />
            </Button>
          )}
        </div>
        {/* Slot 4: Busca / CmdK */}
        <Button
          aria-label="Buscar ações"
          onClick={() => setOpenCmdK(true)}
          size="icon"
          variant="ghost"
        >
          <SearchIcon />
        </Button>
      </div>
    </div>
  );
}
interface PartnerFilterPopoverProps {
  partners: Partner[];
  partnerFilters: string[];
  setPartnerFilters: (slugs: string[]) => void;
  activePartners: Partner[];
  partner: Partner | null | undefined;
  lateActions: Action[];
  isAtHome: boolean;
  navigate: ReturnType<typeof useNavigate>;
}
function PartnerFilterPopover({
  partners,
  partnerFilters,
  setPartnerFilters,
  activePartners,
  lateActions,
  partner,
  isAtHome,
  navigate,
}: PartnerFilterPopoverProps) {
  const [open, setOpen] = useState(false);
  const [isFilterMode, setIsFilterMode] = useState(partnerFilters.length > 0);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            aria-label="Selecionar parceiro"
            size={partnerFilters.length > 1 ? "default" : "icon"}
            variant="ghost"
          />
        }
      >
        {isAtHome ? (
          partnerFilters.length > 0 ? (
            <AvatarGroup
              title={activePartners.map((partner) => partner.short).join(", ")}
            >
              {activePartners.slice(0, 3).map((partner) => (
                <UAvatar
                  key={partner.id}
                  fallback={partner.short}
                  image={partner.image}
                  backgroundColor={partner.colors[0]}
                  color={partner.colors[1]}
                  size={SIZE.sm}
                />
              ))}
              {activePartners.length > 3 && (
                <AvatarGroupCount>
                  +{activePartners.length - 3}
                </AvatarGroupCount>
              )}
            </AvatarGroup>
          ) : (
            <HandshakeIcon />
          )
        ) : partner ? (
          <UAvatar
            backgroundColor={partner.colors[0]}
            color={partner.colors[1]}
            fallback={partner.short}
            image={partner.image}
            size={SIZE.sm}
          />
        ) : (
          <HandshakeIcon />
        )}
      </PopoverTrigger>
      <PopoverContent side="top" size="lg">
        <Command>
          <CommandInput
            endAddon={
              isAtHome ? (
                <Toggle
                  aria-label="Filtrar ações por parceiro"
                  pressed={isFilterMode}
                  onPressedChange={(selected) => {
                    setIsFilterMode(selected);
                    if (!selected) {
                      setPartnerFilters([]);
                    }
                  }}
                  size="icon-sm"
                  className={"mr-1"}
                >
                  <FilterIcon />
                </Toggle>
              ) : undefined
            }
            placeholder="Parceiro..."
          />
          <CommandList>
            <CommandEmpty>Nenhum parceiro encontrado.</CommandEmpty>
            <CommandGroup>
              {partners.map((partner) => {
                const isSelected = partnerFilters.includes(partner.slug);
                const lateActionCount = lateActions.filter((action) =>
                  action.partners.find((p) => p === partner.slug),
                ).length;
                return (
                  <CommandItem
                    key={partner.slug}
                    data-checked={isSelected ? "true" : undefined}
                    onSelect={() => {
                      if (isFilterMode) {
                        if (isSelected) {
                          setPartnerFilters(
                            partnerFilters.filter((s) => s !== partner.slug),
                          );
                        } else {
                          setPartnerFilters([...partnerFilters, partner.slug]);
                        }
                      } else {
                        setOpen(false);
                        navigate({
                          to: `/app/partner/${partner.slug}`,
                        });
                      }
                    }}
                    value={`${partner.title} ${partner.slug}`}
                  >
                    <UAvatar
                      backgroundColor={partner.colors[0]}
                      color={partner.colors[1]}
                      fallback={partner.short}
                      image={partner.image}
                      size="sm"
                    />
                    <div className="truncate">{partner.title}</div>
                    {lateActionCount > 0 && (
                      <Badge
                        className={cn(
                          "ml-auto",
                          lateActionCount < 3 &&
                            "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400",
                        )}
                        variant={
                          lateActionCount >= 3 ? "destructive" : "outline"
                        }
                      >
                        {lateActionCount}
                      </Badge>
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
