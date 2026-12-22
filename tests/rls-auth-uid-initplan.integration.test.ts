/**
 * Runs the real 20261222130000 (RLS initplan) and 20261222120000 (indexes)
 * migrations on an isolated PostgreSQL (PGlite) and compares what each kind of
 * user can read and write before and after them.
 *
 * The "before" policies come from the migration's own rollback block; the
 * fingerprint taken from the production catalog proves they are the live ones.
 * Functions come from the repository and are checked against production's md5.
 *
 * Like T09, needs T09_PGLITE_MODULE (@electric-sql/pglite/dist/index.js) and
 * fails with a configuration error without it. It does not certify production
 * data, the Data API or Supabase Auth.
 */
import { beforeAll, describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

type Row = Record<string, unknown>;
type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Row[] }>;
  exec: (sql: string) => Promise<unknown>;
};
type Transaction = Queryable & { rollback: () => Promise<void> };
type Database = Queryable & {
  transaction: <T>(fn: (tx: Transaction) => Promise<T>) => Promise<T>;
};

const migration = (name: string) =>
  readFileSync(join(import.meta.dir, "../supabase/migrations", name), "utf8");
const INITPLAN = migration("20261222130000_rls_auth_uid_initplan.sql");
const INDEXES = migration("20261222120000_foreign_key_covering_indexes.sql");
const ROLLBACK = INITPLAN.slice(INITPLAN.indexOf("-- ROLLBACK PLAN"))
  .split("\n")
  .slice(1)
  .map((line) => line.replace(/^-- ?/, ""))
  .join("\n");

// Production catalog, read on 2026-12-22 (query in the migration header).
const LIVE_FINGERPRINT = "f163c95e4b06221bca1e9429b20801e4";
const LIVE_FUNCTIONS = [
  ["is_active_member", "b873be064212d064b64587902aa4f04a"],
  ["is_active_admin", "cbd4597d23238f16f2e2b6fea6072e91"],
  ["can_access_action", "e1a1d2bd2414650c883faef325bc840d"],
  ["can_notify_mention", "65a791c20bdef0b8145f5f06a3ef2386"],
  ["get_home_actions", "081f54372e90d11deabc48758a7a37c2"],
  ["get_app_bootstrap", "417de67f31b02f892c7fe7a696af883b"],
  ["admin_update_person", "8cce2517a78c41db2b61998b6c8291d8"],
] as const;

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ADMIN = id(1);
const MEMBER = id(2);
const OTHER_MEMBER = id(3);
const INACTIVE_MEMBER = id(4);
const INACTIVE_ADMIN = id(5);
const STRANGER = id(6);

const IDENTITIES = {
  anon: { role: "anon", uid: "" },
  admin: { role: "authenticated", uid: ADMIN },
  member: { role: "authenticated", uid: MEMBER },
  otherMember: { role: "authenticated", uid: OTHER_MEMBER },
  inactiveMember: { role: "authenticated", uid: INACTIVE_MEMBER },
  inactiveAdmin: { role: "authenticated", uid: INACTIVE_ADMIN },
  nonPerson: { role: "authenticated", uid: STRANGER },
  noIdentity: { role: "authenticated", uid: "" },
} as const;
type Identity = keyof typeof IDENTITIES;

function repositoryFunction(name: string): string {
  const source =
    name === "can_notify_mention"
      ? migration("20261007030000_ancillary_authorization.sql")
      : migration("20261006030000_database_authorization.sql");
  const match = source.match(
    new RegExp(
      `CREATE OR REPLACE FUNCTION public\\.${name}\\([\\s\\S]*?AS (\\$\\w*\\$)[\\s\\S]*?\\1[^;]*;`,
    ),
  );
  if (!match) throw new Error(`Function ${name} not found in the repository.`);
  return match[0];
}

