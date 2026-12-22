# Foco de teclado: proposta de 22/12/2026

Foco de teclado é a marcação que mostra em qual botão, campo ou item a tecla Tab parou. Em 27/11/2026 ficou decidido que ela seguiria outra abordagem, a definir. Este documento propõe essa abordagem. **Nada mudou no app.**

**Recomendação:** trocar o anel translúcido na cor do tema por um contorno fino e firme na cor do texto: preto no modo claro, branco no escuro (opção B). Nas janelinhas com formulário, o Tab passa a circular dentro delas.

**Compare antes de decidir:** abra `.scratch/keyboard-focus/proposta-foco.html` no navegador, escolha seu tema e aperte Tab.

## Como está hoje

| Família | O que aparece com Tab | Onde está no código |
| --- | --- | --- |
| Botão | Borda na cor do tema e anel de 3 px com metade da força | `app/components/ui/button.tsx:6` |
| Botão de excluir | Anel vermelho, ainda mais fraco | `app/components/ui/button.tsx:18` |
| Campo e seletor | Igual ao botão | `ui/input.tsx:11`, `ui/textarea.tsx:9`, `ui/select.tsx:44`, `ui/input-group.tsx:17` |
| Aba | Anel de 3 px, sem a borda | `ui/tabs.tsx:42` |
| Item de menu, seletor ou busca | Só um fundo cinza, sem contorno | `ui/dropdown-menu.tsx:100`, `ui/select.tsx:123`, `ui/command.tsx:165` |
| Cartão de ação | Contorno padrão do navegador, com metade da força | `features/ActionItem.tsx:245`, cor em `app/styles/shadcn.css` (regra `*`) |
| Item de lista | Varia: anel de 2 px com força total em Leads e Notificações | `features/leads/LeadCard.tsx:21`, `features/NotificationsPage.tsx:145` |
| Dia do calendário | Anel igual ao do botão | `ui/calendar.tsx:237` |
| Ícone sobre imagem | Anel na cor do tema, sem garantia de aparecer sobre a foto | `features/media/FilePreviewPanel.tsx:122`, `features/media/InstagramPreview.tsx:163` |

Os caminhos curtos `ui/` e `features/` ficam em `app/components/`.

### Inconsistências

1. **Lugares sem marcação nenhuma.** O Tab para ali e nada muda:
   - cartões de lista da Administração (`uzzina/UAdminItemCard.tsx:31`);
   - nome do parceiro nas colunas de Hoje (`layout/PartnersBoard.tsx:83`);
   - título do bloco Hoje e números dos dias na Home (`features/home/HomeTodayView.tsx:53`, `HomeCalendarView.tsx:118`);
   - índice da Ajuda (`features/HelpPage.tsx:341`) e títulos de blocos que abrem e fecham (`ui/accordion.tsx:39`).
2. **Campos em que só o cursor de texto aparece.** A Legenda do Instagram deveria ganhar um fundo, segundo o contrato da gaveta, mas esse fundo não está no código (`features/action-drawer/InstagramTab.tsx:436`). Contexto e Tom de Voz do parceiro também não têm marcação (`app/routes/app/admin/partner/$slug.tsx:569` e `:603`).
3. **Título e Descrição da ação** recebem um fundo quase invisível (`ActionTitleInput.tsx:31`, `EssentialsTab.tsx:376`).
4. **Controle deslizante:** passar o mouse e focar pelo teclado têm o mesmo desenho (`ui/slider.tsx:49`).
5. **Três espessuras** (2, 3 e 4 px) e duas forças de cor para a mesma informação.
6. **Mesmo desenho para coisas diferentes.** Erro de campo, Sprint e ação selecionada também usam anel, então o foco pode se confundir com eles.

## Contraste medido

A meta é 3:1 entre a marcação e o fundo. Calculei com as cores dos temas (`app/lib/uzzina-themes.ts`): 8 bases, 10 cores principais, claro e escuro, sobre fundo da página, cartão, menu e fundo secundário. Cores muito vivas foram ajustadas ao limite de telas comuns e podem variar um pouco em outros monitores.

**Por base, sobre o fundo da página.** O anel usa a cor principal, então a base quase não muda o resultado:

