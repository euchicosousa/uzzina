import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { extractBearerToken } from "../server/auth.js";
import {
  authenticateMcpRequest,
  exchangeAuthorizationCode,
  exchangeRefreshToken,
  generateClientId,
  getMcpSecret,
  getPublicOrigin,
  isAllowedRedirectUri,
  mintAuthorizationCode,
  verifyActiveAdminUser,
} from "../server/mcp/auth.js";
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
    const rawUris = Array.isArray(body.redirect_uris) ? body.redirect_uris : [];
    const redirectUris = rawUris.filter(
      (u): u is string => typeof u === "string" && isAllowedRedirectUri(u),
    );
    if (redirectUris.length === 0) {
      return res.status(400).json({
        error: "invalid_redirect_uri",
        error_description:
          "At least one valid https/localhost redirect_uri is required.",
      });
    }
    const clientName =
      typeof body.client_name === "string" ? body.client_name : "MCP Client";
    return res.status(201).json({
      client_id: generateClientId(),
      client_name: clientName,
      redirect_uris: redirectUris,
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
    const secret = getMcpSecret();
    const serviceConfig = getServiceConfig();
    if (!secret || !serviceConfig) {
      return res.status(503).json({
        error: "Servidor MCP não configurado (UZZINA_MCP_SECRET ou Supabase).",
      });
    }
    const supabaseToken = extractBearerToken(req);
    if (!supabaseToken) {
      return res.status(401).json({ error: "Sessão Supabase obrigatória." });
    }
    const supabase = createServiceClient(serviceConfig);
    const { data: authData, error: authErr } =
      await supabase.auth.getUser(supabaseToken);
    if (authErr || !authData?.user) {
      return res.status(401).json({ error: "Sessão inválida ou expirada." });
    }
    const admin = await verifyActiveAdminUser(supabase, authData.user.id);
    if (!admin) {
      return res
        .status(403)
        .json({
          error: "Apenas administradores ativos podem autorizar o MCP.",
        });
    }

    const params = parseFormOrJsonBody(req.body);
    const clientId = params.client_id?.trim();
    const redirectUri = params.redirect_uri?.trim();
    const codeChallenge = params.code_challenge?.trim();
    const method = params.code_challenge_method?.trim() || "S256";

    if (
      !clientId ||
      !redirectUri ||
      !isAllowedRedirectUri(redirectUri) ||
      !codeChallenge ||
      method !== "S256"
    ) {
      return res.status(400).json({
        error:
          "Parâmetros OAuth inválidos (client_id, redirect_uri ou PKCE S256).",
      });
    }

    const code = mintAuthorizationCode({
      userId: admin.userId,
      clientId,
      redirectUri,
      codeChallenge,
      secret,
    });
    return res.status(200).json({ code });
  }

  if (oauthAction === "token") {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res
        .status(405)
        .json({ error: `Method ${req.method} Not Allowed` });
    }
    const secret = getMcpSecret();
    if (!secret) {
      return res.status(503).json({ error: "server_error" });
    }
    const params = parseFormOrJsonBody(req.body);
    const grantType = params.grant_type;

    if (grantType === "authorization_code") {
      const issued = exchangeAuthorizationCode({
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
            "Authorization code or PKCE verifier is invalid or expired.",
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
      const issued = exchangeRefreshToken({
        refreshToken: params.refresh_token || "",
        clientId: params.client_id,
        secret,
      });
      if (!issued) {
        return res.status(400).json({
          error: "invalid_grant",
          error_description: "Refresh token is invalid or expired.",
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