// Columns, types, grants and foreign keys used by the policies, as in production.
const SCHEMA = `
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth;
GRANT USAGE ON SCHEMA auth, public TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
  $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
GRANT EXECUTE ON FUNCTION auth.uid() TO PUBLIC;
CREATE TABLE public.people (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL UNIQUE,
  name text NOT NULL, surname text NOT NULL DEFAULT '', email text,
  initials varchar NOT NULL DEFAULT '', short varchar NOT NULL DEFAULT '', image text,
  admin boolean NOT NULL DEFAULT false, visible boolean NOT NULL DEFAULT true,
  areas text[] NOT NULL DEFAULT '{}'
);
CREATE TABLE public.partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text NOT NULL UNIQUE,
  title text NOT NULL, archived boolean NOT NULL DEFAULT false, users_ids uuid[] NOT NULL
);
CREATE TABLE public.actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL,
  date timestamp NOT NULL DEFAULT '2026-12-22', archived boolean DEFAULT false,
  responsibles uuid[] NOT NULL, partners text[] NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid()
);
CREATE TABLE public.action_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action_id uuid NOT NULL REFERENCES public.actions ON DELETE CASCADE,
  author_id text NOT NULL, content text NOT NULL,
  is_user boolean NOT NULL DEFAULT false, mentions uuid[] DEFAULT '{}'
);
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), recipient_id uuid NOT NULL,
  comment_id uuid REFERENCES public.action_comments ON DELETE CASCADE,
  action_id uuid NOT NULL REFERENCES public.actions ON DELETE CASCADE,
  read_at timestamptz, type text NOT NULL DEFAULT 'mention'
);
CREATE TABLE public.strategy_operations (id uuid PRIMARY KEY, model_id text);
ALTER TABLE public.people ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.action_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.actions, public.action_comments, public.partners TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.people TO authenticated;
GRANT UPDATE (name, surname, initials, short, image) ON public.people TO authenticated;
GRANT SELECT, INSERT ON public.notifications TO authenticated;
GRANT UPDATE (read_at) ON public.notifications TO authenticated;
`;

// The ten advisor policies start closed; ROLLBACK then installs the live text.
const POLICIES = `
CREATE POLICY actions_delete_policy ON public.actions FOR DELETE TO authenticated USING (public.can_access_action(id));
CREATE POLICY actions_insert_policy ON public.actions FOR INSERT TO authenticated WITH CHECK (false);
CREATE POLICY actions_select_policy ON public.actions FOR SELECT TO authenticated USING (false);
CREATE POLICY actions_update_policy ON public.actions FOR UPDATE TO authenticated USING (public.can_access_action(id)) WITH CHECK (false);
CREATE POLICY comments_delete_policy ON public.action_comments FOR DELETE TO authenticated USING (false);
CREATE POLICY comments_insert_policy ON public.action_comments FOR INSERT TO authenticated WITH CHECK (false);
CREATE POLICY comments_select_policy ON public.action_comments FOR SELECT TO authenticated USING (public.can_access_action(action_id));
CREATE POLICY comments_update_policy ON public.action_comments FOR UPDATE TO authenticated USING (false) WITH CHECK (false);
CREATE POLICY notifications_insert_mention ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (type = 'mention' AND read_at IS NULL AND public.can_notify_mention(comment_id, action_id, recipient_id));
CREATE POLICY notifications_mark_recipient ON public.notifications FOR UPDATE TO authenticated USING (false) WITH CHECK (false);
CREATE POLICY notifications_read_recipient ON public.notifications FOR SELECT TO authenticated USING (false);
CREATE POLICY partners_select_policy ON public.partners FOR SELECT TO authenticated USING (false);
CREATE POLICY partners_write_admin_only ON public.partners FOR ALL TO authenticated
  USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY people_delete_admin_only ON public.people FOR DELETE TO authenticated USING (public.is_active_admin());
CREATE POLICY people_insert_admin_only ON public.people FOR INSERT TO authenticated WITH CHECK (public.is_active_admin());
CREATE POLICY people_select_active_members ON public.people FOR SELECT TO authenticated USING (public.is_active_member());
CREATE POLICY people_update_self_or_admin ON public.people FOR UPDATE TO authenticated USING (false) WITH CHECK (false);
`;

const COMMENT = (n: number, action: number, author: string, mention: string) =>
  `('${id(n)}', '${id(action)}', '${author}', 'c', true, '{${mention}}')`;
