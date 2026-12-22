import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Person } from "~/types";
import { createSupabaseBrowserClient } from "~/lib/supabase.client";
import { updateMyPreferences } from "~/models/people";
import { getQuerySessionGeneration } from "~/lib/query-client";
import {
  createPreferencePersistence,
  preferenceRecord,
  type PreferencePatch,
} from "~/lib/preference-persistence";

export function usePreferencePersistence(person: Person | null) {
  const queryClient = useQueryClient();
  const controller = useRef<ReturnType<
    typeof createPreferencePersistence
  > | null>(null);
  const initialPerson = useRef(person);
  initialPerson.current = person;
  const [hasError, setHasError] = useState(false);
  useEffect(() => {
    // Only an identity change may rebuild the controller; other fields of
    // `person` are read through the ref so queued writes are not discarded.
    const userId = person?.user_id;
    const owner = initialPerson.current;
    if (!userId || !owner) return;
    const generation = getQuerySessionGeneration(queryClient);
    setHasError(false);
    const persistence = createPreferencePersistence({
      initial: preferenceRecord(owner.preferences),
      isCurrent: () =>
        initialPerson.current?.user_id === userId &&
        getQuerySessionGeneration(queryClient) === generation,
      save: async (patch) => {
        return preferenceRecord(
          await updateMyPreferences(createSupabaseBrowserClient(), patch),
        );
      },
      onChange: (preferences, changedKeys) => {
        // A delayed response must not replace fields saved by another owner.
        const current = initialPerson.current;
        if (!current) return;
        const merged = preferenceRecord(current.preferences);
        for (const key of changedKeys) merged[key] = preferences[key];
        current.preferences = merged;
      },
      onSaved: () => {
        setHasError(false);
      },
      onError: () => {
        setHasError(true);
        toast.error("Não foi possível salvar suas preferências.", {
          action: {
            label: "Tentar novamente",
            onClick: () => persistence.retry(),
          },
        });
      },
    });
    controller.current = persistence;
    return () => {
      persistence.dispose();
      controller.current = null;
    };
  }, [person?.user_id, queryClient]);
  const queuePreference = useCallback(
    (patch: PreferencePatch) => controller.current?.queue(patch),
    [],
  );
  return {
    queuePreference,
    retry: () => controller.current?.retry(),
    hasError,
  };
}
