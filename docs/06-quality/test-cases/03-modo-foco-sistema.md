# Modo Foco com o sistema

Origem: [EC-0007](../../04-specifications/edge-cases/EC-0007-interrupcao-sessao-modo-foco-em-andamento.md), [FL-0010](../../04-specifications/flows/FL-0010.md), [ADR-0005](../../05-architecture/decisions/ADR-0005.md) (tela acesa), [design do Modo Foco](../../designs/modo-foco-pomodoro.md) e [UC-0010](../../04-specifications/use-cases/UC-0010-iniciar-modo-foco.md).

> **Regra da #433:** sair da sessão durante um ciclo de **foco** (voltar, ir para a tela inicial, trocar de app ou bloquear a tela) pausa o foco e guarda o tempo que falta. As pausas **curta e longa** continuam contando em segundo plano e avisam no fim.

Para não esperar 25 minutos, use a menor duração que o preparo permite.

## CT-0013 — Fim do ciclo com a sessão na tela

- **Origem:** FL-0010; #538.
- **Pré-condições:** sessão de foco iniciada, com a tela da sessão aberta.
- **Passos:** deixe a tela da sessão aberta até o fim do ciclo. Volte à Início pelo **Voltar**.
- **Resultado esperado:** no fim do ciclo, a sessão mostra o ciclo concluído e oferece **Iniciar pausa curta** (ou **Iniciar pausa longa**, depois do quarto ciclo). A Início mostra "Ciclo concluído em …" e **Seguir para a pausa** (#538).

## CT-0014 — Sair durante o foco pausa e guarda o tempo

- **Origem:** #433; design do Modo Foco, "Bloqueio manual".
- **Pré-condições:** sessão de foco em andamento, com alguns minutos restantes. Anote o tempo que falta.
- **Passos:**
  1. Vá para a tela inicial do Android pelo botão Início. Espere 2 minutos e volte ao app.
  2. Retome. Bloqueie a tela pelo botão lateral, espere 2 minutos, desbloqueie e volte ao app.
- **Resultado esperado:** nas duas saídas, a sessão volta **pausada**, com o mesmo tempo restante anotado (diferença de poucos segundos). Nenhuma notificação de fim do ciclo aparece enquanto o foco está pausado. **Retomar** continua do tempo guardado.

## CT-0015 — Tela acesa durante o foco

- **Origem:** ADR-0005; #335.
- **Pré-condições:** tempo de tela apagada do Android em 30 segundos.
- **Passos:**
  1. Inicie uma sessão e não toque no aparelho por 2 minutos.
  2. Pause a sessão e espere mais 1 minuto.
- **Resultado esperado:** com o foco rodando, a tela não apaga. Pausado, ela volta a seguir o tempo do sistema. Se o app não conseguir manter a tela acesa, aparece o aviso acolhedor de que ela pode apagar e de que o foco pausa e guarda o tempo.

## CT-0016 — Sair pelo voltar e encerrar

- **Origem:** EC-0007, CA-02.
- **Pré-condições:** sessão em andamento.
- **Passos:**
  1. Use o voltar do Android na sessão. Leia a confirmação e escolha **Pausar e sair**.
  2. Volte pela Início e retome.
  3. Toque em **Encerrar** e confirme. Volte à Início pelo **Voltar**.
- **Resultado esperado:** a confirmação explica que o foco pausa e que o tempo fica guardado. Ao retomar, o tempo continua de onde parou. Encerrar não conclui a tarefa ligada, não mostra mensagem punitiva e cancela o aviso do fim do ciclo, que não aparece depois. A sessão mostra a "Última sessão", e a Início também.

## CT-0017 — Pausas curta e longa, também em segundo plano

- **Origem:** FL-0010 (pausa curta depois de cada ciclo e longa depois do quarto); #375.
- **Pré-condições:** permissão de notificações concedida. Uma sessão **nova** com o primeiro ciclo de foco concluído (como no CT-0013), para que a sessão ofereça **Iniciar pausa curta**.
- **Passos:**
  1. Toque em **Iniciar pausa curta**. Durante a pausa, toque em **Encerrar**, leia a confirmação e cancele.
  2. Vá para a tela inicial do Android e espere o fim da pausa. Toque na notificação.
  3. Siga até concluir o **quarto** ciclo de foco. Confira que o botão passa a ser **Iniciar pausa longa** e inicie-a. Durante a pausa longa, toque em **Encerrar**, leia a confirmação e cancele.
  4. Vá para a tela inicial do Android e espere o fim da pausa longa. Toque na notificação.
- **Resultado esperado:**
  - A tela identifica que é uma pausa e qual é (curta ou longa), e o texto da confirmação combina com a pausa, tanto na curta (passo 1) quanto na longa (passo 3).
  - Em segundo plano, a pausa curta e a longa continuam contando: a notificação avisa no fim de cada uma, e o toque abre a sessão, que oferece o próximo foco.
  - Depois do quarto ciclo, a pausa é a longa.
  - Até a #375 ser resolvida, a identificação da pausa e o texto da confirmação são falhas conhecidas. Registre-as como **Falhou** com a referência à #375, sem abrir issue nova (README, Seção 4).
