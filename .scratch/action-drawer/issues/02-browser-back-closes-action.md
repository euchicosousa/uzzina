# GAV-02 — Decidir o que o "voltar" do navegador faz com uma ação aberta

**O que é:** com uma ação aberta, o botão "voltar" do navegador, ou o gesto de voltar do celular, não foi pensado para fechar a ação. Quem espera isso pode sair da tela em que estava.

**Onde ver:** Hoje → abra uma ação → use o "voltar" do navegador ou do celular.

**O que foi analisado:** só o código. As ações abertas ficam no estado da tela (`app/hooks/useActionPanels.ts`) e não entram no histórico do navegador. O comportamento exato em computador e celular ainda precisa ser observado.

**Opções:**

- **A (recomendada):** "voltar" fecha a ação e mantém a tela. Com texto não salvo, segue a mesma proteção do botão Fechar.
- **B:** manter como está.

**Status:** aberto, para depois (proprietário, 24/12/2026). Sem autorização de implementação.

**Bloqueado por:** escolha do proprietário entre A e B.

## Aceite, se for a opção A

- [ ] Com uma ação aberta, "voltar" fecha a ação sem trocar de tela; um segundo "voltar" segue o histórico normal.
- [ ] Com duas ações abertas, "voltar" fecha só a ativa.
- [ ] Edição não salva nunca se perde sem a proteção atual.
- [ ] Conferir em Safari no iPhone e em um navegador de computador.

## Modelos sugeridos

- Claude Code · Opus 5.6 · Primeira opção: cruza histórico, duas ações abertas e proteção de edição.
- Codex · GPT-6.2 Astra · Alternativa para o mesmo cuidado com estados da gaveta.
- Claude Code · Sonnet 5.6 · Suficiente se o escopo ficar em uma ação aberta por vez.

A disponibilidade depende do plano e da ferramenta.
