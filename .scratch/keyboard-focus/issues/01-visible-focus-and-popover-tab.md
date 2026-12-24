# FOCO-01 — Mostrar onde o teclado está e manter o Tab nos mini formulários

**O que é:** ao andar pelo app com a tecla Tab, em alguns lugares nada na tela mostra onde você está. Em janelinhas com formulário, o Tab pode fechar a janela e apagar a mensagem de erro.

**Onde ver:**

- Hoje, em colunas por parceiro: Tab até o nome de um parceiro.
- Administração → Parceiros: Tab pelos cartões.
- Ação → Essencial → Arquivos → Importar arquivos por link: escreva "teste" e aperte Tab. Não use um link válido, porque importa de verdade.

**O que foi analisado:** [proposta de 22/12/2026](../../../docs/audits/2026-12-22-keyboard-focus-proposal.md), com contraste medido, opções e recomendação.

**Antes e depois:** hoje a marcação falta ou varia de força e espessura. Depois, uma marcação única e visível, e o Tab circula dentro dos mini formulários, que ganham um botão Fechar. Listas com busca e menus continuam como estão.

**Status:** aberto, para depois (proprietário, 24/12/2026). Sem autorização de implementação.

**Bloqueado por:** respostas do proprietário às cinco perguntas da proposta.

## Aceite

- [ ] Todo ponto de parada do Tab tem marcação visível, nos modos claro e escuro e com a cor Elétrico.
- [ ] Nos mini formulários aprovados, o Tab não fecha a janela; Esc e clicar fora continuam fechando.
- [ ] Os dois casos de Tab que falham em `tests/drawer-component.test.tsx` passam, ou são ajustados à decisão tomada.

## Modelos sugeridos

- Claude Code · Opus 5.6 · Contorno e janelinhas juntos, porque cruzam componentes básicos, gaveta e menus.
- Codex · GPT-6.2 Sol · Só o contorno, trabalho repetitivo com padrão definido.
- Codex · GPT-6.2 Astra · Só o Tab nas janelinhas, que exige cuidado com o foco na gaveta.

A disponibilidade depende do plano e da ferramenta.