| Base | Claro: hoje com Ônix | Claro: hoje, pior cor | Claro: opção B | Escuro: hoje com Ônix | Escuro: hoje, pior cor | Escuro: opção B |
| --- | --- | --- | --- | --- | --- | --- |
| Neutral | 3,98 | 1,08 | 19,79 | 5,33 | 1,67 | 18,96 |
| Stone | 3,88 | 1,02 | 17,35 | 5,33 | 1,66 | 18,92 |
| Zinc | 3,88 | 1,02 | 17,48 | 5,32 | 1,67 | 19,05 |
| Mauve | 3,87 | 1,01 | 17,36 | 5,33 | 1,67 | 18,98 |
| Olive | 3,88 | 1,02 | 17,27 | 5,34 | 1,66 | 18,93 |
| Mist | 3,88 | 1,02 | 17,38 | 5,33 | 1,67 | 19,00 |
| Taupe | 3,87 | 1,01 | 17,32 | 5,33 | 1,66 | 18,97 |
| Fúcsia | 3,93 | 1,05 | 17,17 | 4,55 | 1,43 | 14,27 |

**Por cor principal, do menor ao maior valor nas 8 bases e 4 fundos:**

| Cor | Claro: hoje | Claro: cor cheia (opção A) | Escuro: hoje | Escuro: cor cheia (opção A) |
| --- | --- | --- | --- | --- |
| Ônix | 3,72 a 3,98 | 15,37 a 21,00 | 3,51 a 5,34 | 8,94 a 19,89 |
| Carbono | 2,70 a 2,94 | 9,95 a 13,59 | 3,43 a 5,21 | 8,68 a 19,32 |
| Rubi | 2,10 a 2,41 | 3,02 a 4,12 | 1,55 a 2,10 | 2,47 a 5,51 |
| Coral | 1,63 a 1,86 | 2,58 a 3,52 | 1,61 a 2,17 | 2,54 a 5,65 |
| Damasco | 1,21 a 1,39 | 1,39 a 1,90 | 2,34 a 3,38 | 4,90 a 10,91 |
| Elétrico | 1,01 a 1,08 | 1,02 a 1,18 | 2,86 a 4,34 | 6,85 a 15,25 |
| Turquesa | 1,43 a 1,62 | 1,86 a 2,54 | 1,45 a 2,21 | 2,59 a 5,75 |
| Cobalto | 2,91 a 3,22 | 6,32 a 8,64 | 1,14 a 1,67 | 1,60 a 3,56 |
| Violeta | 1,89 a 2,12 | 3,99 a 5,45 | 1,57 a 2,13 | 2,43 a 5,41 |
| Fúcsia | 1,58 a 1,82 | 2,18 a 2,98 | 1,56 a 2,18 | 2,70 a 6,00 |

- Hoje, só Ônix atinge a meta em todos os casos.
- A linha de 1 px na borda de botões e campos usa a cor cheia e ajuda um pouco. Abas e cartões não têm essa linha.
- O anel do botão de excluir fica entre 1,42 e 1,44 no claro e entre 1,93 e 1,96 no escuro.
- O fundo cinza dos itens de menu fica entre 1,09 e 1,29 no claro e entre 1,14 e 1,76 no escuro.
- Na opção B, o menor valor em qualquer tema é 8,94.

## Opções

| | Antes | Depois | Custo | Risco |
| --- | --- | --- | --- | --- |
| **A. Anel cheio na cor do tema** | Halo translúcido | Halo de 3 px com a cor inteira, encostado | Baixo | No claro, Damasco, Elétrico, Turquesa e Fúcsia continuam abaixo de 3:1 |
| **B. Contorno na cor do texto** (recomendada) | Halo translúcido colorido | Linha de 2 px preta ou branca, com um respiro de 2 px em volta do botão | Médio | A cor da marca sai do foco; o respiro pode ser cortado em áreas apertadas |
| **C. Cor do tema com fio na cor do texto** | Halo translúcido | Linha colorida de 2 px com um fio preto ou branco por fora | Médio | Visual mais carregado; em temas claros, só o fio garante a leitura |

Por que B: funciona em todos os temas, inclusive em temas futuros com bom contraste de texto, e fica diferente de erro, Sprint e seleção, que continuam como anel.

### Como a opção B fica em cada família

- **Botão, cartão, link e dia do calendário:** linha de 2 px com respiro de 2 px.
- **Campo e seletor:** a própria borda escurece e passa a 2 px, sem respiro. Campos de texto mostram a marcação também ao clicar com o mouse, como hoje.
- **Aba:** linha por dentro, para não ser cortada.
- **Menu e seletor abertos:** o fundo cinza continua e o item ganha uma linha por dentro, só com o teclado.
- **Ícone sobre imagem:** linha branca com outra preta por fora, para aparecer em foto clara ou escura. Continua sem fundo.

