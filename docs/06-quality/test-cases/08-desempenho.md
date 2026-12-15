# Desempenho percebido

Origem: teste no Galaxy A06 em 14/12/2026 (#538, #539 e #540) e [`design-system/03-fundamentos.md`](../../../design-system/03-fundamentos.md) (movimento).

## CT-0031 — Tempo de abertura a frio

- **Origem:** medição de 14/12/2026 no A06: cerca de 1,4 s.
- **Pré-condições:** app fechado com **Forçar parada**. Aparelho sem outros apps pesados abertos.
- **Passos:** meça a abertura três vezes e anote a mediana. Com o aparelho ligado ao computador, a medida pode vir de `adb shell am start -W -n io.github.orbita83.orbity/.MainActivity` (campo `TotalTime`). Sem computador, cronometre do toque no ícone até a Início mostrar os dados.
- **Resultado esperado:** a mediana fica perto da referência do mesmo aparelho. Uma piora de mais de 30% em relação ao último registro vira issue `[FIX]` com as duas medidas.

## CT-0032 — Fluidez das animações num aparelho de entrada

- **Origem:** `03-fundamentos.md`, movimento.
- **Pré-condições:** animações do sistema ligadas.
- **Passos:** role a lista de Tarefas com mais de 30 tarefas, abra e feche o grupo "Concluídas", gire o planeta do Cosmos, inicie o foco e colete estrelas.
- **Resultado esperado:** rolagem e animações sem travadas visíveis, nem toques que demoram a responder. Anote a tela e a ação de qualquer travada. Se o aparelho permitir, ligue "Perfil de renderização da GPU" nas opções de desenvolvedor para confirmar.
