# DS38 — Estudar a hierarquia das variantes de botões

**O que é:** Hoje, na gaveta de uma ação → Instagram → Conteúdo, “Publicar agora” e “Programar” têm a mesma aparência. Como levam a fluxos diferentes, a interface não deixa claro qual é a ação principal nem que “Programar” abre outro modo.

**Componente:** Variantes do `PrismButton` e orientação de uso no design system da UZZINA. O caso que motivou o estudo fica em uma ação de Instagram, aba **Conteúdo**, seção **Publicação**.

**Entrega:** Estudo e guia de decisão para o proprietário e para os agentes: quando usar cada variante disponível (por exemplo, principal, secundária, contorno, ghost, link e destrutiva), como distinguir ação principal, alternativa e navegação, e como evitar concorrência visual entre controles próximos.

**Bloqueado por:** Nenhum (estudo pode começar imediatamente).

**Status:** encerrado em 24/12/2026 com a entrega do [estudo](../../../docs/audits/2026-12-22-button-hierarchy-study.md). Execução em [DS39](39-confirm-destructive-buttons.md).

## Critérios de aceite

- [ ] Inventariar as variantes Prism existentes e identificar seu uso atual nas telas reais da UZZINA.
- [ ] Separar hierarquia de importância da ação, agrupamento de controles e estilo de navegação; não presumir que uma variante tem o mesmo papel em todos os contextos.
- [ ] Comparar exemplos reais, incluindo “Publicar agora” e “Programar”, e explicar por que duas variantes iguais podem ou não funcionar naquele contexto.
- [ ] Entregar critérios simples, exemplos e recomendações de uso para que proprietário e agentes escolham variantes de forma consistente.
- [ ] Registrar fontes externas consultadas e distinguir requisitos de acessibilidade de convenções e escolhas de produto.
- [ ] Não alterar componentes, telas, tokens ou instruções permanentes dos agentes durante o estudo; qualquer mudança fica para decisão posterior do proprietário.

## Modelos sugeridos

- Codex — gpt-6.1-terra. Bom para inspecionar e comparar visualmente os botões em contextos reais da interface.
- Codex — gpt-6.2-sol. Adequado para inventariar usos e transformar achados em critérios concisos, com custo menor.
- Codex — gpt-6.2-astra. Indicado para sintetizar referências de design system, acessibilidade e convenções internas em um guia consistente.

As opções dependem da disponibilidade no plano e na ferramenta de execução.
