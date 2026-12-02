import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertCircleIcon,
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  ArrowLeftIcon,
  BellIcon,
  BoldIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  InfoIcon,
  ItalicIcon,
  MailIcon,
  PanelRightIcon,
  PlusIcon,
  SettingsIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  Trash2Icon,
  UnderlineIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "~/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
} from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "~/components/ui/button-group";
import { Calendar } from "~/components/ui/calendar";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "~/components/ui/popover";
import { Progress } from "~/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Separator } from "~/components/ui/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "~/components/ui/sheet";
import { Slider } from "~/components/ui/slider";
import { Switch } from "~/components/ui/switch";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Textarea } from "~/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { UAppearancePanel } from "~/components/uzzina/UAppearancePanel";

export const Route = createFileRoute("/design-system")({
  component: DesignSystemPage,
});

const SAMPLE_ACTIONS = [
  {
    id: "ACT-101",
    title: "Carrossel de lançamento",
    partner: "CNVT",
    status: "Em revisão",
    priority: "Alta",
  },
  {
    id: "ACT-102",
    title: "Reels bastidores da campanha",
    partner: "Uzzina",
    status: "Fazendo",
    priority: "Média",
  },
  {
    id: "ACT-103",
    title: "Sequência de Stories",
    partner: "Studio Sol",
    status: "Concluído",
    priority: "Baixa",
  },
  {
    id: "ACT-104",
    title: "Calendário editorial de maio",
    partner: "CNVT",
    status: "Fazer",
    priority: "Alta",
  },
] as const;

const CHART_SWATCHES = [
  { name: "Chart 1", token: "--chart-1", value: 82 },
  { name: "Chart 2", token: "--chart-2", value: 64 },
  { name: "Chart 3", token: "--chart-3", value: 91 },
  { name: "Chart 4", token: "--chart-4", value: 53 },
  { name: "Chart 5", token: "--chart-5", value: 74 },
] as const;

