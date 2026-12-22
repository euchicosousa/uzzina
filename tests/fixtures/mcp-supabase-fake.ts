/**
 * In-memory stand-in for the Supabase HTTP API, limited to what the MCP server uses.
 * It enforces the unique and foreign key rules of 20261222150000_mcp_connections.sql.
 */
type Row = Record<string, unknown>;

const SESSIONS = ["admin", "other-admin", "member"];

export function createMcpSupabaseFake() {
  const people: Row[] = [
    { user_id: "admin", name: "Ana", admin: true, visible: true },
    { user_id: "other-admin", name: "Bia", admin: true, visible: true },
    { user_id: "member", name: "Caio", admin: false, visible: true },
  ];
  const tables: Record<string, Row[]> = {
    people,
    mcp_clients: [],
    mcp_connections: [],
  };
  const state = {
    clients: tables.mcp_clients ?? [],
    connections: tables.mcp_connections ?? [],
    people,
    /** Simulates code deployed before the migration. */
    missingTables: false,
  };

  const failure = (status: number, code: string) =>
    Response.json(
      { code, message: code, details: null, hint: null },
      { status },
    );

  function matches(row: Row, params: URLSearchParams): boolean {
    for (const [column, filter] of params) {
      if (["select", "order", "limit", "columns"].includes(column)) continue;
      const dot = filter.indexOf(".");
      const operator = filter.slice(0, dot);
      const expected = filter.slice(dot + 1);
      const value = row[column];
      const ok =
        operator === "eq"
          ? String(value) === expected
          : operator === "is"
            ? value === null && expected === "null"
            : operator === "gt"
              ? Date.parse(String(value)) > Date.parse(expected)
              : operator === "lt"
                ? Date.parse(String(value)) < Date.parse(expected)
                : null;
      if (ok === null) throw new Error(`Unsupported filter: ${filter}`);
      if (!ok) return false;
    }
    return true;
  }

  function insert(table: string, input: Row): Row | string {
    const now = new Date().toISOString();
    if (table === "mcp_clients") {
      return { created_at: now, approved_at: null, ...input };
    }
    const row: Row = {
      id: crypto.randomUUID(),
      refresh_generation: 1,
      created_at: now,
      last_used_at: null,
      revoked_at: null,
      ...input,
    };
    if (state.connections.some((c) => c.grant_hash === row.grant_hash)) {
      return "23505";
    }
    const client = state.clients.find((c) => c.client_id === row.client_id);
    if (row.client_id !== null && !client) return "23503";
    return { ...row, mcp_clients: client ?? null };
  }

  async function fetchFake(
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.pathname === "/auth/v1/user") {
      const id = request.headers.get("authorization")?.replace("Bearer ", "");
      return id && SESSIONS.includes(id)
        ? Response.json({ id })
        : failure(401, "bad_jwt");
    }
    const table = url.pathname.replace("/rest/v1/", "");
    const rows = tables[table];
    if (!rows) throw new Error(`Unexpected request: ${request.url}`);
    if (state.missingTables && table !== "people") {
      return failure(404, "PGRST205");
    }

    const found = rows.filter((row) => matches(row, url.searchParams));
    let result = found;
    if (request.method === "POST") {
      const created = insert(table, (await request.json()) as Row);
      if (typeof created === "string") return failure(409, created);
      rows.push(created);
      result = [created];
    } else if (request.method === "PATCH") {
      const changes = (await request.json()) as Row;
      for (const row of found) Object.assign(row, changes);
    } else if (request.method === "DELETE") {
      for (const row of found) rows.splice(rows.indexOf(row), 1);
    }
    const single = request.headers.get("accept")?.includes("vnd.pgrst.object");
    if (single) {
      return result.length === 1
        ? Response.json(result[0])
        : failure(406, "PGRST116");
    }
    return Response.json(result);
  }

  return { state, fetch: fetchFake };
}