const FIXTURES = `
INSERT INTO public.people (user_id, name, admin, visible) VALUES
  ('${ADMIN}', 'admin', true, true), ('${MEMBER}', 'member', false, true),
  ('${OTHER_MEMBER}', 'other', false, true),
  ('${INACTIVE_MEMBER}', 'inactive', false, false), ('${INACTIVE_ADMIN}', 'inactive admin', true, false);
INSERT INTO public.partners (id, slug, title, archived, users_ids) VALUES
  ('${id(11)}', 'alpha', 'Alpha', false, '{${MEMBER},${INACTIVE_MEMBER},${STRANGER}}'),
  ('${id(12)}', 'beta', 'Beta', false, '{${OTHER_MEMBER}}'),
  ('${id(13)}', 'old', 'Old', true, '{${MEMBER},${OTHER_MEMBER}}'),
  ('${id(14)}', 'empty', 'Empty', false, '{}');
INSERT INTO public.actions (id, title, responsibles, partners, user_id) VALUES
  ('${id(21)}', 'all in alpha', '{${ADMIN},${MEMBER},${OTHER_MEMBER},${INACTIVE_MEMBER},${STRANGER}}', '{alpha}', '${ADMIN}'),
  ('${id(22)}', 'member not responsible', '{${ADMIN}}', '{alpha}', '${MEMBER}'),
  ('${id(23)}', 'beta', '{${OTHER_MEMBER},${MEMBER}}', '{beta}', '${ADMIN}'),
  ('${id(24)}', 'archived partner', '{${MEMBER},${OTHER_MEMBER}}', '{old}', '${ADMIN}'),
  ('${id(25)}', 'shared', '{${MEMBER},${OTHER_MEMBER}}', '{alpha,beta}', '${ADMIN}'),
  ('${id(26)}', 'nobody', '{}', '{}', '${ADMIN}');
INSERT INTO public.action_comments (id, action_id, author_id, content, is_user, mentions) VALUES
  ${COMMENT(31, 21, MEMBER, ADMIN)}, ${COMMENT(32, 21, ADMIN, MEMBER)},
  ${COMMENT(33, 25, OTHER_MEMBER, MEMBER)}, ${COMMENT(34, 25, MEMBER, OTHER_MEMBER)},
  ${COMMENT(35, 24, MEMBER, OTHER_MEMBER)}, ${COMMENT(36, 21, INACTIVE_MEMBER, ADMIN)},
  ${COMMENT(37, 21, STRANGER, ADMIN)}, ${COMMENT(38, 23, OTHER_MEMBER, MEMBER)};
INSERT INTO public.notifications (id, recipient_id, comment_id, action_id) VALUES
  ('${id(41)}', '${MEMBER}', '${id(32)}', '${id(21)}'),
  ('${id(42)}', '${ADMIN}', '${id(31)}', '${id(21)}'),
  ('${id(43)}', '${MEMBER}', '${id(35)}', '${id(24)}'),
  ('${id(44)}', '${OTHER_MEMBER}', '${id(34)}', '${id(25)}'),
  ('${id(45)}', '${INACTIVE_MEMBER}', '${id(32)}', '${id(21)}'),
  ('${id(46)}', '${STRANGER}', '${id(32)}', '${id(21)}'),
  ('${id(47)}', '${MEMBER}', '${id(38)}', '${id(23)}');
`;

const TABLES = {
  actions: { key: "id", update: "title = 'x'" },
  action_comments: { key: "id", update: "content = 'x'" },
  notifications: { key: "id", update: "read_at = now()" },
  partners: { key: "id", update: "title = 'x'" },
  people: { key: "user_id", update: "name = 'x'" },
} as const;

