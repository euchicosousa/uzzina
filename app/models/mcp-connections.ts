import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "types/database";

const connectionsSchema = z.object({
  connections: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string().nullable(),
      destination: z.string().nullable(),
      createdAt: z.string().datetime({ offset: true }),
      lastUsedAt: z.string().datetime({ offset: true }).nullable(),
    }),
  ),
});
export type McpConnection = z.infer<
  typeof connectionsSchema
>["connections"][number];

const errorSchema = z.object({ error: z.string() });

async function requestConnections(
  supabase: SupabaseClient<Database>,
  init: { method: "GET" } | { method: "DELETE"; body: string },
): Promise<unknown> {
  const { data } = await supabase.auth.getSession();
  const response = await fetch("/api/mcp?oauth=connections", {
    ...init,
    headers: {
      Authorization: `Bearer ${data.session?.access_token ?? ""}`,
      "Content-Type": "application/json",
    },
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const failure = errorSchema.safeParse(payload);
    throw new Error(
      failure.success
        ? failure.data.error
        : "Não foi possível acessar as conexões.",
    );
  }
  return payload;
}

/** Active Claude and ChatGPT connections of the signed-in admin. */
export async function getMcpConnections(
  supabase: SupabaseClient<Database>,
): Promise<McpConnection[]> {
  const result = connectionsSchema.safeParse(
    await requestConnections(supabase, { method: "GET" }),
  );
  if (!result.success) throw new Error("Não foi possível ler as conexões.");
  return result.data.connections;
}

export async function revokeMcpConnection(
  supabase: SupabaseClient<Database>,
  id: string,
): Promise<void> {
  await requestConnections(supabase, {
    method: "DELETE",
    body: JSON.stringify({ id }),
  });
}
