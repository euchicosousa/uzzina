import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createClient } from "@supabase/supabase-js";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import handler from "../api/mcp";
import { signPayload } from "../server/mcp/auth";
import {
  LEGACY_TOKENS_END,
  authenticateMcpRequest,
} from "../server/mcp/connections";
import { createServiceClient } from "../server/supabase-admin";
import { createMcpSupabaseFake } from "./fixtures/mcp-supabase-fake";

const CLAUDE = "https://claude.ai/api/mcp/auth_callback";
const SECRET = "test-secret-with-at-least-32-characters";
const VERIFIER = "test-verifier";
const CHALLENGE = createHash("sha256").update(VERIFIER).digest("base64url");
const DAY = 24 * 60 * 60;

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;
const originalNow = Date.now;
const originalError = console.error;
let fake = createMcpSupabaseFake();

beforeEach(() => {
  process.env.UZZINA_MCP_SECRET = SECRET;
  process.env.SUPABASE_URL = "https://supabase.test";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service-key";
  fake = createMcpSupabaseFake();
  globalThis.fetch = Object.assign(fake.fetch, {
    preconnect: originalFetch.preconnect,
  });
});
afterEach(() => {
  cleanup();
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
  Date.now = originalNow;
  console.error = originalError;
});

async function call(
  oauth: string,
  body: Record<string, unknown>,
  { session = "admin", method = "POST" } = {},
) {
  const result = { status: 0, body: {} as Record<string, unknown> };
  const res = {
    setHeader: () => res,
    status(code: number) {
      result.status = code;
      return res;
    },
    json(value: Record<string, unknown>) {
      result.body = value;
      return res;
    },
  };
  await handler(
    {
      method,
      headers: { authorization: `Bearer ${session}` },
      query: { oauth },
      body,
    } as unknown as VercelRequest,
    res as unknown as VercelResponse,
  );
  return result;
}

const approve = (clientId: string, session = "admin") =>
  call(
    "approve",
    {
      client_id: clientId,
      redirect_uri: CLAUDE,
      code_challenge: CHALLENGE,
      code_challenge_method: "S256",
    },
    { session },
  );
const exchange = (clientId: string, code: unknown, verifier = VERIFIER) =>
  call("token", {
    grant_type: "authorization_code",
    code,
    client_id: clientId,
    redirect_uri: CLAUDE,
    code_verifier: verifier,
  });
const refresh = (refreshToken: unknown) =>
  call("token", { grant_type: "refresh_token", refresh_token: refreshToken });

async function register(): Promise<string> {
  const { body } = await call("register", {
    client_name: "Claude",
    redirect_uris: [CLAUDE],
  });
  return String(body.client_id);
}
async function connect(session = "admin") {
  const clientId = await register();
  const { body } = await approve(clientId, session);
  const issued = await exchange(clientId, body.code);
  expect(issued.status).toBe(200);
  return {
    clientId,
    code: body.code,
    access: issued.body.access_token,
    refresh: issued.body.refresh_token,
  };
}
async function hasAccess(token: unknown): Promise<boolean> {
  const supabase = createServiceClient({
    url: "https://supabase.test",
    serviceRoleKey: "service-key",
  });
  const req = { headers: { authorization: `Bearer ${String(token)}` } };
  return Boolean(
    await authenticateMcpRequest(req as unknown as VercelRequest, supabase),
  );
}
function advance(seconds: number) {
  const target = Date.now() + seconds * 1000;
  Date.now = () => target;
}
const legacyToken = (typ: "access" | "refresh", seconds: number) =>
  signPayload(
    {
      typ,
      sub: "admin",
      client_id: "uzzina_mcp_old",
      exp: Math.floor(Date.now() / 1000) + seconds,
    },
    SECRET,
  );

