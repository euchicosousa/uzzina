// Build the real Vercel functions and import their emitted ESM with native Node.
const assert = require("node:assert/strict");
const {
  mkdtemp,
  mkdir,
  writeFile,
  readFile,
  copyFile,
  symlink,
  rm,
} = require("node:fs/promises");
const { join, dirname } = require("node:path");
const { tmpdir } = require("node:os");
const { spawnSync } = require("node:child_process");
const { pipeline } = require("node:stream/promises");
const { createWriteStream } = require("node:fs");
const { build } = require("@vercel/node");
const { FileFsRef } = require("@vercel/build-utils");

(async () => {
  const root = join(__dirname, "..");
  const staging = {};
  if (process.argv.includes("--staging-caption")) {
    for (const path of [".env.staging.local", ".env.staging-users.local"]) {
      for (const line of (await readFile(join(root, path), "utf8")).split(
        "\n",
      )) {
        const index = line.indexOf("=");
        if (index < 0 || line.trim().startsWith("#")) continue;
        staging[line.slice(0, index).trim()] = line
          .slice(index + 1)
          .trim()
          .replace(/^["']|["']$/g, "");
      }
    }
    assert.equal(
      new URL(staging.SUPABASE_URL).hostname,
      "zacrrtilppvekiyoybzn.supabase.co",
    );
    // Pass only the configuration needed for this explicit staging integration run.
    for (const key of Object.keys(staging)) {
      if (
        ![
          "SUPABASE_URL",
          "SUPABASE_SERVICE_ROLE_KEY",
          "OPENAI_API_KEY",
          "AI_DAILY_LIMIT",
          "VITE_SUPABASE_ANON_KEY",
          "STAGING_ADMIN_EMAIL",
          "STAGING_ADMIN_PASSWORD",
        ].includes(key)
      )
        delete staging[key];
    }
  }
  const scratch = await mkdtemp(join(tmpdir(), "uzzina-serverless-"));
  try {
    const sources = [
      "api/ai.ts",
      "api/strategy-operations.ts",
      "api/dash.ts",
      "api/admin.ts",
      "api/partner-instagram-connection.ts",
      "api/instagram-publish.ts",
      "api/import-from-link.ts",
      "api/mcp.ts",
      "app/lib/action-color.ts",
      "app/lib/cloudinary-audit-contract.ts",
      "app/lib/cloudinary-references.ts",
      "app/lib/partner-delete-contract.ts",
      "app/lib/partner-instagram-contract.ts",
      "app/lib/instagram-publish-media.ts",
      "app/lib/instagram-reference.ts",
      "app/lib/mcp-redirect.ts",
      "app/lib/partner-post-times.ts",
      "app/lib/instagram-calendar-events.ts",
      "app/lib/ai-contract.ts",
      "app/lib/ai-model-registry.ts",
      "app/lib/strategy-operation-contract.ts",
      "app/lib/social-planning/theme-contract.ts",
      "app/lib/social-planning/dates.ts",
      "app/lib/social-planning/period-plan.ts",
      "app/lib/social-planning/slot-calculator.ts",
      "app/lib/social-planning/types.ts",
      "app/models/social_plans.ts",
      "server/ai-handler.ts",
      "server/planning-theme-handler.ts",
      "server/strategy-generation.ts",
      "server/planning-period.ts",
      "server/ai-generation.ts",
      "server/ai-usage.ts",
      "server/ai-model-catalog.ts",
      "server/file-read.ts",
      "server/strategy-operations.ts",
      "server/composio-config.ts",
      "server/composio-instagram.ts",
      "server/instagram-reference-source.ts",
      "server/instagram-reference-transfer.ts",
      "server/dash-action-handler.ts",
      "server/dash-auth-handler.ts",
      "server/dash-data-handler.ts",
      "server/admin-client-accounts-handler.ts",
      "server/admin-create-user-handler.ts",
      "server/dash-session.ts",
      "server/auth.ts",
      "server/cloudinary-admin.ts",
      "server/cloudinary-audit-handler.ts",
      "server/partner-delete-handler.ts",
      "server/supabase-admin.ts",
      "server/mcp/auth.ts",
      "server/mcp/connections.ts",
      "server/mcp/actions.ts",
      "server/mcp/server.ts",
      "types/database.ts",
    ];
    const files = {};
    for (const path of sources) {
      const target = join(scratch, path);
      await mkdir(dirname(target), { recursive: true });
      await copyFile(join(root, path), target);
      files[path] = new FileFsRef({ fsPath: target });
    }
    await writeFile(
      join(scratch, "package.json"),
      JSON.stringify({ type: "module" }),
    );
    await copyFile(join(root, "tsconfig.json"), join(scratch, "tsconfig.json"));
    await symlink(join(root, "node_modules"), join(scratch, "node_modules"));
    for (const path of ["package.json", "tsconfig.json"]) {
      files[path] = new FileFsRef({ fsPath: join(scratch, path) });
    }
    for (const entrypoint of sources.filter((path) =>
      path.startsWith("api/"),
    )) {
      const result = await build({
        files,
        entrypoint,
        workPath: scratch,
        config: { projectSettings: { installCommand: "" } },
        meta: { isDev: false, skipDownload: true },
        considerBuildCommand: true,
      });
      const output = join(scratch, "output", entrypoint.replace(".ts", ""));
      for (const [path, file] of Object.entries(result.output.files)) {
        // Installed packages are shared; all application code comes from the builder output.
        if (path === "node_modules" || path.startsWith("node_modules/"))
          continue;
        const target = join(output, path);
        await mkdir(dirname(target), { recursive: true });
        await pipeline(file.toStream(), createWriteStream(target));
      }
      await symlink(join(root, "node_modules"), join(output, "node_modules"));
      const probe = `
        import assert from 'node:assert/strict';
        import {pathToFileURL} from 'node:url';
        const {default: handler} = await import(pathToFileURL(process.argv[1]).href);
        const originalFetch = globalThis.fetch;
        globalThis.fetch = () => {throw new Error('Unexpected external request');};
        const request = async (method, expected, query = {}) => {
          const response = {headers: {}, setHeader(key, value) {this.headers[key] = value; return this;},
            status(code) {this.code = code; return this;}, json(body) {this.body = body; return this;}};
          await handler({method, headers: {}, query, body: {}}, response);
          assert.equal(response.code, expected);
          assert.equal(typeof response.body.error, 'string');
          if (expected === 405) assert.ok(response.headers.Allow);
          return response;
        };
        await request('OPTIONS', 405);
        ${["api/instagram-publish.ts", "api/import-from-link.ts"].includes(entrypoint) ? "await request('POST', 401);" : ""}
        ${
          entrypoint === "api/mcp.ts"
            ? `
          await request('POST', 503);
          const metaRes = {headers: {}, setHeader(k, v) {this.headers[k] = v; return this;}, status(c) {this.code = c; return this;}, json(b) {this.body = b; return this;}};
          await handler({method: 'GET', headers: {host: 'uzzina.vercel.app'}, query: {oauth: 'metadata'}, body: {}}, metaRes);
          assert.equal(metaRes.code, 200);
          assert.equal(metaRes.body.authorization_endpoint, 'https://uzzina.vercel.app/mcp-authorize');
        `
            : ""
        }
        ${
          entrypoint === "api/ai.ts"
            ? `
          const ai = await request('POST', 401);
          assert.equal(ai.body.error, 'Sessão inválida ou expirada. Entre novamente.');
          const planningScope = {scope: 'planning-theme'};
          const planning = await request('POST', 401, planningScope);
          assert.equal(planning.body.error, 'Entre novamente para usar o Planejamento.');
          assert.equal(planning.headers['Cache-Control'], 'no-store');
          const invalidPlanningMethod = await request('OPTIONS', 405, planningScope);
          assert.equal(invalidPlanningMethod.headers.Allow, 'POST');
        `
            : ""
        }
        ${
          entrypoint === "api/admin.ts"
            ? `
          await request('POST', 503, {scope: 'clients'});
          await request('POST', 401, {scope: 'create-user'});
          await request('GET', 503, {scope: 'partner-delete'});
          await request('GET', 503, {scope: 'cloudinary-audit'});
          await request('GET', 400, {scope: 'partner-delete', legacy: 'accounts'});
          await request('GET', 400, {scope: 'clients', legacy: 'cleanup'});
          const invalidCleanupMethod = await request('PATCH', 405, {legacy: 'cleanup'});
          assert.deepEqual(invalidCleanupMethod.headers.Allow, ['GET', 'POST']);
        `
            : ""
        }
        ${
          entrypoint === "api/ai.ts" && staging.SUPABASE_URL
            ? `
          globalThis.fetch = originalFetch;
          const {createClient} = await import('@supabase/supabase-js');
          const client = createClient(process.env.SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY,
            {auth: {persistSession: false, autoRefreshToken: false}});
          const {data, error} = await client.auth.signInWithPassword({email: process.env.STAGING_ADMIN_EMAIL,
            password: process.env.STAGING_ADMIN_PASSWORD});
          assert.equal(error, null, 'Staging Auth failed');
          assert.ok(data.session);
          const response = {setHeader() {return this;}, status(code) {this.code = code; return this;},
            json(body) {this.body = body; return this;}};
          await handler({method: 'POST', headers: {authorization: 'Bearer ' + data.session.access_token},
            body: {intent: 'ai-caption', category: 'post', partner_name: 'Marca fictícia de teste', title: 'Teste técnico de legenda',
              description: 'Escreva uma legenda fictícia de duas palavras: Teste concluído.',
              partner_context: 'Marca fictícia de teste.'}}, response);
          assert.equal(response.code, 200, JSON.stringify(response.body));
          assert.equal(response.body.intent, 'ai-caption');
          assert.ok(response.body.output.caption.trim());
          await client.auth.signOut();
          console.log('PASS packaged AI handler: real staging Auth, persistent quota and OpenAI caption');
        `
            : ""
        }
      `;
      const run = spawnSync(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          probe,
          join(output, result.output.handler),
        ],
        {
          encoding: "utf8",
          timeout: 60000,
          env: { PATH: process.env.PATH, NODE_ENV: "production", ...staging },
        },
      );
      assert.equal(run.status, 0, `${entrypoint}: ${run.stderr || run.stdout}`);
      console.log(
        `PASS ${entrypoint}: Vercel build, native Node import and unauthenticated method guard`,
      );
      if (run.stdout) process.stdout.write(run.stdout);
    }
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
