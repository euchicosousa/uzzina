import { MonitorIcon, MoonIcon, RotateCcwIcon, SunIcon } from "lucide-react";
import { useAppearance } from "~/contexts/AppearanceContext";
import {
  GOOGLE_FONTS,
  SHADCN_BASE_COLORS,
  SHADCN_MENU_ACCENTS,
  SHADCN_MENU_APPEARANCES,
  SHADCN_MENU_COLORS,
  SHADCN_RADII,
  SHADCN_STYLES,
  getThemesForBaseColor,
  type ColorMode,
  type ShadcnBaseColorName,
  type ShadcnFontName,
  type ShadcnMenuAccent,
  type ShadcnMenuAppearance,
  type ShadcnMenuColor,
  type ShadcnRadiusName,
  type ShadcnStyleName,
} from "~/lib/shadcn-appearance";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Field, FieldLabel } from "~/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";

export function UAppearancePanel() {
  const { appearance, updateAppearance, resetAppearance } = useAppearance();
  const availableThemes = getThemesForBaseColor(appearance.baseColor);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle>Aparência (shadcn/ui)</CardTitle>
          <CardDescription>
            Preset padrão bbVK0Dh — alterações aplicadas em tempo real.
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={resetAppearance}>
          <RotateCcwIcon />
          Resetar
        </Button>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field>
          <FieldLabel>Modo</FieldLabel>
          <ToggleGroup
            value={[appearance.mode]}
            onValueChange={(values) => {
              const next = values[0] as ColorMode | undefined;
              if (next) updateAppearance({ mode: next });
            }}
            variant="outline"
          >
            <ToggleGroupItem value="light" aria-label="Claro">
              <SunIcon />
              Claro
            </ToggleGroupItem>
            <ToggleGroupItem value="dark" aria-label="Escuro">
              <MoonIcon />
              Escuro
            </ToggleGroupItem>
            <ToggleGroupItem value="system" aria-label="Sistema">
              <MonitorIcon />
              Sistema
            </ToggleGroupItem>
          </ToggleGroup>
        </Field>

        <Field>
          <FieldLabel>Style</FieldLabel>
          <Select
            value={appearance.style}
            onValueChange={(value) => {
              if (value) updateAppearance({ style: value as ShadcnStyleName });
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SHADCN_STYLES.map((s) => (
                <SelectItem key={s.name} value={s.name}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel>Base Color</FieldLabel>
          <Select
            value={appearance.baseColor}
            onValueChange={(value) => {
              if (value) {
                updateAppearance({ baseColor: value as ShadcnBaseColorName });
              }
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SHADCN_BASE_COLORS.map((c) => (
                <SelectItem key={c.name} value={c.name}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel>Theme</FieldLabel>
          <Select
            value={appearance.theme}
            onValueChange={(value) => {
              if (value) updateAppearance({ theme: value });
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableThemes.map((t) => (
                <SelectItem key={t.name} value={t.name}>
                  {t.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel>Chart Color</FieldLabel>
          <Select
            value={appearance.chartColor}
            onValueChange={(value) => {
              if (value) updateAppearance({ chartColor: value });
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableThemes.map((t) => (
                <SelectItem key={t.name} value={t.name}>
                  {t.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel>Fonte (Heading + Texto)</FieldLabel>
          <Select
            value={appearance.font}
            onValueChange={(value) => {
              if (value) updateAppearance({ font: value as ShadcnFontName });
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GOOGLE_FONTS.map((f) => (
                <SelectItem key={f.name} value={f.name}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel>Radius</FieldLabel>
          <Select
            value={appearance.radius}
            onValueChange={(value) => {
              if (value) updateAppearance({ radius: value as ShadcnRadiusName });
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SHADCN_RADII.map((r) => (
                <SelectItem key={r.name} value={r.name}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel>Menu (Cor / Aparência)</FieldLabel>
          <div className="grid grid-cols-2 gap-2">
            <Select
              value={appearance.menuColor}
              onValueChange={(value) => {
                if (value) {
                  updateAppearance({ menuColor: value as ShadcnMenuColor });
                }
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SHADCN_MENU_COLORS.map((m) => (
                  <SelectItem key={m.name} value={m.name}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={appearance.menuAppearance}
              onValueChange={(value) => {
                if (value) {
                  updateAppearance({
                    menuAppearance: value as ShadcnMenuAppearance,
                  });
                }
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SHADCN_MENU_APPEARANCES.map((m) => (
                  <SelectItem key={m.name} value={m.name}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Field>

        <Field>
          <FieldLabel>Menu Accent</FieldLabel>
          <Select
            value={appearance.menuAccent}
            onValueChange={(value) => {
              if (value) {
                updateAppearance({ menuAccent: value as ShadcnMenuAccent });
              }
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SHADCN_MENU_ACCENTS.map((m) => (
                <SelectItem key={m.name} value={m.name}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </CardContent>
    </Card>
  );
}
