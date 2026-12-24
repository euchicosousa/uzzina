# DS39 — Perguntar antes de apagar e organizar o destaque dos botões

**O que é:** três botões apagam ou cancelam na hora, sem perguntar. Além disso, a mesma ação aparece com cores diferentes conforme a tela, e o vermelho é usado onde nada se perde.

**Onde ver:**

- Administração → Datas comemorativas → lixeira.
- Administração → Parceiros → editar → lixeira do logotipo.
- Ação → Instagram → Publicar ou programar → histórico → cancelar programação.

**O que foi analisado:** [estudo de 22/12/2026](../../../docs/audits/2026-12-22-button-hierarchy-study.md), com inventário por tela, regra proposta e trocas por prioridade. Encerra o DS38, que era só o estudo.

**Antes e depois:** hoje um clique apaga. Depois, o app pergunta antes, com a janela de confirmação do próprio app. Na segunda etapa, vermelho fica só para o que se perde.

**Status:** aberto, para depois (proprietário, 24/12/2026). Sem autorização de implementação.

**Bloqueado por:** respostas do proprietário às oito perguntas do estudo. A etapa 1 depende só da pergunta 2.

## Etapas

- [ ] 1. Confirmação nos três botões acima, com `confirmDialog()`; nunca `confirm` do navegador.
- [ ] 2. Trocas de aparência aprovadas, conforme a tabela do estudo.
- [ ] 3. Regra de uso registrada em `/design-system`.

## Aceite

- [ ] Nos três casos, Cancelar mantém tudo como estava e Confirmar conclui a ação.
- [ ] Conferir em computador e celular, nos modos claro e escuro. Usar dados de teste: o desenvolvimento local grava no banco real.

## Modelos sugeridos

- Claude Code · Sonnet 5.6 · Confirmações e trocas de variante em várias telas, com custo moderado.
- Codex · GPT-6.1 Terra · Comparação visual dos botões antes e depois.
- Codex · GPT-6.2 Sol · Indicado se a etapa 3, a regra no design system, entrar junto.

A disponibilidade depende do plano e da ferramenta.
