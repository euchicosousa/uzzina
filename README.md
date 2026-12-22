# UZZINA

Aplicação da agência CNVT para ações, parceiros, calendário, Kanban e foco pessoal. A equipe usa `/app`; contas externas usam `/dash`. O compartilhamento público de revisão foi removido localmente. O servidor MCP remoto permite que o Claude e o ChatGPT operem ações depois de autorização de um administrador.

## Tecnologias e organização

React com TanStack Router em SPA e TanStack Query; Supabase para banco/Auth; Tailwind CSS v4 com shadcn/ui sobre Base UI; Tiptap para edição; Cloudinary para upload; OpenAI nas APIs de servidor; SDK MCP para o servidor de ações. Publicação na Vercel.

| Pasta                                          | Conteúdo                                                              |
| ---------------------------------------------- | --------------------------------------------------------------------- |
| app/routes                                     | Rotas; árvore gerada em app/routeTree.gen.ts                          |
| app/components/ui, uzzina, features, layout    | Design system (shadcn/ui) e fluxos de interface                       |
| app/hooks, lib, models, services               | Estado, cache, contratos e acesso a dados/API                         |
| api, server                                    | Funções Vercel e adaptação local dos mesmos handlers; `api/mcp.ts` e `server/mcp/` formam o servidor MCP |
| supabase                                       | Migrations incrementais e arquivos específicos de implantação/staging |
| tests, scripts                                 | Testes automatizados, percursos de navegador e verificações do banco  |

## Desenvolvimento

Instale as dependências com Bun, usando o lockfile versionado:

```sh
bun install --frozen-lockfile
bun run dev
```

Vite inicia em http://127.0.0.1:5176, com porta fixa. O adaptador executa as APIs da pasta api; preview estático não substitui o servidor/APIs. O portal mantém o endereço solicitado (localhost,127.0.0.1 ou IP da máquina na rede), sem exigir APP_ORIGIN e sem redirecionamento canônico obrigatório. A regra de endereço foi removida por pedido explícito do proprietário em01/11/2026.

Por decisão do proprietário em27/10/2026, `bun run dev` usa **o banco de produção** (projeto Supabase `dfepmjcozszswocwvdpq`) e as contas reais. Edições no localhost afetam os mesmos dados do aplicativo publicado. O comando inicia Vite via Node no modo `production`, carregando `.env.production.local`; esse modo de configuração mantém o servidor de desenvolvimento e desativa o bypass local de quota. A IA usa `consume_ai_usage` de produção e OpenAI reais. Staging foi retirado do fluxo habitual. O launcher `scripts/dev-server.cjs` verifica a porta antes de iniciar o Vite; uma segunda inicialização com a porta ocupada termina sem invalidar o cache do processo ativo. O cache do Vite fica em `.cache/vite`, próprio de cada checkout, inclusive quando `node_modules` é compartilhado.

## Arquivos de ambiente

| Arquivo privado       | Finalidade                                                                      |
| --------------------- | ------------------------------------------------------------------------------- |
| .env.production.local | Configuração ativa de desenvolvimento/build local, com banco/chaves de produção |
| .env.backup.local     | Conexão privada para backup/operações PostgreSQL; não importar na Vercel        |

O build local (`bun run build`) também carrega `.env.production.local`. A Vercel usa suas próprias variáveis, mantidas no painel do projeto (não há mais cópia local). Os envs históricos de staging foram movidos para fora do projeto, em `~/uzzina-env-arquivo/`; os scripts de staging só funcionam se eles voltarem à raiz. Todos esses arquivos ficam fora do Git. O arquivo de produção da pasta lead pertence a outro projeto Vercel. Mantenha os envs específicos por modo: um `.env` genérico pode ser pré-carregado pelo Bun e sobrepor valores antes do Vite.

