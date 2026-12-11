import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { VercelRequest } from "@vercel/node";
import type { Database } from "../../types/database.js";
import { extractBearerToken } from "../auth.js";

const MIN_SECRET_LENGTH = 32;
const AUTH_CODE_TTL_SECONDS = 5 * 60;
const ACCESS_TOKEN_TTL_SECONDS = 24 * 60 * 60;
const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

export interface AuthenticatedAdmin {
  userId: string;
  name: string;
  authMethod: "oauth" | "bearer";
}

interface SignedPayload {
  typ: "code" | "access" | "refresh";
  sub: string;
  exp: number;
  client_id?: string;
  redirect_uri?: string;
  code_challenge?: string;
}

export function getMcpSecret(): string | null {
  const secret = process.env.UZZINA_MCP_SECRET?.trim();
  if (!secret || secret.length < MIN_SECRET_LENGTH) return null;
  return secret;
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input: string): Buffer | null {
  try {
    const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
    const pad =
      normalized.length % 4 === 0
        ? ""
        : "=".repeat(4 - (normalized.length % 4));
    return Buffer.from(normalized + pad, "base64");
  } catch {
    return null;
  }
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function signPayload(payload: SignedPayload, secret: string): string {
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = base64UrlEncode(
    createHmac("sha256", secret).update(encoded).digest(),
  );
  return `uzm_${encoded}.${sig}`;
}

function verifySignedToken(
  token: string,
  expectedType: SignedPayload["typ"],
  secret: string,
): SignedPayload | null {
  if (!token.startsWith("uzm_")) return null;
  const body = token.slice(4);
  const dot = body.indexOf(".");
  if (dot <= 0) return null;
  const encoded = body.slice(0, dot);
  const sig = body.slice(dot + 1);
  const expectedSig = base64UrlEncode(
    createHmac("sha256", secret).update(encoded).digest(),
  );
  if (!safeEqualString(sig, expectedSig)) return null;

  const decodedBuf = base64UrlDecode(encoded);
  if (!decodedBuf) return null;
  try {
    const parsed = JSON.parse(decodedBuf.toString("utf8")) as SignedPayload;
    if (
      parsed.typ !== expectedType ||
      typeof parsed.sub !== "string" ||
      !parsed.sub ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (Math.floor(Date.now() / 1000) >= parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isAllowedRedirectUri(uri: string): boolean {
  try {
    const parsed = new URL(uri);
    if (parsed.protocol === "https:") return true;
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function verifyPkceS256(verifier: string, challenge: string): boolean {
  const digest = base64UrlEncode(
    createHash("sha256").update(verifier, "utf8").digest(),
  );
  return safeEqualString(digest, challenge);
}

export function mintAuthorizationCode(params: {
  userId: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  secret: string;
}): string {
  return signPayload(
    {
      typ: "code",
      sub: params.userId,
      client_id: params.clientId,
      redirect_uri: params.redirectUri,
      code_challenge: params.codeChallenge,
      exp: Math.floor(Date.now() / 1000) + AUTH_CODE_TTL_SECONDS,
    },
    params.secret,
  );
}

export function exchangeAuthorizationCode(params: {
  code: string;
  clientId: string;
  redirectUri: string;
  codeVerifier: string;
  secret: string;
}): { accessToken: string; refreshToken: string; expiresIn: number } | null {
  const payload = verifySignedToken(params.code, "code", params.secret);
  if (!payload) return null;
  if (payload.client_id !== params.clientId) return null;
  if (payload.redirect_uri !== params.redirectUri) return null;
  if (!payload.code_challenge) return null;
  if (!verifyPkceS256(params.codeVerifier, payload.code_challenge)) return null;

  const now = Math.floor(Date.now() / 1000);
  return {
    accessToken: signPayload(
      {
        typ: "access",
        sub: payload.sub,
        client_id: params.clientId,
        exp: now + ACCESS_TOKEN_TTL_SECONDS,
      },
      params.secret,
    ),
    refreshToken: signPayload(
      {
        typ: "refresh",
        sub: payload.sub,
        client_id: params.clientId,
        exp: now + REFRESH_TOKEN_TTL_SECONDS,
      },
      params.secret,
    ),
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
  };
}

export function exchangeRefreshToken(params: {
  refreshToken: string;
  clientId?: string;
  secret: string;
}): { accessToken: string; refreshToken: string; expiresIn: number } | null {
  const payload = verifySignedToken(
    params.refreshToken,
    "refresh",
    params.secret,
  );
  if (!payload) return null;
  if (
    params.clientId &&
    payload.client_id &&
    payload.client_id !== params.clientId
  ) {
    return null;
  }

  const now = Math.floor(Date.now() / 1000);
  return {
    accessToken: signPayload(
      {
        typ: "access",
        sub: payload.sub,
        client_id: payload.client_id,
        exp: now + ACCESS_TOKEN_TTL_SECONDS,
      },
      params.secret,
    ),
    refreshToken: signPayload(
      {
        typ: "refresh",
        sub: payload.sub,
        client_id: payload.client_id,
        exp: now + REFRESH_TOKEN_TTL_SECONDS,
      },
      params.secret,
    ),
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
  };
}

export function generateClientId(): string {
  return `uzzina_mcp_${randomBytes(12).toString("hex")}`;
}

export async function verifyActiveAdminUser(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<{ userId: string; name: string } | null> {
  const { data, error } = await supabase
    .from("people")
    .select("user_id, name, surname, admin, visible")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data || !data.admin || !data.visible) {
    return null;
  }
  const fullName = [data.name, data.surname].filter(Boolean).join(" ").trim();
  return { userId: data.user_id, name: fullName || data.name };
}

export async function authenticateMcpRequest(
  req: VercelRequest,
  supabase: SupabaseClient<Database>,
): Promise<AuthenticatedAdmin | null> {
  const secret = getMcpSecret();
  if (!secret) return null;

  const token = extractBearerToken(req);
  if (!token) return null;

  // 1. OAuth 2.1 signed access token
  if (token.startsWith("uzm_")) {
    const payload = verifySignedToken(token, "access", secret);
    if (!payload) return null;
    const admin = await verifyActiveAdminUser(supabase, payload.sub);
    if (!admin) return null;
    return { ...admin, authMethod: "oauth" };
  }

  // 2. Direct static admin Bearer secret (Cursor / Claude Code / ChatGPT Developer Mode)
  if (safeEqualString(token, secret)) {
    const configuredAdminId = process.env.UZZINA_MCP_ADMIN_USER_ID?.trim();
    if (!configuredAdminId) return null;
    const admin = await verifyActiveAdminUser(supabase, configuredAdminId);
    if (!admin) return null;
    return { ...admin, authMethod: "bearer" };
  }

  return null;
}

export function getPublicOrigin(req: VercelRequest): string {
  const protoHeader = req.headers["x-forwarded-proto"];
  const proto =
    (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader) || "https";
  const hostHeader = req.headers["x-forwarded-host"] || req.headers.host;
  const host =
    (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader) ||
    "uzzina.vercel.app";
  return `${proto}://${host}`;
}
