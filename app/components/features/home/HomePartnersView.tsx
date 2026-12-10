import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { UPartnerMonogram } from "~/components/uzzina/UPartnerMonogram";
import { useAppContext } from "~/contexts/AppContext";
import { cn } from "~/lib/utils";
import type { Action } from "~/types";
import { HomeViewWrapper } from "./HomeViewWrapper";
import { Badge } from "~/components/ui/badge";
export function HomePartnersView({ actions }: { actions: Action[] }) {
  const { partners } = useAppContext();
  const sortedPartners = [...partners].sort((a, b) =>
    a.title.localeCompare(b.title),
  );
  const partnersWithActionsLength = useMemo(() => {
    // Create a map of partner slug to actions for O(1) lookup or O(N) build
    const actionsByPartner = new Map<string, number>();

    // Initialize map
    sortedPartners.forEach((p) => {
      actionsByPartner.set(p.slug, 0);
    });

    // Single pass through actions
    actions.forEach((action) => {
      action.partners.forEach((partnerSlug) => {
        if (actionsByPartner.has(partnerSlug)) {
          actionsByPartner.set(
            partnerSlug,
            (actionsByPartner.get(partnerSlug) || 0) + 1,
          );
        }
      });
    });
    return sortedPartners.map((partner) => ({
      ...partner,
      lateActionsLength: actionsByPartner.get(partner.slug) || 0,
    }));
  }, [sortedPartners, actions]);
  return (
    <HomeViewWrapper title="Parceiros">
      <div
        className={cn(
          "grid grid-cols-3 px-8 text-center text-3xl leading-none font-bold uppercase md:grid-cols-6 lg:grid-cols-8",
        )}
      >
        {partnersWithActionsLength.map((partner) => (
          <Link
            key={partner.id}
            className="relative grid place-content-center p-8"
            params={{
              slug: partner.slug,
            }}
            style={{
              backgroundColor: partner.colors[0],
              color: partner.colors[1],
            }}
            to="/app/partner/$slug"
          >
            <div className="relative transition-transform duration-150 ease-(--ease-out)">
              <UPartnerMonogram text={partner.short} />

              {partner.lateActionsLength > 0 && (
                <div className="absolute -top-2 -right-6 flex">
                  <Badge>{partner.lateActionsLength}</Badge>
                </div>
              )}
            </div>
          </Link>
        ))}
      </div>
    </HomeViewWrapper>
  );
}