**Composio / Instagram:** `COMPOSIO_API_KEY` e `COMPOSIO_INSTAGRAM_AUTH_CONFIG_ID` são configuração somente de servidor. No ambiente local ficam em `.env.production.local` (ignorado pelo Git); na Vercel devem ser segredos sem prefixo `VITE_`. Confira presença/formato com `bun run check:composio-config`, que não exibe valores. Em 22/11/2026 a leitura oficial confirmou HTTP 200 e toolkit Instagram para o ID configurado. A conexão, os campos do perfil e as consultas de publicações e insights estão publicadas; falta validar as respostas reais das duas consultas. O fluxo usa callback URL por parceiro com estado de uso único. A verificação global de identidade OAuth do projeto Composio estava `Not configured` na captura de 22/11; essa implementação depende de permanecer assim, pois ativá-la muda o callback para `session_uri` global e exige outro fluxo.

As variáveis de publicação configuradas na Vercel são:

| Variável                                                  | Uso                                                                                                                                                      |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY                 | Cliente público do navegador                                                                                                                             |
| VITE_CLOUDINARY_CLOUD_NAME, VITE_CLOUDINARY_UPLOAD_PRESET | Widget de upload                                                                                                                                         |
| SUPABASE_URL                                              | URL do projeto Supabase usada pelos handlers do servidor                                                                                                  |
| SUPABASE_SERVICE_ROLE_KEY                                 | Acesso privilegiado somente no servidor; aceita a secret key moderna configurada                                                                         |
| OPENAI_API_KEY                                            | Geração de IA somente no servidor                                                                                                                        |
| ANTHROPIC_API_KEY                                         | Modelos Claude, somente no servidor. Opcional enquanto só o Luna estiver em uso; sem ela, a API recusa os modelos Claude com 503 antes de reservar quota |
| APP_ORIGIN                                                | Legado sem uso no portal; não restringe login, logout ou mutações                                                                                        |
| AI_DAILY_LIMIT                                            | Limite técnico opcional, padrão100 tentativas por usuário/dia UTC                                                                                        |
| INSTAGRAM_SCHEDULER_SECRET                                | Segredo do endpoint worker de agendamento Instagram; mínimo 32 caracteres, mesmo valor configurado na Vercel e no Supabase Vault                         |
| UZZINA_MCP_SECRET                                         | Segredo do servidor MCP: assina os tokens OAuth e aceita o Bearer estático; mínimo 32 caracteres, somente no servidor                                    |
| UZZINA_MCP_ADMIN_USER_ID                                  | Administrador ativo usado pelo Bearer estático do MCP; sem ele, esse caminho é recusado                                                                  |

As variáveis de banco/servidor do arquivo local vêm da cópia de produção, sem credenciais de staging. APP_ORIGIN não é mais exigido pelo portal. Cloudinary e OpenAI também são os serviços reais.

Variáveis VITE_ são públicas quando usadas no build. VITE_SESSION_SECRET, VITE_CLOUDINARY_API_KEY e VITE_CLOUDINARY_API_SECRET não são usadas pelo código atual e foram retiradas dos arquivos locais. Preserve cloud name/upload preset.

O preset `bussola_unsigned` está com `backup=false` no Cloudinary para uploads diretos e pelo widget. As cópias assinadas via importação por link enviam a mesma opção. Essa configuração é aplicada aos novos uploads da UZZINA.

## Contratos de funcionamento

O cliente Supabase do navegador é singleton. Equipe autentica por Supabase Auth; clientes externos usam cookie HttpOnly e sessão verificada pelas APIs. O portal usa autenticação própria, separada da equipe. O formulário externo de Leads grava pela API do seu próprio projeto, com cookie de edição, sem acesso anônimo direto à tabela.

Listas de ações recebem criações e alterações após confirmação do servidor, com cache separado por identidade/escopo. Preview de arraste e rascunho da gaveta têm tratamento próprio. Edição usa controle de versão e comparação de conflito para evitar sobrescrever outra alteração. Parceiros arquivados permanecem na administração, fora da operação.

