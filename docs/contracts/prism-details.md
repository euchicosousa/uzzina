# Contratos: detalhes do design system Prism e da galeria /ui

> Movido de `AGENTS.md` em 07/11/2026 (ticket DOC-01), sem reescrever as regras. O `AGENTS.md` aponta para este documento. Ao mudar um contrato desta área, atualize-o aqui.

Leia antes de mexer em foco, movimento, abas, containers flutuantes, nomes acessíveis de controles ou na galeria `/ui`. A escala de controles, os tokens e as regras gerais ficam no `AGENTS.md`.

## Galeria /ui

- Galeria `/ui`: use `UzzinaLoaderSection` como referência para exemplos UZZINA. O componente fica em `app/components/uzzina/` e começa com `U`; use seu nome exato no menu e no título. Monte exemplos interativos com `GallerySection`, `GalleryItem` e `PropsPlayground`: o componente vai em `preview` e os controles de props vão no painel lateral.

`/ui` reúne tokens, componentes Prism e componentes Uzzina em três abas; as seções de componentes Prism (24) e componentes Uzzina seguem ordem alfabética, sem prefixo "Prism" nos títulos; cada componente é exposto com playground interativo de propriedades (`PropsPlayground`). Novas seções ficam em app/components/ui-sections e são integradas à rota.

## Movimento

Movimento: tokens em `@theme` de `app/tailwind.css` — `duration-motion-fast/base/slow` (150/200/300ms; namespace `--transition-duration-*` no Tailwind 4.3) e `ease-motion-standard`/`ease-motion-exit`. Overlays Prism (popover, select, combobox, menu, diálogo) animam com `data-entering:animate-overlay-pop-in` / `data-exiting:animate-overlay-pop-out` (fundo do diálogo: `overlay-fade-*`), 200ms entrada e 150ms saída, sempre com `motion-reduce:animate-none`; são CSS animations para o React Aria aguardar a saída. Não há plugin `tw-animate-css`: classes `animate-in`/`zoom-in-*` não funcionam. Expansões usam `grid-rows-[0fr]`→`[1fr]` em vez de `max-height`.

## Estados, ícones e verificação

Use estados React Aria data-[hovered], data-[pressed], data-[focused] e data-[disabled]. Ícones Lucide novos seguem sufixo Icon; botões definem tamanho padrão e focus ring. PrismInput aplica foco/erro ao Group que inclui prefixo/sufixo. PrismAlert reúne ícone, título e descrição por variante. Componente composto precisa de verificação própria de foco/teclado, além das garantias dos primitivos.

- Itens do `PrismSelect` mostram foco de teclado com `bg-secondary`, sem anel. O visto continua indicando a opção selecionada.

Padrão oficial de campos de entrada (`PrismInput`, `Textarea`, `PrismColorField`, `PrismTimeField`, `Select`, `Combobox`, `InputGroup`):

- **Placeholder:** padronizado em `placeholder:text-foreground/40` (e `data-placeholder:text-foreground/40`), único em claro e escuro, sem duplicidade de regras dark.
- **Estado de Erro (`aria-invalid`):** padronizado em `aria-invalid:bg-error-background aria-invalid:text-error-foreground aria-invalid:border-error aria-invalid:ring-error-background`. Em foco visível, o contorno externo de 3 px usa `--color-error`; em grupos de entrada, a cor é aplicada ao grupo focado quando um campo filho está inválido. Botões e alternadores sem fundo de erro aplicam `aria-invalid:border-error aria-invalid:ring-error-background`. Substitui todas as opacidades manuais antigas (`ring-error/20`, `/30` ou `/40`) pelo token semântico nativo `ring-error-background`.
- **Fundos semânticos 100% opacos:** tokens `--color-*-background` (error, warning, success, info) são gerados por `color-mix(in oklab, ...)` sobre o fundo da página `var(--background)` (10% no modo claro e 30% no escuro, DS21/DS25), garantindo superfícies sólidas e opacas que impedem o vazamento visual de elementos subjacentes em toasts (`sonner`), alertas (`PrismAlert`) e badges. Misturas entre duas cores opacas (`--color-*-background`, `phase-surface` e `phase-vivid`) usam **`in oklab`** — não `in srgb` (que acinzenta o tom intermediário) nem `in oklch` (que desloca o matiz quando uma das cores é neutra/azulada, como o fundo no Carbono).

