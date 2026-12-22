import { createHash } from "node:crypto";
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import type { VercelRequest } from "@vercel/node";
import type { Database } from "../../types/database.js";
import { describeMcpDestination } from "../../app/lib/mcp-redirect.js";
import { extractBearerToken } from "../auth.js";
import {
  type AuthenticatedAdmin,
  type SignedPayload,
  authenticateStaticBearer,
  generateClientId,
  getMcpSecret,
  isAllowedRedirectUri,
  matchesRegisteredRedirectUri,
  mintAuthorizationCode,
  signPayload,
  verifyActiveAdminUser,
  verifyPkceS256,
  verifySignedToken,
} from "./auth.js";

const ACCESS_TOKEN_TTL_SECONDS = 24 * 60 * 60;
const CONNECTION_TTL_SECONDS = 30 * 24 * 60 * 60;
/** A client may repeat a renewal whose answer it lost, or send two at once. */
const REFRESH_RETRY_GRACE_MS = 60 * 1000;
const LAST_USED_INTERVAL_MS = 5 * 60 * 1000;

const MAX_REDIRECT_URIS = 10;
const MAX_REDIRECT_URI_LENGTH = 512;
const MAX_CLIENT_NAME_LENGTH = 80;
const MAX_PENDING_CLIENTS_PER_HOUR = 100;
const PENDING_CLIENT_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Tokens issued before connections were stored stop working on this date, no matter
 * who issued them. The legacy branches below can be deleted after it.
 */
export const LEGACY_TOKENS_END = Date.parse("2027-01-31T00:00:00Z");

const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";

type Supabase = SupabaseClient<Database>;
type Connection = Database["public"]["Tables"]["mcp_connections"]["Row"];

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

/** The connection tables cannot be reached or do not exist yet. */
export class McpStorageError extends Error {
  constructor(cause: PostgrestError) {
    super("MCP connection storage is unavailable.");
    this.name = "McpStorageError";
    console.error("MCP connection storage error", cause.code || "network");
  }
}

function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

/** Whole seconds, so the value read back from the database signs the same token. */
function isoSeconds(epochSeconds: number): string {
  return new Date(epochSeconds * 1000).toISOString();
}

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function isLive(connection: Connection): boolean {
  return (
    connection.revoked_at === null &&
    Date.parse(connection.expires_at) > Date.now()
  );
}

/**
 * The refresh token is a pure function of the stored row: a retry inside the grace
 * period receives the same token again without it ever being stored.
 */
function issueTokens(connection: Connection, secret: string): IssuedTokens {
  const connectionExp = Math.floor(Date.parse(connection.expires_at) / 1000);
  const now = nowSeconds();
  const accessExp = Math.min(now + ACCESS_TOKEN_TTL_SECONDS, connectionExp);
  const base = { sub: connection.user_id, connection_id: connection.id };
  return {
    accessToken: signPayload(
      { ...base, typ: "conn_access", exp: accessExp },
      secret,
    ),
    refreshToken: signPayload(
      {
        ...base,
        typ: "conn_refresh",
        generation: connection.refresh_generation,
        exp: connectionExp,
      },
      secret,
    ),
    expiresIn: accessExp - now,
  };
}

export async function registerClient(
  supabase: Supabase,
  input: { clientName: unknown; redirectUris: unknown },
): Promise<
  | { clientId: string; clientName: string; redirectUris: string[] }
  | "invalid_redirect_uri"
  | "too_many"
> {
  if (
    !Array.isArray(input.redirectUris) ||
    input.redirectUris.length > MAX_REDIRECT_URIS
  ) {
    return "invalid_redirect_uri";
  }
  const redirectUris = input.redirectUris.filter(
    (uri): uri is string =>
      typeof uri === "string" &&
      uri.length <= MAX_REDIRECT_URI_LENGTH &&
      isAllowedRedirectUri(uri),
  );
  if (redirectUris.length === 0) return "invalid_redirect_uri";
  const rawName = typeof input.clientName === "string" ? input.clientName : "";
  const clientName =
    Array.from(
      rawName
        .slice(0, 500)
        .replace(/[\p{C}\s]+/gu, " ")
        .trim(),
    )
      .slice(0, MAX_CLIENT_NAME_LENGTH)
      .join("") || "MCP Client";

  // The endpoint is public: drop what nobody approved and cap new entries.
  const expired = await supabase
    .from("mcp_clients")
    .delete()
    .is("approved_at", null)
    .lt(
      "created_at",
      new Date(Date.now() - PENDING_CLIENT_TTL_MS).toISOString(),
    );
  if (expired.error) throw new McpStorageError(expired.error);
  const pending = await supabase
    .from("mcp_clients")
    .select("client_id")
    .is("approved_at", null)
    .gt("created_at", new Date(Date.now() - 60 * 60 * 1000).toISOString())
    .limit(MAX_PENDING_CLIENTS_PER_HOUR);
  if (pending.error) throw new McpStorageError(pending.error);
  if (pending.data.length >= MAX_PENDING_CLIENTS_PER_HOUR) return "too_many";

  const clientId = generateClientId();
  const { error } = await supabase.from("mcp_clients").insert({
    client_id: clientId,
    client_name: clientName,
    redirect_uris: redirectUris,
  });
  if (error) throw new McpStorageError(error);
  return { clientId, clientName, redirectUris };
}