### O que não muda

- Regiões de rolagem continuam fora do caminho do Tab.
- O rodapé da gaveta continua com a marcação padrão do botão, sem desenho próprio.
- Título, Descrição e Legenda continuam marcados por fundo, sem contorno.
- Os itens da busca continuam sem contorno, como diz o contrato da busca.

### Trabalho envolvido

Um padrão único no estilo global, cerca de 19 componentes básicos e cerca de 13 telas com desenho próprio ou sem marcação. Não envolve banco nem servidor. O desenho precisa ser conferido em áreas que cortam o que sai da borda, como a gaveta, as colunas e os menus, e no Safari.

## O Tab deve ficar dentro das janelinhas?

**Depende do tipo: sim nas que têm formulário, não nas listas.** Hoje todas seguem a mesma regra: quando não há próximo controle dentro, o Tab fecha a janelinha e vai para o próximo item da tela.

Em “Importar arquivos por link”, com um só parceiro, o link inválido deixa o botão Importar desligado. O campo vira a única parada, e o Tab fecha a janela junto com o erro. Ao reabrir, o erro já foi apagado (`features/media/InstagramReferencePopover.tsx:67`). Pelo código, a tecla Enter mostra o erro sem fechar.

| Tipo | Onde aparece | Padrão WAI-ARIA | Recomendação |
| --- | --- | --- | --- |
| Lista com busca | Parceiro, categoria, fase, responsáveis, tópico, modelo de IA | Combobox: setas escolhem, Tab segue adiante | **Manter.** As escolhas de parceiro valem na hora, então nada se perde, e o caminho rápido da gaveta continua |
| Mini formulário | Importar por link, data e hora, programar publicação, cor, período do Planejamento | Diálogo: Tab circula, Esc fecha e volta ao botão | **Tab fica dentro** |
| Painel de leitura | Notificações, atrasadas do parceiro, métricas da Home | Conteúdo que abre e fecha: Tab passa pelos itens e sai no fim | **Manter** |
| Menu de comandos | Menu do perfil, opções de visualização | Menu: setas percorrem, Tab fecha | **Manter** |

**Custo:** baixo a médio. A biblioteca atual (Base UI 1.9.0) só prende o Tab quando existe um botão Fechar dentro da janelinha, então cada mini formulário precisa ganhar um. **Risco:** o seletor de parceiro dentro de “Importar arquivos por link” e as janelinhas abertas sobre a gaveta precisam ser testados. Clicar fora deve continuar fechando.

## Decisões do proprietário

Responda sim ou não:

1. Adotar a opção B em botões, campos, seletores, abas, cartões, links e calendário? **Recomendo sim.**
2. Dar marcação aos lugares que hoje não têm nenhuma? **Recomendo sim**, mesmo que a resposta 1 seja não.
3. Acrescentar a linha por dentro nos itens de menu e seletor, só com o teclado? **Recomendo sim.**
4. Devolver o fundo de foco à Legenda, como o contrato já prevê? **Recomendo sim.** O fundo é discreto; quem mostra o ponto exato é o cursor de texto.
5. Manter o Tab dentro dos mini formulários, com um botão Fechar? **Recomendo sim.**

## O que olhar no app antes de responder

1. **Hoje, em colunas por parceiro:** aperte Tab até o nome de um parceiro. Nada indica a parada.
2. **Administração → Parceiros:** passe pelos cartões com Tab. Também não há marcação.
3. **Uma ação aberta:** percorra o rodapé com Tab e veja a força do anel no seu tema.
4. **Aparência:** troque a cor principal para Elétrico no modo claro e repita. O anel quase some.
5. **Ação → Essencial → Arquivos → Importar arquivos por link:** escreva “teste” e aperte Tab. Não envie um link válido, porque isso importa arquivos de verdade.

## Limites

As conclusões sobre o app vêm da leitura do código e das cores, sem abrir o app. O fechamento das janelinhas foi relatado hoje e confere com o código da biblioteca. A página de comparação é uma réplica simplificada.

## Modelos sugeridos

- Claude Code, Opus 5.6: para aplicar a opção B e as janelinhas juntas, porque a mudança cruza componentes básicos, gaveta e menus.
- Codex, GPT-6.2 Sol: para aplicar só o contorno, trabalho repetitivo com padrão já definido. Depende do plano.
- Codex, GPT-6.2 Astra: para tratar só o Tab nas janelinhas, que exige cuidado com foco dentro da gaveta. Depende do plano.
