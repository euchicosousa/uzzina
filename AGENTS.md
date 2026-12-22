# UZZINA — guia para agentes

## Continuidade e escopo

Comece por [CURRENT](docs/audits/CURRENT.md) para estado, evidências e pendências e pela [fila](.scratch/README.md) para autorização e responsáveis. Depois leia somente os arquivos e dependências da tarefa autorizada. Consulte relatórios anteriores apenas para resolver uma divergência específica. Ao terminar, atualize a linha da entrega em CURRENT com ambiente, evidência datada, pendência e responsável; detalhes de operação ficam no documento correspondente. Ideias de produto registradas não autorizam implementação. Tickets de investigação/estudo entregam relatório e proposta; nenhuma alteração de código, branch de implementação ou correção dos achados sem aprovação explícita do proprietário para aquele item, mesmo sob objetivo aberto ("enquanto tiver tokens").

Antes de editar, confira o estado do Git e preserve mudanças externas. Um executor escreve no checkout por vez. Diferencie código preparado, SQL aplicado, teste local, staging e produção; um push não confirma deploy Ready.

## Como falar com o proprietário sobre tickets

Regra do proprietário em 06/11/2026: ele decide muita coisa e não decora tickets nem código. Toda vez que mencionar um ticket (EST-05, IA-M05, DS03 etc.), diga em linguagem simples e, na mesma mensagem:

- **O que ele é:** o problema que se vê na tela, em uma ou duas frases, sem sigla solta nem nome de arquivo ou função como explicação.
- **Qual componente:** o nome que ele reconhece (por exemplo "a barra de formatação do editor Tiptap, na aba Instagram → Conteúdo"), dizendo onde abrir no app para vê-lo.
- **O que foi analisado, o que já mudou e o que será mudado**, com o antes e o depois visíveis.
- **Onde está:** `main`, branch de proposta, banco ou produção, e o que falta para publicar.
- **O que ele precisa decidir e o que olhar antes de aprovar.**

Nunca peça aprovação de algo que ele não consiga descrever com as próprias palavras. Se o pedido for ambíguo (por exemplo "a linha"), pergunte qual elemento antes de alterar. Nunca desfaça ou sobrescreva mudanças feitas por ele; se precisar mudar algo dele, diga o que existia e o que vai trocar, e espere a resposta.

## Recomendações de agentes nos tickets

Ao criar um ticket ou mudar seu escopo, inclua a seção `## Modelos sugeridos` com exatamente três opções de execução, sem exigir uma por empresa ou família de modelos. Em cada linha, indique a ferramenta, o modelo e o motivo ligado à tarefa. Prefira o modelo mais leve que cubra o risco e a complexidade. Confira a disponibilidade na ferramenta de execução quando possível e sinalize quando depender do plano. As três opções são alternativas para o responsável escolher. A recomendação por si só não autoriza disparar agentes nem altera os modelos usados pelo app.

## 1. Stack e estrutura

UZZINA é a aplicação existente de gestão de ações da agência CNVT: React, TanStack Router em SPA, TanStack Query, Supabase, Tailwind CSS v4, shadcn/ui (Base UI), Tiptap, Cloudinary, OpenAI e o servidor MCP remoto. Vercel executa o frontend e as APIs.

| Caminho                       | Responsabilidade                                                                                                                                                                                 |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `app/routes/`                 | Rotas (incluindo `/design-system`); `app/routeTree.gen.ts` é gerado                                                                                                                              |
| `app/components/ui/`          | Primitivos do design system (Base UI + Tailwind v4 + CVA)                                                                                                                                        |
| `app/components/uzzina/`      | Componentes reutilizáveis de alto nível                                                                                                                                                          |
| `app/components/features/`    | Fluxos de negócio, incluindo gaveta e upload                                                                                                                                                     |
| `app/components/layout/`      | Layout (Header, AppBar, boards)                                                                                                                                                                  |
| `app/styles/`                 | Tokens e base visual em `shadcn.css`; exceções do produto em `product.css`                                                                                                                       |
| `app/hooks/`, `app/lib/`      | Estado, cache, preferências e contratos compartilhados                                                                                                                                           |
| `app/utils/`                             | Utilitários puros (barrel `~/utils`, `uzzina-utils`, `factory`); `cn` permanece em `~/lib/utils`                                                                                                 |
| `app/data/`                              | Dados preservados sem uso pelo app (`hooks-library.ts`)                                                                                                                                          |
| `app/models/`, `app/services/`           | Consultas por entidade e clientes de API                                                                                                                                                         |
| `api/`, `server/`                        | Handlers Vercel, sessão e adaptador local; `server/supabase-admin.ts` (config/cliente service-role) e `server/auth.ts` (token Bearer) são compartilhados pelos handlers de portal/revisão/contas |
| `supabase/`, `tests/`, `scripts/`        | Contratos do banco e verificações                                                                                                                                                                |

