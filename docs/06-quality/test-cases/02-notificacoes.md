# Lembretes de tarefa

Origem: [FL-0016](../../04-specifications/flows/FL-0016.md), [EC-0010](../../04-specifications/edge-cases/EC-0010-lembrete-tarefa-sem-permissao-ou-horario-passado.md), [RN-0011](../../02-requirements/business-rules/RN-0011.md) [ADR-0002](../../05-architecture/decisions/ADR-0002.md) e [ADR-0004](../../05-architecture/decisions/ADR-0004.md) (alarmes exatos). Anote no registro se a permissão de alarmes exatos estava concedida: sem ela, o Android pode atrasar o lembrete.

## CT-0007 — Lembrete com o app fechado

- **Origem:** FL-0016, fluxo principal.
- **Pré-condições:** permissão de notificações concedida. Crie uma tarefa avulsa para hoje, com horário de início daqui a 3 minutos.
- **Passos:** feche o app (deslize-o para fora dos recentes), bloqueie a tela e espere o horário. Toque na notificação.
- **Resultado esperado:** a notificação aparece no horário, com o título da tarefa e texto acolhedor, sem tom de cobrança. O toque abre o app na aba **Tarefas**. Anote o atraso, se houver.

## CT-0008 — Lembrete com o app em segundo plano e aberto

- **Origem:** FL-0016, fluxo principal.
- **Pré-condições:** como no CT-0007, com duas tarefas: uma daqui a 3 minutos e outra daqui a 6.
- **Passos:** deixe o app em segundo plano até o primeiro lembrete. Depois, deixe-o aberto na Início até o segundo.
- **Resultado esperado:** os dois lembretes aparecem no horário. Com o app aberto, a notificação também aparece e o toque leva a **Tarefas**.

## CT-0009 — Editar, concluir e excluir cancelam ou movem o lembrete

- **Origem:** FL-0016, fluxos 3a, 3b e 3c.
- **Pré-condições:** três tarefas com lembrete nos próximos 10 minutos.
- **Passos:**
  1. Mude o horário da primeira para mais 5 minutos.
  2. Conclua a segunda e, em seguida, reabra-a.
  3. Exclua a terceira e espere a janela de desfazer passar.
- **Resultado esperado:** a primeira avisa só no novo horário. A segunda avisa no horário original, porque foi reaberta com o horário ainda no futuro. A terceira não avisa.

## CT-0010 — Sem a permissão de notificações

- **Origem:** EC-0010, CA-01 e CA-02.
- **Pré-condições:** nas configurações do Android, desligue as notificações do Orbity.
- **Passos:** crie uma tarefa com horário futuro e salve. Edite-a e conclua-a.
- **Resultado esperado:** salvar, editar e concluir funcionam. Ao salvar, aparece uma indicação não bloqueante e sem tom punitivo de que as notificações estão desligadas, com o caminho para ativá-las. Nenhum lembrete aparece.

## CT-0011 — Horário já passado

- **Origem:** EC-0010, CA-03 e CA-04.
- **Pré-condições:** permissão concedida.
- **Passos:**
  1. Crie uma tarefa com horário de início 5 minutos no passado.
  2. Edite uma tarefa que tem lembrete futuro para um horário já passado.
- **Resultado esperado:** nenhuma das duas gera notificação. O lembrete antigo da segunda é cancelado.

## CT-0012 — Lembrete depois de reiniciar o aparelho

- **Origem:** FL-0016, fluxo 3d (reconciliação).
- **Pré-condições:** uma tarefa com lembrete daqui a 15 minutos.
- **Passos:**
  1. Reinicie o aparelho e não abra o app. Espere o horário.
  2. Se o lembrete não aparecer, crie outra tarefa com lembrete, reinicie, abra o app na aba **Tarefas** e espere o horário.
- **Resultado esperado:** o lembrete aparece depois do reinício. Se o sistema o descartou, abrir a aba Tarefas o reagenda (fluxo 3d) e ele aparece no horário. Anote qual dos dois aconteceu.
