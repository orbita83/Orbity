# Padrões

<!-- Camada 4 do Design System: fluxos e padrões de interação do Orbity. -->

## 1. Entrada e Onboarding (F0)

- **Objetivo:** Apresentar o app e liberar acesso rápido à Tela Inicial.
- **Componentes:** Splash interna no tema cósmico (`CosmicSky`, planeta estático `PlanetIllustration bare`, marca **Orbity** em `font.brand`, slogan *"Seu universo de estudos, no seu ritmo."* em `font.body` e três pontos decorativos pulsando em `color.focus`, fora da árvore de acessibilidade e estáticos com movimento reduzido), Carrossel de 4 passos com indicadores de etapa (`space.sm`, `color.action`), Botões "Voltar" (secundário) e "Próximo" (principal) lado a lado no rodapé, com "Próximo" na linha toda no passo 1 (`button.bg`, `button.label`, `button.radius`, `font.label`), Botão de texto "Pular" no topo (`color.focus`, `font.label`, `target.minSize`), com o nome falado "Pular apresentação".
- **Passos:**
  1. A splash nativa fica na tela até o app saber se a apresentação deve aparecer (com prazo, para nunca bloquear o acesso). Em seguida, a splash interna exibe o planeta, a marca **Orbity**, o slogan e três pontos pulsando; avança automaticamente para o passo 1 após cerca de 1 s ou imediatamente por toque em "Continuar". Com o leitor de tela ligado, não avança sozinha: espera o toque em "Continuar" (WCAG 2.2.1).
  2. Carrossel de 4 passos que contam um ciclo só: **Seu universo de estudos**, **Conclua e veja acontecer**, **Foque no seu tempo** e **Revele seu planeta**. Os passos 2 a 4 têm uma demonstração que o estudante toca, sem gravar nada (concluir uma tarefa, mudar os minutos, acender duas estrelas). Estudante avança com "Próximo" ou sai via "Pular". Ao trocar de passo, o foco do leitor de tela vai para o título do passo novo, que anuncia a posição ("Passo 2 de 4: …").
  3. Fim do fluxo direciona para **1. Tela Inicial**. "Pular" e "Começar" registram que a apresentação foi vista; se o registro falhar ou não responder em cerca de 3 s, a saída segue mesmo assim, e o registro continua em segundo plano (#354).
  4. **Rever a apresentação:** "Como funciona?", em Configurações (F10), reabre o carrossel no passo 1, sem a splash. Concluir ou pular volta a Configurações, não à Tela Inicial.
- **Estados:**

| Situação | O que vê | Tokens |
| :--- | :--- | :--- |
| **Carregando** | Splash nativa, sem indicador nem anúncio de carregamento no leitor de tela | `color.surface` |
| **Vazio** | Primeiro passo com o planeta em órbita de ícones e introdução | `font.title`, `font.body`, `space.lg` |
| **Sucesso** | Transição imediata e fluida para Tela Inicial | `motion.duration.medium`, `motion.easing.standard` |

- **Demonstrações (1.4, onboarding novo, #577):** desenhadas na página "Onboarding novo (proposta)" do protótipo do Claude Design e aprovadas pelo operador em 15/12/2026. Cada uma é um componente de `src/view/components/` e usa só tokens e componentes do app:
  - **Passo 1 (`OnboardingUniverseDemo`):** o planeta parado, só com o planeta e o anel (`PlanetIllustration bare`, a marca do app), com três ícones em órbita (tarefa, rotina e foco, em `color.focus` sobre `color.surface-variant`). Os ícones são o que o app reúne; não são lua nem asteroides. É lida como uma imagem só, com um resumo. Com movimento reduzido, os ícones ficam parados.
  - **Passo 2 (`OnboardingConcludeDemo`):** card da semana (chama, "N dias seguidos", `CoinBalance` e os sete dias) e duas tarefas de exemplo com `CheckCircle`. A primeira conclusão do dia entra na sequência (2 para 3 dias), acende hoje e rende 1 de poeira estelar, com a moeda voando até o saldo (`CoinFlight`); a segunda só marca a tarefa. Desmarcar desfaz o exemplo.
  - **Passo 3 (`OnboardingFocusDemo`):** o mesmo seletor de duração do Modo Foco, com as durações do app (5, 10, 15, 20, 25, 30 e 45 min), o anel (`ProgressRing`) e a poeira estelar do bloco (uma por 10 min, arredondando para cima). Não inicia sessão.
  - **Passo 4 (`OnboardingRevealDemo`):** a constelação Lyra do Cosmos, com os preços, as posições e o bônus reais. Três estrelas já acesas e duas por acender (Sheliak por 4 e Sulafat por 5, em botões de 48 dp com o preço no selo). Acender gasta do saldo de exemplo; com as cinco, o planeta Cristais de Lyra aparece (`pop`) e a constelação paga o bônus de 4.
  - Os passos 2 a 4 não são lidos como uma imagem só: cada controle tem papel, nome e estado. A altura é livre (nunca fixa em volta de texto) e a demonstração tem largura máxima de 360 dp. O que muda ao tocar (sequência, poeira estelar do dia e do bloco, saldo e a revelação do planeta) é anunciado em regiões ativas já montadas, sem mover o foco (WCAG 4.1.3, ACE-15). No passo 4, a estrela acesa continua sendo o mesmo botão, só desabilitado, para o foco não se perder, e Sheliak e Sulafat ficam com 56 dp entre os centros (alvos de 48 dp com 8 dp de respiro) em qualquer largura. O anel do passo 3 não usa a luz líquida, que é só do anel da Tela Inicial. Tudo o que se mexe sozinho para com movimento reduzido. O planeta animado (`ProceduralPlanet`) não aparece no onboarding.
- **Faça:** Permita pular o onboarding a qualquer momento.
- **Evite:** Bloquear o estudante com cadastros obrigatórios antes da tela inicial.

---

## 2. Navegação e Modo Foco (F1, F2)

- **Objetivo:** Mostrar de relance como está o dia do estudante (sequência, saldo de poeira estelar, conquistas, progresso, Modo Foco e o que há para hoje) e levar a cada área com um toque, sem painel escondido.
- **Origem:** Nova Tela Inicial da 1.4 (protótipo "Orbity · Protótipo", página 0.4, aprovado pelo operador em 03/12/2026). Substitui a composição de planeta central e painel deslizante (1.2/1.3), registrada em [08-home-cosmica.md](08-home-cosmica.md) e no [painel deslizante](04-componentes/painel-deslizante.md), que saiu do app.
- **Componentes:** cabeçalho com data, saudação e Configurações; resumo do dia: a [sequência com a semana](04-componentes/visualizacao-sequencia.md#sequência-com-a-semana-streakweekcard-14) (`StreakWeekCard`) com o [anel de progresso compacto](04-componentes/barra-progresso.md#anel-de-progresso-progressring-14) (`ProgressRing`) no mesmo card (#380); atalho do saldo com a [moeda](04-componentes/moeda.md) (`CoinIcon`) e a constelação em andamento; atalho do troféu com a contagem de conquistas e a próxima meta; card do Modo Foco com `PrimaryButton` com ▶ e reflexo laminado e a última sessão; lista "Para hoje", uma linha-card por item, com [círculo de concluir](04-componentes/circulo-concluir.md) à esquerda e [quadro de ícone](04-componentes/quadro-icone.md) pequeno na cor da categoria; aviso da poeira estelar do dia; navbar `NavBar` com quatro abas. Tudo em `themes.cosmic`.
- **Passos:**

  1. O estudante abre o app e vê, de cima para baixo: a data e a saudação pelo horário ("Bom dia, Ana"), o resumo do dia (sequência, progresso e a semana de segunda a domingo), "Para hoje", o Modo Foco e os atalhos do saldo e do troféu. As seções entram em cascata (`motion.stagger`), só na primeira vez. Revisto na #380: "Para hoje" era o último bloco e, num telefone de 412 × 915 dp, só o primeiro item aparecia sem rolar; agora a primeira tela mostra três itens e o Modo Foco.
  2. O atalho do saldo mostra, de cima para baixo, a moeda com o saldo ao lado, na mesma linha, o nome "Poeira estelar" em `font.body-sm` e `color.on-surface-variant` (a moeda do app, com o mesmo nome em todas as telas, #454) e a constelação em andamento (um ponto por estrela e "Lyra 3/5"). O toque abre o Cosmos.
  3. O atalho do troféu mostra, de cima para baixo, o troféu em `color.focus`, as conquistas alcançadas sobre o total ("6/16 conquistas", com o "/16" menor) e a próxima meta visível mais perto de acontecer ("Próxima: Ritmo de estudo · 9/10"), com uma barra curta em `color.focus`. Com moedas a resgatar, um selo dourado no canto do card mostra o total ("+1", "+5"): fundo `coin.base`, texto `coin.glyph` em `font.caption` com peso 700 (8,17:1) e `radius.md`; sem moedas a resgatar, ele não aparece. O nome acessível do atalho também diz a quantidade ("1 de poeira estelar para coletar"). O toque abre Conquistas. A meta é sempre por ação, nunca por tempo.
  4. No resumo do dia, o anel compacto mostra a porcentagem; ao lado, "N de M" e "concluídas", e, abaixo da semana, um convite acolhedor (poeira estelar de hoje, tudo concluído ou "crie uma tarefa"). Conta tarefas avulsas e cada rotina de hoje como uma unidade ([RN-0007](../docs/02-requirements/business-rules/RN-0007.md)).
  5. **Iniciar foco** (ou **Retomar foco**, com sessão ativa ou pausada) abre a sessão do Modo Foco. Quando um ciclo já foi concluído, o card exibe "Ciclo concluído em …" e o botão **Seguir para a pausa** (ao encerrar um ciclo de foco) ou **Seguir para o próximo foco** (ao encerrar uma pausa). Sem tarefa nem rotina, o botão fica desabilitado e o motivo aparece em texto e na dica acessível.
  6. "Para hoje" fica fora de card: o título e **Ver tarefas** em cima e cada item numa linha-card própria (círculo de concluir à esquerda, quadro de ícone, título em `font.body`, o tipo com o horário embaixo e uma seta à direita). Lista até cinco itens: rotinas de hoje e tarefas avulsas de hoje, sem data ou atrasadas, primeiro as rotinas e depois as tarefas (as fixadas à frente, depois pela data e hora), sem separar concluídas de pendentes; com mais de cinco itens, as pendentes têm prioridade para aparecer. O círculo conclui ou desfaz pelos mesmos casos de uso de Tarefas e Rotinas (rotina: concluir ou desmarcar a ocorrência de hoje); o resto da linha (ícone, texto e seta) é um alvo à parte que abre o detalhe da tarefa ou da rotina, e o voltar do detalhe leva de volta à Início. **Ver tarefas** abre Tarefas. Ao concluir, o ✓ pula (`motion.pop`) e o item fica riscado no mesmo lugar, sem que outro tome a vez dele; desmarcar também não o move (#438). Depois de 1,5 s sem outro toque, a lista é montada de novo, sem precisar trocar de tela: a tarefa atrasada ou sem data que foi concluída sai, e, com mais de cinco itens, uma pendente entra na vaga; a tarefa e a rotina de hoje continuam riscadas no lugar. Isso também acontece ao voltar para a Início, ao voltar do segundo plano e na virada do dia.
  7. Quando a primeira atividade do dia rende a poeira estelar de hoje, o número do saldo pula (`motion.coin.bump`), a moeda dá uma volta (`motion.coin.flip`) e um aviso aparece sob o cabeçalho por `motion.toast.visible`: moeda de 20 dp e "Você ganhou poeira estelar pelo estudo de hoje." em `font.label`, fundo `color.action-subtle`, contorno `cosmicColors.streakFlame`, `radius.md`. O aviso é anunciado sem mover o foco (região ao vivo educada) e não se repete ao reabrir a tela. Não é o "+1 hoje" antigo: só aparece no momento do ganho.
  8. A tela recalcula ao ganhar foco (só se algo foi salvo desde a última leitura), quando o app volta do segundo plano com a Início na frente (com outra aba na frente, só ao voltar para a Início) e na virada do dia, sem voltar para "carregando". Depois de um toque em "Para hoje", relê tudo menos o perfil.

- **Estados:**

| Situação | O que vê | Tokens |
| :--- | :--- | :--- |
| **Carregando** | Cabeçalho e esqueletos dos cards, anunciados como "Carregando seu progresso" | `color.surface-variant`, `color.action-subtle` |
| **Vazio** | 0 dias com o convite "Sua jornada começa…", semana vazia, 0 de 0, "Crie uma tarefa ou rotina para começar", foco desabilitado com o motivo e "Nada marcado para hoje" | `font.body-sm`, `color.on-surface-variant` |
| **Em andamento** | Dias estudados com ✓, hoje com contorno, anel preenchido com a luz líquida, botão Iniciar foco com o reflexo laminado | `color.action`, `color.focus`, `effect.liquid.*`, `effect.shine.*` |
| **Tudo concluído** | Anel cheio, "Tudo concluído por hoje" e itens riscados, cada um no seu lugar | `color.on-surface-variant`, `strike.*` |
| **Erro** | Mensagem acolhedora e **Tentar de novo** (ou só a mensagem, se a versão do banco for mais nova) | `color.error` no ícone, `color.on-surface` no texto |

- **Faça:** Mantenha cada número também em texto (dias, saldo, conquistas, porcentagem) e dê a cada card um nome acessível que diga tudo o que mostra ("2 dias de sequência. Sua semana: estudou quarta e quinta. Hoje é quinta.").
- **Faça:** Use os efeitos de luz só onde o ODS permite: o reflexo laminado no botão principal (Iniciar foco) e a luz líquida no anel. Com movimento reduzido, a cascata, a chama, a onda e o pulo da semana, a luz, o preenchimento do anel e os pulos e o giro da moeda no ganho do dia param; o aviso aparece sem animar.
- **Faça:** Mostre dia futuro da semana vazio, nunca como falta, e use o ✓ além da cor no dia estudado.
- **Evite:** Voltar a colocar planeta, painel deslizante, "+1 hoje" ou "Como funciona?" na Tela Inicial. A ajuda ("Como funciona?") vai para Configurações.
- **Evite:** Mensagens ou mecânicas punitivas, minutos fictícios e metas de conquista por tempo sozinho.

### Tokens da tela

| Grupo | Decisão |
| --- | --- |
| Cores | Papéis de `themes.cosmic`; chama e dias estudados em `cosmicColors.streakFlame`; troféu, barra da próxima conquista e ícone do Foco em `color.focus` (revisto em 04/12/2026: o troféu era `streakFlame`); moeda em `coin.*`; ícones de "Para hoje" em `category.*` ([02-tokens.md](02-tokens.md#cores-de-categoria-14)) |
| Tipografia | Saudação `font.title`; data `font.label`; número da sequência `font.count`; títulos de card `font.card-title`; textos de apoio `font.body-sm`; valores dos atalhos `font.title`; título dos itens de "Para hoje" `font.body` |
| Forma | Cards com `cosmicGradients.card`, contorno `cosmicBorders.card` e `radius.lg`; card do Foco com `cosmicGradients.focus-card`, contorno `cosmicTokens.color.sheetBorder`, órbita decorativa no canto e o ícone num quadro de 48 dp sobre `color.surface`; linhas de "Para hoje" com fundo sólido `color.surface-variant`; anel `size.progress-ring-compact` (56 dp, traço de 8 dp) com `cosmicGradients.progress-ring`, dentro do resumo do dia; coluna de hoje na semana com contorno `color.focus`, fundo `color.action-subtle` e `radius.md`; 12 dp (`space.sm` + 4) entre as seções |
| Movimento | Cascata `motion.stagger` (60 ms, 12 dp, `motion.duration.medium`); chama `motion.flame.flicker`; semana `motion.week.float` e `motion.pop`; anel `motion.ring.fill` e `effect.liquid.period`; barra da conquista `motion.bar.fill`; ganho do dia `motion.coin.bump`, `motion.coin.flip` e `motion.toast.visible` |
| Alvos | Configurações, atalhos, Ver tarefas, círculos de concluir e linhas de "Para hoje" com 48 dp |

No mobile, a tela rola e respeita as áreas seguras (inclusive as laterais em paisagem, WCAG 1.3.4).

---

## 3. Criação de Tarefas e Rotinas (F4, F7)

- **Objetivo:** Cadastrar tarefas ou hábitos com data, hora, recorrência e categoria.
- **Componentes:** Formulário em modal (`color.surface`, `radius.lg`, `elevation.card`, `space.md`), Campos de texto (`radius.md`, `font.body`, `color.surface`, `color.focus`), Seletores de opções (`radius.md`, `space.sm`, `font.label`), Botão "Criar" (`button.bg`, `button.label`, `button.radius`), Modal de confirmação/sucesso (`radius.lg`, `elevation.card`, `font.title`, `space.lg`).
- **Passos:**
  1. Toque em "+ Nova tarefa" ou "+ Nova rotina". Em Tarefas (#408) e em Rotinas (#460), a ação é o [botão flutuante estendido](04-componentes/botao-flutuante.md), no canto inferior direito acima da barra de abas, sempre à vista com a lista rolada e oculto na seleção múltipla.
  2. Preenche título/nome, datas/dias da semana e adiciona subtarefas se for rotina.
  3. Toque em "Criar"; valida campos obrigatórios com mensagem em `color.on-surface` e ícone em `color.error` (`font.label`, `space.sm`).
  4. Exibe modal de confirmação (2.2) e retorna à lista com o item criado.
- **Estados:**

| Situação | O que vê | Tokens |
| :--- | :--- | :--- |
| **Erro** | Mensagem textual em `color.on-surface` com ícone de alerta em `color.error` e anel de foco no campo (WCAG 1.4.1 e 1.4.3) | `color.on-surface`, `color.error`, `font.label`, `color.focus`, `space.sm` |
| **Vazio** | Campos limpos com textos de exemplo (*placeholder*) | `color.surface`, `color.on-surface`, `font.body` |
| **Sucesso** | Modal de feedback ("Tarefa criada!") com botão de fechamento | `radius.lg`, `elevation.card`, `color.action`, `font.title` |

- **Faça:** Preserve os dados digitados caso ocorra erro de validação e garanta identificação por texto e ícone (independência de cor e contraste).
- **Evite:** Limpar formulários por falhas de preenchimento ou utilizar apenas texto colorido de baixo contraste para sinalizar erros.

### Nova tarefa (1.4)

- **Origem:** protótipo "Orbity · Protótipo", página 0.4, artboard "Nova tarefa (proposta)", com quatro decisões do operador em 04/12/2026: a faixa de dias ganha **Outra data**, o término também pode ser escolhido tocando nele, o reflexo do botão usa o ritmo de formulário (6 s) e o título ganha um rótulo visível pequeno.
- **Cabeçalho:** seta "Voltar sem criar" (na edição, "Voltar sem salvar") com `variant="back"` e "Nova tarefa" (ou "Editar tarefa") em `font.title` com `color.on-surface`, sobre o céu cósmico.
- **Topo:** [quadro de ícone](04-componentes/quadro-icone.md) `lg` com a categoria; o [título em destaque](04-componentes/campos-formulario.md) ("Título" pequeno, campo grande "O que você vai estudar?"); a escolha da categoria em círculos de 48 dp (papel `radiogroup`, um `radio` por categoria, com o nome acessível), centralizados e com quebra de linha; abaixo, o nome da categoria escolhida em `font.label`, na cor dela (sem categoria, `color.on-surface-variant`). Círculo escolhido: preenchido no tom da categoria, contorno de 2 dp no mesmo tom e ícone em `color.surface`; os outros: fundo `navbar.bg`, contorno `cosmicTokens.color.sheetBorder` e ícone no tom (sem categoria, `color.focus`). Todas as categorias do estudante aparecem, inclusive as criadas por ele.
- **Quando:** card com `cosmicGradients.card`. Título "Quando" e, à direita, o dia escolhido por extenso ("Hoje, 3 de dezembro", em `color.focus`; sem dia, "Sem data" em `color.on-surface-variant`), anunciado sem mover o foco. Faixa rolável de [chips de dia](02-tokens.md) (`size.day-chip`): "Sem data", Hoje, Amanhã e os cinco dias seguintes (dia da semana em cima, número embaixo) e, no fim, **Outra data**, que abre o seletor de datas com os próximos 90 dias. Uma data salva fora da faixa aparece como chip escolhido antes de Outra data. Chip escolhido: `color.action` com contorno de 2 dp; os outros: `navbar.bg` com contorno `cosmicTokens.color.sheetBorder`.
- **Horário** (só com dia escolhido; entra com `motion.form.rise`): sem horário, três atalhos (Manhã 08:00, Tarde 14:00 e Noite 19:00, com ícones em `cosmicColors.streakFlame`, `category.orange` e `category.violet`) e **Outro**, de contorno tracejado em `color.border-control`. Com horário: − e + (48 dp, mudam o início em 15 minutos), **Início** tocável (abre a grade de horas) → **Término** em `color.focus`, também tocável (decisão de 04/12/2026), os dois em `font.title` com algarismos de largura fixa e `motion.form.tick` quando mudam; a faixa do dia das 6h à meia-noite (`size.time-bar`) com o bloco em `cosmicGradients.progress-ring` (`motion.form.block`) e as marcas 6h, 12h, 18h e 24h; a duração em quatro chips (25 min, 50 min, 1 h e 2 h; escolhido: `color.action-subtle` com contorno de 2 dp em `color.action` e negrito). Um término escolhido à mão, que não bate com nenhum chip, aparece como um quinto chip escolhido. O término fica sempre no mesmo dia, até 23:59. "Sem horário" volta aos atalhos. Por último, "Lembrete às 08:00" com o ícone de sino.
- **Grade de horas:** diálogo (`radius.sheet`, `color.surface-variant`, `shadow.modal`) com "Que horas começa?" (ou "Que horas termina?"), as horas das 6 às 23 em até seis colunas de círculos de no mínimo 48 dp (em telas estreitas, quatro ou três colunas, para nenhum círculo ficar abaixo de 48 dp) e, depois do toque, os quatro quartos de hora ("08:00", "08:15"…) em dois botões largos de 64 dp, com a seta para voltar às horas. Escolher fecha o diálogo.
- **Descrição:** fechada como o botão de texto "+ Adicionar descrição" em `color.focus`; aberta (ou já preenchida, na edição), campo de várias linhas com 96 dp de altura mínima, `radius.lg`, fundo `color.surface-variant` e contorno `cosmicTokens.color.sheetBorder` (`color.focus` em foco).
- **Rodapé:** "Criar tarefa" (na edição, "Salvar alterações") com o reflexo de formulário (`effect.shine.period-form`), sobre `navbar.bg` com `shadow.bar`.
- **Confirmação:** "Tarefa criada!" com o quadro de ícone `xl` da categoria no lugar do ✓, a mensagem com o título e o dia ("Revisar SOLID · Hoje às 08:00") e **Ver minhas tarefas**. O aviso de notificações desligadas e o convite de alarmes exatos (#293) continuam como antes.
- **Dados:** o formulário continua gravando data e hora de início e de término; o término passa a ficar no mesmo dia do início. Tarefas antigas com término em outro dia mantêm o que foi salvo até o estudante mudar o dia ou o horário. Enquanto isso, o bloco Horário mostra "Termina em 16/11/2026 às 09:00" (com o ícone `info` e o texto em `font.body-sm`) e nenhum chip de duração fica marcado. Quando o estudante muda o dia ou o horário, o término passa para o mesmo dia do início e o bloco avisa: "O término agora fica no mesmo dia do início, às 09:15." Nada muda sem aviso.

### Nova rotina (1.4)

- **Origem:** protótipo "Orbity · Protótipo", página 0.4, artboard "Nova rotina (proposta)", com quatro decisões do operador em 04/12/2026: a descrição continua, recolhida em **Adicionar descrição**; a seta de reordenar sai do formulário (a ordem é a da inclusão); as tarefas da rotina se chamavam **Passos** no formulário (desde a #500, em 18/12/2026, chamam-se **Tarefas** em todo o app); o erro de dia leva ícone.
- **Cabeçalho:** seta "Voltar sem criar" (na edição, "Voltar sem salvar") com `variant="back"` e o título em `font.title` com `color.on-surface`, como na Nova tarefa. Na edição com alterações, o botão de voltar abre "Descartar alterações?".
- **Topo:** [quadro de ícone](04-componentes/quadro-icone.md) `lg` com o ícone escolhido, que pula ao trocar; o [título em destaque](04-componentes/campos-formulario.md) ("Nome" pequeno, campo grande "Nome da rotina", erro "Dê um nome para a rotina."); e a escolha do ícone em círculos de 48 dp, igual à categoria da Nova tarefa: Geral (neutro, `color.focus`) e as categorias do estudante, cada uma no seu tom.
- **Quando:** card com `cosmicGradients.card`. Título "Quando" e, à direita, o resumo ("Todo dia", "Seg a Sex", "Fim de semana", "Seg, Qua e Sex"; sem dia, "Nenhum dia"), anunciado sem mover o foco. Os sete dias em círculos de segunda a domingo (letras S T Q Q S S D, nome acessível por extenso, papel `checkbox`): marcado em `color.action` com contorno de 2 dp e negrito; desmarcado em `navbar.bg` com contorno `color.border-control`. Abaixo, três atalhos (Todo dia, Seg a Sex e Fim de semana) em chips de 32 dp com área de toque de 48 dp: o atalho que bate com os dias marcados fica em `color.action-subtle` com contorno `color.action`. Sem dia ao criar, o resumo vira "Escolha ao menos um dia" com o ícone de erro de 20 dp, como alerta. Na última linha, **Horário** (#501): o rótulo em `font.label` e `color.on-surface-variant` e um chip de 32 dp (alvo de 48 dp) com o ícone `schedule` de 20 dp em `color.focus`, que diz **Definir horário** ou o horário escolhido ("07:30", em `color.action-subtle` com contorno `color.action`). O chip abre a grade rápida de horário de Tarefas (`TimeGridDialog`), "Que horas é a rotina?", com as horas e depois os quartos de hora. Com horário, o botão de texto **Sem horário** o tira e, abaixo, o chip de lembrete (papel `switch`, alvo de 48 dp) com o ícone `notifications` de 20 dp em `color.focus`: **Com lembrete** (ícone preenchido, `color.action-subtle` com contorno `color.action`) ou **Sem lembrete** (contorno `color.border-control`). O estado aparece no texto, além da cor. Escolher o primeiro horário liga o lembrete; tirar o horário o desliga. Salvo com lembrete e sem permissão de notificações, o aviso de sucesso diz "Rotina salva! Para receber o lembrete no horário dela, ative as notificações nas configurações do aparelho."
- **Tarefas (#500):** card com o título "Tarefas" e a contagem ("3 tarefas"), a mesma palavra da lista e do detalhe. Cada tarefa entra com `motion.form.rise` numa linha de 48 dp: círculo vazio de 20 dp em `color.border-control`, o nome clicável com ícone discreto de edição (`edit`) para renomear no lugar — preservando posição e marcação de hoje na edição, recusando texto vazio (#495) — e o ✕ "Remover {tarefa}": ícone `close` de 20 dp em `color.on-surface`, num quadrado de 32 dp com contorno `color.border-control` e fundo `color.action-subtle`, dentro de um alvo de 48 dp (#584). A última linha é o campo "Adicionar tarefa" com o botão "+" de 24 dp em `color.action` (área de 48 dp); Enter também adiciona. Abaixo, até três sugestões pelo ícone escolhido, em chips tracejados (`color.border-control`) com "+" em `color.focus`, que somem quando já viraram tarefa; categorias criadas pelo estudante não têm sugestões.
- **Descrição:** "+ Adicionar descrição", como na Nova tarefa; já aberta quando a rotina tem descrição.
- **Rodapé:** "Criar rotina" (na edição, "Salvar") com o reflexo de formulário (`effect.shine.period-form`).
- **Confirmação:** o quadro de ícone `xl` da rotina, "Rotina criada!" e "{nome} já está na sua lista." com **Ver minhas rotinas**; na edição, "Rotina atualizada!", "As alterações foram salvas." e **Ver rotina**. Na edição, o ✕ e o voltar do Android só fecham o aviso e voltam para a tela em que ela começou, a lista ou o detalhe (#461).
- **Descartar alterações?** (edição): [modal](04-componentes/modal.md) de descarte sem ícone e sem ✕, com "A rotina continua como estava.", **Descartar** (primário) e **Continuar editando** (secundário, também o voltar do Android).

### Detalhe da rotina (1.4)

- **Origem:** protótipo "Orbity · Protótipo", página 0.4, artboard "Detalhe da rotina", em 04/12/2026. O restante da tela segue a 1.3 (resumo, contador, setas de reordenar, círculos de concluir, Excluir rotina com confirmação).
- **Topo:** seta de voltar e o título fixo "Rotina", também ao carregar e no erro, como "Tarefa" no detalhe da tarefa. O nome da rotina fica só no card de resumo, com papel de cabeçalho (#476).
- **Semana atual (#498):** no card de resumo, a faixa "Esta semana" mostra os 7 dias (segunda a domingo) com o estado de conclusão da rotina. Desde a #567, ela tem o mesmo visual dourado da semana da Tela Inicial, com os dias fixos (sem flutuação), descrito em [visualizacao-sequencia.md](04-componentes/visualizacao-sequencia.md#faixa-esta-semana-do-detalhe-da-rotina-567): todos os círculos têm contorno dourado (`cosmicColors.streakFlame`); os dias da rotina ficam preenchidos de dourado com ✓ (não depende apenas de cor — `ACE-2`); os dias fora da rotina ficam só com o contorno; hoje é marcado pelo rótulo "Hoje". Nenhum dia aparece como "falta" (Princípio 1). Cada dia é acessível com rótulo completo ("Segunda-feira, concluída", "Quarta-feira, hoje, não concluída").
- **Progresso:** a [barra com luz líquida](04-componentes/barra-progresso.md#barra-com-luz-líquida-progressbar-14), que anda em `motion.progress.fill` quando uma tarefa é concluída ou desmarcada.
- **Lista de tarefas:** tocar no nome ou na bolinha alterna a marcação da tarefa num único controle acessível (`checkbox`), mantendo a seta de reordenar independente; fora dos dias da rotina, o toque dispara o mesmo aviso (#493).
- **Rotina de hoje concluída:** o aviso entra com um esmaecer de `motion.duration.medium` e é anunciado sem mover o foco.
- **Rodapé:** **Concluir rotina**, o único botão de concluir da tela, com o mesmo nome da lista (#600), e o reflexo de formulário (`effect.shine.period-form`); fora dos dias da rotina, desabilitado e sem reflexo. Com todas as tarefas marcadas e a rotina pendente, a linha de texto acima do botão (a mesma do "Volta na…") diz **Todas as tarefas marcadas**, anunciada sem mover o foco, e o reflexo passa ao ritmo normal (`effect.shine.period`); a barra em 100% e o "3/3" completam o estado. Não há card de sugestão na lista de tarefas.

---

## 4. Gestão de Tarefas e Ações em Lote (F5, F6)

- **Objetivo:** Filtrar, marcar conclusão pontual, agir sobre uma tarefa pelo "•••" ou executar ações em massa (fixar, excluir).
- **Componentes:** Filtros segmentados (*Todos / Pendentes / Concluídas*) (`radius.md`, `space.sm`, `font.label`), Checkboxes circulares (`color.action`, `color.surface`, `radius.md`), Cards de tarefa (`radius.lg`, `elevation.card`, `space.md`, `font.body`), [Tag de categoria](04-componentes/tag-categoria.md) dentro do card (`color.action-subtle`, `color.on-surface`, `font.label`, `radius.md`), Barra contextual CAB (`color.surface`, `elevation.card`, `space.md`, `font.label`, `color.on-surface`; desde a 1.2, ver [barra-acoes-contextuais.md](04-componentes/barra-acoes-contextuais.md)).
- **Passos:**
  1. Toque no círculo marca/desmarca a tarefa imediatamente.
  2. Abas filtram a visualização da lista por status (*Todos / Pendentes / Concluídas*). **Não há filtro por categoria nesta iteração** (issue #25): a categoria só aparece no card. Um filtro por categoria, se vier, precisa de especificação própria.
     - **Ordem (#405):** fixadas primeiro; depois as pendentes por data e horário de início (no mesmo dia, as sem horário depois das com horário; as sem data no fim); as concluídas por último, das mais recentes para as mais antigas (pela última mudança da tarefa). Em empate, a mais nova criada vem primeiro.
     - **Concluídas em "Todos" (#406):** ficam num grupo **Concluídas (N)** no fim da lista, fechado por padrão (cabeçalho em `font.label` e `color.on-surface-variant`, seta `expand_less`/`expand_more`, alvo de 48 dp, papel botão com estado `expanded`). Tocar abre e fecha o grupo. A tarefa concluída na visita atual continua riscada no lugar e só vai para o grupo ao trocar de filtro ou sair da aba; tocar no filtro já escolhido não muda nada (#507). O filtro **Concluídas** mostra todas, sem grupo. Nada é apagado. Com só concluídas, "Todos" mostra o resumo "Tudo concluído por hoje" e o grupo, sem o planeta do estado vazio (#459). Com o grupo aberto, "Selecionar todas" inclui as concluídas; recolher o grupo tira da seleção as que ficaram escondidas (#507).
     - **Busca (#477):** campo "Buscar tarefas" ([SearchField](04-componentes/campos-formulario.md#busca-em-listas-searchfield)) abaixo do título e acima dos filtros. Filtra pelo título enquanto o estudante digita, somada ao filtro; em Todos, o grupo Concluídas também mostra só as encontradas. Some na seleção múltipla.
     - **Lista leve (#407):** a lista é virtualizada (`FlatList`, com título, resumo, filtros e Nova tarefa no cabeçalho) e só relê o banco ao ganhar foco se algo foi salvo desde a última leitura.
  3. Toque no card abre o **detalhe da tarefa** (2.4, 1.3), com Editar e "Marcar como concluída".
  4. O "•••" abre o [menu de opções](04-componentes/menu-opcoes.md) para **uma** tarefa: Editar, Fixar (ou Desafixar) e Excluir, que pede confirmação ("Excluir tarefa?") (1.3).
  5. *Long-press* (com o preenchimento de `motion.duration.hold`, 1.3) entra no modo de seleção múltipla (2.3), para **várias** tarefas. **Desde a 1.4** (protótipo 0.4), a seleção tem o cabeçalho com o número grande, "selecionadas" e Selecionar todas/Limpar, e o dock flutuante com Fixar e Excluir com selo ([barra-acoes-contextuais.md](04-componentes/barra-acoes-contextuais.md#anatomia-14)); o card selecionado ganha o fundo em gradiente ([card-tarefa.md](04-componentes/card-tarefa.md#seleção-14)). Até a 1.3, a navbar era substituída por:
     - Topo: cabeçalho fixo "✕ · N selecionadas" (`font.title` desde a 1.3; `font.label` na 1.2), com fio `color.border-subtle` e `shadow.bar-top` (1.2).
     - Barra inferior: **Fixar**, **Marcar todas** (ícones em `color.on-surface-variant` desde a 1.3) e **Excluir (n)** com ícone em `color.error` e rótulo legível em `color.on-surface` (`font.label`), no lugar exato da navbar, com fio `color.border-subtle` e `shadow.bar` (1.2).
  6. "✕" cancela a seleção e restaura a navbar. Editar não aparece na seleção (1.3): é sempre de uma tarefa só. **Desde a 1.4**, cancelar a folha de exclusão (Cancelar, véu ou voltar) também sai da seleção: nenhuma tarefa ou rotina fica marcada. O mesmo vale para Rotinas (F8).
  7. Card selecionado (1.3): borda de 2 dp em `color.action` sobre o fundo normal do card e marca igual ao [CheckCircle](04-componentes/circulo-concluir.md).
- **Estados:**

| Situação | O que vê | Tokens |
| :--- | :--- | :--- |
| **Carregando** | Cartões pulsantes em superfície neutra (*skeleton*) | `color.surface`, `radius.md`, `motion.duration.short` |
| **Erro** | Cartão com a mensagem. **Tentar novamente** só aparece na falha de leitura (#487); enquanto a releitura não termina, o botão anuncia `busy` e o cartão continua, e o aviso só sai quando a leitura dá certo (#531). Na falha ao salvar, fica só a mensagem | `color.error` no ícone, `color.on-surface` no texto, `color.surface-variant`, `color.border-subtle` |
| **Vazio** | Planeta ao fundo (120 dp, decorativo) e mensagem embaixo, centralizados na horizontal e com o centro do bloco a 468 dp do topo, na mesma posição em Tarefas e Rotinas (1.3). Em "Todos", só aparece sem nenhuma tarefa, nem pendente nem concluída (#459), ou quando a busca não encontra nada (#477). Textos por caso: sem tarefas, "Nenhuma tarefa em órbita"; busca sem resultado, "Nenhuma tarefa encontrada" (#477); filtro Pendentes, "Nenhuma tarefa pendente"; filtro Concluídas, "Nenhuma tarefa concluída ainda" | `font.card-title`, `font.body-sm`, `color.on-surface-variant`, `color.action-subtle`, `cosmicTokens.color.sheetBorder`, `cosmicTokens.color.inactive`, `space.md` |
| **Sucesso** | Rótulo riscado e feedback sutil ao concluir o item | `strike.*`, `color.action`, `font.body`, `motion.duration.short` |

- **Faça (1.2):** Divida a linha de filtros em colunas de largura igual, alinhadas ao botão Criar e aos cards; escreva prazos no formato "19/10 · 08:00–09:00".
- **Faça (#25):** Mostre a categoria da tarefa como [tag](04-componentes/tag-categoria.md), com ícone e rótulo, antes do prazo na linha de metadados do card. Tarefa sem categoria não mostra tag. Com texto ampliado, tag e prazo quebram de linha, e o título nunca é truncado.
- **Evite (#25):** Colar o rótulo da categoria ao prazo como texto solto, ou distinguir categorias só por cor.
- **Faça (1.4):** Exija confirmação antes de apagar itens (individual ou em lote) com a folha de confirmação do [modal](04-componentes/modal.md#confirmação-em-folha-14): título "Excluir tarefa?" ou "Excluir N tarefas?", "Dá para desfazer logo depois.", até 3 tarefas listadas, "Cancelar" e "Excluir" no [botão destrutivo](04-componentes/botao.md#destrutivo-14). Depois de excluir, o `Snackbar` oferece "Desfazer".
- **Evite:** Mensagens ou alertas punitivos ao desmarcar tarefas concluídas.

---

### Detalhe da tarefa (1.4)

- **Origem:** protótipo "Orbity · Protótipo", página 0.4, artboard "Detalhe da tarefa (proposta)", em 04/12/2026.
- **Cabeçalho:** seta "Voltar para Tarefas", "Tarefa" em `font.title` e, à direita, o [botão de texto](04-componentes/botao.md#texto-14) **Editar** com o ícone `edit` de 20 dp em `color.focus`.
- **Resumo:** card com `cosmicGradients.card`, padding `space.lg` em cima e embaixo e `space.md` dos lados; contorno `cosmicBorders.card` (concluída: `color.action`). Na primeira linha, o [quadro de ícone](04-componentes/quadro-icone.md) `md` da categoria (sem categoria, o neutro com `label`) e, à direita, o selo de estado: "Pendente" com um círculo vazio de 20 dp em `color.focus` (fundo `navbar.bg`, contorno `cosmicTokens.color.sheetBorder`) ou "Concluída" com o ✓ num círculo `color.action` (fundo `color.action-subtle`, contorno `color.action`), anunciado sem mover o foco. Embaixo, o título em `font.title` (concluída: `color.on-surface-variant` e riscado), a descrição em `font.body` e `color.on-surface-variant` e a [tag de categoria](04-componentes/tag-categoria.md) com tom (1.4); sem categoria, "Sem categoria" em `font.body-sm`.
- **Quando:** card sólido (`color.surface-variant`, contorno `cosmicBorders.card`). Título "Quando" e, à direita, a duração ("1 h") num selo `color.action-subtle` com o ícone `timer` de 16 dp em `color.focus`, quando início e término têm hora. Linha do tempo decorativa: ponto cheio de 12 dp em `color.focus`, fio de 2 dp em `cosmicTokens.color.sheetBorder` e anel de 12 dp. Cada ponta mostra o rótulo ("Início", "Término") em `font.body-sm` e `color.on-surface-variant`, o dia ("ter, 20 de outubro") em `font.body` e a hora em `font.title` com algarismos de largura fixa; o leitor de tela ouve tudo junto ("Início: terça, 20 de outubro de 2026, 14:00"). Sem data, o ícone de calendário, "Sem data" e o botão de texto **Definir data**, que abre a edição.
- **Rodapé:** pendente, **Marcar como concluída** com ✓ e o reflexo de formulário; concluída, **Desmarcar conclusão** com o ícone de desfazer no [botão secundário tonal](04-componentes/botao.md#secundário-tonal-14).
- **Evite:** texto explicando onde excluir; a exclusão continua no "•••" e no toque longo da lista.

## 5. Execução e Conclusão de Rotina (F8)

- **Objetivo:** Cumprir hábitos diários com tarefas reordenáveis e controle flexível.
- **Componentes:** Cards de turno (`radius.lg`, `elevation.card`, `space.md`, `font.title`), Botões de mover para cima (`arrow_upward`) (`color.on-surface-variant`, `space.sm`), Botão "Concluir rotina" (`button.bg`, `button.label`, `button.radius`), Botão secundário "Desmarcar todos" (`color.action`, `font.label`, `button.radius`).
- **Passos:**
  1. Na lista de Rotinas, cada card mostra o andamento das tarefas concluídas hoje quando a rotina está ativa hoje e possui tarefas (`"1 de 3 tarefas"` ou `"0 de 1 tarefa"` no singular), anunciando o mesmo andamento no leitor de tela (#492); rotinas de outros dias ou sem tarefas mantêm o formato anterior (`"2 tarefas"` / `"0 tarefas"`). Rotinas fixadas exibem o mesmo alfinete (`push_pin` preenchido em `color.on-surface-variant`, `space.md`) e anúncio acessível (`"Fixada"`) de `TaskCard`, e ficam no topo do próprio grupo (pendentes hoje, **Outros dias** ou **Concluídas (N)**), preservando a ordem relativa entre fixadas e entre não fixadas (#497). Toque na rotina abre tela de detalhes com lista de hábitos. Na lista (1.3), o "•••" do card abre o [menu de opções](04-componentes/menu-opcoes.md) para uma rotina (Editar, Duplicar (#496), Fixar/Desafixar, Excluir), e o toque longo, com o preenchimento de `motion.duration.hold`, abre a seleção múltipla de rotinas com a [barra de ações contextuais](04-componentes/barra-acoes-contextuais.md) para fixar/desafixar ou excluir várias de uma vez (#497). Na 1.4, a seleção de rotinas usa o mesmo cabeçalho e o mesmo dock de Tarefas, com Fixar/Desafixar e Excluir.
     - **Lista (#467):** a mesma de Tarefas (F5/F6): resumo no cabeçalho ("2 rotinas pendentes hoje"), busca pelo nome, filtros *Todos / Pendentes / Concluídas* e lista virtualizada. Pendentes e Concluídas valem só para as rotinas de hoje. Em Todos: as de hoje, depois **Outros dias** (`font.label`, `color.on-surface-variant`, papel de cabeçalho) e, no fim, **Concluídas (N)** recolhido. Em Todos, a concluída na visita atual continua riscada no lugar; em Pendentes, sai da lista na hora. Recolher o grupo durante a seleção desmarca as rotinas dele.
  2. Tarefas podem ser reordenadas via botão "Mover para cima" (`arrow_upward`).
     - **Adicionar tarefas (#504):** botão abaixo da lista, com ou sem tarefas. Abre no lugar dele o campo "Nome da tarefa" ([campos de formulário](04-componentes/campos-formulario.md)) com **Adicionar** e **Fechar**. A tarefa entra no fim, "Tarefa “…” adicionada." é anunciado sem mover o foco, e o campo continua aberto para a próxima. Cada inclusão é anunciada, mesmo com nome repetido. A tela rola para o campo ficar acima do teclado; se o bloco não couber, o campo tem prioridade sobre a confirmação e os botões.
     - **Remover uma tarefa (#584):** cada linha tem um ✕ no fim, separado do toque que marca a tarefa: ícone `close` de 20 dp em `color.on-surface`, num quadrado de 32 dp (`space-32`, `radius.md`) com contorno `color.border-control` e fundo `color.action-subtle`, dentro de um alvo de `target.minSize` (48 dp), a `space.sm` (8 dp) do toque que marca a tarefa, com o rótulo "Remover {nome}". Vale em qualquer dia. Só aquela tarefa sai; as outras mantêm a ordem e a marcação de hoje, e a conclusão do dia e a sequência não mudam. O [snackbar](04-componentes/snackbar.md) "Tarefa “…” removida." oferece **Desfazer**, que devolve a tarefa ao mesmo lugar. Sem a última tarefa, a rotina continua: o aviso diz "A rotina ficou sem tarefas; dá para adicionar outras quando quiser." e a tela mostra o estado **Vazio**. Numa falha ao gravar, a tarefa continua na lista e aparece o erro de salvamento. O ✕ de remover tarefa do formulário "Editar rotina" usa o mesmo visual.
     - **Teclado aberto (#583):** enquanto o teclado está aberto (ex.: digitando o nome da tarefa nova), o rodapé com "Concluir rotina" ou "Desmarcar todos" sai da tela, para não ficar sobre o teclado nem ser tocado por engano. Quando o teclado fecha, o rodapé volta no lugar com um esmaecimento (`motion.duration.medium`), ou já no lugar com movimento reduzido.
  3. Conclusão pode ser individual (item a item) ou total ("Concluir rotina").
  4. Estado concluído risca itens e exibe "Desmarcar todos" para reversão.
- **Estados:**

| Situação | O que vê | Tokens |
| :--- | :--- | :--- |
| **Carregando** | Esqueleto (*skeleton*) estrutural dos cards da rotina, também ao passar de uma rotina para outra no detalhe, sem mostrar a anterior (#468) | `color.surface`, `radius.lg`, `motion.duration.short` |
| **Erro** | Cartão com a mensagem. Na lista e no detalhe, **Tentar novamente** só aparece na falha de leitura, sem o planeta de lista vazia (#468, #503). Na lista, enquanto a releitura não termina, o botão anuncia `busy` e o cartão continua. Na falha ao salvar, fica só a mensagem, e o aviso de lista vazia (ex.: busca sem resultado) continua abaixo dela (#521) | `color.error` no ícone, `color.on-surface` no texto, `color.surface-variant`, `color.border-subtle` |
| **Lista vazia** | O planeta de Tarefas, com texto por caso: sem rotinas, "Nenhuma rotina em órbita"; busca sem resultado, "Nenhuma rotina encontrada"; Pendentes, "Nenhuma rotina pendente hoje"; Concluídas, "Nenhuma rotina concluída hoje" (#467) | Os mesmos do estado vazio de Tarefas |
| **Vazio** | "Nenhuma tarefa nesta rotina" com **Adicionar tarefas**, que abre o campo na própria tela (#504) | `font.body-sm`, `color.action-subtle`, `color.border-control`, `font.label`, `space.sm` |
| **Sucesso** | Tarefas riscadas e feedback comemorativo de avanço no Cosmos | `strike.*`, `color.action`, `radius.lg`, `font.body`, `motion.duration.short` |

- **Faça:** Permita reverter a conclusão sem perda punitiva de sequência e confirme a exclusão de rotina — tanto na lista quanto no detalhe (#499) — pela folha de confirmação do [modal](04-componentes/modal.md#confirmação-em-folha-14) (1.4), com a rotina listada e quantas tarefas saem junto ("5 tarefas saem junto. Dá para desfazer."), "Cancelar" e "Excluir" no [botão destrutivo](04-componentes/botao.md#destrutivo-14), e aviso com "Desfazer" após excluir.
- **Evite:** Bloquear a reorganização de hábitos na rotina.

---

## 6. Conquistas (F3)

- **Objetivo:** Visualizar marcos alcançados, acompanhar critérios de desbloqueio de novas conquistas e compartilhar vitórias de estudo.
- **Componentes:** Campo de busca ("Buscar conquistas") (`radius.md`, `space.sm`, `font.body`, `color.focus`), Grade/Lista de cards de conquistas (`radius.lg`, `elevation.card`, `space.md`), Modal de detalhes da conquista (**1.4**) (desde a 1.2, [modal.md](04-componentes/modal.md): `radius.sheet`, `shadow.modal`, `color.scrim`, medalha de 120 dp em `radius.xl`, `space.lg`, `font.title`, `font.body`), Botão "Compartilhar" (`button.bg`, `button.label`, `button.radius`), Botão "✕" (Fechar) (`color.on-surface`, `font.label`).
- **Passos:**
  1. Acessa a tela de Conquistas (**1.3**) a partir do atalho do troféu da Tela Inicial ou do atalho Conquistas em Configurações.
  2. Filtra ou busca conquistas pelo campo de busca.
  3. Toque em um card de conquista abre o modal de detalhes (**1.4**), exibindo título, descrição do critério, data de desbloqueio (ou progresso restante) e botão "Compartilhar".
  4. Botão "Compartilhar" dispara o compartilhamento nativo; botão "✕" fecha o modal e retorna à lista. O modal também fecha com `Escape` e com o gesto de voltar, e devolve o foco à conquista de origem.
- **Estados:**

| Situação | O que vê | Tokens |
| :--- | :--- | :--- |
| **Carregando** | Esqueletos pulsantes dos cards de conquistas | `color.surface`, `radius.lg`, `motion.duration.short` |
| **Vazio** | Mensagem de nenhuma conquista encontrada na busca ou silhueta neutra com critério visível | `color.on-surface`, `font.body`, `space.md` |
| **Sucesso** | Medalhas ativas destacadas, indicador de progresso e modal de detalhes completo | `color.action`, `radius.lg`, `elevation.card`, `font.title` |

- **Faça:** Apresente critérios de desbloqueio claros mesmo para itens não conquistados, valorizando o progresso acumulado ("x de y" em texto e barra).
- **Evite:** Ocultar critérios ou usar mensagens de frustração por conquistas não alcançadas.
- **Exceção, conquistas secretas (decisão do operador, #216, `docs/designs/conquistas.md` D13):** as secretas ficam fora da lista e da busca até serem descobertas. A tela mostra só quantas faltam ("Ainda há N conquistas secretas para descobrir"), em tom de convite. Depois de descoberta, a secreta aparece com o critério e o selo "Secreta".
- **Aviso de desbloqueio:** o [toast de conquista](04-componentes/toast-conquista.md) desce do topo em qualquer tela, logo depois da ação; tocar nele abre esta tela com o detalhe da conquista já aberto por cima da lista (#333). Ao fechar o detalhe, a conquista fica em destaque na lista.
- **Detalhe da ainda não alcançada (#333):** o protótipo só mostra a alcançada. A outra variante usa a mesma estrutura, com a medalha pendente (cadeado), o critério, o progresso "x de y" em texto e barra e quanto falta ("Faltam 2 dias para esta conquista."), sem cadeado como único sinal.

---

## 7. Cosmos (F9)

A aba mostra o saldo, o botão ["Meus astros"](04-componentes/grafo-constelacao.md#meus-astros) (pop-up com a grade de astros), o preview do astro escolhido, coberto por um cadeado até a constelação ser completada, e o [mapa com estrelas acessíveis](04-componentes/grafo-constelacao.md). O [toast guia](04-componentes/toast-guia.md) ensina a acender a primeira estrela e a revelar um astro. A seleção revela o detalhe e o preço antes de comprar. Compras e equipamento seguem o RF-0018.

---

## 8. Perfil em Configurações (F10)

- **Objetivo:** Consultar o esforço acumulado (sequência, conquistas, horas e estrelas acesas), ver onde está no Cosmos, gerenciar categorias e achar a ajuda e a privacidade num só lugar.
- **Origem:** Refino da [#379](https://github.com/orbita83/Orbity/issues/379) (13/12/2026), sobre a proposta "Perfil · proposta" do Claude Design aprovada pelo operador.
- **Componentes:**
  - **Cabeçalho de identificação** (`ProfileHeaderCard`): avatar de 48 × 48 dp com a inicial (`font.title`) e nome em `font.title` sem corte (quebra linha com o texto ampliado), sem subtítulo abaixo do nome. O **cartão inteiro** é o botão de editar o nome e mostra "Editar" visível com o lápis (`font.label`, `color.focus`), dentro de uma pílula `radius.md` com `cosmicBorders.sheet`.
  - **Sua jornada** (`ProfileMetricsCard`): grade 2 × 2 de quadros (`radius.lg`, `cosmicGradients.card`, `cosmicBorders.card`, `space.sm` entre eles), cada um com o ícone e o número na mesma linha (`font.title`) e a unidade abaixo (`font.body-sm`). Sequência e estrelas acesas usam o dourado `cosmicColors.streakFlame`, como na Tela Inicial, e ficam apagadas em `cosmicColors.inactive` quando valem 0; conquistas e horas usam `color.focus`. As conquistas aparecem como "5/17", com o total em `font.body-sm`, e são lidas como "5 de 17 conquistas". O número quebra linha em vez de encolher.
  - **Seu cosmos** (`ProfileCosmosCard`): link para o Cosmos com o planeta com anel (`RingedPlanetIcon`), o planeta equipado (`font.card-title`) e a constelação em andamento, com um ponto por estrela (acesas em `cosmicColors.streakFlame`, apagadas só com o contorno `cosmicColors.inactive`) e a contagem em texto ("Lyra 3/5").
  - **Atalhos** (`ProfileShortcutItem`): Conquistas (troféu `emoji_events`, resumo "5 de 17") e Categorias (resumo com o total), com altura mínima `target.min-size`, `radius.lg`, título em `font.card-title`, resumo à direita em `font.body-sm` e seta `chevron_right`. A descrição de cada atalho vai para o leitor de tela (`accessibilityHint`).
  - **Ajuda e privacidade:** "Como funciona?" (`help_outline`) reabre a apresentação, e "Política de privacidade" (`shield`) é uma linha de link com o ícone de link externo (`open_in_new`) no lugar da seta, desabilitada e ocupada enquanto o navegador abre.
  - **Código** (`RedeemCodeCard`): seção "Código" entre os atalhos e Ajuda e privacidade, num card (`radius.lg`; no tema cósmico `cosmicColors.card` e `cosmicBorders.card`, nos outros temas `surface-variant` e `border-subtle`, com o texto e o campo do mesmo tema) com o campo de texto do ODS (rótulo "Código" sempre visível, maiúsculas automáticas e sem autocorreção, ajuda "Tem um código? Digite aqui para liberar um recurso especial.") e o botão "Aplicar código", desabilitado com o campo vazio e "Aplicando..." enquanto envia. O código recusado aparece como erro do campo, com ícone e texto. Com a visualização dos astros ativa, uma linha com `check_circle` em `color.success` e o texto "Todos os astros estão liberados para visualização até HH:mm." (região viva `polite`) fica abaixo do botão. O aviso some sozinho quando os 40 minutos acabam, mesmo com a tela aberta, e a tela rola acima do teclado (`SafeInputArea`). A ação é sempre explícita (botão ou "enviar" do teclado); o código vale 40 minutos, só pode ser usado uma vez e não altera saldo nem estrelas (RF-0018, CA-09).
- **Passos:**
  1. Estudante toca na engrenagem da Tela Inicial e abre **Configurações**, sem a navbar (tela por cima das abas). O perfil não tem aba própria (decisão do operador, 05/12/2026).
  2. Vê o cabeçalho com o nome e o planeta que explora, a seção **Sua jornada** e o cartão **Seu cosmos**. Tocar no cabeçalho abre a edição do nome (`EditProfileNameModal`); tocar em Seu cosmos abre o Cosmos.
  3. Em **Atalhos**, "Conquistas" abre a lista de conquistas (**1.3**) e "Categorias" o gerenciamento de categorias; o voltar retorna a Configurações.
  4. Em **Ajuda e privacidade**, "Como funciona?" reabre a apresentação (F0) no passo 1, sem a splash; concluir ou pular volta a Configurações. "Política de privacidade" abre o navegador; se falhar, a mensagem e o endereço selecionável aparecem logo abaixo.
  5. Em **Código**, digita um código e toca em "Aplicar código". Se for o código dos astros, todos ficam liberados para visualização por 40 minutos e o aviso mostra até que horas; se não for reconhecido ou já tiver sido usado, o campo mostra o erro ("Código não reconhecido. Confira e tente de novo." ou "Este código já foi usado.") e mantém o que foi digitado.
  6. O voltar de Configurações (botão da tela ou do Android) retorna ao Início.
- **Estados:**

| Situação | O que vê | Tokens |
| :--- | :--- | :--- |
| **Carregando** | Esqueleto do cabeçalho, das métricas e dos atalhos; Seu cosmos fica oculto; Ajuda e privacidade continuam disponíveis | `color.action-subtle`, `radius.md` |
| **Vazio** | Métricas zeradas com a mensagem acolhedora abaixo da grade; Seu cosmos mostra a primeira constelação com 0 estrelas | `color.on-surface`, `font.body-sm`, `cosmicColors.sheet` |
| **Sucesso** | Cabeçalho, jornada, cosmos e atalhos com os resumos | `cosmicGradients.card`, `cosmicBorders.card`, `radius.lg`, `font.title` |
| **Erro** | Aviso com o ícone `error` em `color.error`, a mensagem e **Tentar novamente**; os atalhos, a ajuda e a política continuam | `color.error`, `color.surface-variant`, `radius.md` |

- **Faça:** Enfatize o esforço acumulado (sequência, conquistas, horas e estrelas), com tom encorajador.
- **Faça:** Deixe o nome, os números e os rótulos quebrarem linha com o texto ampliado; não use `numberOfLines` nem `adjustsFontSizeToFit` aqui.
- **Faça:** A partir de `text.large-scale` (150%), empilhe: "Editar" desce para baixo do subtítulo, Sua jornada vira uma coluna, o resumo dos atalhos desce para baixo do título e o planeta decorativo de Seu cosmos sai ([06-acessibilidade.md](06-acessibilidade.md#texto-ampliado-wcag-144-e-material-3)).
- **Faça:** Sem movimento reduzido, os cartões tocáveis usam o pressionado do ODS (opacidade e escala); com ele, só a opacidade.
- **Evite:** Destaques alarmantes em vermelho ou penalizações visuais caso a sequência de dias seja interrompida.
- **Evite:** Botão primário para a política de privacidade: ela é um link secundário, não a ação principal da tela.

---

## Resumo dos Fluxos (Excalidraw)

- **F0 (Entrada):** Splash → Onboarding (4 passos) → 1. Tela Inicial.
- **F1 (Navegação):** 4 abas fixas (*Início*, *Tarefas*, *Rotinas*, *Cosmos*); visível em todas as telas da barra e oculta na sessão de foco, nas telas fora da barra (formulários, detalhes, Configurações) e durante a seleção múltipla (2.3).
- **F2 (Foco/Progresso):** Início (resumo do dia com o anel e "N de M concluídas") → card do Modo Foco → **Iniciar foco** (ou **Retomar foco**, **Seguir para a pausa**, **Seguir para o próximo foco**) → sessão do Modo Foco → botão com o ícone `stop` ("Encerrar foco" no leitor de tela) e confirmar → a tela da sessão mostra a "Última sessão" → seta de voltar do cabeçalho ("Voltar para Início") leva à Início com o resumo atualizado. "Como funciona?" fica em Configurações (F10). Revisto na #518: o planeta e o painel deslizante saíram da Início na 1.4.
- **F3 (Conquistas):** Troféu do Início / Configurações → 1.3 Lista → 1.4 Ver Conquista (detalhes e compartilhar).
- **F4 (Criar Tarefa):** 2. Lista → 2.1 Nova Tarefa → 2.2 Modal Sucesso → Lista atualizada.
- **F5 (Gestão Tarefa):** Checkbox simples (concluir/desmarcar); abas de filtro por status; tag de categoria no card (sem filtro por categoria); menu "…".
- **F6 (Seleção Múltipla):** Long-press na tarefa → 2.3 Barra contextual (Fixar, Marcar todas, Excluir).
- **F7 (Criar Rotina):** [Rotinas] → [Nova Rotina] (nome, dias, tarefas reordenáveis por botão `arrow_upward`).
- **F8 (Executar Rotina):** [Detalhe Rotina] → marcar itens ou "Concluir rotina" → reverter via "Desmarcar todos".
- **F9 (Cosmos):** [Cosmos] → botão "Meus astros" → pop-up [Meus astros] → escolha do astro → preview (bloqueado: cadeado e toast guia) → toque na estrela → barra [Detalhe da Estrela] → Acender; a última estrela revela o astro, que pode ser equipado. Sem moedas, "Faltam N" mostra o toast guia e chama a [nave de ajuda](04-componentes/nave-ajuda.md), que abre o tutorial em 4 passos.
- **F10 (Perfil):** Engrenagem do Início → [Configurações] com o cabeçalho, Sua jornada (sequência, conquistas, horas e estrelas acesas) e Seu cosmos → atalhos para Conquistas e Categorias → Ajuda e privacidade ("Como funciona?" e a política).

---

## Lacunas e Inconsistências Mapeadas

1. **Nome do App:** Oficializado como **Orbity** (Cosmos refere-se apenas ao módulo de recompensas).
2. **Modo Foco:** Resolvido. A sessão abre pelo card do Modo Foco da Início (F2), com cronômetro regressivo, pausas e encerramento na própria tela da sessão, e as sessões ficam salvas ([design do Modo Foco](../docs/designs/modo-foco-pomodoro.md)). O encerramento no painel saiu com o painel na 1.4 (#518).
3. **Tarefas de Rotina vs. Gerais:** Definir se tarefas de rotinas aparecem ou não na aba geral de Tarefas.
4. **Conquistas na ERS:** Fluxo desenhado precisa ser formalizado como requisito funcional.
5. **Ajustes de UI:** Corrigir busca da tela 1.3 ("Buscar conquistas") e prever modal de confirmação na exclusão em lote (resolvido na 1.3: telas 2.5 e 3.5). Desde a 1.2, no padrão F1/F2, o progresso é expresso como tarefas e rotinas concluídas sobre o total do dia, por exemplo, "1 / 25".
6. **Decisões abertas da 1.2:**
   - Tipos de conquista além de dias de sequência. (Se conquistas dão poeira estelar foi resolvido na 1.3: dão, conforme o RF-0017.)
   - Carrossel de conquistas no painel: giro automático com pausa visível ou rolagem pelo dedo. (Saiu com o painel na 1.4; as conquistas ficam no atalho do troféu da Início, #518.)
   - Desenho da confirmação de exclusão em lote. (Resolvido na 1.3: "Excluir N tarefas?" na 2.5 e "Excluir N rotinas?" na 3.5.)
   - Desenho da tela de sessão de foco ativa.
   - Glifo de Rotinas: a 1.2 mantém `autorenew`; o alvo do protótipo não foi adotado.