## 2. Convenções e verificação

- Código, arquivos e comentários técnicos novos em inglês; interface em português brasileiro.
- TypeScript estrito: use `unknown` com validação para dados dinâmicos; não introduza `any` nem assertions de não-nulo.
- Use a estrutura existente para corrigir o comportamento; arquitetura adicional exige uma necessidade concreta.
- Preferência do proprietário em01/11/2026: priorizar agilidade; fazer a alteração e fornecer roteiro curto para ele validar. Não criar/executar testes por rotina. Automatizar somente quando houver necessidade concreta ligada ao risco da mudança, usando o menor conjunto pertinente e código real. Não tratar suite verde como aceite visual.
- Formate os arquivos alterados; lint/typecheck/testes conforme necessidade concreta. Build é necessário ao publicar. Para ajustes visuais simples, a validação do proprietário é o fluxo principal. Formatação/ordem de classes Tailwind: Prettier com apenas `prettier-plugin-tailwindcss` (único plugin de parser; outro plugin anula a ordenação). Biome só faz lint (formatter desligado). Não há CI: antes de qualquer push que toque `api/`, `server/`, `app/lib/ai-contract.ts`, arquivos importados pelas APIs ou `package.json`/`bun.lock`, rode `bun run test:serverless` (esperado: 8 PASS, incluindo as funções `/api/strategy-operations` e `/api/mcp`). Para documentação isolada, confira referências e diff, sem criar testes que apenas repetem texto.
- `bun test` com a suíte inteira passa de 10 minutos; rode por arquivo (`bun test tests/<arquivo>`). Em 06/11/2026 os 71 arquivos passaram individualmente.
- HTTP controlado no navegador verifica a interface, mas não certifica o banco/provedor. Inspeção textual de SQL não comprova autorização real. Registre esses limites.

## 3. Contratos de funcionamento

As regras detalhadas por área ficam em `docs/contracts/`. Ao mexer em uma área, abra o documento dela antes de editar; o texto foi movido sem reescrever e nasceu, em boa parte, de bugs reais.

| Ao mexer em                                                                                             | Leia primeiro                                                                                    |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Gaveta de ação, listas/calendários de ações, cache de consultas, notificações                           | [docs/contracts/action-drawer.md](docs/contracts/action-drawer.md)                               |
| Busca global, comandos, data comemorativa pela busca                                                    | [docs/contracts/search-and-commands.md](docs/contracts/search-and-commands.md)                   |
| Hoje/Home, Minha Conta, Planejamento, Ajuda, AppBar/Header, altura de calendários, preferências e temas | [docs/contracts/pages-today-profile-planning.md](docs/contracts/pages-today-profile-planning.md) |
| IA, estratégias, catálogo de modelos, quota                                                             | [docs/contracts/ai-and-strategies.md](docs/contracts/ai-and-strategies.md)                       |
| Migrations, RPCs, triggers, tabelas, `bun run dev`, ambientes, publicação                               | [docs/contracts/database-and-deploy.md](docs/contracts/database-and-deploy.md)                   |
| Portal `/dash`, componente `Content`                                                                    | [docs/contracts/portal-and-review.md](docs/contracts/portal-and-review.md)                       |

Decisões do proprietário que valem sempre, com o detalhe no documento da área:

- Portal `/dash`: sem validação de Origin/APP_ORIGIN nem redirecionamento canônico (01/11/2026); não reintroduza como correção automática.
- `bun run dev` usa o banco e as contas reais de produção (27/10/2026); ao verificar no navegador, só leia.
- Rodapé da gaveta sem customização, só variantes e tamanhos padrão do `Button` (03/11/2026).
- Regiões de rolagem (Hoje, Kanban, Perfil, células de calendário, carrossel do Instagram) não são paradas de foco (03/11/2026).
- O `RichTextEditor` usa a barra completa em uma linha, com rolagem horizontal invisível (08/11/2026).

### Regras estruturais

