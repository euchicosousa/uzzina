# Hierarquia dos botões (DS38): estudo

Data: 22/12/2026. Só estudo: nenhuma tela, componente ou regra foi alterada.

Base: leitura do código da `main`. Nada foi conferido em tela. "Aparecem juntos" quer dizer que o código permite; vale confirmar no app antes de aprovar.

## Resumo

- A maior parte das janelas já está certa: um botão azul para confirmar e um discreto para cancelar.
- O caso que abriu o ticket mudou: **Publicar agora** e **Salvar programação** hoje ficam em abas separadas (Publicar | Programar), cada uma com um só botão azul. Não precisa mexer.
- O pior problema é a lixeira de **data comemorativa**, que apaga sem perguntar.
- Há vermelho em botões que não apagam nada, e "Arquivar" aparece de quatro jeitos.
- Em três lugares há mais de um botão azul competindo.

## Os seis tipos de botão

| Nome no código | Como se vê                         | Para que serve             |
| -------------- | ---------------------------------- | -------------------------- |
| `default`      | azul cheio (cor principal)         | a ação principal           |
| `secondary`    | preenchimento neutro               | ação de apoio              |
| `outline`      | contorno                           | alternativa, como Cancelar |
| `ghost`        | sem fundo até passar o mouse       | ações repetidas e ícones   |
| `destructive`  | vermelho claro                     | apagar ou perder algo      |
| `link`         | texto sublinhado ao passar o mouse | navegação ou detalhe       |

A página `/design-system` mostra os seis, mas não diz quando usar cada um. O ticket cita "PrismButton"; esse nome não aparece mais nas telas, o botão atual é o `Button`.

## O que existe hoje, por tela

Os caminhos abaixo partem de `app/`.

| Tela                       | Principal (azul)                                                     | Demais                                                                                                            |
| -------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Hoje e barra inferior      | Nova Ação; "+" no dia do calendário ao passar o mouse                | "+" de parceiro e categoria neutro; busca e seleção sem fundo; Restaurar ordem e Encerrar seleção em vermelho     |
| Gaveta de ação             | Atualizar / Criar no rodapé                                          | rodapé sem fundo (regra de 03/11); IA em neutro; avisos do topo em texto pequeno; Publicar ou programar em neutro |
| Planejamento               | Gerar planejamento ou Verificar proposta; Finalizar em verde próprio | Propostas salvas e Nova proposta com contorno; Editar, Aprovar e Descartar sem fundo                              |
| Admin, parceiros e pessoas | Novo…; Salvar Tudo / Salvar                                          | Arquivar com contorno; Excluir em vermelho                                                                        |
| Admin, datas e Cloudinary  | Adicionar data; filtros escolhidos                                   | lixeira vermelha; Apagar em vermelho                                                                              |
| Minha Conta                | Salvar alterações, só quando há mudança                              | "Tudo salvo" apagado                                                                                              |
| Instagram (calendário)     | nenhum                                                               | Hoje neutro; atualizar sem fundo                                                                                  |
| Busca                      | nenhum botão principal                                               | um liga/desliga "Incluir arquivadas"                                                                              |
| Janelas de confirmação     | confirmar em azul ou vermelho                                        | Cancelar ora sem fundo, ora com contorno                                                                          |
| Portal `/dash`             | Fazer Login; Enviar comentário                                       | Sair sem fundo; arquivos em texto pequeno                                                                         |

Minha Conta (`routes/app/profile.tsx:792`) é o melhor exemplo atual: o botão só chama atenção quando há o que salvar.

## Onde há problema

### Apagar ou desfazer sem aviso

1. **Lixeira de data comemorativa** apaga de vez, sem pergunta e sem desfazer (`routes/app/admin/celebrations.tsx:313` e `:426`). Onde ver: Administração → Datas comemorativas.
2. **Cancelar uma publicação programada** é um texto pequeno sem fundo, sem confirmação (`components/features/action-drawer/InstagramPublishPreparation.tsx:893`). Onde ver: gaveta → Instagram → Publicar ou programar, no histórico.
3. **Lixeira do logotipo do parceiro** é vermelha, mas remove e salva na hora, sem pergunta (`routes/app/admin/partner/$slug.tsx:470`).

