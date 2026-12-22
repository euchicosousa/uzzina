import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { extractBearerToken } from "../server/auth.js";
import {
  getMcpSecret,
  getPublicOrigin,
  isAllowedRedirectUri,
  verifyActiveAdminUser,
} from "../server/mcp/auth.js";
import {
  McpStorageError,
  approveClient,
  authenticateMcpRequest,
  exchangeAuthorizationCode,
  exchangeRefreshToken,
  listConnections,
  registerClient,
  revokeOwnConnection,
} from "../server/mcp/connections.js";
import { createUzzinaMcpServer } from "../server/mcp/server.js";
import {
  createServiceClient,
  getServiceConfig,
} from "../server/supabase-admin.js";

function parseFormOrJsonBody(body: unknown): Record<string, string> {
  if (!body) return {};
  if (typeof body === "string") {
    const params = new URLSearchParams(body);
    const out: Record<string, string> = {};
    params.forEach((value: string, key: string) => {
      out[key] = value;
    });
    return out;
  }
  if (typeof body === "object" && !Array.isArray(body)) {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(body as Record<string, unknown>)) {
      if (typeof v === "string") out[k] = v;
    }
    return out;
  }
  return {};
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Signed-in active admin for the app's own screens, or null after answering. */
async function requireSessionAdmin(req: VercelRequest, res: VercelResponse) {
  const secret = getMcpSecret();
  const serviceConfig = getServiceConfig();
  if (!secret || !serviceConfig) {
    res.status(503).json({
      error: "Servidor MCP não configurado (UZZINA_MCP_SECRET ou Supabase).",
    });
    return null;
  }
  const supabaseToken = extractBearerToken(req);
  if (!supabaseToken) {
    res.status(401).json({ error: "Sessão Supabase obrigatória." });
    return null;
  }
  const supabase = createServiceClient(serviceConfig);
  const { data: authData, error: authErr } =
    await supabase.auth.getUser(supabaseToken);
  if (authErr || !authData?.user) {
    res.status(401).json({ error: "Sessão inválida ou expirada." });
    return null;
  }
  const admin = await verifyActiveAdminUser(supabase, authData.user.id);
  if (!admin) {
    res.status(403).json({
      error: "Apenas administradores ativos podem autorizar o MCP.",
    });
    return null;
  }
  return { admin, secret, supabase };
}

