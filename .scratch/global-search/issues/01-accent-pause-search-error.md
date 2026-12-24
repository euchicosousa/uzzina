# BUS-01 — Erro na busca ao demorar entre o acento e a letra

**O que é:** o proprietário digitava uma palavra como "adversário" na busca e apareceu um erro. Ele acha que apertou o acento e demorou para apertar o "a". O texto do erro não foi anotado.

**Onde ver:** busca global → digite "advers", aperte o acento, espere um segundo e aperte "a".

**O que foi analisado (24/12/2026, só leitura do código; erro não reproduzido):**

- A busca consulta o banco 300 ms depois da última mudança no texto, a partir de três caracteres. Ela não espera o acento ser completado, então uma pausa pode enviar "advers´" (`app/components/features/GlobalSearchCommand.tsx`).
- Se a consulta falha, a tela mostra "Não foi possível buscar ações. Tente novamente.".
- A relação entre o acento pendente e a falha é hipótese. Também pode ter sido uma falha momentânea de conexão.
- A Vercel não registrou erro nas últimas 24 horas, mas a busca vai direto do navegador ao Supabase e não passaria por lá.

**Antes e depois:** hoje a pausa no acento pode disparar uma busca incompleta. Depois, a busca espera a letra acentuada e não mostra erro por causa disso.

**Status:** aberto para investigar, a pedido do proprietário (24/12/2026). Correção só após aprovação do achado.

**Bloqueado por:** nada.

## O que verificar

- [ ] Reproduzir com pausa entre o acento e a letra em Safari e Chrome no Mac; anotar a mensagem exata e a resposta da consulta.
- [ ] Repetir com ´, ~, ^ e com "ç", e apagando no meio do acento.
- [ ] Conferir se o erro some sozinho ao completar a palavra ou fica na tela.
- [ ] Conferir os registros do Supabase no horário do erro.
- [ ] Verificar se "adversario", sem acento, encontra "adversário". Hoje a consulta não trata acentos; registrar como achado separado.
- [ ] Entregar causa e proposta antes de alterar o código.

## Modelos sugeridos

- Claude Code · Sonnet 5.6 · Investigação localizada em um componente e uma consulta.
- Claude Code · Opus 5.6 · Se o erro só aparecer em um navegador ou vier da biblioteca da busca.
- Codex · GPT-6.2 Sol · Alternativa para reproduzir e propor a correção.

A disponibilidade depende do plano e da ferramenta.
