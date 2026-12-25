# ATU-01 — O app quebra ao voltar depois de um tempo

**O que é:** com a aba aberta há um tempo, o primeiro clique podia derrubar a tela inteira, com "Something went wrong!". Ao atualizar a página, tudo voltava ao normal. O proprietário viu isso três vezes em 24/12/2026.

**Onde ver:** qualquer tela do app aberta antes de uma publicação; por exemplo, abrir uma ação em Hoje.

**Causa (24/12/2026, reproduzida em simulação):** cada publicação troca o nome dos arquivos do app. A aba antiga pedia um arquivo que não existe mais, e o erro derrubava a tela. Não há registro dos erros do navegador do proprietário, então a ligação com as três quedas é provável, não confirmada.

**Correção:**

- Ao voltar para a aba, o app confere se há versão nova e se atualiza sozinho, só com nada aberto e nada digitado na página. Em Administração, Minha Conta e Planejamento ele nunca faz isso sozinho.
- Se uma parte não carregar, a página segue de pé. O app se atualiza quando é seguro; se não for, mostra um aviso com o botão "Atualizar página".
- Erros gerais mostram uma tela em português, no lugar da tela em inglês.

**Verificação (25/12/2026):** duas versões do app em servidor local, com dados fictícios. Conferidos: clique em aba antiga, volta para a aba, ação aberta, texto digitado, sem internet e mesma versão. Não testado no Safari nem em produção.

**Status:** publicada em 25/12/2026 (`3b7fa76f`, Vercel Ready). Encerrada no mesmo dia, com "tudo certo, pode finalizar" do proprietário. A atualização automática depois de uma publicação ainda não foi observada em produção.

## Aceite

- [ ] Deixar o app aberto durante uma publicação, voltar e abrir uma ação: o app se atualiza sozinho e não mostra tela de erro.

## Modelos sugeridos

- Claude Code · Sonnet 5.6 · Ajustes de texto ou de quando atualizar.
- Claude Code · Opus 5.6 · Se a quebra voltar e precisar de nova investigação.
- Codex · GPT-6.2 Sol · Alternativa para revisar a correção.

A disponibilidade depende do plano e da ferramenta.