- **Sombra colorida da paleta (DS14, 12/11/2026):** toda sombra de elevação (`shadow-xs/sm/md/lg/xl/2xl`, `shadow-toast`) usa a cor de sombra da paleta. Cada paleta define `shadowColor` e `shadowOpacity` obrigatórios em `light` e em `dark` (`app/lib/palettes.ts`); `palette-vars.ts` grava `--shadow-color-override`, `--dark-shadow-color-override` e as opacidades equivalentes, sempre, independentemente do relevo dos itens da Ação. `app/tailwind.css` deriva `--shadow-tint` e `--shadow-alpha` por modo e redefine os tamanhos do Tailwind com as mesmas geometrias (xs 0,6×, sm 0,8×, md e lg 1×, 2xl 2,5×). O relevo dos itens da Ação controla só o acabamento dos itens da Ação. Avisos de sucesso, erro, aviso e informação (Sonner) mantêm a sombra colorida semântica; o aviso padrão segue a paleta. As bolinhas do seletor de cor (quadrado e barra de matiz) também usam a sombra da paleta, e o fundo escurecido atrás de diálogos, busca e painéis laterais usa `bg-overlay` (a mesma cor de sombra da paleta a 30%, em vez de `bg-black/30`). Sombras de legibilidade (`image-icon` e texto sobre mídia) não entram.
- **Bordas do `PrismButton` acompanham o fundo (DS18, 13/11/2026):** cada variante pinta borda e fundo de forma coerente, para que dois botões encostados não formem linha. `default`: no hover, fundo e borda recebem a mesma cor opaca, `color-mix(in oklab, var(--primary), var(--background) 20%)`; não usar `bg-primary/80`, que deixava um contorno escuro. A mistura é em `oklab`: em `oklch` o branco desloca o matiz. `secondary`: borda da cor do fundo (`border-secondary`, commit `e304288`). `ghost`: `bg-clip-border`, o fundo de hover vai até a borda transparente, sem sobra de 1px. `outline`: borda cinza opaca. Commit `a00ef0e`.
- **Variantes têm uma fonte só: o `PrismButton` (DS18, 13/11/2026).** `button.tsx` exporta `buttonVariantClasses` e `buttonSelectedClasses`; o `PrismToggle` usa as variantes `ghost`, `outline` e `secondary` do botão e só acrescenta o selecionado (ghost/outline: fundo `secondary`; secondary: visual do botão `default`, hover incluído). O toggle `default` é apelido de `ghost`. Não recriar estilos de variante no toggle: corrija no botão.
- **Grupos (DS18, 13/11/2026).** Cantos internos retos e raio do tamanho só nas pontas (`--group-radius`). O puxão de 1px (bordas sobrepostas) existe só onde a borda é opaca: `default` e `outline` no `PrismButtonGroup`, `outline` no `PrismToggleGroup`; secondary e ghost ficam lado a lado, sem sobreposição, para que fundos translúcidos não formem linha. A regra lê o `data-variant` de cada filho, sem configuração por tela. `PrismButtonGroup`: `attached` (padrão) junto; `attached={false}` põe 1px de respiro só após itens default e secondary (outline e ghost ficam sempre juntos). `PrismToggleGroup`: outline e secondary juntos por padrão, `attached={false}` separa por 4px; ghost sempre separado por 4px. O `spacing` numérico saiu. `PrismInputGroup` não segue essa regra (caixa única). Na gaveta, os grupos de IA usam `attached={false}` sem `PrismButtonGroupSeparator`.
- **Controles sobre imagem (12/11/2026):** ícones sobrepostos a imagem ou miniatura (alça de arrastar, caixa de seleção, estado) não têm fundo; são brancos com sombra que acompanha o desenho do ícone, por filtro `drop-shadow` (não `shadow-*`, que sombreia a caixa). Uso restrito a espaços de imagem. Cor invertida (`mix-blend-mode: difference`) foi testada na simulação do IA-M08 e descartada: some sobre tons médios e muda de cor a cada imagem. A classe `image-icon` (`app/tailwind.css`: texto/ícone branco e `filter: drop-shadow` no `svg`, sem fundo) foi criada no IA-M08 e vale para a alça e a caixa de seleção do `FileManagerDialog`; a galeria `/ui` (foco) mostra a réplica sobre branco, preto, cinza e âmbar. Ainda falta conferir a legibilidade no navegador sobre imagem branca, preta, cinza médio e foto.

## Opacidade dos ícones

Escolha a opacidade pela função do ícone.

| Opacidade | Uso |
| --- | --- |
| **10%** | Ícone decorativo de fundo, como o ícone grande do `PrismAlert`. |
| **20%** | Indicador de ausência de conteúdo, como a imagem indisponível na prévia e nas miniaturas. |
| **60%** | Ícone de controle ou navegação, como busca, filtro e edição. |
| **100%** | Visto que confirma uma opção selecionada. |

## Ordem de ícone e texto

Regra do proprietário (DS05, decisão final de 11/11/2026): a posição do ícone segue a função do controle.

- **Contexto ou entidade (substantivo): ícone à esquerda.** Exemplos: tipo de visualização, ordenação, pessoas.
- **Ação ou disparo (verbo): ícone à direita.** Exemplos: Salvar, Publicar, Concluir, Gerar proposta com IA, WhatsApp.
- **Criar, adicionar ou novo: sempre o "+" (`PlusIcon`) à direita do texto.** Vale para Nova Ação e para Novo Usuário, Novo Cliente e Novo Parceiro no Admin, que são botões padrão (não ghost).
- **Menus com abertura:** contexto à esquerda e seta à direita (`[⊞ Visualizar ⌄]`).
- **Navegação direcional:** pelo sentido físico. Voltar ← à esquerda; Avançar → e links externos ↗ à direita.
- **Abas:** texto puro; se houver um ícone especial, fica à esquerda.
- **Itens de menu e de comando** (Header, busca global) mantêm o ícone à esquerda: são itens de lista, não botões. Itens de menu de criação também usam "+".
- **Selo de data comemorativa no calendário:** só o ponto colorido; o ícone de corrente foi retirado de propósito (pequeno demais). A vinculação ao parceiro aparece pelo fundo azul do selo (as não vinculadas ficam apagadas) e por texto oculto para leitor de tela.
- **Texto escondido em tela pequena** (ex.: Visualizar, Ordenar, Exibir em `UViewOptions`): o botão precisa de `aria-label` que contenha o texto visível ("Visualizar ações", "Ordenar ações", "Exibir campos"). A prop opcional `context` acrescenta " (contexto)" se houver dois no mesmo ecrã.
- O espaçamento vem do `gap` do botão, sem margens manuais no ícone.