function DesignSystemPage() {
  const [selectedRole, setSelectedRole] = useState("editor");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [planChoice, setPlanChoice] = useState("pro");
  const [sliderValue, setSliderValue] = useState(65);
  const [alignment, setAlignment] = useState<string[]>(["left"]);
  const [formatting, setFormatting] = useState<string[]>(["bold"]);
  const [menuShowStatus, setMenuShowStatus] = useState(true);
  const [menuShowActivity, setMenuShowActivity] = useState(false);
  const [menuDensity, setMenuDensity] = useState("comfortable");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    () => new Date(),
  );

  return (
    <TooltipProvider>
      <div className="min-h-dvh text-foreground">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
          {/* Header */}
          <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <SparklesIcon className="size-5 text-primary" />
                <h1 className="text-2xl font-bold tracking-tight">
                  shadcn/ui v4 Playground
                </h1>
                <Badge variant="secondary">Base UI</Badge>
              </div>
              <p className="text-muted-foreground text-sm">
                Teste modos, estilos, cores, fontes, raios e aparência de menus
                em tempo real nos componentes oficiais.
              </p>
            </div>
            <Button
              nativeButton={false}
              render={<Link to="/app" />}
              size="sm"
              variant="outline"
            >
              <ArrowLeftIcon />
              Voltar para o app
            </Button>
          </header>

          {/* Appearance Controls */}
          <UAppearancePanel />

          <Separator />

          {/* 1. Buttons & ButtonGroup */}
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Buttons &amp; ButtonGroup</h2>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Variantes e Tamanhos</CardTitle>
                  <CardDescription>
                    Botões padrão, secundários, contorno, fantasma, destrutivo e
                    link.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="flex flex-wrap gap-2">
                    <Button>Default</Button>
                    <Button variant="secondary">Secondary</Button>
                    <Button variant="outline">Outline</Button>
                    <Button variant="ghost">Ghost</Button>
                    <Button variant="destructive">Destructive</Button>
                    <Button variant="link">Link</Button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="xs">Extra Small</Button>
                    <Button size="sm">Small</Button>
                    <Button size="default">Default</Button>
                    <Button size="lg">Large</Button>
                    <Button
                      aria-label="Adicionar"
                      size="icon"
                      variant="outline"
                    >
                      <PlusIcon />
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>ButtonGroup</CardTitle>
                  <CardDescription>
                    Agrupamento horizontal e vertical de ações relacionadas.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center gap-4">
                  <ButtonGroup>
                    <Button variant="outline">Copiar</Button>
                    <Button variant="outline">Duplicar</Button>
                    <Button variant="outline">Arquivar</Button>
                  </ButtonGroup>

                  <ButtonGroup>
                    <Button>
                      <PlusIcon />
                      Nova ação
                    </Button>
                    <ButtonGroupSeparator />
                    <Button aria-label="Mais opções" size="icon">
                      <ChevronDownIcon />
                    </Button>
                  </ButtonGroup>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* 2. Badges & Alerts */}
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Badges &amp; Alerts</h2>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Badges</CardTitle>
                  <CardDescription>
                    Selos compactos para status, categorias e contadores.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center gap-2">
                  <Badge>Default</Badge>
                  <Badge variant="secondary">Secondary</Badge>
                  <Badge variant="outline">Outline</Badge>
                  <Badge variant="destructive">Destructive</Badge>
                  <Badge variant="ghost">Ghost</Badge>
                  <Badge variant="link">Link</Badge>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Alerts</CardTitle>
                  <CardDescription>
                    Mensagens contextuais padrão e destrutivas.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <Alert>
                    <InfoIcon className="size-4" />
                    <AlertTitle>Sincronização concluída</AlertTitle>
                    <AlertDescription>
                      Todas as preferências de aparência foram aplicadas ao
                      documento.
                    </AlertDescription>
                  </Alert>
                  <Alert variant="destructive">
                    <AlertCircleIcon className="size-4" />
                    <AlertTitle>Falha na validação</AlertTitle>
                    <AlertDescription>
                      Revise os campos obrigatórios antes de enviar o
                      formulário.
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* 3. Inputs, Textarea, Select & Field */}
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">
              Inputs, Textarea, Select &amp; Field
            </h2>
            <Card>
              <CardHeader>
                <CardTitle>Formulário de Exemplo</CardTitle>
                <CardDescription>
                  Campos estruturados com FieldLabel, FieldDescription e
                  FieldError.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FieldGroup className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="pg-name">Nome completo</FieldLabel>
                    <Input
                      defaultValue="Ana Beatriz"
                      id="pg-name"
                      placeholder="Digite seu nome..."
                    />
                    <FieldDescription>
                      Exibido nos cartões de ação e notificações.
                    </FieldDescription>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="pg-email">E-mail</FieldLabel>
                    <Input
                      aria-invalid="true"
                      defaultValue="email-invalido"
                      id="pg-email"
                      type="email"
                    />
                    <FieldError>
                      Informe um endereço de e-mail válido.
                    </FieldError>
                  </Field>

                  <Field>
                    <FieldLabel>Função na equipe</FieldLabel>
                    <Select
                      onValueChange={(v) => {
                        if (v) setSelectedRole(String(v));
                      }}
                      value={selectedRole}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Administrador</SelectItem>
                        <SelectItem value="editor">
                          Editor de conteúdo
                        </SelectItem>
                        <SelectItem value="reviewer">Revisor</SelectItem>
                        <SelectItem value="viewer">Visualizador</SelectItem>
                      </SelectContent>
                    </Select>
                    <FieldDescription>
                      Define permissões de edição e publicação.
                    </FieldDescription>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="pg-bio">Descrição</FieldLabel>
                    <Textarea
                      id="pg-bio"
                      placeholder="Escreva uma breve nota sobre a campanha..."
                      rows={3}
                    />
                  </Field>
                </FieldGroup>
              </CardContent>
              <CardFooter className="justify-end gap-2">
                <Button variant="outline">Limpar</Button>
                <Button
                  onClick={() =>
                    toast.success("Formulário validado na prévia.")
                  }
                >
                  <CheckIcon />
                  Salvar dados
                </Button>
              </CardFooter>
            </Card>
          </section>

          {/* 4. Checkbox, Switch, RadioGroup, Slider & ToggleGroup */}
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">
              Checkbox, Switch, RadioGroup, Slider &amp; ToggleGroup
            </h2>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Controles de Seleção</CardTitle>
                  <CardDescription>
                    Checkbox, Switch e RadioGroup interativos.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-5">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={termsAccepted}
                      id="pg-terms"
                      onCheckedChange={(checked) =>
                        setTermsAccepted(Boolean(checked))
                      }
                    />
                    <Label htmlFor="pg-terms">
                      Aceitar termos de publicação automática
                    </Label>
                  </div>

                  <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
                    <div className="flex flex-col gap-0.5">
                      <Label htmlFor="pg-notifications">
                        Notificações em tempo real
                      </Label>
                      <span className="text-muted-foreground text-xs">
                        Receba avisos quando uma ação mudar de fase.
                      </span>
                    </div>
                    <Switch
                      checked={notificationsEnabled}
                      id="pg-notifications"
                      onCheckedChange={(checked) =>
                        setNotificationsEnabled(Boolean(checked))
                      }
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label>Plano de entrega</Label>
                    <RadioGroup
                      className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                      onValueChange={(v) => setPlanChoice(String(v))}
                      value={planChoice}
                    >
                      {[
                        { value: "starter", label: "Essencial" },
                        { value: "pro", label: "Profissional" },
                        { value: "agency", label: "Agência" },
                      ].map((option) => (
                        <Label
                          key={option.value}
                          className="hover:bg-muted/50 flex cursor-pointer items-center gap-2 rounded-lg border border-border p-3"
                          htmlFor={`plan-${option.value}`}
                        >
                          <RadioGroupItem
                            id={`plan-${option.value}`}
                            value={option.value}
                          />
                          <span>{option.label}</span>
                        </Label>
                      ))}
                    </RadioGroup>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Slider &amp; ToggleGroup</CardTitle>
                  <CardDescription>
                    Ajuste contínuo de valor e grupos de alternância.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-6">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between text-sm">
                      <Label>Opacidade da camada</Label>
                      <span className="text-muted-foreground font-mono text-xs tabular-nums">
                        {sliderValue}%
                      </span>
                    </div>
                    <Slider
                      max={100}
                      min={0}
                      onValueChange={(v) =>
                        setSliderValue(Array.isArray(v) ? (v[0] ?? 0) : v)
                      }
                      step={1}
                      value={[sliderValue]}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label>Alinhamento (seleção única)</Label>
                    <ToggleGroup
                      onValueChange={(values) => {
                        if (values.length > 0) setAlignment(values);
                      }}
                      value={alignment}
                      variant="outline"
                    >
                      <ToggleGroupItem aria-label="Esquerda" value="left">
                        <AlignLeftIcon />
                      </ToggleGroupItem>
                      <ToggleGroupItem aria-label="Centro" value="center">
                        <AlignCenterIcon />
                      </ToggleGroupItem>
                      <ToggleGroupItem aria-label="Direita" value="right">
                        <AlignRightIcon />
                      </ToggleGroupItem>
                    </ToggleGroup>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label>Formatação (múltipla)</Label>
                    <ToggleGroup
                      multiple
                      onValueChange={setFormatting}
                      value={formatting}
                      variant="outline"
                    >
                      <ToggleGroupItem aria-label="Negrito" value="bold">
                        <BoldIcon />
                      </ToggleGroupItem>
                      <ToggleGroupItem aria-label="Itálico" value="italic">
                        <ItalicIcon />
                      </ToggleGroupItem>
                      <ToggleGroupItem
                        aria-label="Sublinhado"
                        value="underline"
                      >
                        <UnderlineIcon />
                      </ToggleGroupItem>
                    </ToggleGroup>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* 5. DropdownMenu & Popover */}
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">
              DropdownMenu &amp; Popover
            </h2>
            <Card>
              <CardHeader>
                <CardTitle>Superfícies Flutuantes</CardTitle>
                <CardDescription>
                  Experimente alterar Menu Color (Inverted), Translucent e Menu
                  Accent (Bold) no painel acima.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-4">
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="outline" />}>
                    <SlidersHorizontalIcon />
                    Menu completo
                    <ChevronDownIcon />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-60">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>Ações rápidas</DropdownMenuLabel>
                      <DropdownMenuItem
                        onClick={() =>
                          toast("Link copiado para a área de transferência.")
                        }
                      >
                        <CopyIcon />
                        Copiar link
                        <DropdownMenuShortcut>⌘C</DropdownMenuShortcut>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => toast("Convite enviado por e-mail.")}
                      >
                        <MailIcon />
                        Enviar por e-mail
                        <DropdownMenuShortcut>⌘E</DropdownMenuShortcut>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => toast("Preferências abertas.")}
                      >
                        <SettingsIcon />
                        Preferências
                        <DropdownMenuShortcut>⌘,</DropdownMenuShortcut>
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>Exibição</DropdownMenuLabel>
                      <DropdownMenuCheckboxItem
                        checked={menuShowStatus}
                        onCheckedChange={(checked) =>
                          setMenuShowStatus(Boolean(checked))
                        }
                      >
                        Mostrar status
                      </DropdownMenuCheckboxItem>
                      <DropdownMenuCheckboxItem
                        checked={menuShowActivity}
                        onCheckedChange={(checked) =>
                          setMenuShowActivity(Boolean(checked))
                        }
                      >
                        Mostrar atividade recente
                      </DropdownMenuCheckboxItem>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>Densidade</DropdownMenuLabel>
                      <DropdownMenuRadioGroup
                        onValueChange={(v) => setMenuDensity(String(v))}
                        value={menuDensity}
                      >
                        <DropdownMenuRadioItem value="compact">
                          Compacta
                        </DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value="comfortable">
                          Confortável
                        </DropdownMenuRadioItem>
                      </DropdownMenuRadioGroup>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() =>
                        toast.error("Item excluído na demonstração.")
                      }
                      variant="destructive"
                    >
                      <Trash2Icon />
                      Excluir item
                      <DropdownMenuShortcut>⌫</DropdownMenuShortcut>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Popover>
                  <PopoverTrigger render={<Button variant="secondary" />}>
                    Abrir Popover
                  </PopoverTrigger>
                  <PopoverContent>
                    <PopoverHeader>
                      <PopoverTitle>Dimensões rápidas</PopoverTitle>
                      <PopoverDescription>
                        Ajuste largura e altura do card de prévia.
                      </PopoverDescription>
                    </PopoverHeader>
                    <div className="mt-3 grid gap-3">
                      <div className="grid grid-cols-3 items-center gap-2">
                        <Label htmlFor="pop-width">Largura</Label>
                        <Input
                          className="col-span-2"
                          defaultValue="1080px"
                          id="pop-width"
                        />
                      </div>
                      <div className="grid grid-cols-3 items-center gap-2">
                        <Label htmlFor="pop-height">Altura</Label>
                        <Input
                          className="col-span-2"
                          defaultValue="1350px"
                          id="pop-height"
                        />
                      </div>
                    </div>
                  </PopoverContent>
                </Popover>
              </CardContent>
            </Card>
          </section>

          {/* 6. Dialog, Sheet & AlertDialog */}
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">
              Dialog, Sheet &amp; AlertDialog
            </h2>
            <Card>
              <CardHeader>
                <CardTitle>Modais e Gavetas</CardTitle>
                <CardDescription>
                  Sobreposições acessíveis construídas sobre Base UI.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                <Dialog>
                  <DialogTrigger render={<Button />}>
                    Abrir Dialog
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Editar campanha</DialogTitle>
                      <DialogDescription>
                        Faça alterações rápidas e clique em salvar quando
                        terminar.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-2">
                      <Field>
                        <FieldLabel htmlFor="dlg-title">Título</FieldLabel>
                        <Input
                          defaultValue="Lançamento de Outono"
                          id="dlg-title"
                        />
                      </Field>
                    </div>
                    <DialogFooter>
                      <DialogClose render={<Button variant="outline" />}>
                        Cancelar
                      </DialogClose>
                      <DialogClose
                        render={
                          <Button
                            onClick={() =>
                              toast.success("Alterações da campanha salvas.")
                            }
                          />
                        }
                      >
                        Salvar
                      </DialogClose>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                <Sheet>
                  <SheetTrigger render={<Button variant="outline" />}>
                    <PanelRightIcon />
                    Abrir Sheet
                  </SheetTrigger>
                  <SheetContent>
                    <SheetHeader>
                      <SheetTitle>Detalhes da Ação</SheetTitle>
                      <SheetDescription>
                        Painel lateral deslizante para edição contextual.
                      </SheetDescription>
                    </SheetHeader>
                    <div className="flex flex-col gap-4 p-4">
                      <Field>
                        <FieldLabel htmlFor="sheet-partner">
                          Parceiro
                        </FieldLabel>
                        <Input defaultValue="CNVT" id="sheet-partner" />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="sheet-notes">Notas</FieldLabel>
                        <Textarea
                          defaultValue="Revisar legenda antes da programação."
                          id="sheet-notes"
                          rows={3}
                        />
                      </Field>
                    </div>
                    <SheetFooter>
                      <SheetClose render={<Button variant="outline" />}>
                        Fechar
                      </SheetClose>
                      <SheetClose
                        render={
                          <Button
                            onClick={() => toast.success("Sheet salvo.")}
                          />
                        }
                      >
                        Aplicar
                      </SheetClose>
                    </SheetFooter>
                  </SheetContent>
                </Sheet>

                <AlertDialog>
                  <AlertDialogTrigger render={<Button variant="destructive" />}>
                    Abrir AlertDialog
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Confirmar exclusão?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Esta ação não pode ser desfeita. O rascunho selecionado
                        será removido permanentemente.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() =>
                          toast.error("Rascunho excluído na demonstração.")
                        }
                        variant="destructive"
                      >
                        Excluir
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardContent>
            </Card>
          </section>

          {/* 7. Tabs & Accordion */}
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Tabs &amp; Accordion</h2>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Tabs</CardTitle>
                  <CardDescription>
                    Alternância de conteúdo em abas com variante padrão e linha.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-6">
                  <Tabs defaultValue="resumo">
                    <TabsList>
                      <TabsTrigger value="resumo">Resumo</TabsTrigger>
                      <TabsTrigger value="conteudo">Conteúdo</TabsTrigger>
                      <TabsTrigger value="arquivos">Arquivos</TabsTrigger>
                    </TabsList>
                    <TabsContent
                      className="text-muted-foreground pt-3 text-sm"
                      value="resumo"
                    >
                      Visão geral da ação com prazo, responsáveis e prioridade.
                    </TabsContent>
                    <TabsContent
                      className="text-muted-foreground pt-3 text-sm"
                      value="conteudo"
                    >
                      Legenda, roteiro e aprovação de mídia para publicação.
                    </TabsContent>
                    <TabsContent
                      className="text-muted-foreground pt-3 text-sm"
                      value="arquivos"
                    >
                      Anexos enviados ao Cloudinary prontos para download.
                    </TabsContent>
                  </Tabs>

                  <Tabs defaultValue="geral">
                    <TabsList variant="line">
                      <TabsTrigger value="geral">Geral</TabsTrigger>
                      <TabsTrigger value="equipe">Equipe</TabsTrigger>
                      <TabsTrigger value="seguranca">Segurança</TabsTrigger>
                    </TabsList>
                    <TabsContent
                      className="text-muted-foreground pt-3 text-sm"
                      value="geral"
                    >
                      Variante <code className="font-mono text-xs">line</code>{" "}
                      para navegação secundária limpa.
                    </TabsContent>
                    <TabsContent
                      className="text-muted-foreground pt-3 text-sm"
                      value="equipe"
                    >
                      Gerencie membros e permissões do workspace.
                    </TabsContent>
                    <TabsContent
                      className="text-muted-foreground pt-3 text-sm"
                      value="seguranca"
                    >
                      Sessões ativas e políticas de acesso.
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Accordion</CardTitle>
                  <CardDescription>
                    Seções expansíveis para perguntas frequentes ou grupos de
                    configuração.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Accordion defaultValue={["item-1"]}>
                    <AccordionItem value="item-1">
                      <AccordionTrigger>
                        Como funcionam os 8 estilos do shadcn/ui?
                      </AccordionTrigger>
                      <AccordionContent>
                        Cada estilo (Maia, Vega, Nova, Lyra, Mira, Luma, Sera e
                        Rhea) ajusta espaçamentos, bordas, sombras e proporções
                        sem mudar a estrutura dos componentes.
                      </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="item-2">
                      <AccordionTrigger>
                        As fontes Google Fonts carregam automaticamente?
                      </AccordionTrigger>
                      <AccordionContent>
                        Sim. Ao escolher uma das 8 fontes no painel de
                        aparência, a folha de estilo é carregada sob demanda e
                        aplicada em títulos e textos.
                      </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="item-3">
                      <AccordionTrigger>
                        Posso restaurar o preset padrão?
                      </AccordionTrigger>
                      <AccordionContent>
                        Basta clicar em &ldquo;Resetar&rdquo; no topo do painel
                        de aparência para voltar ao preset padrão.
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* 8. Calendar & Chart Colors */}
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">
              Calendar &amp; Chart Colors
            </h2>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Calendar</CardTitle>
                  <CardDescription>
                    Data selecionada:{" "}
                    {selectedDate
                      ? selectedDate.toLocaleDateString("pt-BR")
                      : "nenhuma"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex justify-center">
                  <Calendar
                    className="rounded-md border border-border"
                    mode="single"
                    onSelect={setSelectedDate}
                    selected={selectedDate}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Chart Colors &amp; Progress</CardTitle>
                  <CardDescription>
                    Amostras das 5 cores de gráfico (--chart-1 a --chart-5) e
                    barra de progresso.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-5">
                  <div className="grid grid-cols-5 gap-2">
                    {CHART_SWATCHES.map((item) => (
                      <div
                        key={item.token}
                        className="flex flex-col overflow-hidden rounded-lg border border-border"
                      >
                        <div
                          className="h-14 w-full"
                          style={{ backgroundColor: `var(${item.token})` }}
                        />
                        <div className="p-2 text-center">
                          <div className="text-xs font-medium">{item.name}</div>
                          <div className="text-muted-foreground font-mono text-[10px]">
                            {item.value}%
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="text-muted-foreground flex items-center justify-between text-xs">
                      <span>Progresso da sprint</span>
                      <span className="font-mono tabular-nums">72%</span>
                    </div>
                    <Progress value={72} />
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* 9. Table & Card */}
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Table &amp; Card</h2>
            <Card>
              <CardHeader>
                <CardTitle>Ações Recentes</CardTitle>
                <CardDescription>
                  Exemplo de tabela responsiva dentro de um Card.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableCaption>
                    Lista demonstrativa de ações do estúdio.
                  </TableCaption>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-24">Código</TableHead>
                      <TableHead>Título</TableHead>
                      <TableHead>Parceiro</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Prioridade</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {SAMPLE_ACTIONS.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="text-muted-foreground font-mono text-xs">
                          {row.id}
                        </TableCell>
                        <TableCell className="font-medium">
                          {row.title}
                        </TableCell>
                        <TableCell>{row.partner}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{row.status}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge
                            variant={
                              row.priority === "Alta"
                                ? "destructive"
                                : "outline"
                            }
                          >
                            {row.priority}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </section>

          {/* 10. Avatar & AvatarGroup */}
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Avatar &amp; AvatarGroup</h2>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Escalas (xs, sm, default, lg)</CardTitle>
                  <CardDescription>
                    Recorte transparente em meia-lua sem borda branca.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  {(["xs", "sm", "default", "lg"] as const).map((size) => (
                    <div key={size} className="flex items-center gap-4">
                      <span className="w-16 font-mono text-xs text-muted-foreground">
                        {size}
                      </span>
                      <AvatarGroup>
                        <Avatar size={size}>
                          <AvatarFallback className="bg-amber-500 text-white">
                            CH
                          </AvatarFallback>
                        </Avatar>
                        <Avatar size={size}>
                          <AvatarFallback className="bg-sky-600 text-white">
                            MA
                          </AvatarFallback>
                        </Avatar>
                        <Avatar size={size}>
                          <AvatarFallback className="bg-emerald-600 text-white">
                            LU
                          </AvatarFallback>
                        </Avatar>
                        <AvatarGroupCount>+3</AvatarGroupCount>
                      </AvatarGroup>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Sobre superfícies coloridas</CardTitle>
                  <CardDescription>
                    O recorte deixa a cor do card aparecer entre os avatares.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <div
                    className="phase-surface flex items-center justify-between rounded-2xl p-4 ring-1"
                    style={
                      {
                        "--phase-color": "oklch(0.7049 0.1867 47.6)",
                      } as React.CSSProperties
                    }
                  >
                    <span className="text-sm font-medium">Fase suave</span>
                    <AvatarGroup>
                      <Avatar size="sm">
                        <AvatarFallback className="bg-neutral-900 text-white">
                          CN
                        </AvatarFallback>
                      </Avatar>
                      <Avatar size="sm">
                        <AvatarFallback className="bg-amber-600 text-white">
                          PK
                        </AvatarFallback>
                      </Avatar>
                      <AvatarGroupCount>+2</AvatarGroupCount>
                    </AvatarGroup>
                  </div>
                  <div className="late-surface flex items-center justify-between rounded-2xl p-4 ring-1">
                    <span className="text-sm font-medium">Ação atrasada</span>
                    <AvatarGroup>
                      <Avatar size="xs">
                        <AvatarFallback className="bg-neutral-900 text-white">
                          C
                        </AvatarFallback>
                      </Avatar>
                      <Avatar size="xs">
                        <AvatarFallback className="bg-rose-600 text-white">
                          M
                        </AvatarFallback>
                      </Avatar>
                      <AvatarGroupCount>+4</AvatarGroupCount>
                    </AvatarGroup>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* 11. Tooltip & Sonner Toast */}
          <section className="flex flex-col gap-4 pb-12">
            <h2 className="text-lg font-semibold">
              Tooltip &amp; Sonner Toast
            </h2>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Tooltip</CardTitle>
                  <CardDescription>
                    Dicas rápidas exibidas ao passar o mouse ou focar via
                    teclado.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                  <Tooltip>
                    <TooltipTrigger render={<Button variant="outline" />}>
                      <BellIcon />
                      Notificações
                    </TooltipTrigger>
                    <TooltipContent>
                      Você tem 3 avisos não lidos.
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger render={<Button variant="secondary" />}>
                      Atalho de busca
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      Pressione ⌘K para buscar em qualquer tela.
                    </TooltipContent>
                  </Tooltip>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Sonner Toast</CardTitle>
                  <CardDescription>
                    Dispare notificações efêmeras em diferentes estados.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  <Button
                    onClick={() =>
                      toast("Evento agendado", {
                        description: "Sexta-feira às 14h00.",
                      })
                    }
                    variant="outline"
                  >
                    Default
                  </Button>
                  <Button
                    onClick={() =>
                      toast.success("Publicação concluída com sucesso!")
                    }
                    variant="outline"
                  >
                    Success
                  </Button>
                  <Button
                    onClick={() =>
                      toast.info("Uma nova versão do tema está disponível.")
                    }
                    variant="outline"
                  >
                    Info
                  </Button>
                  <Button
                    onClick={() =>
                      toast.warning("Faltam 2 dias para o prazo da entrega.")
                    }
                    variant="outline"
                  >
                    Warning
                  </Button>
                  <Button
                    onClick={() =>
                      toast.error("Não foi possível concluir a operação.")
                    }
                    variant="destructive"
                  >
                    Error
                  </Button>
                </CardContent>
              </Card>
            </div>
          </section>
        </div>
      </div>
    </TooltipProvider>
  );
}
