# Contratos: busca global, comandos e datas comemorativas

> Movido de `AGENTS.md` em 07/11/2026 (ticket DOC-01), sem reescrever as regras. O `AGENTS.md` aponta para este documento. Ao mudar um contrato desta área, atualize-o aqui.

Leia antes de mexer na busca global (filtros, resultados, comandos), em `CommandItem` ou no diálogo de data comemorativa.

## Busca global

No `Command`, o campo de busca mantém o cursor de texto, sem fundo extra ou contorno de foco. A opção atual recebe destaque de fundo por `data-selected`, inclusive ao navegar com as setas enquanto o foco permanece no campo. Os itens ficam sem contorno. `CommandInput` mantém `aria-activedescendant` no item destacado, inclusive quando o cmdk o destaca sozinho durante a digitação; Espaço só ativa o item destacado depois de navegar com as setas.

A busca e o `CelebrationDialog` usam `visibleViewportPlacement` do `DialogContent` (`top` e `center`): acompanham `useVisibleViewport`, ficam acima do teclado do iPhone com margem de 16px e rolam o conteúdo que não couber. Os demais diálogos não mudam. Cliques no popover de parceiros aberto pelo sufixo do campo não devolvem o foco à busca (`InputGroupAddon` ignora alvos fora do próprio elemento).

- Busca global: filtros ficam no sufixo do campo (`CommandInput` com `endAddon`), na ordem parceiros (`UPartnersCombobox allowAll` só avatar, `ghost` + `icon-sm`, nome acessível "Filtrar por parceiros: …") e arquivadas (`Toggle` `ghost` `icon-sm` com `ArchiveIcon`, `aria-label` "Incluir arquivadas"), com inset harmônico de6px; sem rodapé de filtros nem rótulo visual adicional. Filtro de parceiros pertence somente à abertura da busca. Inicia com o parceiro da rota `/app/partner/$slug`, se disponível; nas outras páginas, vazio representa todos os parceiros operacionais disponíveis. Fechar/reabrir reinicia consulta e seleção. `PartnersCombobox.allowAll` habilita Todos os parceiros e seleção múltipla com popover aberto; Shift mantém seleção exclusiva. Consumidores sem allowAll preservam comportamento anterior. `searchActionsByTitle` em `app/models/actions.ts` intersecta selectedPartnerSlugs com partnerSlugs disponíveis e usa overlaps (qualquer selecionado), sem contains adicional da rota; escopo efetivo vazio não consulta. Incluir arquivadas inicia desligado em cada abertura: searchActionsByTitle aplica archived=false por padrão e omite essa restrição somente com includeArchived=true, sempre dentro dos parceiros disponíveis/selecionados. Filtro e popover deste uso usam o foco padrão do design system. Respostas de consulta anterior/abertura anterior são descartadas. Esse filtro não altera rota, calendário nem atribuição de parceiros a rascunhos.

Os grupos Parceiros e Ações ficam sempre montados e só escondidos quando vazios: desmontar um grupo com resultados durante a digitação derruba o cmdk (BUS-01).

## Itens de comando

No `Command`, o modificador `{ shiftKey }` é capturado nos eventos de ponteiro/teclado antes da ativação do `CommandItem`. Parceiros, responsáveis, sprint e filtros múltiplos de fase/categoria usam esse modificador para seleção exclusiva com Shift+clique/Shift+Enter; não usar `window.event` para essa decisão.

## Comandos da busca

- O comando Planejamento só aparece para administradores ativos. Preserva o parceiro autorizado do contexto e respeita as guardas de saída.

Comandos da busca: conta, light/dark/system, início/Hoje/notificações/leads/ajuda e Sair ficam abaixo dos resultados. Administração somente para person.admin, usando cadastros/listas existentes além de Design System (`/design-system`) e Arquivos no Cloudinary (`/app/admin/cloudinary`). Navegação por comando e Sair validam closeAllActions; bloqueio mantém busca/ações. Persistência de tema pertence ao wrapper montado e usa usePreferencePersistence com retry, sem alterar paleta.

## Criar data comemorativa pela busca

Criar data comemorativa na busca abre `CelebrationDialog` (também usado para editar na página de administração), exclusivo para `person.admin`, com título e `Calendar` em pt-BR, sem navegar/fechar ações nem usar Shift para secundária. Gerenciar datas comemorativas mantém `/app/admin/celebrations`. A busca fecha e restaura foco antes de montar o modal no próximo frame; Cancelar/Escape retornam ao controle anterior. Envio pendente bloqueia duplicação/dismissal; falha preserva campos; sucesso usa `createCelebration`, atualiza o cache canônico existente e invalida somente `QUERY_KEYS.celebrations(userId)`. Identidade/geração/montagem validam antes de enviar e antes de aplicar confirmação; chamadas já enviadas não são desfeitas pelo reset. Preservar a autorização administrativa existente no banco. Não adicionar regras de criação à rota nem acessar `.from()` pelo componente. O form envolve só o título e o botão de envio se liga pelo atributo `form`, mantendo o calendário fora do form para que Enter no título envie o formulário sem interferir nos controles do calendário. Título vazio mostra erro no campo (`noValidate`), sem balão do navegador; sem descrição no cabeçalho. Layout aprovado: rótulo Data sem repetir a data escrita, dias de outros meses ocultos, calendário sem borda na largura do modal com dias no tamanho padrão do `Calendar`, sem tamanho próprio e ponto em hoje; seletores de mês/ano do `Calendar` sem fundo, só texto e seta, na altura das setas; anterior/próximo ficam na linha do título do mês para o Tab seguir a ordem visual.
