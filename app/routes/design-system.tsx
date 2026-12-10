import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ptBR } from "date-fns/locale/pt-BR";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  ArrowLeftIcon,
  BellIcon,
  BoldIcon,
  CheckIcon,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  ItalicIcon,
  LayersIcon,
  PanelRightIcon,
  PlusIcon,
  ScanSearchIcon,
  SearchIcon,
  SendIcon,
  SettingsIcon,
  SparklesIcon,
  Trash2Icon,
  UnderlineIcon,
} from "lucide-react";
import { toast } from "sonner";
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
  ColorArea,
  ColorHueSlider,
  hexToHsb,
  hsbToHex,
  type HsbColor,
} from "~/components/ui/color-picker";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "~/components/ui/command";
import {
  Dialog,
  DialogBody,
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
import { Input } from "~/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupTextarea,
} from "~/components/ui/input-group";
import { Label } from "~/components/ui/label";
import {
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverDescription,
  PopoverFooter,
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
import { Skeleton } from "~/components/ui/skeleton";
import { Slider } from "~/components/ui/slider";
import { Switch } from "~/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Textarea } from "~/components/ui/textarea";
import { Toggle } from "~/components/ui/toggle";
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

const HEIGHT_TOKENS = [
  { name: "xs", token: "--h-xs", px: "24px", pad: "--px-xs (8px)" },
  { name: "sm", token: "--h-sm", px: "32px", pad: "--px-sm (14px)" },
  { name: "md (padrão)", token: "--h-md", px: "40px", pad: "--px-md (16px)" },
  { name: "lg", token: "--h-lg", px: "48px", pad: "--px-lg (20px)" },
  { name: "xl (tabs)", token: "--h-xl", px: "56px", pad: "—" },
] as const;

const SURFACE_TOKENS = [
  { name: "background", cls: "bg-background text-foreground border" },
  { name: "popover", cls: "bg-popover text-popover-foreground border" },
  { name: "card", cls: "bg-card text-card-foreground border" },
  { name: "muted", cls: "bg-muted text-muted-foreground" },
  { name: "secondary", cls: "bg-secondary text-secondary-foreground" },
  { name: "primary", cls: "bg-primary text-primary-foreground" },
  { name: "destructive", cls: "bg-destructive text-white" },
] as const;

const SLOT_RULES = [
  {
    container: "PopoverContent",
    defaultStyle: "p-(--pad-popover) gap-4",
    slots: "popover-header, popover-body, popover-footer, command",
    effect: "Zera gap e padding do pai; cada slot assume seu próprio padding.",
  },
  {
    container: "DialogContent",
    defaultStyle: "grid p-(--pad-dialog) gap-6",
    slots: "dialog-body",
    effect:
      "Vira flex-col max-h-[85dvh] gap-0 p-0; Header ganha border-b e Footer border-t.",
  },
  {
    container: "DropdownMenuContent",
    defaultStyle: "p-(--pad-popover)",
    slots: "dropdown-menu-group",
    effect:
      "Zera padding do pai; grupos recebem p-(--pad-popover) e separadores vão de ponta a ponta.",
  },
  {
    container: "Card",
    defaultStyle: "p-(--pad-card) gap-4",
    slots: "card-header, card-content, card-footer",
    effect: "Cada seção controla seu próprio espaçamento interno.",
  },
] as const;

const SAMPLE_ITEMS = [
  "CNVT — Agência",
  "Uzzina — Produto",
  "Studio Sol — Branding",
  "Café Aurora — Social",
  "Casa Nômade — Editorial",
  "Vértice Arquitetura",
  "Lumen Fotografia",
  "Atlas Consultoria",
  "Flora Botânica",
  "Maré Surf Club",
] as const;

const DAYS_OF_WEEK = [
  { id: "0", label: "Dom" },
  { id: "1", label: "Seg" },
  { id: "2", label: "Ter" },
  { id: "3", label: "Qua" },
  { id: "4", label: "Qui" },
  { id: "5", label: "Sex" },
  { id: "6", label: "Sáb" },
] as const;

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

function DesignSystemPage() {
  const [selectedRole, setSelectedRole] = useState("editor");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [planChoice, setPlanChoice] = useState("pro");
  const [sliderValue, setSliderValue] = useState(65);
  const [alignment, setAlignment] = useState<string[]>(["left"]);
  const [days, setDays] = useState<string[]>(["1", "3", "5"]);
  const [carefulReading, setCarefulReading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [menuShowStatus, setMenuShowStatus] = useState(true);
  const [menuDensity, setMenuDensity] = useState("comfortable");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    () => new Date(),
  );
  const [hsb, setHsb] = useState<HsbColor>(() => hexToHsb("#3b82f6"));
  const [selectedPartner, setSelectedPartner] = useState<string>(
    SAMPLE_ITEMS[0],
  );
  const [popKey, setPopKey] = useState(0);

  const hexColor = hsbToHex(hsb.h, hsb.s, hsb.b);

  return (
    <TooltipProvider>
      <div className="min-h-dvh bg-background text-foreground">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
          {/* Header */}
          <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <SparklesIcon className="size-5 text-primary" />
                <h1 className="text-2xl font-semibold tracking-tight">
                  UZZINA Design System
                </h1>
              </div>
              <p className="text-sm text-muted-foreground">
                Princípios de geometria, superfícies, auto-estruturação e
                primitivos oficiais sobre Base UI + Tailwind v4.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button render={<Link to="/app" />} size="sm" variant="outline">
                <ArrowLeftIcon data-icon="inline-start" />
                Voltar ao app
              </Button>
            </div>
          </header>

          {/* Navegação principal — abre em Princípios */}
          <Tabs defaultValue="principles">
            <TabsList className="no-scrollbar w-full justify-start overflow-x-auto">
              <TabsTrigger value="principles">Princípios</TabsTrigger>
              <TabsTrigger value="actions">Ações</TabsTrigger>
              <TabsTrigger value="inputs">Entradas</TabsTrigger>
              <TabsTrigger value="containers">
                Flutuantes & Containers
              </TabsTrigger>
              <TabsTrigger value="navigation">Navegação & Feedback</TabsTrigger>
              <TabsTrigger value="appearance">Aparência</TabsTrigger>
            </TabsList>

            {/* ───────────────────────── PRINCÍPIOS ───────────────────────── */}
            <TabsContent
              className="flex flex-col gap-10 pt-8"
              value="principles"
            >
              {/* 1. Geometria & Squircle */}
              <Section
                description="Grade base de 8px com corner-shape: squircle aplicado globalmente em * — exceção única para rounded-full, que usa corner-shape: round."
                title="1. Geometria & Squircle"
              >
                <div className="grid gap-4 md:grid-cols-3">
                  <Card>
                    <CardHeader>
                      <CardTitle>Squircle global</CardTitle>
                      <CardDescription>
                        <code>--corner-shape: squircle</code>
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex items-center gap-3">
                      <div className="grid size-16 place-content-center rounded-(--radius-base) bg-primary text-xs font-medium text-primary-foreground">
                        24px
                      </div>
                      <div className="grid size-16 place-content-center rounded-(--radius-popover) bg-secondary text-xs font-medium text-secondary-foreground">
                        32px
                      </div>
                      <div className="grid size-16 place-content-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
                        round
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Escala de raios (8px)</CardTitle>
                      <CardDescription>
                        Passo fixo de 8px entre níveis (squircle)
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-1.5 font-mono text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          --u-radius-sm
                        </span>
                        <span>16px</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          --radius-base
                        </span>
                        <span>24px</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          --radius-popover
                        </span>
                        <span>32px</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          --radius-card
                        </span>
                        <span>40px</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          --radius-dialog
                        </span>
                        <span>48px</span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Paddings de superfície</CardTitle>
                      <CardDescription>
                        Acoplados ao raio do container
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-1.5 font-mono text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          --pad-popover
                        </span>
                        <span>8px</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          --pad-card
                        </span>
                        <span>16px</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          --pad-dialog
                        </span>
                        <span>24px</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          --pad-item-x / y
                        </span>
                        <span>12px / 8px</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </Section>

              {/* 2. Raios concêntricos de dentro para fora */}
              <Section
                description="Fórmula: Raio externo = Raio interno (24px) + Padding. Cada superfície abraça diretamente o controle de 24px."
                title="2. Raios concêntricos (de dentro para fora)"
              >
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="flex flex-col gap-2">
                    <div className="rounded-(--radius-popover) border bg-popover p-(--pad-popover) shadow-sm">
                      <Button className="w-full">Controle · 24px</Button>
                    </div>
                    <div className="flex items-center justify-between px-1 font-mono text-xs text-muted-foreground">
                      <span>Popover · 32px</span>
                      <span>24 + pad 8px</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="rounded-(--radius-card) border bg-card p-(--pad-card)">
                      <Button className="w-full">Controle · 24px</Button>
                    </div>
                    <div className="flex items-center justify-between px-1 font-mono text-xs text-muted-foreground">
                      <span>Card · 40px</span>
                      <span>24 + pad 16px</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="rounded-(--radius-dialog) border bg-popover p-(--pad-dialog) shadow-sm">
                      <Button className="w-full">Controle · 24px</Button>
                    </div>
                    <div className="flex items-center justify-between px-1 font-mono text-xs text-muted-foreground">
                      <span>Dialog · 48px</span>
                      <span>24 + pad 24px</span>
                    </div>
                  </div>
                </div>
              </Section>

              {/* 3. Escala de alturas e alinhamento */}
              <Section
                description="Controles compartilham a mesma régua de alturas. Button, Input, InputGroup e Toggle padrão medem exatamente 40px (--h-md)."
                title="3. Escala de controles"
              >
                <div className="grid gap-4 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Tokens de altura</CardTitle>
                      <CardDescription>
                        Progressão de 8px em 8px
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2">
                      {HEIGHT_TOKENS.map((item) => (
                        <div
                          className="flex items-center gap-3 text-xs"
                          key={item.token}
                        >
                          <span className="w-24 font-medium">{item.name}</span>
                          <div
                            className="flex flex-1 items-center rounded-(--u-radius-sm) bg-secondary px-3 font-mono text-secondary-foreground"
                            style={{ height: `var(${item.token})` }}
                          >
                            {item.token} · {item.px}
                          </div>
                          <span className="hidden w-28 text-right font-mono text-muted-foreground sm:inline">
                            {item.pad}
                          </span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Alinhamento lado a lado (40px)</CardTitle>
                      <CardDescription>
                        Sem overrides de altura manual
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          className="max-w-44"
                          placeholder="Input padrão"
                        />
                        <Button variant="outline">Outline</Button>
                        <Button>Primário</Button>
                        <Toggle aria-label="Negrito" variant="secondary">
                          <BoldIcon />
                        </Toggle>
                      </div>
                      <InputGroup>
                        <InputGroupAddon align="inline-start">
                          <SearchIcon />
                        </InputGroupAddon>
                        <InputGroupInput placeholder="InputGroup (40px)" />
                        <InputGroupAddon align="inline-end">
                          <InputGroupButton>Buscar</InputGroupButton>
                        </InputGroupAddon>
                      </InputGroup>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button size="xs" variant="secondary">
                          xs · 24
                        </Button>
                        <Button size="sm" variant="secondary">
                          sm · 32
                        </Button>
                        <Button size="default" variant="secondary">
                          default · 40
                        </Button>
                        <Button size="lg" variant="secondary">
                          lg · 48
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </Section>

              {/* 4. Regra has-data-[slot=...] */}
              <Section
                description="Containers aplicam seu próprio padding quando usados de forma simples. Ao receberem sub-slots estruturados, o CSS via has-data-[slot=...] zera automaticamente o padding e o gap do pai — sem precisar passar p-0."
                title="4. Auto-estruturação com has-data-[slot=...]"
              >
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="grid gap-3">
                    {SLOT_RULES.map((rule) => (
                      <div
                        className="flex flex-col gap-1 rounded-(--radius-base) border bg-card p-4"
                        key={rule.container}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-sm font-semibold">
                            {rule.container}
                          </span>
                          <Badge variant="secondary">{rule.defaultStyle}</Badge>
                        </div>
                        <p className="font-mono text-xs text-muted-foreground">
                          detecta: {rule.slots}
                        </p>
                        <p className="text-sm text-foreground/80">
                          {rule.effect}
                        </p>
                      </div>
                    ))}
                  </div>

                  <Card>
                    <CardHeader>
                      <CardTitle>
                        Teste ao vivo: Popover simples vs estruturado
                      </CardTitle>
                      <CardDescription>
                        Ambos usam o mesmo <code>&lt;PopoverContent&gt;</code>{" "}
                        sem <code>className</code>
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center gap-3">
                      <Popover>
                        <PopoverTrigger render={<Button variant="outline" />}>
                          Popover simples
                        </PopoverTrigger>
                        <PopoverContent size="sm">
                          <p className="text-sm">
                            Sem Header/Body/Footer: o próprio{" "}
                            <code>PopoverContent</code> mantém{" "}
                            <code>p-(--pad-popover)</code> (8px).
                          </p>
                        </PopoverContent>
                      </Popover>

                      <Popover>
                        <PopoverTrigger render={<Button variant="secondary" />}>
                          Popover estruturado
                        </PopoverTrigger>
                        <PopoverContent size="default">
                          <PopoverHeader>
                            <PopoverTitle>Cabeçalho fixo</PopoverTitle>
                            <PopoverDescription>
                              Pai zerou p-0 automaticamente
                            </PopoverDescription>
                          </PopoverHeader>
                          <PopoverBody>
                            <p className="text-sm">
                              O padding agora pertence ao{" "}
                              <code>PopoverBody</code>.
                            </p>
                          </PopoverBody>
                          <PopoverFooter>
                            <span className="text-xs text-muted-foreground">
                              Rodapé com border-t
                            </span>
                          </PopoverFooter>
                        </PopoverContent>
                      </Popover>

                      <Popover>
                        <PopoverTrigger render={<Button variant="outline" />}>
                          Popover + Command
                        </PopoverTrigger>
                        <PopoverContent size="default">
                          <Command>
                            <CommandInput placeholder="Filtrar..." />
                            <CommandList>
                              <CommandEmpty>Nada encontrado.</CommandEmpty>
                              <CommandGroup>
                                {SAMPLE_ITEMS.slice(0, 5).map((item) => (
                                  <CommandItem key={item} value={item}>
                                    {item}
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </CardContent>
                  </Card>
                </div>
              </Section>

              {/* 5. Superfícies & Cores */}
              <Section
                description="Tokens semânticos em OKLCH. Troque o tema na aba Aparência para ver todos os valores responderem ao vivo."
                title="5. Superfícies, cores e foco"
              >
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                  {SURFACE_TOKENS.map((surface) => (
                    <div
                      className={`flex h-24 flex-col justify-between rounded-(--radius-base) p-3 ${surface.cls}`}
                      key={surface.name}
                    >
                      <LayersIcon className="size-4 opacity-60" />
                      <span className="font-mono text-xs font-medium">
                        {surface.name}
                      </span>
                    </div>
                  ))}
                </div>
              </Section>

              {/* 6. Rolagem & Movimento */}
              <Section
                description="scroll-fade em CSS puro (animation-timeline: scroll), shimmer para estados de IA e curva --ease-out respeitando prefers-reduced-motion."
                title="6. Rolagem e movimento"
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>scroll-fade scroll-fade-6</CardTitle>
                      <CardDescription>
                        Role a lista abaixo: o esmaecido aparece só onde existe
                        conteúdo oculto
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="no-scrollbar flex max-h-44 scroll-fade flex-col gap-1 overflow-y-auto scroll-fade-6">
                        {SAMPLE_ITEMS.map((item) => (
                          <div
                            className="rounded-(--u-radius-sm) bg-muted/60 px-3 py-2 text-sm"
                            key={item}
                          >
                            {item}
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Micro-estados</CardTitle>
                      <CardDescription>
                        <code>shimmer</code> e <code>animate-pop</code>
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                      <div className="rounded-(--radius-base) bg-muted/50 px-4 py-3">
                        <span className="shimmer text-sm font-medium">
                          Gerando sugestões de planejamento com IA…
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Button
                          onClick={() => setPopKey((k) => k + 1)}
                          size="sm"
                          variant="secondary"
                        >
                          Disparar animate-pop
                        </Button>
                        <span
                          className="inline-flex size-8 animate-pop items-center justify-center rounded-full bg-primary text-primary-foreground"
                          key={popKey}
                        >
                          <CheckIcon className="size-4" />
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </Section>
            </TabsContent>

            {/* ───────────────────────── AÇÕES ───────────────────────── */}
            <TabsContent className="flex flex-col gap-8 pt-8" value="actions">
              <Section
                description="Variantes e tamanhos oficiais de Button."
                title="Button"
              >
                <Card>
                  <CardContent className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button>Default</Button>
                      <Button variant="secondary">Secondary</Button>
                      <Button variant="outline">Outline</Button>
                      <Button variant="ghost">Ghost</Button>
                      <Button variant="destructive">Destructive</Button>
                      <Button variant="link">Link</Button>
                    </div>
                    <Separator />
                    <div className="flex flex-wrap items-center gap-2">
                      <Button size="xs">Extra Small</Button>
                      <Button size="sm">Small</Button>
                      <Button size="default">Default</Button>
                      <Button size="lg">Large</Button>
                      <Button
                        aria-label="Adicionar"
                        size="icon-xs"
                        variant="outline"
                      >
                        <PlusIcon />
                      </Button>
                      <Button
                        aria-label="Adicionar"
                        size="icon-sm"
                        variant="outline"
                      >
                        <PlusIcon />
                      </Button>
                      <Button
                        aria-label="Adicionar"
                        size="icon"
                        variant="outline"
                      >
                        <PlusIcon />
                      </Button>
                      <Button
                        aria-label="Adicionar"
                        size="icon-lg"
                        variant="outline"
                      >
                        <PlusIcon />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </Section>

              <Section
                description="Toggle individual (incluindo secondary e icon-sm) e ToggleGroup com seleção única ou múltipla."
                title="Toggle & ToggleGroup"
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Toggle</CardTitle>
                      <CardDescription>
                        default, outline, secondary e icon-sm
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center gap-2">
                      <Toggle aria-label="Negrito">
                        <BoldIcon />
                      </Toggle>
                      <Toggle aria-label="Itálico" variant="outline">
                        <ItalicIcon />
                      </Toggle>
                      <Toggle aria-label="Sublinhado" variant="secondary">
                        <UnderlineIcon />
                      </Toggle>
                      <Toggle
                        aria-label="Leitura cuidadosa"
                        onPressedChange={setCarefulReading}
                        pressed={carefulReading}
                        size="icon-sm"
                        variant="outline"
                      >
                        <ScanSearchIcon />
                      </Toggle>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>ToggleGroup</CardTitle>
                      <CardDescription>
                        Alinhamento (único) e dias da semana (múltiplo)
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                      <ToggleGroup
                        onValueChange={(values) =>
                          setAlignment(values.map(String))
                        }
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

                      <ToggleGroup
                        className="w-full flex-wrap"
                        multiple
                        onValueChange={(values) => setDays(values.map(String))}
                        value={days}
                        variant="secondary"
                      >
                        {DAYS_OF_WEEK.map((day) => (
                          <ToggleGroupItem
                            className="flex-1 px-2"
                            key={day.id}
                            value={day.id}
                          >
                            {day.label}
                          </ToggleGroupItem>
                        ))}
                      </ToggleGroup>
                    </CardContent>
                  </Card>
                </div>
              </Section>

              <Section description="Badges de estado e rótulo." title="Badge">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>Default</Badge>
                  <Badge variant="secondary">Secondary</Badge>
                  <Badge variant="outline">Outline</Badge>
                  <Badge variant="destructive">Destructive</Badge>
                </div>
              </Section>
            </TabsContent>

            {/* ───────────────────────── ENTRADAS ───────────────────────── */}
            <TabsContent className="flex flex-col gap-8 pt-8" value="inputs">
              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Input & InputGroup</CardTitle>
                    <CardDescription>
                      Addons inline-start, inline-end e block-end com
                      InputGroupTextarea
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    <Input placeholder="Campo de texto padrão (40px)" />

                    <InputGroup>
                      <InputGroupAddon align="inline-start">
                        <SearchIcon />
                      </InputGroupAddon>
                      <InputGroupInput placeholder="Buscar com ícone..." />
                    </InputGroup>

                    <InputGroup>
                      <InputGroupInput
                        defaultValue="segredo123"
                        type={showPassword ? "text" : "password"}
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          aria-label="Alternar visibilidade"
                          onClick={() => setShowPassword((v) => !v)}
                          size="icon-xs"
                        >
                          {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>

                    <InputGroup>
                      <InputGroupTextarea
                        className="min-h-20"
                        placeholder="Escreva uma observação..."
                      />
                      <InputGroupAddon
                        align="block-end"
                        className="justify-between"
                      >
                        <span className="text-xs text-muted-foreground">
                          InputGroupTextarea + block-end
                        </span>
                        <Button size="sm" type="button">
                          Enviar
                          <SendIcon className="size-3.5" />
                        </Button>
                      </InputGroupAddon>
                    </InputGroup>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Select, Textarea e Controles</CardTitle>
                    <CardDescription>
                      Checkbox, Switch, RadioGroup e Slider
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    <Select
                      onValueChange={(v) => setSelectedRole(String(v))}
                      value={selectedRole}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione um papel" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Administrador</SelectItem>
                        <SelectItem value="editor">Editor</SelectItem>
                        <SelectItem value="viewer">Visualizador</SelectItem>
                      </SelectContent>
                    </Select>

                    <Textarea
                      className="min-h-20"
                      placeholder="Textarea independente..."
                    />

                    <div className="flex flex-wrap items-center gap-6">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          checked={termsAccepted}
                          id="ds-check"
                          onCheckedChange={(v) => setTermsAccepted(Boolean(v))}
                        />
                        <Label htmlFor="ds-check">Checkbox ativo</Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={notificationsEnabled}
                          id="ds-switch"
                          onCheckedChange={setNotificationsEnabled}
                        />
                        <Label htmlFor="ds-switch">Notificações</Label>
                      </div>
                    </div>

                    <RadioGroup
                      className="flex flex-wrap gap-4"
                      onValueChange={(v) => setPlanChoice(String(v))}
                      value={planChoice}
                    >
                      <div className="flex items-center gap-2">
                        <RadioGroupItem id="ds-plan-free" value="free" />
                        <Label htmlFor="ds-plan-free">Essencial</Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <RadioGroupItem id="ds-plan-pro" value="pro" />
                        <Label htmlFor="ds-plan-pro">Profissional</Label>
                      </div>
                    </RadioGroup>

                    <div className="flex flex-col gap-2">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Slider</span>
                        <span className="font-mono">{sliderValue}%</span>
                      </div>
                      <Slider
                        max={100}
                        onValueChange={(val) =>
                          setSliderValue(Array.isArray(val) ? val[0] : val)
                        }
                        value={[sliderValue]}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>ColorArea & ColorHueSlider</CardTitle>
                    <CardDescription>
                      Primitivo próprio sem dependências externas ·{" "}
                      <span className="font-mono uppercase">{hexColor}</span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <ColorArea
                      brightness={hsb.b}
                      className="h-40"
                      hue={hsb.h}
                      onChange={({ s, b }) =>
                        setHsb((prev) => ({ ...prev, s, b }))
                      }
                      saturation={hsb.s}
                    />
                    <ColorHueSlider
                      hue={hsb.h}
                      onChange={(h) => setHsb((prev) => ({ ...prev, h }))}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Calendar</CardTitle>
                    <CardDescription>
                      react-day-picker padronizado com locale pt-BR
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex justify-center">
                    <Calendar
                      locale={ptBR}
                      mode="single"
                      onSelect={setSelectedDate}
                      selected={selectedDate}
                    />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* ───────────────────────── CONTAINERS ───────────────────────── */}
            <TabsContent
              className="flex flex-col gap-8 pt-8"
              value="containers"
            >
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Command (com scroll-fade)</CardTitle>
                    <CardDescription>
                      Selecionado: <strong>{selectedPartner}</strong>
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-hidden rounded-(--radius-popover) border">
                      <Command>
                        <CommandInput placeholder="Buscar parceiro..." />
                        <CommandList>
                          <CommandEmpty>Nenhum item encontrado.</CommandEmpty>
                          <CommandGroup heading="Parceiros">
                            {SAMPLE_ITEMS.map((item) => (
                              <CommandItem
                                data-checked={
                                  selectedPartner === item ? "true" : undefined
                                }
                                key={item}
                                onSelect={() => setSelectedPartner(item)}
                                value={item}
                              >
                                {item}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Flutuantes & Modais</CardTitle>
                    <CardDescription>
                      DropdownMenu, Dialog (com size + DialogBody), AlertDialog,
                      Sheet e Tooltip
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-wrap items-center gap-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={<Button variant="outline" />}
                      >
                        <SettingsIcon data-icon="inline-start" />
                        DropdownMenu
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuGroup>
                          <DropdownMenuLabel>Ações rápidas</DropdownMenuLabel>
                          <DropdownMenuItem>
                            <CopyIcon />
                            Duplicar
                            <DropdownMenuShortcut>⌘D</DropdownMenuShortcut>
                          </DropdownMenuItem>
                          <DropdownMenuCheckboxItem
                            checked={menuShowStatus}
                            onCheckedChange={setMenuShowStatus}
                          >
                            Mostrar status
                          </DropdownMenuCheckboxItem>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                          <DropdownMenuLabel>Densidade</DropdownMenuLabel>
                          <DropdownMenuRadioGroup
                            onValueChange={setMenuDensity}
                            value={menuDensity}
                          >
                            <DropdownMenuRadioItem value="compact">
                              Compacto
                            </DropdownMenuRadioItem>
                            <DropdownMenuRadioItem value="comfortable">
                              Confortável
                            </DropdownMenuRadioItem>
                          </DropdownMenuRadioGroup>
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <Dialog>
                      <DialogTrigger render={<Button variant="secondary" />}>
                        Dialog (size="lg")
                      </DialogTrigger>
                      <DialogContent size="lg">
                        <DialogHeader>
                          <DialogTitle>Dialog estruturado</DialogTitle>
                          <DialogDescription>
                            Quando há DialogBody, o cabeçalho ganha border-b, o
                            rodapé border-t e o corpo rola sozinho.
                          </DialogDescription>
                        </DialogHeader>
                        <DialogBody className="flex flex-col gap-3">
                          {SAMPLE_ITEMS.map((item) => (
                            <div
                              className="rounded-(--u-radius-sm) bg-muted/50 px-3 py-2 text-sm"
                              key={item}
                            >
                              {item}
                            </div>
                          ))}
                        </DialogBody>
                        <DialogFooter>
                          <DialogClose render={<Button variant="outline" />}>
                            Fechar
                          </DialogClose>
                          <DialogClose render={<Button />}>
                            Confirmar
                          </DialogClose>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    <AlertDialog>
                      <AlertDialogTrigger
                        render={<Button variant="destructive" />}
                      >
                        <Trash2Icon data-icon="inline-start" />
                        AlertDialog
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Confirmar ação?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação é apenas uma demonstração do componente
                            AlertDialog.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction>Confirmar</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>

                    <Sheet>
                      <SheetTrigger render={<Button variant="outline" />}>
                        <PanelRightIcon data-icon="inline-start" />
                        Sheet
                      </SheetTrigger>
                      <SheetContent>
                        <SheetHeader>
                          <SheetTitle>Painel lateral</SheetTitle>
                          <SheetDescription>
                            Usado para fluxos secundários sem sair da tela.
                          </SheetDescription>
                        </SheetHeader>
                        <div className="flex-1 px-4 text-sm text-muted-foreground">
                          Conteúdo do Sheet.
                        </div>
                        <SheetFooter>
                          <SheetClose render={<Button variant="outline" />}>
                            Fechar
                          </SheetClose>
                        </SheetFooter>
                      </SheetContent>
                    </Sheet>

                    <Tooltip>
                      <TooltipTrigger render={<Button variant="ghost" />}>
                        Tooltip
                      </TooltipTrigger>
                      <TooltipContent>
                        Dica contextual com foco acessível
                      </TooltipContent>
                    </Tooltip>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* ───────────────────────── NAVEGAÇÃO & FEEDBACK ───────────────────────── */}
            <TabsContent
              className="flex flex-col gap-8 pt-8"
              value="navigation"
            >
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Tabs (horizontal e vertical)</CardTitle>
                    <CardDescription>
                      Estilo único em linha, com indicador sobre a borda
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-6">
                    <Tabs defaultValue="geral">
                      <TabsList>
                        <TabsTrigger value="geral">Geral</TabsTrigger>
                        <TabsTrigger value="equipe">Equipe</TabsTrigger>
                        <TabsTrigger value="seguranca">Segurança</TabsTrigger>
                      </TabsList>
                      <TabsContent
                        className="pt-3 text-sm text-muted-foreground"
                        value="geral"
                      >
                        Aba horizontal padrão.
                      </TabsContent>
                      <TabsContent
                        className="pt-3 text-sm text-muted-foreground"
                        value="equipe"
                      >
                        Conteúdo de equipe.
                      </TabsContent>
                      <TabsContent
                        className="pt-3 text-sm text-muted-foreground"
                        value="seguranca"
                      >
                        Conteúdo de segurança.
                      </TabsContent>
                    </Tabs>

                    <Separator />

                    <Tabs defaultValue="perfil" orientation="vertical">
                      <TabsList>
                        <TabsTrigger value="perfil">Perfil</TabsTrigger>
                        <TabsTrigger value="notificacoes">
                          Notificações
                        </TabsTrigger>
                        <TabsTrigger value="integracoes">
                          Integrações
                        </TabsTrigger>
                      </TabsList>
                      <TabsContent
                        className="pl-4 text-sm text-muted-foreground"
                        value="perfil"
                      >
                        Aba vertical com indicador na borda direita.
                      </TabsContent>
                      <TabsContent
                        className="pl-4 text-sm text-muted-foreground"
                        value="notificacoes"
                      >
                        Preferências de notificação.
                      </TabsContent>
                      <TabsContent
                        className="pl-4 text-sm text-muted-foreground"
                        value="integracoes"
                      >
                        Conexões externas.
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Avatar, Toast, Progress e Skeleton</CardTitle>
                    <CardDescription>
                      AvatarGroup com recorte crescente transparente
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-5">
                    <AvatarGroup>
                      <Avatar>
                        <AvatarFallback>CS</AvatarFallback>
                      </Avatar>
                      <Avatar>
                        <AvatarFallback>AM</AvatarFallback>
                      </Avatar>
                      <Avatar>
                        <AvatarFallback>LP</AvatarFallback>
                      </Avatar>
                      <AvatarGroupCount>+4</AvatarGroupCount>
                    </AvatarGroup>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={() =>
                          toast.success("Alterações salvas com sucesso.")
                        }
                        size="sm"
                        variant="secondary"
                      >
                        <BellIcon data-icon="inline-start" />
                        Toast sucesso
                      </Button>
                      <Button
                        onClick={() =>
                          toast.error("Não foi possível concluir a operação.")
                        }
                        size="sm"
                        variant="outline"
                      >
                        Toast erro
                      </Button>
                    </div>

                    <div className="flex flex-col gap-2">
                      <span className="text-xs text-muted-foreground">
                        Progress (68%)
                      </span>
                      <Progress value={68} />
                    </div>

                    <div className="flex items-center gap-3">
                      <Skeleton className="size-10 rounded-full" />
                      <div className="flex flex-1 flex-col gap-2">
                        <Skeleton className="h-3.5 w-2/3" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* ───────────────────────── APARÊNCIA ───────────────────────── */}
            <TabsContent className="pt-8" value="appearance">
              <UAppearancePanel />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </TooltipProvider>
  );
}