### Vermelho onde nada se perde

4. **Restaurar ordem** (`components/features/home/HomeSprintView.tsx:95`): só limpa a ordem manual guardada no navegador.
5. **Encerrar seleção**, o "X" da barra inferior (`components/layout/AppBar.tsx:141`).
6. **Sair**, no menu do perfil (`components/layout/Header.tsx:619`). É convenção comum; fica a seu critério.

### A mesma ação com aparências diferentes

7. **Arquivar**: sem fundo na gaveta (`action-drawer/ActionFormFooter.tsx:81`), item comum no menu em lote (`BulkActionMenu.tsx:431`), vermelho na confirmação em lote (`bulk/BulkArchiveDialog.tsx:43`), contorno no parceiro (`routes/app/admin/partner/$slug.tsx:817`) e vermelho no cliente (`routes/app/admin/client/$userId.tsx:305`). No cliente, o botão diz "Arquivar" e a pergunta diz "ocultar".
8. **Cancelar**: sem fundo em `CelebrationDialog.tsx:370`, nas janelas em lote e em `PartnerTopicsEditor.tsx:204`; com contorno em `PartnerDeleteConfirmDialog.tsx:122`, `PlanningFinalizeDialog.tsx:115` e na comparação de conflito (`ActionFormDrawer.tsx:1403`).
9. **Tentar novamente**: azul, neutro, contorno ou sem fundo, conforme a tela (ex.: `routes/app/admin/partners.tsx:60`, `routes/app/planejamento.tsx:769`, `routes/app/index.tsx:188`).

### Botões competindo

10. **Gerenciar arquivos, com arquivos selecionados**: Excluir (vermelho), Transcrição (azul) e Interpretação (azul) lado a lado (`media/FileManagerDialog.tsx:1053`, `:1069`, `:1077`). Aqui o Excluir tem "Desfazer", o que é bom.
11. **Administração → Cloudinary**: os filtros escolhidos usam o mesmo azul de um botão de ação, em três grupos (`routes/app/admin/cloudinary.tsx:1259`, `:1287`, `:1381`), perto do botão de apagar (`:337`).
12. **Planejamento**: Gerar planejamento (azul) e Finalizar (verde feito à mão, fora dos seis tipos: `planning/PlanningFinalizeDialog.tsx:56`) podem estar na mesma tela. O design system pede para não repintar botões.
13. **Gaveta, observações**: Enviar (azul, `ActionComments/CommentInput.tsx:192`) pode aparecer junto com Atualizar (azul) do rodapé. Impacto baixo: são formulários diferentes.

### Ação importante discreta demais

14. **Avisos do topo da gaveta** ("Comparar e salvar", "Comparar", "Tentar novamente") são texto muito pequeno, embora resolvam risco de perder edição (`ActionFormDrawer.tsx:1111`, `:1138`, `:1171`). A cor do aviso já destaca a faixa, mas o botão quase some.

### O que está bom

Excluir parceiro, desconectar Instagram, excluir tópico e apagar no Cloudinary têm botão vermelho e passo de confirmação. Excluir observação é um ícone discreto, mas pergunta antes (`action-drawer/ObservationsTab.tsx:201`, `routes/dash/action/$id.tsx:503`): está adequado para ação repetida.

## Regra proposta

1. **Um botão azul por área** (tela, janela, painel ou formulário). Se nada é o próximo passo óbvio, nenhum.
2. **Apoio** (abrir outra coisa, gerar com IA, adicionar): neutro.
3. **Cancelar ou voltar**: contorno, sempre.
4. **Ações repetidas em listas e ícones**: sem fundo.
5. **Vermelho só para o que se perde.** Sair, fechar e restaurar ordem não são vermelhos.
6. **Apagar de vez**: pede confirmação (ou oferece Desfazer), e a confirmação é vermelha. A lixeira que abre a pergunta pode ser discreta.
7. **Arquivar** (tem volta): nunca vermelho.
8. **Escolha de filtro** não usa o azul cheio; usa o neutro (ou abas/seletor).
9. **Texto sublinhado** (`link`): só para navegar ou detalhe sem consequência.
10. Rodapé da gaveta continua como está: variantes e tamanhos padrão, sem customização.