/** Issues a code only for a registered client returning to a registered address. */
export async function approveClient(
  supabase: Supabase,
  params: {
    userId: string;
    clientId: string;
    redirectUri: string;
    codeChallenge: string;
    secret: string;
  },
): Promise<string | null> {
  const { data: client, error } = await supabase
    .from("mcp_clients")
    .select("redirect_uris, approved_at")
    .eq("client_id", params.clientId)
    .maybeSingle();
  if (error) throw new McpStorageError(error);
  if (
    !client ||
    !matchesRegisteredRedirectUri(client.redirect_uris, params.redirectUri)
  ) {
    return null;
  }
  if (client.approved_at === null) {
    const approved = await supabase
      .from("mcp_clients")
      .update({ approved_at: new Date().toISOString() })
      .eq("client_id", params.clientId);
    if (approved.error) throw new McpStorageError(approved.error);
  }
  return mintAuthorizationCode(params);
}

async function openConnection(
  supabase: Supabase,
  input: {
    userId: string;
    clientId: string | null;
    redirectUri: string | null;
    grantHash: string;
    expiresAt: number;
  },
): Promise<Connection | "already_used" | null> {
  const { data, error } = await supabase
    .from("mcp_connections")
    .insert({
      user_id: input.userId,
      client_id: input.clientId,
      redirect_uri: input.redirectUri,
      grant_hash: input.grantHash,
      refreshed_at: new Date().toISOString(),
      expires_at: isoSeconds(input.expiresAt),
    })
    .select()
    .single();
  if (!error) return data;
  if (error.code === UNIQUE_VIOLATION) return "already_used";
  // Unknown client or removed user.
  if (error.code === FOREIGN_KEY_VIOLATION) return null;
  throw new McpStorageError(error);
}

async function revokeWhere(
  supabase: Supabase,
  column: "id" | "grant_hash",
  value: string,
): Promise<void> {
  const { error } = await supabase
    .from("mcp_connections")
    .update({ revoked_at: new Date().toISOString() })
    .eq(column, value)
    .is("revoked_at", null);
  if (error) throw new McpStorageError(error);
}

export async function exchangeAuthorizationCode(
  supabase: Supabase,
  params: {
    code: string;
    clientId: string;
    redirectUri: string;
    codeVerifier: string;
    secret: string;
  },
): Promise<IssuedTokens | null> {
  const payload = verifySignedToken(params.code, "conn_code", params.secret);
  if (!payload) return null;
  if (!payload.client_id || payload.client_id !== params.clientId) return null;
  if (payload.redirect_uri !== params.redirectUri) return null;
  if (!isAllowedRedirectUri(params.redirectUri)) return null;
  if (!payload.code_challenge) return null;
  if (!verifyPkceS256(params.codeVerifier, payload.code_challenge)) return null;

  // The unique grant hash is what makes the code single-use, even in parallel.
  const grantHash = sha256(params.code);
  const connection = await openConnection(supabase, {
    userId: payload.sub,
    clientId: params.clientId,
    redirectUri: params.redirectUri,
    grantHash,
    expiresAt: nowSeconds() + CONNECTION_TTL_SECONDS,
  });
  if (connection === "already_used") {
    // OAuth 2.1, section 4.1.3: a replayed code also ends what it had opened.
    await revokeWhere(supabase, "grant_hash", grantHash);
    return null;
  }
  return connection && issueTokens(connection, params.secret);
}

/**
 * Turns a refresh token from before this feature into a tracked connection, once per
 * original client, keeping the deadline that token already had.
 */
async function convertLegacyRefreshToken(
  supabase: Supabase,
  payload: SignedPayload,
  secret: string,
): Promise<IssuedTokens | null> {
  if (Date.now() >= LEGACY_TOKENS_END) return null;
  const grantHash = sha256(`legacy:${payload.sub}:${payload.client_id ?? ""}`);
  const opened = await openConnection(supabase, {
    userId: payload.sub,
    clientId: null,
    redirectUri: null,
    grantHash,
    expiresAt: Math.min(payload.exp, LEGACY_TOKENS_END / 1000),
  });
  if (opened !== "already_used") return opened && issueTokens(opened, secret);

  const { data: existing, error } = await supabase
    .from("mcp_connections")
    .select()
    .eq("grant_hash", grantHash)
    .maybeSingle();
  if (error) throw new McpStorageError(error);
  if (!existing || !isLive(existing)) return null;
  if (existing.refresh_generation === 1 && isWithinRetryGrace(existing)) {
    return issueTokens(existing, secret);
  }
  await revokeWhere(supabase, "id", existing.id);
  return null;
}