O editor da equipe permite duas ações abertas. A busca global (Cmd/Ctrl+K) abre normalmente na principal; Shift+clique/Enter/Espaço abre na secundária. Sem nenhuma aberta, Shift abre a principal. Depois de navegar pelos resultados com as setas, Espaço ativa o resultado; durante a digitação normal, continua inserindo espaço no texto. Com duas ações, janelas de pelo menos1600px exibem principal à esquerda e secundária à direita, num grupo ancorado à direita; abaixo disso, as ações alternam por abas. O limite reserva duas larguras máximas de768px mais64px de overlay e não muda ao alternar abas internas. Uma ação sozinha continua à direita. Cada X fecha sua ação; Escape fora do editor e clique no overlay fecham ambas com as proteções de salvamento. Não há botão para fechar todas. Escape dentro do Tiptap é consumido pelo ProseMirror e mantém a edição. O atalho atual de Nova ação cria na principal e preserva a secundária; o comando Criar ação na busca também cria na principal, ou na secundária com Shift. Ele aparece com a busca vazia ou pelo nome, usa o contexto habitual da página e não atribui os parceiros selecionados no filtro da busca. Abrir um rascunho não grava no banco.

O rodapé da busca global reúne o seletor de todos, um ou vários parceiros e a opção “Incluir arquivadas”. Na página de um parceiro, abre com ele selecionado; nas demais páginas, em Todos os parceiros. Cada abertura reinicia o filtro e o texto, com arquivadas desmarcadas. Clique comum adiciona/remove parceiros; Shift escolhe apenas um. A seleção vale somente para os resultados de ações da busca.

Preferências são salvas por patches e merge transacional; o perfil oferece preview. Tema inicial é aplicado por script em index.html antes do React. O design system vivo está em `/design-system`.

O comando habitual usa o modo `production` e exige reserva persistente via consume_ai_usage, assim como a Vercel. A compatibilidade de desenvolvimento existente só pode ser ativada no modo `development` explícito; não é ativada por `bun run dev`. O contador técnico não mede tokens/custos por agência; essa evolução é apenas [plano futuro](docs/plans/2026-10-07-consumo-ia-por-agencia.md).

## Verificação e banco

```sh
bun run test
bun run typecheck
bun run lint
bun run build
```

Testes de código e percursos de navegador com HTTP controlado têm escopo distinto de validação do banco/provedor/site publicados. Os scripts em scripts documentam seus requisitos de execução; fixtures de banco usam ambiente descartável e transações com rollback.

As 56 migrations em supabase/migrations (contagem de 22/12/2026, incluindo três ainda não aplicadas) atualizam uma estrutura existente; não são um schema inicial completo. supabase/config.toml usa PostgreSQL15 para o ambiente local. O projeto cloud de staging usa17; seu bootstrap e manifest em supabase/staging não são arquivos de instalação de produção.

Produção foi preparada em etapas, sem histórico Supabase de migrations. Consulte [CURRENT](docs/audits/CURRENT.md) e o manifest de rollout antes de aplicar SQL. Não executar db push/repair/reset indiscriminadamente. Backup lógico não inclui arquivos físicos Cloudinary/Storage ou configuração de Vercel.

Para trabalhar no código, consulte [AGENTS.md](AGENTS.md). Verificações pendentes ficam em CURRENT e ideias no TODO. Relatórios intermediários foram removidos; seu histórico versionado permanece no Git.

## Operação dos ambientes e integrações

**Servidor MCP:** `api/mcp.ts` (com a lógica em `server/mcp/`: `server.ts`, `actions.ts`, `auth.ts` e `connections.ts`) expõe ferramentas de ações por Streamable HTTP com OAuth 2.1. As rotas `/.well-known/oauth-protected-resource` e `/.well-known/oauth-authorization-server` são reescritas para a função. A autorização do cliente passa pela tela `/mcp-authorize` (`app/routes/mcp-authorize.tsx`), que exige administrador logado. As variáveis são `UZZINA_MCP_SECRET` e `UZZINA_MCP_ADMIN_USER_ID`, listadas acima; seus valores ficam só no painel da Vercel e no arquivo local ignorado pelo Git.