describe("registration and approval", () => {
  test("a client that never registered gets no code", async () => {
    const refused = await approve("uzzina_mcp_000000000000000000000000");
    expect(refused.status).toBe(400);
    expect(refused.body.code).toBeUndefined();
    expect(refused.body.error).toContain("não está registrada");
  });

  test("an allowed destination the client did not register is refused", async () => {
    const { body } = await call("register", {
      redirect_uris: ["http://localhost:3118/callback"],
    });
    expect((await approve(String(body.client_id))).status).toBe(400);
  });

  test("a member who is not an admin cannot approve or list", async () => {
    expect((await approve(await register(), "member")).status).toBe(403);
    const listed = await call(
      "connections",
      {},
      { session: "member", method: "GET" },
    );
    expect(listed.status).toBe(403);
  });

  test("limits size and volume and drops clients never approved", async () => {
    const tooMany = await call("register", {
      redirect_uris: Array(11).fill(CLAUDE),
    });
    expect(tooMany.status).toBe(400);
    const named = await call("register", {
      client_name: `\u202e${"x".repeat(5000)}`,
      redirect_uris: [CLAUDE],
    });
    expect(String(named.body.client_name)).toHaveLength(80);

    const { clientId } = await connect();
    for (let i = 0; i < 99; i++) await register();
    const limited = await call("register", { redirect_uris: [CLAUDE] });
    expect(limited.status).toBe(429);

    advance(DAY + 60);
    await register();
    expect(fake.state.clients).toHaveLength(2);
    expect(fake.state.clients[0]?.client_id).toBe(clientId);
  });
});

