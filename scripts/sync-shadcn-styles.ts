import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const RAW_BASE =
  "https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry";

const STYLES = [
  "maia",
  "vega",
  "nova",
  "lyra",
  "mira",
  "luma",
  "sera",
  "rhea",
] as const;

async function fetchText(path: string): Promise<string> {
  const url = `${RAW_BASE}/${path}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  }
  return res.text();
}

async function main() {
  const stylesDir = join(process.cwd(), "app/styles/shadcn-styles");
  mkdirSync(stylesDir, { recursive: true });

  await Promise.all(
    STYLES.map(async (style) => {
      const css = await fetchText(`styles/style-${style}.css`);
      writeFileSync(join(stylesDir, `style-${style}.css`), css, "utf8");
      console.log(`Synced style-${style}.css (${css.length} bytes)`);
    }),
  );

  // Also fetch official themes.ts & config.ts to build our official runtime theme data
  const refDir = join(process.cwd(), ".cache/shadcn-ref");
  mkdirSync(refDir, { recursive: true });
  for (const file of ["themes.ts", "base-colors.ts", "config.ts"]) {
    const content = await fetchText(file);
    writeFileSync(join(refDir, file), content, "utf8");
    console.log(`Cached ${file} (${content.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
