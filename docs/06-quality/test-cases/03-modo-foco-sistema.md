# Modo Foco com o sistema

Origem: [EC-0007](../../04-specifications/edge-cases/EC-0007-interrupcao-sessao-modo-foco-em-andamento.md), [ADR-0005](../../05-architecture/decisions/ADR-0005.md) (tela acesa), [design do Modo Foco](../../designs/modo-foco-pomodoro.md) e [UC-0010](../../04-specifications/use-cases/UC-0010-iniciar-modo-foco.md).

Para não esperar 25 minutos, use a menor duração que o preparo permite.

## CT-0013 — Fim do ciclo com o app em segundo plano

- **Origem:** design do Modo Foco (notificação do fim do ciclo).
- **Pré-condições:** permissão de notificações concedida. Sessão de foco iniciada.
- **Passos:** vá para a tela inicial do Android e abra outro app até o fim do ciclo. Toque na notificação.
- **Resultado esperado:** a notificação do fim do ciclo aparece no horário. O toque abre o Orbity na sessão de foco, que mostra o ciclo concluído e oferece **Seguir para a pausa**. A Início mostra "Ciclo concluído em …" (#538).

## CT-0014 — Fim do ciclo com a tela bloqueada

- **Origem:** design do Modo Foco.
- **Pré-condições:** como no CT-0013.
- **Passos:** bloqueie a tela pelo botão lateral e espere o fim do ciclo. Desbloqueie e abra o app.
- **Resultado esperado:** a notificação aparece na tela bloqueada. O tempo focado conta até o fim do ciclo, sem perder os minutos com a tela apagada.

## CT-0015 — Tela acesa durante o foco

- **Origem:** ADR-0005; #335.
- **Pré-condições:** tempo de tela apagada do Android em 30 segundos.
- **Passos:**
  1. Inicie uma sessão e não toque no aparelho por 2 minutos.
  2. Pause a sessão e espere mais 1 minuto.
- **Resultado esperado:** com o foco rodando, a tela não apaga. Pausado, ela volta a seguir o tempo do sistema. Se o app não conseguir manter a tela acesa, aparece o aviso acolhedor de que ela pode apagar e de que o foco pausa e guarda o tempo.

## CT-0016 — Sair no meio da sessão

- **Origem:** EC-0007, CA-02.
- **Pré-condições:** sessão em andamento.
- **Passos:**
  1. Use o voltar do Android na sessão. Leia a confirmação e escolha **Pausar e sair**.
  2. Volte pela Início e retome.
  3. Toque em **Encerrar** e confirme.
- **Resultado esperado:** a confirmação explica que o foco pausa e que o tempo fica guardado. Ao retomar, o tempo continua de onde parou. Encerrar não conclui a tarefa ligada, não mostra mensagem punitiva e cancela a notificação pendente do fim do ciclo: nenhuma notificação aparece depois.

## CT-0017 — Pausa curta e longa

- **Origem:** design do Modo Foco; #375.
- **Pré-condições:** ciclo de foco concluído.
- **Passos:** toque em **Iniciar pausa curta**. Durante a pausa, toque em **Encerrar** e leia a confirmação. Cancele e espere o fim da pausa.
- **Resultado esperado:** a tela identifica que é uma pausa e qual pausa é. O texto da confirmação combina com a pausa. No fim da pausa, a notificação avisa e o app oferece o próximo foco. Até a #375 ser resolvida, a identificação da pausa e o texto da confirmação são falhas conhecidas: registre-as como **Falhou** com a referência à #375, sem abrir issue nova.