async function handleOAuthRoute(
  oauthAction: string,
  req: VercelRequest,
  res: VercelResponse,
) {
  const origin = getPublicOrigin(req);

  if (oauthAction === "protected-resource") {
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      return res
        .status(405)
        .json({ error: `Method ${req.method} Not Allowed` });
    }
    return res.status(200).json({
      resource: `${origin}/api/mcp`,
      authorization_servers: [origin],
      bearer_methods_supported: ["header"],
      scopes_supported: ["uzzina:admin"],
    });
  }

  if (oauthAction === "metadata") {
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      return res
        .status(405)
        .json({ error: `Method ${req.method} Not Allowed` });
    }
    return res.status(200).json({
      issuer: origin,
      authorization_endpoint: `${origin}/mcp-authorize`,
      token_endpoint: `${origin}/api/mcp?oauth=token`,
      registration_endpoint: `${origin}/api/mcp?oauth=register`,
      response_types_supported: ["code"],
      grant_types_supported: ["authorization_code", "refresh_token"],
      code_challenge_methods_supported: ["S256"],
      token_endpoint_auth_methods_supported: ["none"],
      scopes_supported: ["uzzina:admin"],
    });
  }

  if (oauthAction === "register") {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res
        .status(405)
        .json({ error: `Method ${req.method} Not Allowed` });
    }
    const body =
      req.body && typeof req.body === "object"
        ? (req.body as Record<string, unknown>)
        : {};
    const serviceConfig = getServiceConfig();
    if (!serviceConfig) {
      return res.status(503).json({ error: "server_error" });
    }
    const client = await registerClient(createServiceClient(serviceConfig), {
      clientName: body.client_name,
      redirectUris: body.redirect_uris,
    });
    if (client === "invalid_redirect_uri") {
      return res.status(400).json({
        error: "invalid_redirect_uri",
        error_description:
          "redirect_uris must include a Claude, ChatGPT or http loopback callback (at most 10).",
      });
    }
    if (client === "too_many") {
      res.setHeader("Retry-After", "3600");
      return res.status(429).json({
        error: "temporarily_unavailable",
        error_description: "Too many registrations. Try again in one hour.",
      });
    }
    return res.status(201).json({
      client_id: client.clientId,
      client_name: client.clientName,
      redirect_uris: client.redirectUris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    });
  }

  if (oauthAction === "approve") {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res
        .status(405)
        .json({ error: `Method ${req.method} Not Allowed` });
    }
    const session = await requireSessionAdmin(req, res);
    if (!session) return;
    const { admin, secret, supabase } = session;

    const params = parseFormOrJsonBody(req.body);
    const clientId = params.client_id?.trim();
    const redirectUri = params.redirect_uri?.trim();
    const codeChallenge = params.code_challenge?.trim();
    const method = params.code_challenge_method?.trim() || "S256";

    if (!clientId || !redirectUri || !codeChallenge || method !== "S256") {
      return res.status(400).json({
        error:
          "Parâmetros OAuth inválidos (client_id, redirect_uri ou PKCE S256).",
      });
    }

    if (!isAllowedRedirectUri(redirectUri)) {
      return res.status(400).json({
        error:
          "Destino não reconhecido. Só é possível autorizar o Claude, o ChatGPT ou um programa neste computador.",
      });
    }

    const code = await approveClient(supabase, {
      userId: admin.userId,
      clientId,
      redirectUri,
      codeChallenge,
      secret,
    });
    if (!code) {
      return res.status(400).json({
        error:
          "Esta conexão não está registrada na UZZINA. No Claude ou no ChatGPT, remova o conector da UZZINA, adicione de novo e autorize outra vez.",
      });
    }
    return res.status(200).json({ code });
  }

  if (oauthAction === "connections") {
    if (req.method !== "GET" && req.method !== "DELETE") {
      res.setHeader("Allow", "GET, DELETE");
      return res
        .status(405)
        .json({ error: `Method ${req.method} Not Allowed` });
    }
    const session = await requireSessionAdmin(req, res);
    if (!session) return;
    const { admin, supabase } = session;
    if (req.method === "GET") {
      return res
        .status(200)
        .json({ connections: await listConnections(supabase, admin.userId) });
    }
    const { id } = parseFormOrJsonBody(req.body);
    if (
      !id ||
      !UUID_PATTERN.test(id) ||
      !(await revokeOwnConnection(supabase, admin.userId, id))
    ) {
      return res.status(404).json({
        error: "Conexão não encontrada. Ela pode já ter sido desconectada.",
      });
    }
    return res.status(200).json({ ok: true });
  }

  if (oauthAction === "token") {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res
        .status(405)
        .json({ error: `Method ${req.method} Not Allowed` });
    }
    const secret = getMcpSecret();
    const serviceConfig = getServiceConfig();
    if (!secret || !serviceConfig) {
      return res.status(503).json({ error: "server_error" });
    }
    const supabase = createServiceClient(serviceConfig);
    const params = parseFormOrJsonBody(req.body);
    const grantType = params.grant_type;

    if (grantType === "authorization_code") {
      const issued = await exchangeAuthorizationCode(supabase, {
        code: params.code || "",
        clientId: params.client_id || "",
        redirectUri: params.redirect_uri || "",
        codeVerifier: params.code_verifier || "",
        secret,
      });
      if (!issued) {
        return res.status(400).json({
          error: "invalid_grant",
          error_description:
            "Authorization code or PKCE verifier is invalid, expired or already used.",
        });
      }
      return res.status(200).json({
        access_token: issued.accessToken,
        token_type: "Bearer",
        expires_in: issued.expiresIn,
        refresh_token: issued.refreshToken,
        scope: "uzzina:admin",
      });
    }

    if (grantType === "refresh_token") {
      const issued = await exchangeRefreshToken(supabase, {
        refreshToken: params.refresh_token || "",
        clientId: params.client_id,
        secret,
      });
      if (!issued) {
        return res.status(400).json({
          error: "invalid_grant",
          error_description: "Refresh token is invalid, expired or revoked.",
        });
      }
      return res.status(200).json({
        access_token: issued.accessToken,
        token_type: "Bearer",
        expires_in: issued.expiresIn,
        refresh_token: issued.refreshToken,
        scope: "uzzina:admin",
      });
    }

    return res.status(400).json({
      error: "unsupported_grant_type",
      error_description:
        "Supported grant_types: authorization_code, refresh_token.",
    });
  }

  return res.status(404).json({ error: "Unknown OAuth endpoint." });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  try {
    return await handleRequest(req, res);
  } catch (error) {
    if (!(error instanceof McpStorageError)) throw error;
    if (req.query?.oauth === "token" || req.query?.oauth === "register") {
      // Never invalid_grant: clients would discard a token that is still good.
      return res.status(503).json({
        error: "temporarily_unavailable",
        error_description: "Connection storage is unavailable. Try later.",
      });
    }
    return res.status(503).json({
      error:
        "As conexões do Claude e do ChatGPT estão indisponíveis no momento. Tente de novo mais tarde.",
    });
  }
}

async function handleRequest(req: VercelRequest, res: VercelResponse) {
  const rawOAuth = req.query?.oauth;
  const oauthAction = Array.isArray(rawOAuth) ? rawOAuth[0] : rawOAuth;
  if (oauthAction) {
    return handleOAuthRoute(oauthAction, req, res);
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  const origin = getPublicOrigin(req);
  const serviceConfig = getServiceConfig();
  if (!serviceConfig || !getMcpSecret()) {
    return res.status(503).json({
      error:
        "Servidor MCP não configurado (verifique UZZINA_MCP_SECRET e Supabase).",
    });
  }

  const supabase = createServiceClient(serviceConfig);
  const admin = await authenticateMcpRequest(req, supabase);
  if (!admin) {
    res.setHeader(
      "WWW-Authenticate",
      `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource"`,
    );
    return res.status(401).json({
      error: "Autenticação obrigatória para acessar o MCP da UZZINA.",
    });
  }

  const server = createUzzinaMcpServer(supabase, admin);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } finally {
    await transport.close();
    await server.close();
  }
}