describe("authorization code", () => {
  test("works once, and a replay ends the connection it had opened", async () => {
    const connection = await connect();
    expect(await hasAccess(connection.access)).toBe(true);
    const replay = await exchange(connection.clientId, connection.code);
    expect(replay.body.error).toBe("invalid_grant");
    expect(await hasAccess(connection.access)).toBe(false);
  });

  test("of two parallel exchanges, only one receives tokens", async () => {
    const clientId = await register();
    const { body } = await approve(clientId);
    const results = await Promise.all([
      exchange(clientId, body.code),
      exchange(clientId, body.code),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
    expect(fake.state.connections).toHaveLength(1);
  });

  test("a stolen code without the verifier neither works nor disturbs", async () => {
    const connection = await connect();
    const stolen = await exchange(connection.clientId, connection.code, "x");
    expect(stolen.status).toBe(400);
    expect(await hasAccess(connection.access)).toBe(true);
  });

  test("no code or token is stored", async () => {
    const connection = await connect();
    const stored = JSON.stringify(fake.state);
    for (const secret of [
      connection.code,
      connection.access,
      connection.refresh,
    ]) {
      expect(stored).not.toContain(String(secret));
    }
  });
});

describe("renewal", () => {
  test("rotates, repeats the same answer on a retry, then treats reuse as theft", async () => {
    const connection = await connect();
    const [first, second] = await Promise.all([
      refresh(connection.refresh),
      refresh(connection.refresh),
    ]);
    expect(first.status).toBe(200);
    expect(first.body.refresh_token).not.toBe(connection.refresh);
    expect(second.body.refresh_token).toBe(first.body.refresh_token);

    advance(61);
    expect((await refresh(connection.refresh)).body.error).toBe(
      "invalid_grant",
    );
    expect(await hasAccess(first.body.access_token)).toBe(false);
    expect((await refresh(first.body.refresh_token)).status).toBe(400);
  });

  test("a token two generations old is reuse even inside the grace period", async () => {
    const connection = await connect();
    const next = await refresh(connection.refresh);
    const latest = await refresh(next.body.refresh_token);
    expect(latest.status).toBe(200);
    expect((await refresh(connection.refresh)).status).toBe(400);
    expect(await hasAccess(latest.body.access_token)).toBe(false);
  });

  test("an unused connection expires after 30 days", async () => {
    const connection = await connect();
    advance(30 * DAY + 1);
    expect((await refresh(connection.refresh)).status).toBe(400);
  });
});

describe("revocation", () => {
  const list = async (session: string) => {
    const { body } = await call("connections", {}, { session, method: "GET" });
    return body.connections as Array<Record<string, unknown>>;
  };
  const revoke = (id: unknown, session: string) =>
    call("connections", { id }, { session, method: "DELETE" });

  test("ends one connection at once and leaves the others", async () => {
    const [gone, kept] = [await connect(), await connect()];
    expect(await hasAccess(gone.access)).toBe(true);
    const target = (await list("admin")).find((c) => c.lastUsedAt !== null);
    expect(target).toMatchObject({
      name: "Claude",
      destination: "Claude (claude.ai)",
    });
    expect((await revoke(target?.id, "admin")).status).toBe(200);
    expect(await hasAccess(gone.access)).toBe(false);
    expect((await refresh(gone.refresh)).status).toBe(400);
    expect(await hasAccess(kept.access)).toBe(true);
    expect(await list("admin")).toHaveLength(1);
  });

  test("another admin neither sees nor revokes it", async () => {
    const connection = await connect();
    const [own] = await list("admin");
    expect(await list("other-admin")).toEqual([]);
    expect((await revoke(own?.id, "other-admin")).status).toBe(404);
    expect((await revoke("not-an-id", "admin")).status).toBe(404);
    expect(await hasAccess(connection.access)).toBe(true);
  });

  test("losing admin status still ends access", async () => {
    const connection = await connect();
    Object.assign(fake.state.people[0] ?? {}, { admin: false });
    expect(await hasAccess(connection.access)).toBe(false);
  });
});

describe("tokens issued before connections were stored", () => {
  test("access lasts until it expires; renewal becomes a revocable connection", async () => {
    expect(await hasAccess(legacyToken("access", DAY))).toBe(true);
    const legacy = legacyToken("refresh", 10 * DAY);
    const converted = await refresh(legacy);
    expect(converted.status).toBe(200);
    expect(await hasAccess(converted.body.access_token)).toBe(true);
    const retried = await refresh(legacy);
    expect(retried.body.refresh_token).toBe(converted.body.refresh_token);
    expect(fake.state.connections).toHaveLength(1);

    // Another old token of the same client cannot open a second connection.
    advance(61);
    expect((await refresh(legacyToken("refresh", 9 * DAY))).status).toBe(400);
    expect(await hasAccess(converted.body.access_token)).toBe(false);
    expect((await refresh(legacy)).status).toBe(400);
  });

  test("renewing never extends the original deadline", async () => {
    const converted = await refresh(legacyToken("refresh", 10 * DAY));
    const deadline = fake.state.connections[0]?.expires_at;
    advance(9.5 * DAY);
    const renewed = await refresh(converted.body.refresh_token);
    expect(renewed.status).toBe(200);
    expect(fake.state.connections[0]?.expires_at).toBe(deadline);
    advance(DAY);
    expect(await hasAccess(renewed.body.access_token)).toBe(false);
    expect((await refresh(renewed.body.refresh_token)).status).toBe(400);
  });

  test("none works after the final date", async () => {
    Date.now = () => LEGACY_TOKENS_END + 1000;
    expect((await refresh(legacyToken("refresh", DAY))).status).toBe(400);
    expect(await hasAccess(legacyToken("access", DAY))).toBe(false);
  });
});

test("before the migration, new grants fail closed and old access keeps working", async () => {
  console.error = () => {};
  fake.state.missingTables = true;
  const registered = await call("register", { redirect_uris: [CLAUDE] });
  expect(registered.status).toBe(503);
  const approved = await approve("uzzina_mcp_000000000000000000000000");
  expect(approved.status).toBe(503);
  expect(approved.body.error).toContain("indisponíveis");
  const legacy = legacyToken("refresh", 10 * DAY);
  const postponed = await refresh(legacy);
  expect(postponed.status).toBe(503);
  expect(postponed.body.error).toBe("temporarily_unavailable");
  expect((await call("connections", {}, { method: "GET" })).status).toBe(503);
  expect(await hasAccess(legacyToken("access", DAY))).toBe(true);
  fake.state.missingTables = false;
  expect((await refresh(legacy)).status).toBe(200);
});

test("the account screen lists connections and disconnects after confirmation", async () => {
  await connect();
  const success = mock(() => {});
  mock.module("sonner", () => ({ toast: { success, error: () => {} } }));
  // Same handler the browser reaches, over the same controlled database.
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      if (!String(input).startsWith("/api/mcp")) return fake.fetch(input, init);
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      const result = await call("connections", body, { method: init?.method });
      return Response.json(result.body, { status: result.status });
    },
    { preconnect: originalFetch.preconnect },
  );
  const { McpConnections } =
    await import("~/components/features/McpConnections");
  const supabase = createClient("https://supabase.test", "anon", {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <McpConnections supabase={supabase} userId="admin" />
    </QueryClientProvider>,
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "Desconectar Claude" }),
  );
  expect(screen.getByText("Destino: Claude (claude.ai)")).toBeTruthy();
  expect(await screen.findByText("Desconectar Claude?")).toBeTruthy();
  expect(fake.state.connections[0]?.revoked_at).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Desconectar" }));
  await waitFor(() =>
    expect(screen.getByText("Nenhum programa conectado.")).toBeTruthy(),
  );
  expect(fake.state.connections[0]?.revoked_at).not.toBeNull();
  expect(success).toHaveBeenCalledTimes(1);
});
