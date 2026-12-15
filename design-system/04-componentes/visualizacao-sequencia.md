# Visualização de sequência (PlanetStreakView)

**Origem:** Novo; sem equivalente direto adotado do Material 3. O planeta representa a trajetória do estudante sem penalizar interrupções. O padrão da Tela Inicial está em [05-padroes.md](../05-padroes.md#2-navegação-e-modo-foco-f1-f2).

## Sequência com a semana (StreakWeekCard, 1.4)

Desde a 1.4, a Tela Inicial não usa mais o planeta: a sequência fica num card no topo ([05-padroes.md](../05-padroes.md#2-navegação-e-modo-foco-f1-f2)). O `PlanetStreakView` abaixo continua no Modo Foco e no onboarding. No onboarding (1.4), ele usa a prop `still`: desenha o planeta parado do protótipo (`PlanetIllustration`) no lugar do planeta animado (`ProceduralPlanet`).

- **Card:** fundo `cosmicGradients.card`, contorno `cosmicBorders.card`, `radius.lg` e 12 dp entre o topo, a semana e o convite. Desde a #380, é o resumo do dia: junta a sequência e o progresso, que antes ficavam em dois cards.
- **Topo:** chama `local_fire_department` de 36 dp em `cosmicColors.streakFlame` (com 0 dias, apagada em `cosmicTokens.color.sheetBorder`), o número em `font.count` e "dias de sequência" em `font.label` com `color.on-surface-variant`. Com 0 dias, o convite "Sua jornada começa com a primeira atividade concluída." vai só para o nome acessível (revisto em 04/12/2026: antes aparecia abaixo). À direita, o [anel compacto](barra-progresso.md#anel-de-progresso-progressring-14) (`size.progress-ring-compact`) com a porcentagem e, ao lado, "N de M" em `font.label` de peso 700 e "concluídas" em `font.caption` com `color.on-surface-variant` (#380). Quando o progresso não cabe ao lado da sequência (tela estreita ou fonte ampliada), ele desce inteiro para a linha de baixo, sem sobrepor a semana (#552).
- **Semana:** sete dias de segunda a domingo, com a abreviação de três letras ("Seg", "Ter", "Qua"…) em `font.caption` de peso 500 e `cosmicColors.inactive`, e um círculo de 32 dp. As letras soltas ("S T Q Q S S D") saíram na #380 porque repetiam o Q e o S. **Hoje** troca a abreviação pelo rótulo "Hoje" em `color.on-surface` e negrito, sem caixa em volta da coluna (#552): o dia de hoje se reconhece pelo texto, não só pela cor ou pelo peso, mesmo depois de estudado. Dia estudado: preenchido em `cosmicColors.streakFlame` com ✓ em `color.surface` (revisto em 04/12/2026: antes `color.action`); hoje ainda sem estudo: contorno contínuo de 2 dp em `cosmicColors.streakFlame` (#552); os outros dias, inclusive os futuros: contorno de 1 dp em `cosmicTokens.color.sheetBorder`, vazio, nunca marcado como falta.
- **Movimento:** a chama tremula (`motion.flame.flicker`) quando há sequência; os dias estudados entram com `motion.pop` (200 ms + 50 ms por dia); a semana inteira, letra e círculo, ondula devagar (`motion.week.float`: 3,2 s, 4 dp, 0,18 s entre os dias). Tudo para com movimento reduzido.
- **Convite:** abaixo da semana, o convite do dia (poeira estelar de hoje, tudo concluído ou "crie uma tarefa") em `font.body-sm` com `color.on-surface-variant`.
- **Acessibilidade:** o card é um elemento só, com o nome "N dias de sequência. Sua semana: estudou segunda e terça. Hoje é quarta. Seu progresso: N de M atividades concluídas. <convite>". O estado não depende só da cor: o ✓ marca o dia estudado, o contorno mais grosso marca hoje sem estudo, e o rótulo "Hoje" marca o dia de hoje.
- **Código:** [StreakWeekCard.tsx](../../src/view/components/StreakWeekCard.tsx); a semana vem do domínio (`buildStreakWeek` em `streak.ts`). O rótulo e o círculo de cada dia vêm de [WeekDayDot.tsx](../../src/view/components/WeekDayDot.tsx), compartilhado com a faixa "Esta semana" do Detalhe da Rotina.

### Faixa "Esta semana" do Detalhe da Rotina (#567)

A faixa da rotina usa o mesmo visual da semana acima (`WeekDayDot` e `WeekDayLabel`): círculo de 32 dp, abreviação em `cosmicColors.inactive` e "Hoje" em negrito, sem caixa em volta. Os dias ficam **fixos**: sem `motion.week.float` e sem o pulo de entrada. Todos os círculos têm o contorno dourado, e o preenchimento mostra quais dias fazem parte da rotina:

- **Dia da rotina:** preenchido em `cosmicColors.streakFlame` com ✓, como o dia estudado da Tela Inicial.
- **Fora dos dias da rotina:** só o contorno de 1 dp em `cosmicColors.streakFlame`, vazio. Nunca marcado como falta.
- **Exceção:** um dia já concluído que depois saiu da programação (a rotina foi editada) continua preenchido com ✓, porque a conclusão registrada não se perde.

O dia de hoje é o que tem o rótulo "Hoje". A conclusão de cada dia da semana fica só no rótulo acessível ("Segunda-feira, concluída"), não no círculo (pedido do operador em 15/12/2026). A lista de tarefas da rotina mostra apenas as marcações de hoje.

Cada dia continua com papel `checkbox` (desabilitado) e o rótulo completo ("Sexta-feira, programada").

## Variante cósmica da Tela Inicial

- O fundo usa `cosmicTokens.color.background`. A esfera usa `cosmicTokens.planet.surface`, `light`, `highlight`, `relief`, `shadow`, `night` e `border`; o anel usa `ring` e `ringHighlight`, e o brilho decorativo usa `glow`. Os nomes abreviados pertencem a `cosmicTokens.planet`; valores em [02-tokens.md](../02-tokens.md#variante-cósmica).
- O contador e seu rótulo são texto real em `cosmicTokens.color.text`, escaláveis e sem truncamento. O número usa `font.streak` (64/64, 700; 1.2). A ilustração é independente do contador.
- Quando acionável, mantenha alvo mínimo de 48 × 48 dp, nome acessível e anel `cosmicTokens.color.focus` com os tokens de geometria de foco.
- No estado recolhido, centralize a sequência; o deslocamento com o painel segue F1/F2. O protótipo especificado não demonstra evolução por ponto nem rotação axial.

## Estados e acessibilidade

| Estado | Tratamento |
| --- | --- |
| Padrão | Mostre contagem e rótulo textuais sobre a ilustração. |
| Pausa na sequência | Preserve conquistas e use linguagem acolhedora, sem cor de erro ou regressão punitiva. |
| Foco de teclado | Mostre `cosmicTokens.color.focus` quando acionável. |
| Hover e pressionado | Cores ainda não especificadas; não infira valores. |
| Movimento reduzido | Desligue rotação e pulso; mostre o planeta parado e preserve a informação em texto. |

Oculte camadas decorativas do leitor de tela e exponha contagem e ação por nome acessível. Permita quebra de linha e crescimento vertical do texto sem truncamento. Não use efeitos que pisquem mais de três vezes por segundo. Verifique contraste do texto sobre todas as áreas da ilustração que possam ficar atrás dele; a matriz completa pertence à #86.

## Órbitas diárias ao redor do planeta (RN-0012, RF-0022)

> **Suspenso em 12/12/2026 (#448):** fora da versão atual do aplicativo. O planeta saiu da tela inicial na 1.4, e as órbitas diárias não foram implementadas. A especificação fica guardada como referência.

Além do anel decorativo base do planeta — que **permanece sempre visível** em todos os estados —, o visualizador pode exibir de **0 a 3 órbitas diárias** que giram ao redor do planeta conforme a variedade de tipos de atividade concluídos no dia civil local ([RN-0012](../../docs/02-requirements/business-rules/RN-0012.md), [RF-0022](../../docs/02-requirements/functional/RF-0022.md)):

1. **Tarefa avulsa concluída** (pelo menos 1 no dia → 1 órbita);
2. **Ocorrência de rotina concluída** (pelo menos 1 no dia → 1 órbita);
3. **Sessão concluída do Modo Foco** (pelo menos 1 no dia → 1 órbita).

| Órbitas no dia | Apresentação visual ao redor do planeta |
| :--- | :--- |
| **0 órbitas** | Esfera e anel decorativo base preservados; nenhuma órbita diária ativa girando ao redor do planeta. |
| **1 órbita** | Anel base preservado + **1** órbita/corpo orbital girando ao redor do planeta. |
| **2 órbitas** | Anel base preservado + **2** órbitas distintas girando ao redor do planeta. |
| **3 órbitas** (teto diário) | Anel base preservado + **3** órbitas distintas girando ao redor do planeta. |

- **Permanência não punitiva:** após conquistada no dia, cada órbita permanece visível até a virada do dia local, mesmo se o estudante reabrir ou desmarcar a atividade; ao virar o dia, a contagem reinicia em `0` sem mensagem punitiva ([01-principios.md](../01-principios.md)).
- **Contraste e legibilidade (`ACE-1`):** as órbitas diárias e o anel base nunca podem reduzir o contraste do contador em `font.streak` nem de seu rótulo abaixo de `4,5:1` contra qualquer camada atrás do texto.
- **Movimento reduzido (`ACE-7`, WCAG 2.3.3):** quando "Remover animações" estiver ativo (`useReduceMotion`), as órbitas conquistadas continuam visíveis em posição estática (sem rotação contínua), preservando a distinção de `0` a `3` órbitas.
- **Acessibilidade sem depender só de cor ou movimento (`ACE-2`, `ACE-5`):** as camadas gráficas orbitais ficam ocultas individualmente do leitor de tela, e o nome acessível do visualizador anuncia a contagem de órbitas do dia junto à sequência (ex.: `"5 dias de sequência. 2 de 3 órbitas conquistadas hoje."`).
- **Situação de implementação:** especificação fechada para o produto e ODS; a implementação técnica no domínio, persistência diária e renderização no `ProceduralPlanet` / `PlanetStreakView` fica para uma issue `[FEATURE]` dedicada e ainda não existe em `src/`.

## Especificações futuras e implementação

A evolução visual por ponto e a rotação axial durante o foco são propostas futuras: faltam limiares, mapeamento de cada estágio e duração do ciclo. Quando definidas, devem preservar conquistas após pausas e desativar rotação com movimento reduzido. Não as apresente como comportamento existente. A implementação está em `PlanetStreakView` e `PlanetIllustration`, com o desenho do componente "Planeta da sequência" do protótipo do Claude Design (grade de 280 × 280; ver [08-home-cosmica.md](../08-home-cosmica.md)).

## Animação validada no spike (1.2)

O spike em Skia (branch `feat/spike-planeta-skia`, sem merge) validou os parâmetros abaixo, registrados como `motion.planet.*` em [02-tokens.md](../02-tokens.md#movimento):

| Parâmetro | Valor |
| --- | --- |
| Rotação das crateras | Uma volta a cada 24 s, linear e contínua |
| Pulso do brilho | Ciclo de 4 s, `ease-in-out`, alternado |
| Brilho | `shadow.glow-planet` (`0 0 72px rgba(130, 54, 217, 0.55)`), o único brilho colorido do ODS |
| Movimento reduzido | Rotação e pulso desligados |

A escolha da biblioteca e a implementação no app pertencem à integração da Tela Inicial, não a esta versão do ODS.