/** Every read and write tried by every identity; each runs alone and is undone. */
function statements(uid: string): Record<string, string> {
  const own = uid || STRANGER;
  const all: Record<string, string> = {};
  for (const [table, { key, update }] of Object.entries(TABLES)) {
    all[`select ${table}`] = `SELECT ${key} AS k FROM public.${table}`;
    all[`update ${table}`] =
      `UPDATE public.${table} SET ${update} RETURNING ${key} AS k`;
    all[`delete ${table}`] =
      `DELETE FROM public.${table} RETURNING ${key} AS k`;
  }
  const people = [ADMIN, MEMBER, OTHER_MEMBER, INACTIVE_MEMBER, INACTIVE_ADMIN];
  for (const person of people) {
    all[`rename person ${person}`] =
      `UPDATE public.people SET name = 'x' WHERE user_id = '${person}' RETURNING user_id AS k`;
  }
  all["self promote"] =
    `UPDATE public.people SET admin = true WHERE user_id = '${own}' RETURNING user_id AS k`;
  for (let n = 21; n <= 26; n += 1) {
    const action = id(n);
    const where = `WHERE id = '${action}' RETURNING id AS k`;
    all[`rename action ${n}`] =
      `UPDATE public.actions SET title = 'x' ${where}`;
    all[`leave action ${n}`] =
      `UPDATE public.actions SET responsibles = '{${ADMIN}}' ${where}`;
    all[`move action ${n} to beta`] =
      `UPDATE public.actions SET partners = '{beta}' ${where}`;
    all[`delete action ${n}`] = `DELETE FROM public.actions ${where}`;
    for (const author of [own, ADMIN, MEMBER]) {
      all[`comment on ${n} as ${author}`] =
        `INSERT INTO public.action_comments (action_id, author_id, content) VALUES ('${action}', '${author}', 'n') RETURNING action_id AS k`;
    }
  }
  for (let n = 31; n <= 38; n += 1) {
    const where = `WHERE id = '${id(n)}' RETURNING id AS k`;
    all[`edit comment ${n}`] =
      `UPDATE public.action_comments SET content = 'x' ${where}`;
    all[`reassign comment ${n}`] =
      `UPDATE public.action_comments SET author_id = '${ADMIN}' ${where}`;
    all[`delete comment ${n}`] = `DELETE FROM public.action_comments ${where}`;
    for (const recipient of [ADMIN, MEMBER, OTHER_MEMBER]) {
      all[`notify ${recipient} of comment ${n}`] =
        `INSERT INTO public.notifications (recipient_id, comment_id, action_id) VALUES ('${recipient}', '${id(n)}', '${id(21)}')`;
    }
  }
  for (let n = 41; n <= 47; n += 1) {
    all[`read notification ${n}`] =
      `UPDATE public.notifications SET read_at = now() WHERE id = '${id(n)}' RETURNING id AS k`;
  }
  for (const partner of ["alpha", "beta", "old", "empty"]) {
    for (const responsible of [own, ADMIN]) {
      const insert = `INSERT INTO public.actions (title, responsibles, partners, user_id) VALUES ('n', '{${responsible}}', '{${partner}}', '${own}')`;
      all[`insert action ${partner} for ${responsible}`] = insert;
      all[`insert action ${partner} for ${responsible} returning`] =
        `${insert} RETURNING title AS k`;
    }
  }
  return all;
}

let db: Database;

async function openDatabase(): Promise<Database> {
  const modulePath = process.env.T09_PGLITE_MODULE;
  if (!modulePath || !existsSync(modulePath)) {
    throw new Error(
      "Needs an isolated PostgreSQL: set T09_PGLITE_MODULE to @electric-sql/pglite/dist/index.js.",
    );
  }
  const loaded: unknown = await import(modulePath);
  if (
    typeof loaded !== "object" ||
    loaded === null ||
    !("PGlite" in loaded) ||
    typeof loaded.PGlite !== "function"
  ) {
    throw new Error("T09_PGLITE_MODULE does not export PGlite.");
  }
  const PGlite = loaded.PGlite as new () => Database;
  return new PGlite();
}

/** Outcome of one statement: affected keys, or the SQLSTATE. Always rolled back. */
async function attempt(identity: Identity, sql: string): Promise<string> {
  const { role, uid } = IDENTITIES[identity];
  let outcome = "";
  try {
    await db.transaction(async (tx) => {
      await tx.exec(`SET LOCAL ROLE ${role}`);
      await tx.query("SELECT set_config('request.jwt.claim.sub', $1, true)", [
        uid,
      ]);
      const { rows } = await tx.query(sql);
      const keys = rows.map((row) => String(row.k)).sort();
      outcome = `ok ${keys.join(",")}`;
      await tx.rollback();
    });
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String(error.code)
        : String(error);
    outcome = `error ${code}`;
  }
  return outcome;
}