## Anel de foco e exceções

O foco visível usa um contorno sólido de 3 px na cor primária e offset zero. Quando o alvo tem `aria-invalid="true"`, o contorno externo usa `--color-error`. A variante `default` do `PrismButton` mantém offset de 2 px, aplicado por `data-variant` em todos os usos dessa variante. A regra em `app/tailwind.css` cobre o foco nativo e o alvo visual delegado pelo React Aria, como itens de listas, caixas de seleção, calendários e controles deslizantes. Grupos de entrada e editores compostos mostram o mesmo contorno no componente que representa o campo; em grupo de entrada, erro no campo focado colore o contorno do grupo. Variações intencionais com foco por fundo: título e descrição Tiptap da gaveta (`bg-card`), legenda do Instagram (`bg-secondary`), itens do `PrismSelect` (`bg-secondary`), abas e botão de fechar dentro da gaveta (`bg-secondary`). Esses alvos não recebem um segundo anel. Na edição direta do título no cartão ou na linha do ActionItem, o campo usa o cursor de texto como indicação de edição. O botão que abre a edição mantém o contorno de teclado. Quando `:focus-visible` ou `data-focus-visible` está ativo, regras de hover não acrescentam fundo ao mesmo alvo; isso também vale se o ponteiro permanecer sobre o item durante a navegação pelo teclado. O hover volta a mostrar seu fundo quando o foco visível de teclado sai. Seleção, estado aberto e cores semânticas permanecem como estados próprios. Nos itens do menu Prism, o React Aria indica o foco de teclado com `data-focus-visible`. No menu do avatar, o visto identifica o tema e a paleta em uso. A coluna de campos no comparador de conflito mantém seu Tab stop. Ícones mantêm as regras de opacidade em repouso e seleção.

## Acessibilidade de controles de ícone e RichTextEditor

Controles de ícone recebem nomes em português nos consumidores, conforme ação/estado. `RichTextEditor` encaminha `id`/`aria-labelledby` opcionais ao contenteditable real; rótulos de Contexto/Tom focam esse editor, sem IDs duplicados nos inputs ocultos. Contato de Lead usa um único link estilizado por `buttonVariants`, sem botão interativo aninhado.

A barra do `RichTextEditor` mostra todos os comandos em uma linha com rolagem horizontal invisível. As setas levam aos comandos fora da área visível, e Tab volta ao texto.

## Abas

`PrismTabs`/`PrismTabList`/`PrismTab`/`PrismTabPanel` unificam navegação entre painéis: abas `h-10`, `px-4`, sem raio. Variante `underline` (padrão): linha inferior de 1px em cada aba (cor de borda; `primary` quando selecionada), sem borda na lista, hover com fundo `bg-secondary`. Variante `drawer` (usada também na gaveta de ação): aba selecionada conectada ao painel por borda superior de2px primary, bordas laterais e `bg-popover`; foco por teclado usa o contorno padrão. Preferências de valor continuam em ToggleGroup. Perfil mobile mantém ambos os painéis montados; desktop os expõe como regiões simultâneas. Gaveta, texto do Instagram e abas mobile do portal reutilizam o mesmo padrão. `shouldForceMount` preserva conteúdo oculto/inert; `isAlwaysVisible` mantém regiões lado a lado interativas. Contextos de abas são isolados dentro do painel para permitir abas aninhadas. A navegação Essencial/Instagram/Observações preserva todos os Tab stops do percurso local da gaveta, além das setas; menus do rodapé ficam fora da coleção de abas. Exemplo em `/ui`.

- **Dica ao passar o mouse (`PrismTooltip`, DS11, 12/11/2026):** `app/components/prism/tooltip.tsx` (React Aria `TooltipTrigger`/`Tooltip`). Envolve um controle focável do React Aria (`PrismButton`, `PrismToggle`, item de `PrismToggleGroup`), abre após 400 ms no hover ou no foco por teclado e é só visual: o controle mantém seu `aria-label`. Contêiner `rounded-xl squircle`, `bg-popover`, `text-xs`, borda e `shadow-lg` dos flutuantes. Usado nos menus Visualizar/Ordenar/Exibir (`UViewOptions`), nos ícones de visão e no botão Cor da fase do Hoje e no botão de Feed do parceiro. Exemplo em `/ui` (Toggle & ToggleGroup → Tooltip).