Produção: projeto Supabase dfepmjcozszswocwvdpq; usado pelo app em https://uzzina.cnvt.com.br e pelo localhost. Staging zacrrtilppvekiyoybzn foi retirado do desenvolvimento habitual; seu projeto remoto, dados, credenciais históricas e manifests foram preservados. Os scripts específicos de staging continuam destinados exclusivamente àquele projeto e não devem ser redirecionados para produção. O bootstrap de supabase/staging não serve para reconstruir produção.

Leads vive em /Users/euchicosousa/vercel/lead e https://lead.cnvt.com.br. Suas quatro variáveis de servidor são SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, LEADS_ORIGIN e LEAD_SESSION_SECRET. Origin deve ser a URL exata; segredo de sessão aleatório independente da chave do banco. API POST/PATCH usa cookie HttpOnly/HMAC de24h para autorizar edição do lead correspondente, valida schema/limites e preserva respostas em falha. Chave moderna sb_secret é usada no header apikey; não enviá-la como Bearer do visitante. Origin/cookie não são proteção completa contra bots. UZZINA lê Leads apenas para membro ativo; servidor realiza gravações.

Scripts check-*-browser usam Playwright/Chromium externos ao lockfile do app: PLAYWRIGHT_MODULE pode indicar instalação existente e PLAYWRIGHT_EXECUTABLE o navegador instalado. PORTAL_TEST_URL indica o Vite local. Confira variáveis adicionais no script escolhido. Eles controlam HTTP e bloqueiam requisições externas não previstas; não usar a aprovação deles como comprovação de produção.

`node scripts/check-action-panels-browser.cjs` confere as duas ações no app real, com Auth, consultas, mutações, preferências e logout simulados por HTTP. Inclui Shift+clique/Enter/Espaço, rascunho pelo atalho atual, estado independente, fechamento com falha/retry e limpeza de sessão. `DRAWER_TEST_WIDTH=390` executa o cenário estreito; `DRAWER_TEST_SCREENSHOT_DIR` habilita capturas com animações concluídas. O script não grava fixtures em produção.

`node scripts/check-calendar-height-browser.cjs` verifica os componentes reais e CSS dos calendários da equipe, Home e portal com fixtures locais, sem criar rota no produto. Usa `CALENDAR_TEST_URL` (padrão `http://127.0.0.1:5180`) e as mesmas variáveis Playwright acima. O script controla a página de teste e bloqueia requisições externas; não depende do banco de staging.

`bun run test:serverless` empacota as APIs de IA/portal com o builder `@vercel/node` instalado e importa os arquivos emitidos no Node nativo, em diretório descartável. Não carrega segredos nem faz chamadas externas. `node scripts/check-serverless-runtime.cjs --staging-caption` acrescenta uma geração fictícia com Auth real, cota persistente de staging e OpenAI; usa os envs de staging e consome uma tentativa de teste nesse ambiente. Os pacotes externos vêm do node_modules instalado; isso não equivale a um deploy Vercel. Sem CI, ele é obrigatório antes de qualquer push que toque APIs, `server/`, arquivos importados por elas ou dependências.

`bun scripts/check-action-create-staging.ts` verifica as funções reais de criação/duplicação por Supabase Auth/PostgREST no projeto de staging, incluindo negativas de escopo/responsabilidade/parceiro arquivado. Usa somente contas fictícias dos envs de staging e remove os IDs de ações retornados pelo próprio teste. A matriz SQL em `scripts/test-database-matrix.sql` também cobre INSERT RETURNING com administrador/membro e recusa de membro inativo no PostgreSQL descartável.

A correção incremental de leitura de ações é `supabase/migrations/20261008164615_action_row_read_authorization.sql`; ela altera somente a expressão da policy SELECT existente. Aplicação e verificações por ambiente estão em `supabase/rollouts/action-read-fix-manifest.json`. Não reaplicar os bundles anteriores para instalar essa correção.