## Trocas sugeridas, por prioridade

A = risco de perda; B = confunde; C = consistência.

| Pri. | Tela → botão                                           | Hoje                      | Proposto                     |
| ---- | ------------------------------------------------------ | ------------------------- | ---------------------------- |
| A    | Datas → lixeira                                        | apaga direto              | perguntar antes              |
| A    | Instagram → Cancelar programação                       | texto, sem pergunta       | perguntar antes              |
| A    | Parceiro → remover logotipo                            | apaga e salva direto      | perguntar antes              |
| B    | Gaveta → Comparar e salvar, Comparar, Tentar novamente | texto pequeno             | contorno                     |
| B    | Arquivos → Transcrição e Interpretação                 | duas azuis                | duas neutras                 |
| B    | Cloudinary → filtros escolhidos                        | azul                      | neutro (os outros sem fundo) |
| B    | Hoje → Restaurar ordem                                 | vermelho                  | contorno                     |
| B    | Barra inferior → Encerrar seleção                      | vermelho                  | neutro                       |
| B    | Cliente → Arquivar cliente                             | vermelho, texto "ocultar" | contorno, texto "arquivar"   |
| C    | Arquivar em lote → confirmar                           | vermelho                  | azul                         |
| C    | Janelas → Cancelar                                     | sem fundo ou contorno     | contorno                     |
| C    | Telas de erro → Tentar novamente                       | quatro aparências         | contorno                     |
| C    | Planejamento → Finalizar                               | verde próprio             | azul padrão (ver decisão 7)  |

## O que você precisa decidir (sim ou não)

1. Aprova a regra "um botão azul por área"?
2. Apagar data comemorativa, remover logotipo e cancelar programação passam a perguntar antes?
3. Vermelho fica só para o que se perde (tira de Restaurar ordem, Encerrar seleção, Arquivar)?
4. "Sair" pode continuar vermelho, como exceção?
5. Todo Cancelar passa a ter contorno?
6. Os botões dos avisos da gaveta ganham contorno, para aparecerem mais?
7. Finalizar, no Planejamento, deixa de ser verde? (Se "não", o verde fica como exceção registrada.)
8. Filtros do Cloudinary e botões de leitura de arquivos deixam de ser azuis?

Antes de aprovar, abra: Datas comemorativas, Gerenciar arquivos com um arquivo selecionado, Cloudinary, Planejamento com sugestão aprovada e o histórico de programação do Instagram.

## Acessibilidade e convenções

Fontes consultadas em 22/12/2026:

- **Requisito** (WCAG 2.2, 1.4.1, nível A): a cor não pode ser o único meio de indicar uma ação ou estado. Por isso vermelho sempre acompanha texto, ícone com nome ou pergunta. [Uso de cor](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)
- **Requisito** (WCAG 2.2, 3.3.4, nível AA): páginas que apagam dados do usuário devem permitir reverter, conferir ou confirmar. Sustenta a decisão 2. [Prevenção de erros](https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html)
- **Convenção**, não obrigação (GOV.UK): um botão principal por página e vermelho usado com muita parcimônia. [Botões](https://design-system.service.gov.uk/components/button/)

Este estudo não mediu contraste nem testou leitor de tela. As demais regras são escolhas de produto.

## Se aprovado

Cada linha A, B ou C vira uma mudança pequena. Depois, a regra pode entrar no design system (`/design-system` e `AGENTS.md`, seção 5), o que também depende da sua aprovação.

## Modelos sugeridos

Para executar o que for aprovado. A disponibilidade depende do plano e da ferramenta.

- **Claude Code, Sonnet 5.6:** trocas de variante e confirmações em várias telas, com custo moderado.
- **Codex, gpt-6.1-terra:** bom para conferir os botões em contexto visual antes e depois.
- **Codex, gpt-6.2-sol:** adequado se o trabalho incluir escrever a regra no design system.
