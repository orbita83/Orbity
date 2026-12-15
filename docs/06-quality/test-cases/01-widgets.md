# Widgets da tela inicial

Origem: #282 e o ADR-0007 (`docs/05-architecture/decisions/ADR-0007.md`), que entra com o PR #528. Os cinco widgets são `OrbityFull` (Completo, 4×4), `OrbityTasks`, `OrbityFocus`, `OrbityCosmos` e `OrbityAchievements`.

> Os widgets entram com o PR #528. Numa versão sem eles, marque estes casos como **N/A**.

## CT-0001 — Adicionar os cinco widgets

- **Origem:** #282; ADR-0007, item 1.
- **Pré-condições:** app instalado pelo build de release e aberto ao menos uma vez. Há pelo menos uma tarefa pendente para hoje.
- **Passos:**
  1. Na tela inicial do Android, toque e segure numa área vazia e abra **Widgets**.
  2. Procure o Orbity e confira a lista e as imagens de prévia.
  3. Adicione os cinco widgets, um de cada vez.
- **Resultado esperado:** os cinco aparecem na lista com nome, descrição em pt-BR e prévia. Depois de adicionado, cada um mostra dados reais em poucos segundos, sem ficar em branco nem com "Carregando" parado. O texto cabe no tamanho padrão, sem cortes.

## CT-0002 — Concluir e reabrir a próxima tarefa pelo widget

- **Origem:** #282; ADR-0007, item 4 (`toggleTaskCompletion`).
- **Pré-condições:** widget de Tarefas ou Completo na tela. App fechado (deslize-o para fora dos recentes).
- **Passos:**
  1. Toque no círculo de concluir da próxima tarefa.
  2. Aguarde o widget redesenhar.
  3. Toque de novo para reabrir.
  4. Abra o app e confira Tarefas e a Início.
- **Resultado esperado:** o widget mostra a tarefa concluída e, depois, a reabertura. No app, a tarefa está no estado do último toque, e a sequência, a poeira estelar e as conquistas refletem a conclusão, como se ela tivesse sido feita no app. Anote quanto tempo o primeiro redesenho levou com o app fechado.

## CT-0003 — Pausar e retomar pelo widget

- **Origem:** #282; ADR-0007, item 6; #433 (sair durante o foco pausa a sessão; as pausas curta e longa continuam em segundo plano).
- **Pré-condições:** sessão com o primeiro ciclo de foco concluído e a **pausa curta** iniciada no app. Widget de Foco ou Completo na tela.
- **Passos:**
  1. Vá para a tela inicial do Android e confira o widget.
  2. Toque em **Pausar** no widget. Depois, toque em **Retomar**.
  3. Abra o app na sessão.
  4. Espere o fim da pausa curta, até a sessão mostrar **Iniciar próximo foco**. Toque nele e volte à tela inicial do Android.
- **Resultado esperado:**
  - No passo 1, o widget mostra "Pausa curta", o horário de término e **Pausar**, sem contagem segundo a segundo.
  - Pausado, mostra o tempo restante e **Retomar**.
  - Ao retomar, o término é recalculado.
  - O app mostra o mesmo estado.
  - No passo 4, a saída pausa o foco (#433), e o widget mostra "Pausado" com **Retomar**.
  - Não retome o foco pelo widget neste caso: retomar faria o foco contar fora da tela, o que a regra da #433 não prevê. O comportamento esperado aguarda decisão no PR #528. Se testar, registre o que aconteceu, sem marcar como falha.

## CT-0004 — Abrir o app pelo widget

- **Origem:** #282.
- **Pré-condições:** os cinco widgets na tela.
- **Passos:** toque na área principal de cada widget (fora dos botões de ação), voltando à tela inicial entre um e outro.
- **Resultado esperado:** cada widget abre o app na tela que corresponde a ele (por exemplo, o Cosmos pelo widget do Cosmos), sem tela em branco.

## CT-0005 — Atualização depois de usar o app

- **Origem:** ADR-0007, item 5.
- **Pré-condições:** os widgets na tela.
- **Passos:**
  1. Abra o app, conclua uma tarefa, colete as estrelas de uma conquista e acenda uma estrela no Cosmos.
  2. Volte à tela inicial pelo botão Início do Android.
- **Resultado esperado:** ao ir para o segundo plano, o app redesenha os cinco widgets, que passam a mostrar a próxima tarefa, a sequência, o saldo e as conquistas novos.

## CT-0006 — Virada do dia nos widgets

- **Origem:** ADR-0007, item 5 (`updatePeriodMillis` de 30 min); [rotinas.md](../../designs/rotinas.md), R2.
- **Pré-condições:** widgets na tela pouco antes da meia-noite, com tarefas de hoje e de amanhã.
- **Passos:** deixe o aparelho parado até 30 minutos depois da meia-noite, sem abrir o app. Confira os widgets.
- **Resultado esperado:** em até 30 minutos depois da virada, a próxima tarefa e a semana da sequência já são as do novo dia. Se o widget continuar no dia anterior, anote o horário e o launcher.