- `/app` usa Supabase Auth. `app/routes/app.tsx` acompanha getSession/onAuthStateChange e carrega `get_app_bootstrap`. Preserve o singleton em `app/lib/supabase.client.ts` para o refresh de sessão.
- Servidor MCP (`api/mcp.ts`, `server/mcp/`): ferramentas de ações por OAuth 2.1 e Bearer. A tela `/mcp-authorize` (`app/routes/mcp-authorize.tsx`) exige administrador logado, e o Bearer estático só vale com `UZZINA_MCP_ADMIN_USER_ID` ativo. Os destinos aceitos ficam em `app/lib/mcp-redirect.ts`; clientes e conexões ficam em `mcp_clients` e `mcp_connections` (só `service_role`), e cada administrador revoga as suas em Minha Conta → Conexões. [Contrato](docs/contracts/database-and-deploy.md). `UZZINA_MCP_SECRET` e `UZZINA_MCP_ADMIN_USER_ID` ficam só no servidor e no painel da Vercel; nunca imprimir valores.
- PATCH administrativo de contas usa `admin_update_client_account`; edição administrativa de pessoas usa `admin_update_person`. Preserve autorização no servidor/banco, além da interface.
- A função `/api/admin` atende a gestão de contas do portal (`scope=clients`), a criação de credenciais da equipe (`scope=create-user`), a exclusão definitiva de parceiros arquivados (`scope=partner-delete`) e a auditoria e limpeza do Cloudinary (`scope=cloudinary-audit`). Todas exigem administrador ativo. Os caminhos legados seguem por rewrites na Vercel e pelo adaptador local. [Contrato de implantação](docs/contracts/database-and-deploy.md#ambientes-e-desenvolvimento-local).
- Partners são os clientes comerciais da agência; clients são suas contas externas. O slug do parceiro é definido na criação e o banco bloqueia sua alteração posterior. [Contrato do banco](docs/contracts/database-and-deploy.md#banco). O formulário de Leads está no repositório separado `/Users/euchicosousa/vercel/lead`: POST/PATCH por `/api/lead`, cookie HttpOnly/HMAC por lead, Origin exato, schema/limites e DML no servidor. Não reintroduzir acesso anônimo direto à tabela.
- Direcionamento padrão do parceiro: o cadastro administrativo usa o campo opcional `partners.planning_instructions` por `app/models/partners.ts`. O botão Salvar Tudo grava a edição e limpa com `NULL` quando o texto é apagado. O salvamento automático dos outros campos omite Direcionamento. [Contrato de Planejamento](docs/contracts/pages-today-profile-planning.md#planejamento).
- Propostas de Planejamento: menu do cabeçalho, busca, página do parceiro e rota direta exigem administrador ativo. O model `app/models/social_plans.ts` usa o banco como fonte canônica. No banco de produção, `social_plans` restringe o acesso a administradores ativos e parceiros não arquivados. [Contrato do banco](docs/contracts/database-and-deploy.md#banco).
- Ações pertencem a parceiros. Preserve a data de execução, responsáveis múltiplos e os estados distintos Feito (`done`) e Concluído (`finished`). Conclusão pertence à ação inteira. Sprint e agrupamentos atuais não são removidos por uma limpeza técnica.
- A policy SELECT de ações deve autorizar pelos campos da própria linha; não consultar a ação por ID em uma função STABLE durante INSERT RETURNING. Criação/duplicação precisam devolver a versão canônica sem ampliar escopo de membros.
- Rascunho de "Nova ação": todos os pontos usam `createActionDraft` e `resolveDraftPartners` (`app/utils/factory.ts`); a gaveta identifica rascunho pela ausência de `id`. Componentes e rotas não chamam `.from()` diretamente: use `app/models/` (`actions`, `partners`, `people`).

- Tópicos (TOP-01): tabela `partner_topics` (`partner_id`, `position`, `title` 1–40, `color` `#rrggbb` minúsculo; só admin escreve, até 12 por parceiro) e coluna opcional `actions.topic_id` (FK `ON DELETE SET NULL`; gatilho exige que o dono do tópico esteja em `actions.partners`). **A cor exibida vem do tópico ou, sem tópico, da cor da própria ação** (`actions.color` permanece e escolher tópico não a altera; inválida cai em `DEFAULT_ACTION_COLOR`). Resolva sempre por `resolveActionColor` (`app/utils/uzzina-utils.ts`, sobre `pickActionColor` de `app/lib/action-color.ts`); o portal recebe o campo `color` já resolvido por `api/dash-data.ts`. Models em `app/models/partners.ts` (`getPartnerTopics`, `createPartnerTopic`, `updatePartnerTopic`, `deletePartnerTopic`, `countActionsByTopic`); leitura no app por `usePartnerTopics`. A migration e a carga foram aplicadas em produção em 16/11; acesso real de usuário não admin e deploy do frontend não foram confirmados.
- Instagram por parceiro: `app/components/features/PartnerInstagramConnection.tsx` usa somente `app/models/partner-instagram.ts` e `/api/partner-instagram-connection`. O servidor exige Supabase Auth + administrador ativo, usa `COMPOSIO_API_KEY` e `COMPOSIO_INSTAGRAM_AUTH_CONFIG_ID`, mantém `user_id` estável derivado do UUID do parceiro e valida o ID retornado pelo Connect Link no callback autenticado antes de persistir. Tabelas `partner_instagram_connections` e `partner_instagram_connection_attempts` ficam sem grants diretos para `anon`/`authenticated`; a RPC `save_partner_instagram_connection` e as gravações usam `service_role`. Migrations de conexão e dados do perfil foram aplicadas ao Supabase de produção `uzzina` (`20261123024455` e `20261123032232`). A verificação global de callback identity do Composio estava `Not configured` em 22/11; o fluxo atual requer callback URL por tentativa.
- Publicação e programação do Instagram: a gaveta usa `InstagramPublishPreparation` e `app/models/instagram-publish.ts`; `/api/instagram-publish` serve a publicação autenticada e o executor `runDue`, sem adicionar função Vercel. O executor exige `INSTAGRAM_SCHEDULER_SECRET` (mínimo 32 caracteres), valida novamente ação/parceiro/perfil/conexão, usa o proxy Composio e não repete resultados incertos. `instagram_publish_attempts` e o índice de bloqueio estão em `20261123153257_instagram_publish_attempts.sql`. As tabelas de programação estão em `20261123153317_instagram_scheduled_publications.sql`; as RPCs atômicas service-only de criação, reserva e finalização foram aplicadas em produção como `20261123190136`. Para estado do agendador, ambientes e próximos aceites, consulte [CURRENT](docs/audits/CURRENT.md). Reels em preparação reutilizam o mesmo contêiner por até cinco minutos. Resultado incerto exige conferência humana. [Contrato da gaveta](docs/contracts/action-drawer.md) · [Ficha de programação](.scratch/instagram-composio/issues/04-programar-stories.md).
- Importar arquivos por link: em Arquivos da ação, a importação de mídia pública do Instagram usa `/api/import-from-link` com a sessão do membro. O endereço anterior `/api/instagram-reference` encaminha para a nova rota. O servidor consulta Composio Instant e transfere cada mídia em fluxo ao Cloudinary do parceiro. A lista grava só as URLs finais. [Contrato da gaveta](docs/contracts/action-drawer.md#importar-arquivos-por-link).
- Gaveta de ação: até duas ações abertas (`useActionPanels`), formulários sempre montados, salvar só no formulário ativo; versão remota mais nova nunca sobrescreve edição local sem comparação. Detalhe em [docs/contracts/action-drawer.md](docs/contracts/action-drawer.md).
- Geração de propostas: `/api/planning-theme` é encaminhado para `/api/ai?scope=planning-theme`. Esse escopo exige administrador ativo, consulta o parceiro no servidor e reserva quota para o modelo escolhido em Por tema ou Por período. O período é recalculado no servidor e gerado em lotes que respeitam datas e formatos da prévia. `planning_theme_requests` e `complete_planning_theme_request` ficam na service role para retomar a geração e gravar uma única proposta. [Contrato de IA](docs/contracts/ai-and-strategies.md#geração-de-propostas-no-planejamento).
- Cache: chaves privadas incluem identidade/audiência; lista só é atualizada com escopo conhecido e versão canônica. Detalhe em [docs/contracts/action-drawer.md](docs/contracts/action-drawer.md).
- Calendário de publicações do Instagram: `/app/instagram` agrega posts e Stories programados/publicados pelo app. O endpoint reaproveitado `/api/instagram-publish?view=calendar` exige membro ativo e restringe dados às ações retornadas pela sessão do usuário; a tela não faz polling e não importa posts externos. Detalhe em [docs/contracts/pages-today-profile-planning.md](docs/contracts/pages-today-profile-planning.md#calendários). Consulte [CURRENT](docs/audits/CURRENT.md) para a evidência de publicação e o roteiro de aceite visual.
- Portal tem autenticação própria, separada da equipe; IDs da URL não autorizam acesso. O compartilhamento público de revisão foi removido localmente. Detalhe em [docs/contracts/portal-and-review.md](docs/contracts/portal-and-review.md).
- IA: segredos OpenAI/Supabase ficam no servidor; quota persistente antes da geração; estratégias são o fluxo permanente. Detalhe em [docs/contracts/ai-and-strategies.md](docs/contracts/ai-and-strategies.md).
- Banco: autorização no servidor/banco, além da interface; SQL versionado não confirma aplicação. Detalhe em [docs/contracts/database-and-deploy.md](docs/contracts/database-and-deploy.md).

- Fontes e finalidade dos envs estão no README. Não imprimir/versionar segredos nem pedir credenciais já disponíveis. O comando dev usa Node e env específico por modo; preservar ausência de `.env` genérico, que o Bun poderia pré-carregar sobre a configuração do Vite.
- Não executar db push/repair/reset cegamente: produção foi atualizada por bundles parciais, sem histórico de migrations. Publicação exige verificar nova versão Ready antes de restringir os acessos legados.

## 4. Manutenção de documentação

Documente contratos vigentes aqui, operação no README e status/pendências em CURRENT. Ideias futuras permanecem separadas em docs/plans, sem implementação automática.

Ao adicionar/modificar tabelas ou models, atualize este guia e `~/.gemini/antigravity-ide/knowledge/uzzina-database/artifacts/database.md`. Novas rotas/portais/fluxos exigem atualização do guia e do KI correspondente, incluindo `uzzina-architecture/artifacts/architecture.md`. Novos primitivos também entram em `/design-system`.

Contratos de área (gaveta, busca, páginas, IA, banco e implantação, portal) pertencem a `docs/contracts/`: ao criar ou mudar um deles, atualize o documento correspondente e o índice da seção 3, sem inflar este guia.

## 5. Design system

A referência viva de princípios e componentes fica em `/design-system` (`app/routes/design-system.tsx`), com tokens em `app/styles/shadcn.css`, exceções do produto em `app/styles/product.css` e primitivos próprios em `app/components/ui/` (Base UI + Tailwind v4 + CVA + `cn()` de `~/lib/utils`). Componentes de negócio reutilizam esses primitivos por props oficiais, sem overrides manuais de geometria.

- **Geometria e squircle:** grade de 8px com `--corner-shape: squircle` global em `*` (exceção única: `rounded-full` usa `round`). Raios: `--u-radius-sm` (16px), `--radius-base` (24px), `--radius-popover` (32px), `--radius-card` (40px), `--radius-dialog` (48px). Paddings de superfície: `--pad-popover` (8px), `--pad-card` (16px), `--pad-dialog` (24px), `--pad-item-x`/`y` (12px/8px).
- **Escala de controles:** `--h-xs` (24px), `--h-sm` (32px), `--h-md` (40px, padrão compartilhado por `Button`, `Input`, `InputGroup` e `Toggle`), `--h-lg` (48px), `--h-xl` (56px, `TabsList`).
- **Auto-estruturação (`has-data-[slot=...]`):** containers (`PopoverContent`, `DialogContent`, `DropdownMenuContent`, `Card`) aplicam seu padding padrão no uso simples e zeram `p`/`gap` automaticamente quando recebem sub-slots estruturados (`PopoverHeader`/`Body`/`Footer`, `Command`, `DialogBody`, `DropdownMenuGroup`).
- **Abas e rolagem:** `Tabs` usa exclusivamente o estilo em linha (horizontal `border-b` e vertical `border-r`). Listas roláveis usam `scroll-fade scroll-fade-6` (nativo de `shadcn/tailwind.css`).
- **Avisos breves** (preferência do proprietário, 23/11/2026): mensagens de sucesso, erro ou aviso provocadas por uma ação devem aparecer preferencialmente em toast (`sonner`); mantenha texto inline para estados persistentes ou instruções junto ao conteúdo.
- **Confirmações** (regra do proprietário, 22/12/2026): não use `confirm`, `prompt` nem `alert` do navegador; use os componentes do app. Perguntas de sim ou não passam por `confirmDialog()` (`app/lib/confirm-dialog.ts`, exibido por `ConfirmDialogHost` na rota raiz); pedidos de texto ou opções usam popover ou `Dialog`.
- **Tamanho do texto** (regra do proprietário, 20/11/2026): texto para ler (briefing, objetivo, descrição, explicação de modal, mensagem de erro) usa `text-base` (16px); `text-sm` (14px) fica para botões, campos, menus e listas de controle; `text-xs` (12px) só para selo, dica de tooltip e metadado curto.
- **Superfícies de formulário:** não empacotar seções de formulários, seletores ou listas em caixas/Cards externos desnecessários; deixe os campos fluírem integrados ao fundo da página.
- **Formulários administrativos:** use Administração → Parceiros → Novo ou Editar como referência (`FormSection` e [padrão de formulários administrativos](docs/contracts/pages-today-profile-planning.md#formulários-administrativos)).
- **Controles sobre imagem:** ícones sobrepostos a imagem/miniatura não têm fundo; usam a classe `image-icon` (`app/styles/product.css`), branco com `drop-shadow`.
