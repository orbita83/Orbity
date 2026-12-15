# Ciclo de vida do app

Origem: [ADR-0003](../../05-architecture/decisions/ADR-0003.md) (raiz do app), [rotinas.md](../../designs/rotinas.md) (R2, virada do dia) e [ADR-0001](../../05-architecture/decisions/ADR-0001.md) (SQLite).

## CT-0025 — Abertura a frio

- **Origem:** ADR-0003.
- **Pré-condições:** app fora dos recentes. Se possível, use **Forçar parada** nas informações do app.
- **Passos:** abra o app pelo ícone. Repita três vezes.
- **Resultado esperado:** a abertura vai direto para a Início (ou para o onboarding, numa instalação nova), sem tela branca longa nem piscada de tema. Os dados salvos aparecem completos.

## CT-0026 — App encerrado pelo sistema no meio de uma ação

- **Origem:** ADR-0001 (gravação no SQLite); #433; [design do Modo Foco](../../designs/modo-foco-pomodoro.md) ("Bloqueio manual").
- **Pré-condições:** opção de desenvolvedor "Não manter atividades" ligada, ou outro app pesado aberto logo depois.
- **Passos:**
  1. Comece a preencher Nova tarefa, vá para outro app e volte.
  2. Conclua uma rotina e, logo em seguida, vá para outro app e volte.
  3. Durante um **ciclo de foco** em andamento (não em pausa curta ou longa), vá para outro app, espere 2 minutos e volte.
- **Resultado esperado:** nenhum dado salvo some e nada aparece gravado pela metade. A rotina concluída continua concluída. No passo 3, o ciclo de foco volta **pausado**, com o mesmo tempo restante de quando você saiu, sem contar os 2 minutos (#433; CT-0014); caso o sistema encerre o processo antes de salvar a pausa, a sessão continua em execução e o tempo é recalculado por `cycleEndsAt` (design do Modo Foco, "Bloqueio manual"): se ainda restava tempo, ela volta contando o que sobrou depois dos 2 minutos; se o ciclo terminou fora do app, ela mostra o ciclo concluído, e a notificação de fim do ciclo aparece no horário dele. Anote qual dos casos ocorreu. Nas pausas curta e longa, a contagem continua em segundo plano (CT-0017). Anote se o formulário perdeu o que estava preenchido.

## CT-0027 — Virada do dia com o app aberto

- **Origem:** rotinas.md, R2; #505.
- **Pré-condições:** app aberto na lista de Rotinas pouco antes da meia-noite, com uma rotina de hoje concluída que também é do dia seguinte. Não use a virada de domingo para segunda: a semana do Detalhe começa na segunda e não mostraria o domingo.
- **Passos:**
  1. Espere a meia-noite com a lista aberta. Sem tocar, confira a rotina.
  2. Abra a Início e o Detalhe da rotina e confira também.
  3. Volte à lista de Rotinas e toque no círculo da rotina para concluí-la no novo dia. No Detalhe, os círculos marcam tarefas e não concluem a rotina.
  4. No Detalhe da rotina, confira a semana.
- **Resultado esperado:**
  - Nos passos 1 e 2, sem nenhum toque, as três telas mostram o novo dia, com a rotina desmarcada.
  - No passo 3, a rotina fica concluída hoje.
  - No passo 4, a semana mostra os dois dias concluídos, e a sequência não perdeu o dia anterior.
  - O toque no instante exato da virada, antes de a tela reler (#505), tem janela curta demais para teste manual. Ele é coberto por `src/viewmodel/useRoutinesViewModel.test.ts` ("#505: tocar depois da virada, antes da releitura, …") e por `src/usecase/routineUseCases.test.ts`, do PR #568.

## CT-0028 — Troca de fuso horário

- **Origem:** rotinas.md, R2 (detecção de mudança de data e fuso).
- **Pré-condições:** data e hora automáticas desligadas. Tarefas para hoje e para amanhã.
- **Passos:** com o app aberto, mude o fuso para um em que a data local já é o dia seguinte. Volte ao app. Depois, restaure o fuso.
- **Resultado esperado:** o app passa a mostrar o novo dia sem precisar ser fechado. Ao restaurar, volta ao dia original. Nenhuma tarefa ou rotina muda de dia salvo.