type Matrix = Record<Identity, Record<string, string>>;
async function accessMatrix(): Promise<Matrix> {
  const matrix = {} as Matrix;
  for (const identity of Object.keys(IDENTITIES) as Identity[]) {
    matrix[identity] = {};
    const tried = statements(IDENTITIES[identity].uid);
    for (const [name, sql] of Object.entries(tried))
      matrix[identity][name] = await attempt(identity, sql);
  }
  return matrix;
}

async function policies() {
  const { rows } = await db.query(`
    SELECT tablename, policyname, permissive, roles::text, cmd, qual, with_check
    FROM pg_policies WHERE schemaname = 'public'
    ORDER BY tablename COLLATE "C", policyname COLLATE "C"`);
  return rows;
}

/** Same query as in the migration header. */
async function fingerprint(): Promise<unknown> {
  const { rows } = await db.query(`
    SELECT md5(string_agg(tablename||'|'||policyname||'|'||permissive||'|'||roles::text||'|'||cmd||'|'||coalesce(qual,'')||'|'||coalesce(with_check,''), E'\\n'
      ORDER BY tablename COLLATE "C", policyname COLLATE "C")) AS value
    FROM pg_policies WHERE schemaname = 'public'`);
  return rows[0]?.value;
}

const keys = (...numbers: number[]) => `ok ${numbers.map(id).join(",")}`;

let before: Matrix;
let after: Matrix;
let restored: Matrix;
let policiesBefore: Row[];
let policiesAfter: Row[];
let fingerprints: unknown[];

beforeAll(async () => {
  db = await openDatabase();
  await db.exec(SCHEMA);
  for (const [name] of LIVE_FUNCTIONS) await db.exec(repositoryFunction(name));
  await db.exec(
    "GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated, service_role",
  );
  await db.exec(POLICIES);
  await db.exec(FIXTURES);
  await db.exec(ROLLBACK);
  policiesBefore = await policies();
  fingerprints = [await fingerprint()];
  before = await accessMatrix();

  await db.exec(INDEXES);
  await db.exec(INITPLAN);
  policiesAfter = await policies();
  fingerprints.push(await fingerprint());
  after = await accessMatrix();

  await db.exec(ROLLBACK);
  fingerprints.push(await fingerprint());
  restored = await accessMatrix();
  await db.exec(INITPLAN);
}, 120_000);

