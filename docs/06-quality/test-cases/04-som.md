# Som

Origem: [ADR-0006](../../05-architecture/decisions/ADR-0006.md). O som acompanha o que a tela já mostra e nunca é o único aviso. Não toca no modo silencioso e não interrompe o áudio de outro app.

**Preparação da área:** uma conquista só dá crédito, som e anúncio uma vez. Faça os casos na ordem e, antes do CT-0018, deixe **quatro conquistas liberadas e ainda não coletadas** (Conquistas mostra **Coletar** em cada uma). Exemplos numa instalação nova: Primeira tarefa, Primeira rotina, Primeira sessão de foco (um ciclo completo) e Primeira constelação (5 de poeira estelar). O CT-0018 usa duas, e o CT-0020, as outras duas.

## CT-0018 — Som da moeda ao coletar estrelas

- **Origem:** ADR-0006, item 5.
- **Pré-condições:** as quatro conquistas da preparação. Volume de mídia em 50% e o modo de toque normal.
- **Passos:** em Conquistas, toque em **Coletar** numa conquista. Toque duas vezes seguidas em **Coletar** numa segunda conquista.
- **Resultado esperado:** um som curto de moeda a cada coleta que de fato entra no saldo. O toque duplo toca o som só uma vez. A tela mostra o saldo novo e o texto da coleta.

## CT-0019 — Fanfarra da conquista

- **Origem:** ADR-0006, item 5; #376.
- **Pré-condições:** uma conquista ainda bloqueada e fácil de liberar (ex.: Ritmo de estudo, com 9 tarefas concluídas; ou Primeira rotina, se nenhuma rotina foi concluída).
- **Passos:** faça a ação que libera a conquista.
- **Resultado esperado:** a fanfarra toca uma vez, junto com o aviso de conquista no topo da tela. Ao abrir o app de novo depois, ela não toca outra vez.

## CT-0020 — Modo silencioso e áudio de outro app

- **Origem:** ADR-0006, "Respeito ao aparelho".
- **Passos:**
  1. Coloque o aparelho no modo silencioso (ou vibrar) e toque em **Coletar** na terceira conquista da preparação.
  2. Volte ao modo normal. Toque uma música em outro app e, com o Orbity na frente, toque em **Coletar** na quarta conquista.
- **Resultado esperado:** no silencioso, nenhum som toca, e a coleta e o texto funcionam. Com a música tocando, o som da moeda toca sem pausar nem interromper a música. Se a música baixar de volume por um instante e voltar, anote.
