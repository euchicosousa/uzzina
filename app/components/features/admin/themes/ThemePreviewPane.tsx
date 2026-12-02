import { useState } from "react";
import {
  AlertCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  InfoIcon,
  PlusIcon,
  SettingsIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { Field, FieldDescription, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";

const CHART_BARS = [
  { label: "Seg", height: "45%", colorVar: "--chart-1" },
  { label: "Ter", height: "72%", colorVar: "--chart-2" },
  { label: "Qua", height: "58%", colorVar: "--chart-3" },
  { label: "Qui", height: "90%", colorVar: "--chart-4" },
  { label: "Sex", height: "66%", colorVar: "--chart-5" },
] as const;

export function ThemePreviewPane() {
  const [showArchived, setShowArchived] = useState(false);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Botões e Selos */}
      <Card>
        <CardHeader>
          <CardTitle>Botões e Selos</CardTitle>
          <CardDescription>
            Variantes principais, estados e hierarquia visual.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => toast.success("Ação principal executada.")}>
              <PlusIcon />
              Principal
            </Button>
            <Button variant="secondary">Secundário</Button>
            <Button variant="outline">Contorno</Button>
            <Button variant="ghost">Fantasma</Button>
            <Button variant="destructive">Excluir</Button>
            <Button variant="link">Link</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Padrão</Badge>
            <Badge variant="secondary">Secundário</Badge>
            <Badge variant="outline">Contorno</Badge>
            <Badge variant="destructive">Destrutivo</Badge>
            <Badge variant="ghost">Fantasma</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Campos e Formulário */}
      <Card>
        <CardHeader>
          <CardTitle>Campos de Entrada</CardTitle>
          <CardDescription>
            Testando bordas, raios, tipografia e anel de foco.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="preview-title">Título da ação</FieldLabel>
            <Input
              defaultValue="Campanha de lançamento"
              id="preview-title"
              placeholder="Digite o título..."
            />
            <FieldDescription>
              Use um nome curto para identificar rapidamente no calendário.
            </FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="preview-notes">Observações</FieldLabel>
            <Textarea
              id="preview-notes"
              placeholder="Detalhes do briefing ou referências..."
              rows={2}
            />
          </Field>
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button size="sm" variant="outline">
            Cancelar
          </Button>
          <Button
            onClick={() => toast.success("Prévia salva com sucesso.")}
            size="sm"
          >
            <CheckIcon />
            Salvar
          </Button>
        </CardFooter>
      </Card>

      {/* Menus e Alertas */}
      <Card>
        <CardHeader>
          <CardTitle>Menus e Alertas</CardTitle>
          <CardDescription>
            Teste Menu Color (Inverted), Translucent e Menu Accent (Bold).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" />}>
                Ações rápidas
                <ChevronDownIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Gerenciar ação</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => toast("Ação duplicada.")}>
                    <CopyIcon />
                    Duplicar
                    <DropdownMenuShortcut>⌘D</DropdownMenuShortcut>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => toast("Configurações abertas.")}
                  >
                    <SettingsIcon />
                    Configurações
                    <DropdownMenuShortcut>⌘,</DropdownMenuShortcut>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem
                  checked={showArchived}
                  onCheckedChange={(checked) =>
                    setShowArchived(Boolean(checked))
                  }
                >
                  Mostrar arquivadas
                </DropdownMenuCheckboxItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => toast.error("Item removido na prévia.")}
                  variant="destructive"
                >
                  <Trash2Icon />
                  Excluir
                  <DropdownMenuShortcut>⌫</DropdownMenuShortcut>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="flex flex-col gap-3">
            <Alert>
              <InfoIcon className="size-4" />
              <AlertTitle>Aparência sincronizada</AlertTitle>
              <AlertDescription>
                As escolhas de estilo, fonte e cores refletem imediatamente em
                toda a interface.
              </AlertDescription>
            </Alert>
            <Alert variant="destructive">
              <AlertCircleIcon className="size-4" />
              <AlertTitle>Atenção ao contraste</AlertTitle>
              <AlertDescription>
                Verifique legibilidade no modo claro e no modo escuro ao trocar
                o tema.
              </AlertDescription>
            </Alert>
          </div>
        </CardContent>
      </Card>

      {/* Prévia de Gráficos */}
      <Card>
        <CardHeader>
          <CardTitle>Cores de Gráficos</CardTitle>
          <CardDescription>
            Amostra das variáveis --chart-1 a --chart-5 no tema ativo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="bg-muted/30 flex h-40 items-end justify-between gap-3 rounded-lg border border-border p-4">
            {CHART_BARS.map((bar) => (
              <div
                key={bar.label}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              >
                <div
                  className="w-full rounded-t-md transition-all"
                  style={{
                    height: bar.height,
                    backgroundColor: `var(${bar.colorVar})`,
                  }}
                />
                <span className="text-muted-foreground text-xs">
                  {bar.label}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
