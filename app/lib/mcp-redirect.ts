/**
 * Destinations that may receive an MCP authorization code, shared by the server
 * (which enforces it) and the consent screen (which displays it).
 *
 * Hosts are compared exactly and paths follow the callbacks published by each vendor:
 * - https://claude.com/docs/connectors/building/authentication#callback-urls
 * - https://developers.openai.com/apps-sdk/build/auth
 */
const CLAUDE_CALLBACK_PATH = /^\/api\/mcp\/auth_callback$/;
const HTTPS_DESTINATIONS = new Map([
  ["claude.ai", { name: "Claude", path: CLAUDE_CALLBACK_PATH }],
  // Announced by Anthropic as a possible future host for the same callback.
  ["claude.com", { name: "Claude", path: CLAUDE_CALLBACK_PATH }],
  [
    "chatgpt.com",
    {
      name: "ChatGPT",
      path: /^\/(?:connector_platform_oauth_redirect|connector\/oauth\/[\w.~-]+)$/,
    },
  ],
]);
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1"]);

function parseUrl(uri: string): URL | null {
  try {
    return new URL(uri);
  } catch {
    return null;
  }
}

/** Plain-language name of an allowed destination, or null when it must be refused. */
export function describeMcpDestination(uri: string): string | null {
  const url = parseUrl(uri);
  // Whitespace and backslashes are silently rewritten by URL parsers.
  if (!url || /[\s\\#]/.test(uri) || url.username || url.password) return null;

  // Native tools listen on a port picked per session (RFC 8252, section 7.3).
  if (url.protocol === "http:" && LOOPBACK_HOSTS.has(url.hostname)) {
    return "um programa neste computador";
  }

  const known = HTTPS_DESTINATIONS.get(url.hostname);
  // Comparing with the normalized URL also refuses ports, queries and dot segments.
  if (!known || uri !== `https://${url.hostname}${url.pathname}`) return null;
  return known.path.test(url.pathname)
    ? `${known.name} (${url.hostname})`
    : null;
}

/** Host of a refused destination, only to tell the person where the link pointed. */
export function getMcpDestinationHost(uri: string): string | null {
  return parseUrl(uri)?.host || null;
}
