import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const RAW_BASE =
  "https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/bases/base/ui";

const COMPONENTS = [
  "accordion",
  "alert",
  "alert-dialog",
  "avatar",
  "badge",
  "button",
  "button-group",
  "calendar",
  "card",
  "checkbox",
  "combobox",
  "command",
  "dialog",
  "dropdown-menu",
  "empty",
  "field",
  "input",
  "input-group",
  "kbd",
  "label",
  "popover",
  "progress",
  "radio-group",
  "scroll-area",
  "select",
  "separator",
  "sheet",
  "skeleton",
  "slider",
  "sonner",
  "spinner",
  "switch",
  "table",
  "tabs",
  "textarea",
  "toggle",
  "toggle-group",
  "tooltip",
] as const;

function transformComponentSource(name: string, raw: string): string {
  let code = raw;

  // 1. Rewrite cn and registry imports to local ~/ paths
  code = code.replace(/from\s+"cn"/g, 'from "~/lib/utils"');
  code = code.replace(
    /from\s+"@\/registry\/bases\/base\/ui\/([^"]+)"/g,
    'from "~/components/ui/$1"',
  );
  code = code.replace(
    /from\s+"@\/registry\/bases\/base\/lib\/utils"/g,
    'from "~/lib/utils"',
  );
  code = code.replace(/from\s+"@\/lib\/utils"/g, 'from "~/lib/utils"');

  // 2. Replace <IconPlaceholder lucide="FooIcon" ... /> with <FooIcon ... />
  const lucideIcons = new Set<string>();
  code = code.replace(
    /<IconPlaceholder\b([\s\S]*?)\/>/g,
    (_match, attrsRaw: string) => {
      const lucideMatch = attrsRaw.match(/\blucide="([^"]+)"/);
      if (!lucideMatch) {
        return _match;
      }
      const iconName = lucideMatch[1];
      lucideIcons.add(iconName);

      // Remove icon-library-specific props, preserve className, data-*, aria-*, etc.
      const remaining = attrsRaw
        .replace(/\b(?:lucide|tabler|hugeicons|phosphor|remixicon)="[^"]*"/g, "")
        .replace(/\s+/g, " ")
        .trim();

      return remaining ? `<${iconName} ${remaining} />` : `<${iconName} />`;
    },
  );

  // Remove IconPlaceholder import line and add lucide-react import
  if (lucideIcons.size > 0) {
    const iconList = Array.from(lucideIcons).sort().join(", ");
    const lucideImport = `import { ${iconList} } from "lucide-react"`;
    if (/import\s+\{\s*IconPlaceholder\s*\}\s+from\s+"[^"]+"/.test(code)) {
      code = code.replace(
        /import\s+\{\s*IconPlaceholder\s*\}\s+from\s+"[^"]+"/,
        lucideImport,
      );
    } else {
      code = `${lucideImport}\n${code}`;
    }
  } else {
    code = code.replace(
      /import\s+\{\s*IconPlaceholder\s*\}\s+from\s+"[^"]+"\n?/g,
      "",
    );
  }

  // 3. Special case: sonner.tsx uses next-themes; wire to our AppearanceContext
  if (name === "sonner") {
    code = code
      .replace(
        /import\s+\{\s*useTheme\s*\}\s+from\s+"next-themes"/,
        'import { useAppearance } from "~/contexts/AppearanceContext"',
      )
      .replace(
        /const\s+\{\s*theme\s*=\s*"system"\s*\}\s*=\s*useTheme\(\)/,
        "const { appearance } = useAppearance()\n  const theme = appearance.mode",
      );
  }

  return code;
}

async function main() {
  const outDir = join(process.cwd(), "app/components/ui");
  mkdirSync(outDir, { recursive: true });

  await Promise.all(
    COMPONENTS.map(async (name) => {
      const url = `${RAW_BASE}/${name}.tsx`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Failed to fetch ${url}: ${res.status}`);
      }
      const raw = await res.text();
      const transformed = transformComponentSource(name, raw);
      writeFileSync(join(outDir, `${name}.tsx`), transformed, "utf8");
      console.log(`Synced ui/${name}.tsx`);
    }),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
