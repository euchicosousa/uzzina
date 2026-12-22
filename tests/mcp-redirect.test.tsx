import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import handler from "../api/mcp";
import {
  isAllowedRedirectUri,
  matchesRegisteredRedirectUri,
  mintAuthorizationCode,
} from "../server/mcp/auth";
import { createMcpSupabaseFake } from "./fixtures/mcp-supabase-fake";

const CLAUDE = "https://claude.ai/api/mcp/auth_callback";
const UNKNOWN = "https://evil.example/callback";
const SECRET = "test-secret-with-at-least-32-characters";
const VERIFIER = "test-verifier";
const CHALLENGE = createHash("sha256").update(VERIFIER).digest("base64url");

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;

beforeEach(() => {
  process.env.UZZINA_MCP_SECRET = SECRET;
  process.env.SUPABASE_URL = "https://supabase.test";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service-key";
  // Only the Supabase HTTP boundary is controlled.
  globalThis.fetch = Object.assign(createMcpSupabaseFake().fetch, {
    preconnect: originalFetch.preconnect,
  });
});
afterEach(() => {
  cleanup();
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
});

async function post(oauth: string, body: Record<string, unknown>) {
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
      method: "POST",
      headers: { authorization: "Bearer admin" },
      query: { oauth },
      body,
    } as unknown as VercelRequest,
    res as unknown as VercelResponse,
  );
  return result;
}
async function registerClaude(): Promise<string> {
  const { body } = await post("register", { redirect_uris: [CLAUDE] });
  return String(body.client_id);
}
const approve = (redirectUri: string, clientId = "client") =>
  post("approve", {
    client_id: clientId,
    redirect_uri: redirectUri,
    code_challenge: CHALLENGE,
    code_challenge_method: "S256",
  });

describe("redirect allowlist", () => {
  test.each([
    CLAUDE,
    "https://claude.com/api/mcp/auth_callback",
    "https://chatgpt.com/connector/oauth/AbC_123-x",
    "https://chatgpt.com/connector_platform_oauth_redirect",
    "http://localhost:3118/callback",
    "http://127.0.0.1:50000/oauth/callback",
    "http://localhost",
  ])("accepts %s", (uri) => expect(isAllowedRedirectUri(uri)).toBe(true));

  test.each([
    "",
    UNKNOWN,
    "https://claude.ai.evil.example/api/mcp/auth_callback",
    "https://evil-claude.ai/api/mcp/auth_callback",
    "https://www.claude.ai/api/mcp/auth_callback",
    "https://claude.ai./api/mcp/auth_callback",
    "https://claude.ai@evil.example/api/mcp/auth_callback",
    "https://user:pass@claude.ai/api/mcp/auth_callback",
    "https://claude.ai:8443/api/mcp/auth_callback",
    `${CLAUDE}#fragment`,
    `${CLAUDE}#`,
    `${CLAUDE}?next=${UNKNOWN}`,
    `${CLAUDE}/`,
    ` ${CLAUDE}`,
    "https:\\\\claude.ai\\api\\mcp\\auth_callback",
    "https://claude.ai/",
    "https://chatgpt.com/share/1",
    "https://chatgpt.com/connector/oauth/",
    "https://chatgpt.com/connector/oauth/../../share",
    "https://chatgpt.com/connector/oauth/a/b",
    "http://claude.ai/api/mcp/auth_callback",
    "https://localhost/callback",
    "http://localhost.evil.example/callback",
    "http://localhost@evil.example/callback",
    "http://user@localhost/callback",
    "http://localhost:3118/callback#x",
    "javascript:alert(1)",
    "cursor://callback",
  ])("refuses %s", (uri) => expect(isAllowedRedirectUri(uri)).toBe(false));
});

describe("OAuth endpoints", () => {
  test("register refuses unknown destinations", async () => {
    const refused = await post("register", { redirect_uris: [UNKNOWN] });
    expect(refused.status).toBe(400);
    const accepted = await post("register", {
      redirect_uris: [CLAUDE, UNKNOWN],
    });
    expect(accepted.status).toBe(201);
    expect(accepted.body.redirect_uris).toEqual([CLAUDE]);
  });

  test("approve issues no code for an unknown destination, even to an admin", async () => {
    const refused = await approve(UNKNOWN);
    expect(refused.status).toBe(400);
    expect(refused.body.code).toBeUndefined();
    expect(refused.body.error).toContain("Destino não reconhecido");
  });

  test("an approved Claude connection exchanges and refreshes tokens", async () => {
    const clientId = await registerClaude();
    const approved = await approve(CLAUDE, clientId);
    expect(approved.status).toBe(200);
    const issued = await post("token", {
      grant_type: "authorization_code",
      code: approved.body.code,
      client_id: clientId,
      redirect_uri: CLAUDE,
      code_verifier: VERIFIER,
    });
    expect(issued.status).toBe(200);
    const refreshed = await post("token", {
      grant_type: "refresh_token",
      refresh_token: issued.body.refresh_token,
    });
    expect(refreshed.status).toBe(200);
  });

  test("exchange refuses a correctly signed code bound to an unknown destination", async () => {
    const clientId = await registerClaude();
    const exchange = (redirectUri: string) =>
      post("token", {
        grant_type: "authorization_code",
        code: mintAuthorizationCode({
          userId: "admin",
          clientId,
          redirectUri,
          codeChallenge: CHALLENGE,
          secret: SECRET,
        }),
        client_id: clientId,
        redirect_uri: redirectUri,
        code_verifier: VERIFIER,
      });
    expect((await exchange(UNKNOWN)).status).toBe(400);
    expect((await exchange(CLAUDE)).status).toBe(200);
  });
});

describe("registered destination", () => {
  test.each([
    [CLAUDE, CLAUDE, true],
    [CLAUDE, "https://claude.com/api/mcp/auth_callback", false],
    ["http://localhost:3118/callback", "http://localhost:50001/callback", true],
    ["http://localhost/callback", "http://localhost:50001/callback", true],
    ["http://localhost:3118/callback", "http://localhost:3118/other", false],
    ["http://localhost:3118/callback", "http://127.0.0.1:3118/callback", false],
    ["http://localhost:1/callback", "http://localhost:1/callback?x=1", false],
  ])("registered %s, asked %s: %s", (registered, uri, expected) =>
    expect(matchesRegisteredRedirectUri([registered], uri)).toBe(expected),
  );
});

describe("consent screen", () => {
  mock.module("~/lib/supabase.client", () => ({
    createSupabaseBrowserClient: () => ({
      auth: {
        getSession: async () => ({
          data: {
            session: { access_token: "session", user: { email: "a@b.test" } },
          },
        }),
      },
    }),
  }));

  async function open(redirectUri: string) {
    const query = new URLSearchParams({
      client_id: "client",
      redirect_uri: redirectUri,
      code_challenge: CHALLENGE,
    });
    window.history.replaceState(null, "", `/mcp-authorize?${query}`);
    const { Route } = await import("~/routes/mcp-authorize");
    const Page = Route.options.component;
    if (!Page) throw new Error("Missing page component");
    render(<Page />);
    // Lets the session lookup settle before asserting what is absent.
    await screen.findByText(/acesso será enviado|Destino não reconhecido/);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  test("names a known destination and offers approval", async () => {
    await open(CLAUDE);
    expect(screen.getByText("Claude (claude.ai)")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Autorizar acesso" }),
    ).toBeTruthy();
  });

  test("blocks an unknown destination without approve or cancel", async () => {
    await open(UNKNOWN);
    expect(screen.getByText("evil.example")).toBeTruthy();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
