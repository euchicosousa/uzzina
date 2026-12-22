// Global types live here instead of tsconfig "types": Vercel compiles each
// function through a temporary tsconfig outside the repository, where "types"
// entries cannot be resolved.
/// <reference types="vite/client" />
/// <reference types="bun" />

import type { Tables } from "types/database";

declare global {
  type Person = Tables<"people">;
  type Partner = Tables<"partners">;
  type Action = Tables<"actions">;
  type Celebration = Tables<"celebrations">;
  type Lead = Tables<"leads">;
  interface LeadAnswer {
    question: string;
    answer: string;
  }
  type OutletContext = {
    BaseAction: Action | null;
    setBaseAction: (action: Action | null) => void;
    partnerFilters: string[];
    setPartnerFilters: (slugs: string[]) => void;
  };
  interface Window {
    __env: {
      SUPABASE_URL: string;
      SUPABASE_PUBLISHABLE_KEY: string;
    };
  }
}