Após uma publicação, o proprietário pode conferir login/home, ações/data, preferências, IA, administração, portal/revisão, upload e Leads. Em edição simultânea, alterar a mesma ação em duas sessões e verificar conflito/preservação do rascunho; atualizar para confirmar persistência. Fazer essas verificações com registros próprios de teste e relatar passos/erro/navegador, sem segredos. O resultado vigente fica em CURRENT.

## Geração de estratégias da ação

Na gaveta da ação → Essencial → Estratégias, Gerar e Recriar aguardam a geração e o salvamento na requisição a `/api/strategy-operations`. Mantenha a aba aberta até a confirmação. Se fechar a aba ou perder a conexão, reabra a ação e confira o estado antes de tentar de novo. Um resultado já retido pode ser aplicado sem repetir a chamada ao modelo.

`UZZINA_STRATEGY_ACCEPTING=false` pausa novas gerações e mantém a leitura de estado e a recuperação de resultados. As RPCs da geração na requisição estão no Supabase de produção desde 23/11/2026. O cron legado foi pausado em 25/11/2026 depois que a fila drenou, e a rota que ele chamava saiu do código em 26/11/2026. O [manifest](supabase/rollouts/strategy-operations-manifest.json) e o [SQL do agendador](supabase/rollouts/strategy-operations-scheduler.sql) registram a implantação histórica. Consulte [CURRENT](docs/audits/CURRENT.md) para o estado da publicação atual.

Teste SQL isolado com PostgreSQL17 e módulo `pg` fora do projeto: `PG_MODULE=/caminho/para/pg PG_SOCKET=/caminho/absoluto/socket PG_PORT=55434 node scripts/check-strategy-database.cjs`. O script só aceita socket local, cria/remove seu banco descartável e aplica a migration real com dados fictícios. Não redirecionar essas fixtures para produção.

## Teclado na edição de ações

Na aba Essencial, Tab percorre Título → Descrição → Parceiros → Fase → Categoria → Tópico, quando aplicável e habilitado → Criar/Atualizar. Após Criar/Atualizar, segue para Essencial → Instagram, quando disponível → Observações → Fechar → Título. As abas mostram uma borda superior na cor principal ao receber foco. Shift+Tab faz o caminho inverso. Alt+F10 alterna para navegar por todos os controles; o aviso inferior desse atalho está oculto.

No editor, Alt+Shift+F10 acessa a formatação principal. Quando a barra de seleção/tabela estiver visível, Alt+Shift+F9 acessa seus comandos. Use setas para navegar, Enter/Espaço para aplicar e Tab para voltar ao texto. Calendário, seletores e diálogos mantêm seus próprios comandos. No Mac, Alt corresponde a Option; Fn pode ser necessário para enviar F9/F10 conforme a configuração das teclas de função.

Comandos da busca: Minha conta, tema claro/escuro/sistema, início, Hoje, notificações, leads, ajuda e Sair. Administradores veem cadastros/listas de parceiros, clientes, usuários e datas comemorativas. Navegação e Sair passam pelo fechamento seguro de ambas as ações; bloqueio preserva a busca. Tema não altera cores e mantém a persistência de preferências existente.

`bun run test:dev-imports` verifica com Vite/HTTP reais que uma segunda inicialização rejeitada não apaga dependências do servidor ativo. Usa porta temporária e cache isolado, sem sessão nem consulta/escrita de banco. `DEV_IMPORTS_BROWSER=true` acrescenta a jornada de criação de parceiro e duas ações no navegador, com HTTP externo controlado; requer Playwright disponível pelos mesmos parâmetros dos scripts de navegador. `DRAWER_TEST_WIDTH=390 DRAWER_TEST_LAZY_ORDER=partner-first` confere o editor de parceiro primeiro em tela estreita.