describe("RLS auth.uid() initplan migration", () => {
  test("starts from the policies and functions that are live in production", async () => {
    expect(fingerprints[0]).toBe(LIVE_FINGERPRINT);
    const { rows } = await db.query(
      "SELECT proname, md5(prosrc) AS hash FROM pg_proc WHERE pronamespace = 'public'::regnamespace",
    );
    for (const [name, hash] of LIVE_FUNCTIONS)
      expect(rows).toContainEqual({ proname: name, hash });
  });

  test("changes only auth.uid() in exactly ten policies", () => {
    const unwrap = (value: unknown) =>
      typeof value === "string"
        ? value.replaceAll("( SELECT auth.uid() AS uid)", "auth.uid()")
        : value;
    const unwrapped: Row[] = policiesAfter.map((policy) => ({
      ...policy,
      qual: unwrap(policy.qual),
      with_check: unwrap(policy.with_check),
    }));
    expect(unwrapped).toEqual(policiesBefore);
    const changed = policiesAfter.filter(
      (policy, index) =>
        JSON.stringify(policy) !== JSON.stringify(policiesBefore[index]),
    );
    expect(changed).toHaveLength(10);
    for (const policy of policiesAfter) {
      const text = `${policy.qual} ${policy.with_check}`;
      expect(text.replaceAll("( SELECT auth.uid() AS uid)", "")).not.toContain(
        "auth.uid()",
      );
    }
    expect(INITPLAN).toContain(String(fingerprints[1]));
  });

  test("keeps every read and write outcome for every identity", () => {
    expect(after).toEqual(before);
  });

  test("rollback restores the live definitions and the same access", () => {
    expect(fingerprints[2]).toBe(LIVE_FINGERPRINT);
    expect(restored).toEqual(before);
  });

  test("the compared matrix has real grants and refusals", () => {
    expect(after.admin["select actions"]).toBe(keys(21, 22, 23, 24, 25, 26));
    expect(after.member["select actions"]).toBe(keys(21, 25));
    expect(after.otherMember["select actions"]).toBe(keys(23, 25));
    expect(after.member["select partners"]).toBe(keys(11));
    expect(after.member["select notifications"]).toBe(keys(41));
    expect(after.member["select action_comments"]).toBe(
      keys(31, 32, 33, 34, 36, 37),
    );
    expect(after.member["update action_comments"]).toBe(keys(31, 34));
    expect(after.member["update people"]).toBe(keys(2));
    expect(after.member["self promote"]).toBe("error 42501");
    expect(after.member["leave action 21"]).toBe("error 42501");
    expect(after.member[`insert action alpha for ${MEMBER} returning`]).toBe(
      "ok n",
    );
    expect(after.member[`insert action beta for ${MEMBER}`]).toBe(
      "error 42501",
    );
    expect(after.member[`comment on 21 as ${ADMIN}`]).toBe("error 42501");
    for (const table of Object.keys(TABLES)) {
      expect(after.anon[`select ${table}`]).toBe("error 42501");
      for (const identity of [
        "inactiveMember",
        "inactiveAdmin",
        "nonPerson",
        "noIdentity",
      ] as const)
        expect(after[identity][`select ${table}`]).toBe("ok ");
    }
  });

  test("plans auth.uid() as an InitPlan", async () => {
    const plan = await db.transaction(async (tx) => {
      await tx.exec("SET LOCAL ROLE authenticated");
      const { rows } = await tx.query(
        "EXPLAIN (VERBOSE) SELECT id FROM public.notifications",
      );
      return JSON.stringify(rows);
    });
    expect(plan).toContain("InitPlan");
  });

  test("creates the five foreign key indexes", async () => {
    const { rows } = await db.query(
      "SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND indexname LIKE '%\\_idx'",
    );
    expect(rows).toHaveLength(5);
  });
});

describe("SECURITY DEFINER functions reviewed on 2026-12-22", () => {
  const home = (uid: string) =>
    `SELECT id AS k FROM public.get_home_actions(${uid}, '2026-12-01', '2026-12-31', '2026-12-22')`;

  test("get_home_actions never returns more than the actions policy", async () => {
    for (const identity of ["admin", "member", "otherMember"] as const) {
      const result = await attempt(identity, home("NULL"));
      const visible = after[identity]["select actions"].slice(3).split(",");
      const returned = result.slice(3).split(",");
      expect(result.startsWith("ok ")).toBe(true);
      expect(returned.length).toBeGreaterThan(0);
      for (const action of returned) expect(visible).toContain(action);
    }
    expect(await attempt("member", home(`'${ADMIN}'`))).toBe("error P0001");
  });

  test("anonymous, inactive and unknown users are refused", async () => {
    const calls = [
      home("NULL"),
      "SELECT public.get_app_bootstrap(NULL) AS k",
      `SELECT public.admin_update_person('${MEMBER}', '{}') AS k`,
    ];
    for (const sql of calls) {
      expect(await attempt("anon", sql)).toBe("error 42501");
      for (const identity of [
        "inactiveMember",
        "inactiveAdmin",
        "nonPerson",
        "noIdentity",
      ] as const)
        expect(await attempt(identity, sql)).toBe("error P0001");
    }
  });

  test("a member cannot edit people through admin_update_person", async () => {
    const promote = `SELECT public.admin_update_person('${MEMBER}', '{"name":"m","surname":"m","initials":"m","short":"m","admin":true,"visible":true,"areas":[]}') AS k`;
    expect(await attempt("member", promote)).toBe("error P0001");
    expect((await attempt("admin", promote)).startsWith("ok ")).toBe(true);
  });
});
