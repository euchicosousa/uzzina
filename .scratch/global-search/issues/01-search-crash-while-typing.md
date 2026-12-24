# BUS-01 — A busca derruba a tela ao continuar digitando

**O que é:** ao digitar na busca com uma pequena pausa entre as letras, a tela inteira cai. O proprietário viu isso com "anivers". Acontece com qualquer palavra que já encontrou alguma ação, na letra seguinte.

**Onde ver:** busca global → digite "ani", espere as ações aparecerem e digite "v".

**Causa (24/12/2026, reproduzida em teste):** a cada letra, a tela apaga a lista de ações e retira o grupo "Ações". A biblioteca da lista (cmdk 1.1.1) ainda tenta ordenar o grupo retirado e gera um erro que derruba a tela. O acento não tem relação. A versão anterior às correções de 22/12 cai do mesmo jeito. Digitando rápido não acontece, porque as ações não chegam a aparecer.

**Correção proposta:** os grupos "Parceiros" e "Ações" continuam montados e ficam só escondidos quando estão vazios (`app/components/features/GlobalSearchCommand.tsx`). Visualmente, nada muda.

**Verificação:** oito sequências de digitação sem queda; cinco caíam antes. Testes da busca e typecheck passam.

**Status:** publicação aprovada pelo proprietário em 24/12/2026 e enviada pela `main`; falta o aceite em produção.

## Aceite

- [ ] Em produção, digitar "aniversário" devagar, letra por letra, e apagar também devagar: a busca continua aberta e mostra as ações.

## Achado separado

- A consulta não trata acentos: "aniversario" não encontra "Aniversário". Sem autorização de mudança.

## Modelos sugeridos

- Claude Code · Sonnet 5.6 · Mudança pequena em um componente.
- Claude Code · Opus 5.6 · Se a queda voltar em outra lista que use a mesma biblioteca.
- Codex · GPT-6.2 Sol · Alternativa para revisar a correção.

A disponibilidade depende do plano e da ferramenta.