function isWithinRetryGrace(connection: Connection): boolean {
  return (
    Date.now() - Date.parse(connection.refreshed_at) < REFRESH_RETRY_GRACE_MS
  );
}

async function readConnection(
  supabase: Supabase,
  payload: SignedPayload,
): Promise<Connection | null> {
  if (!payload.connection_id) return null;
  const { data, error } = await supabase
    .from("mcp_connections")
    .select()
    .eq("id", payload.connection_id)
    .eq("user_id", payload.sub)
    .maybeSingle();
  if (error) throw new McpStorageError(error);
  return data && isLive(data) ? data : null;
}

export async function exchangeRefreshToken(
  supabase: Supabase,
  params: { refreshToken: string; clientId?: string; secret: string },
): Promise<IssuedTokens | null> {
  const { refreshToken, clientId, secret } = params;
  const legacy = verifySignedToken(refreshToken, "refresh", secret);
  if (legacy) {
    if (clientId && legacy.client_id && legacy.client_id !== clientId) {
      return null;
    }
    return convertLegacyRefreshToken(supabase, legacy, secret);
  }

  const payload = verifySignedToken(refreshToken, "conn_refresh", secret);
  if (!payload?.generation) return null;
  const connection = await readConnection(supabase, payload);
  if (!connection) return null;
  if (
    clientId &&
    connection.client_id !== null &&
    connection.client_id !== clientId
  ) {
    return null;
  }

  if (connection.refresh_generation === payload.generation) {
    // Only one of several simultaneous renewals matches the current generation.
    const { data: rotated, error } = await supabase
      .from("mcp_connections")
      .update({
        refresh_generation: payload.generation + 1,
        refreshed_at: new Date().toISOString(),
        // Converted connections keep their original deadline.
        ...(connection.client_id === null
          ? {}
          : { expires_at: isoSeconds(nowSeconds() + CONNECTION_TTL_SECONDS) }),
      })
      .eq("id", connection.id)
      .eq("refresh_generation", payload.generation)
      .is("revoked_at", null)
      .select()
      .maybeSingle();
    if (error) throw new McpStorageError(error);
    if (rotated) return issueTokens(rotated, secret);
  }

  const current = await readConnection(supabase, payload);
  if (!current) return null;
  if (
    current.refresh_generation === payload.generation + 1 &&
    isWithinRetryGrace(current)
  ) {
    return issueTokens(current, secret);
  }
  // An old token came back: someone else may hold a copy, so nobody keeps access.
  await revokeWhere(supabase, "id", current.id);
  return null;
}

export async function authenticateMcpRequest(
  req: VercelRequest,
  supabase: Supabase,
): Promise<AuthenticatedAdmin | null> {
  const secret = getMcpSecret();
  const token = extractBearerToken(req);
  if (!secret || !token) return null;
  // Direct static admin Bearer secret (Cursor / Claude Code / ChatGPT Developer Mode)
  if (!token.startsWith("uzm_")) {
    return authenticateStaticBearer(token, secret, supabase);
  }

  // Issued before connections were stored; the last ones expire a day after the deploy.
  const legacy = verifySignedToken(token, "access", secret);
  if (legacy) {
    if (Date.now() >= LEGACY_TOKENS_END) return null;
    const admin = await verifyActiveAdminUser(supabase, legacy.sub);
    return admin && { ...admin, authMethod: "oauth" };
  }

  const payload = verifySignedToken(token, "conn_access", secret);
  if (!payload) return null;
  const connection = await readConnection(supabase, payload);
  if (!connection) return null;
  const admin = await verifyActiveAdminUser(supabase, payload.sub);
  if (!admin) return null;

  const lastUsed = connection.last_used_at;
  if (!lastUsed || Date.now() - Date.parse(lastUsed) > LAST_USED_INTERVAL_MS) {
    // Informative only: a failure here must not refuse the request.
    await supabase
      .from("mcp_connections")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", connection.id);
  }
  return { ...admin, authMethod: "oauth" };
}

export async function listConnections(supabase: Supabase, userId: string) {
  const { data, error } = await supabase
    .from("mcp_connections")
    .select(
      "id, redirect_uri, created_at, last_used_at, mcp_clients(client_name)",
    )
    .eq("user_id", userId)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });
  if (error) throw new McpStorageError(error);
  return data.map((row) => ({
    id: row.id,
    name: row.mcp_clients?.client_name ?? null,
    destination: row.redirect_uri && describeMcpDestination(row.redirect_uri),
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
  }));
}

/** Returns false when the connection is not an active one of this user. */
export async function revokeOwnConnection(
  supabase: Supabase,
  userId: string,
  connectionId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("mcp_connections")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", connectionId)
    .eq("user_id", userId)
    .is("revoked_at", null)
    .select("id");
  if (error) throw new McpStorageError(error);
  return data.length > 0;
}
