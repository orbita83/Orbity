# Som

Origem: [ADR-0006](../../05-architecture/decisions/ADR-0006.md). O som acompanha o que a tela já mostra e nunca é o único aviso. Não toca no modo silencioso e não interrompe o áudio de outro app.

## CT-0018 — Som da moeda ao coletar estrelas

- **Origem:** ADR-0006, item 5.
- **Pré-condições:** uma conquista com estrelas para coletar. Volume de mídia em 50% e o modo de toque normal.
- **Passos:** em Conquistas, toque em **Coletar**. Toque duas vezes seguidas no mesmo botão em outra conquista.
- **Resultado esperado:** um som curto de moeda a cada coleta que de fato entra no saldo. O toque duplo toca o som só uma vez. A tela mostra o saldo novo e o texto da coleta.

## CT-0019 — Fanfarra da conquista

- **Origem:** ADR-0006, item 5; #376.
- **Pré-condições:** uma ação perto de liberar uma conquista (ex.: a primeira tarefa concluída de um estudante novo).
- **Passos:** faça a ação que libera a conquista.
- **Resultado esperado:** a fanfarra toca uma vez, junto com o aviso de conquista no topo da tela. Ao abrir o app de novo depois, ela não toca outra vez.

## CT-0020 — Modo silencioso e áudio de outro app

- **Origem:** ADR-0006, "Respeito ao aparelho".
- **Passos:**
  1. Coloque o aparelho no modo silencioso (ou vibrar) e repita o CT-0018.
  2. Volte ao modo normal. Toque uma música em outro app e repita o CT-0018 com o Orbity na frente.
- **Resultado esperado:** no silencioso, nenhum som toca, e a coleta e o texto funcionam. Com a música tocando, o som da moeda toca sem pausar nem interromper a música. Se a música baixar de volume por um instante e voltar, anote.
