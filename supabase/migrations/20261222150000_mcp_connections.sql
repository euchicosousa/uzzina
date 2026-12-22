-- Prepared locally only. This migration is not applied to Supabase production.
-- Registered MCP clients and individually revocable connections. Apply it BEFORE
-- deploying the code that uses it: without these tables the MCP server refuses
-- new authorizations and token renewals.
-- No code or token is stored: grants are kept as SHA-256 hashes and refresh
-- tokens are identified by a generation number inside a signed token.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE public.mcp_clients (
  client_id text PRIMARY KEY
    CHECK (client_id ~ '^uzzina_mcp_[0-9a-f]{24}$'),
  client_name text NOT NULL
    CHECK (char_length(client_name) BETWEEN 1 AND 80),
  redirect_uris text[] NOT NULL
    CHECK (cardinality(redirect_uris) BETWEEN 1 AND 10),
  created_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz
);

-- Supports the hourly limit and the cleanup of clients never approved.
CREATE INDEX mcp_clients_pending_idx
  ON public.mcp_clients (created_at)
  WHERE approved_at IS NULL;

COMMENT ON TABLE public.mcp_clients IS
  'OAuth clients registered by MCP programs. approved_at is null until an admin first approves one.';

CREATE TABLE public.mcp_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id text REFERENCES public.mcp_clients(client_id),
  redirect_uri text,
  grant_hash text NOT NULL UNIQUE
    CHECK (grant_hash ~ '^[0-9a-f]{64}$'),
  refresh_generation integer NOT NULL DEFAULT 1
    CHECK (refresh_generation > 0),
  refreshed_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  revoked_at timestamptz,
  CONSTRAINT mcp_connections_client_redirect_check
    CHECK ((client_id IS NULL) = (redirect_uri IS NULL))
);

CREATE INDEX mcp_connections_user_idx
  ON public.mcp_connections (user_id, created_at DESC);
CREATE INDEX mcp_connections_client_idx
  ON public.mcp_connections (client_id);

COMMENT ON TABLE public.mcp_connections IS
  'One row per MCP connection approved by an admin; revoked_at ends its access at once.';
COMMENT ON COLUMN public.mcp_connections.grant_hash IS
  'SHA-256 of the grant that opened the connection. Uniqueness makes the authorization code single-use.';
COMMENT ON COLUMN public.mcp_connections.client_id IS
  'Null only for connections converted from tokens issued before client registration existed.';

ALTER TABLE public.mcp_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mcp_connections ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.mcp_clients, public.mcp_connections
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.mcp_clients, public.mcp_connections TO service_role;

COMMIT;

-- ROLLBACK PLAN (roll the code back first; every connection must be made again):
-- BEGIN;
-- SET LOCAL lock_timeout = '5s';
-- DROP TABLE IF EXISTS public.mcp_connections;
-- DROP TABLE IF EXISTS public.mcp_clients;
-- COMMIT;
