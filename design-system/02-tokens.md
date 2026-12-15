# Tokens

> A identidade cósmica é um tema global para todas as telas e componentes. `themes.cosmic` implementa os papéis semânticos indicados abaixo. `themes.light` e `themes.dark` preservam os contratos anteriores para migração explícita.

<!-- Camada 2 da aula: decisões com nome. Três níveis: primitivo → semântico → componente.
     Formato do nome: categoria.papel.variação (ex.: color.action, space.md, radius.lg, font.title).
     Escreva sempre valor + unidade (px, dp ou pt). Em toda tabela, a coluna "Origem" usa: Herdado | Adaptado | Novo. -->

## 1. Primitivos (o valor bruto)

### Cor

| Token         | Valor     | Amostra                                         | Origem   |
| ---           | ---       | ---                                             | ---      |
| `blue-600`    | `#4F46E5` | ![blue-600](./images/colors/blue-600.svg)       | Adaptado |
| `purple-500`  | `#8B5CF6` | ![purple-500](./images/colors/purple-500.svg)   | Adaptado |
| `purple-600`  | `#9333EA` | ![purple-600](./images/colors/purple-600.svg)   | Adaptado |
| `purple-400`  | `#C084FC` | ![purple-400](./images/colors/purple-400.svg)   | Adaptado |
| `purple-200`  | `#E9D5FF` | ![purple-200](./images/colors/purple-200.svg)   | Adaptado |
| `neutral-0`   | `#FFFFFF` | ![neutral-0](./images/colors/neutral-0.svg)     | Adaptado |
| `neutral-100` | `#F3F4F6` | ![neutral-100](./images/colors/neutral-100.svg) | Adaptado |
| `neutral-200` | `#E5E7EB` | ![neutral-200](./images/colors/neutral-200.svg) | Adaptado |
| `neutral-500` | `#6B7280` | ![neutral-500](./images/colors/neutral-500.svg) | Adaptado |
| `neutral-600` | `#5F6673` | ![neutral-600](./images/colors/neutral-600.svg) | Novo (1.2) |
| `neutral-900` | `#1B1B1F` | ![neutral-900](./images/colors/neutral-900.svg) | Adaptado |
| `success-500` | `#22C55E` | ![success-500](./images/colors/success-500.svg) | Novo     |
| `success-700` | `#15803D` | Variante escura para o tema claro (5,02:1 sobre `neutral-0`) | Novo (1.3) |
| `warning-500` | `#F59E0B` | ![warning-500](./images/colors/warning-500.svg) | Novo     |
| `warning-700` | `#B45309` | Variante escura para o tema claro (5,02:1 sobre `neutral-0`) | Novo (1.3) |
| `error-500`   | `#EF4444` | ![error-500](./images/colors/error-500.svg)     | Adaptado |
| `info-500`    | `#3B82F6` | ![info-500](./images/colors/info-500.svg)       | Novo     |

### Espaço (grade de 8 pontos: múltiplos de 8, ou de 4 para ajustes finos)

| Token     | Valor | Origem  |
| ---       | ---   | ---     |
| `space-4` | 4 px  | Herdado |
| `space-8` | 8 px  | Herdado |
| `space-16`| 16 px | Herdado |
| `space-24`| 24 px | Herdado |
| `space-32`| 32 px | Herdado |

## 2. Semânticos (o significado)

### Cor

| Token             | Claro        | Escuro       | Uso                               | Origem   |
| ---               | ---          | ---          | ---                               | ---      |
| `color.action`            | `blue-600`    | `purple-400`  | Ações principais, botões primários e estados ativos        | Adaptado |
| `color.action-subtle`     | `purple-200`  | `purple-600`  | Fundo de pílulas ativas, indicadores e tags suaves         | Adaptado |
| `color.on-action` | `neutral-0`  | `neutral-900`| Texto e ícone sobre `color.action`| Adaptado |
| `color.surface`           | `neutral-0`   | `neutral-900` | Fundo principal das telas e superfícies base               | Adaptado |
| `color.surface-variant`   | `neutral-100` | `neutral-900` | Fundo secundário, containers de cards e campos             | Adaptado |
| `color.on-surface`        | `neutral-900` | `neutral-0`   | Texto principal, títulos e ícones sobre superfícies        | Adaptado |
| `color.on-surface-variant`| `neutral-600` | `neutral-200` | Textos secundários, prazos, legendas e rótulos auxiliares (claro corrigido na 1.2) | Adaptado |
| `color.border`            | `neutral-200` | `neutral-500` | Bordas divisórias, separadores e contornos sutis           | Adaptado |
| `color.border-control`    | `neutral-500` | `neutral-500` | Contorno de controles que delimitam uma área de toque ou digitação (campos, seletores, chips e opções); cósmico: `#7A70B8` (`cosmicTokens.color.borderControl`). Mínimo de 3:1 contra o fundo adjacente (WCAG 1.4.11) | Novo (1.3) |
| `color.border-subtle`     | `rgba(27, 27, 31, 0.08)` | `rgba(255, 255, 255, 0.08)` | Fio de separação de barras, cabeçalhos fixos e painel (cósmico: `rgba(250, 249, 255, 0.06)`) | Novo (1.2) |
| `color.scrim`             | `rgba(3, 4, 23, 0.72)` | `rgba(3, 4, 23, 0.72)` | Véu atrás de modais e do painel aberto | Novo (1.2) |
| `color.focus`             | `blue-600`    | `purple-400`  | Anel indicador de foco de acessibilidade                   | Adaptado |
| `color.error`             | `error-500`   | `error-500`   | Alertas de erro, campos inválidos e ações destrutivas      | Adaptado |
| `color.success`           | `success-700` | `success-500` | Confirmação de metas, conclusão de rotinas e conquistas    | Novo     |
| `color.warning`           | `warning-700` | `warning-500` | Avisos de pendência, prazo próximo e atenção               | Novo     |
| `color.info`              | `info-500`    | `info-500`    | Dicas de estudo, notas contextuais e informativos          | Novo     |

### Tipografia

| Token        | Família | Tamanho | Peso | Altura de linha | Uso                     | Origem   |
| ---          | ---     | ---     | ---  | ---             | ---                     | ---      |
| `font.title` | Roboto  | 24 px   | 700  | 32 px           | Títulos de tela         | Adaptado |
| `font.body`  | Roboto  | 16 px   | 400  | 24 px           | Texto corrido           | Adaptado |
| `font.label` | Roboto  | 14 px   | 500  | 20 px           | Rótulos de botão e campo| Adaptado |
| `font.streak`| Roboto  | 64 px   | 700  | 64 px           | Número da sequência     | Novo (1.2) |
| `font.brand` | Roboto  | 28 px   | 700  | 36 px           | Marca no cabeçalho da Tela Inicial | Novo (1.2) |
| `font.caption`| Roboto | 12 px   | 400  | 16 px           | Texto de apoio e legendas | Novo (1.2) |
| `font.card-title`| Roboto | 16 px | 600 | 24 px          | Título de card do painel da Tela Inicial | Novo (1.2) |
| `font.body-sm`| Roboto | 14 px   | 400  | 20 px           | Descrição de card e texto de apoio do painel | Novo (1.2) |
| `font.count` | Roboto  | 32 px   | 700  | 40 px           | Número de selecionadas no cabeçalho da seleção (algarismos tabulares) | Novo (1.4) |

### Espaço, forma e elevação

| Token            | Valor     | Uso                                 | Origem   |
| ---              | ---       | ---                                 | ---      |
| `space.sm`       | `space-8` | Espaço entre elementos relacionados | Herdado  |
| `space.md`       | `space-16`| Margem interna padrão               | Herdado  |
| `space.lg`       | `space-24`| Separação entre grupos              | Herdado  |
| `radius.md`      | 12 px     | Campos e botões                     | Adaptado |
| `radius.lg`      | 16 px     | Cards, indicador da navbar e caixa de conquista | Adaptado |
| `radius.sheet`   | 24 px     | Cantos superiores do painel deslizante | Novo (1.2) |
| `radius.xl`      | 28 px     | Medalha de 120 px no detalhe da conquista | Novo (1.2) |
| `elevation.card` | 2 dp      | Cards sobre a superfície            | Adaptado |
| `target.min-size`| 48 dp     | Área mínima de controles interativos| Herdado  |
| `focus.ring-width` | 2 dp    | Espessura do indicador de foco      | Herdado  |
| `focus.ring-offset`| 2 dp    | Distância entre foco e componente   | Herdado  |
| `text.large-scale` | 1,5 (150%) | Escala de fonte do sistema a partir da qual linhas com vários elementos empilham (`useLargeText`) | Novo (1.4, #418) |
| `size.progress-height` | 20 dp | Altura da barra de progresso        | Novo (1.2) |
| `size.handle-width` / `size.handle-height` | 40 × 4 dp | Alça do painel deslizante (1.2; antes 40 × 5, fora da grade) | Novo (1.2) |
| `size.selection-mark` | 28 dp (✓ de 18 dp) | Marca de seleção dos cards | Novo (1.4) |
| `size.dock-action` | 56 dp | Altura dos botões do dock da seleção | Novo (1.4) |
| `size.dock-clearance` | 112 dp | Espaço no fim da lista para o dock não cobrir o último card | Novo (1.4) |
| `strike.width` / `strike.color` | 2 dp / `color.on-surface` | Risco do título de tarefa ou rotina concluída, igual em todas as telas (`StrikeText`, #435; 2 dp desde a #459) | Novo (1.4) |
| `size.achievement-badge` | 60 dp | Caixa da conquista no painel      | Novo (1.2) |
| `size.achievement-badge-list` | 56 dp | Caixa da conquista na lista da tela Conquistas (#216) | Novo (1.4, proposta) |
| `size.achievement-medal` | 120 dp | Medalha da conquista no toast ampliado e no detalhe (#216, #333) | Novo (1.4, proposta) |
| `size.achievement-progress-height` | 8 dp | Barra de progresso da meta de uma conquista (#216) | Novo (1.4, proposta) |
| `size.header-height` | 64 dp | Altura do cabeçalho da Tela Inicial | Novo (1.2) |
| `size.icon-lg` | 32 dp | Ícones grandes dos cards e da conquista no painel | Novo (1.2) |
| `size.dialog-icon` | 96 dp | Ícone central dos diálogos de confirmação e de sucesso, em círculo | Novo (1.2) |
| `size.form-tile` | 88 dp, cantos `radius.sheet`, ícone de 44 dp | Quadro de ícone no topo dos formulários de tarefa e rotina | Novo (1.4) |
| `size.day-chip` | 56 × 72 dp, cantos `radius.lg` | Dia da faixa "Quando" e atalhos de período do Horário (72 dp de altura) | Novo (1.4) |
| `size.time-bar` | 24 dp, bloco a 3 dp da borda | Faixa do dia, das 6h à meia-noite, no Horário da Nova tarefa | Novo (1.4) |
| `size.progress-ring` | 80 dp, traço de 10 dp | Anel de progresso padrão (revisto em 04/12/2026; antes 88 dp e traço de 8 dp) | Novo (1.4) |
| `size.progress-ring-compact` | 56 dp, traço de 8 dp | Anel compacto do progresso do dia, dentro do card de sequência da Tela Inicial (#380) | Novo (1.4) |
| `border.width-thin` | 1 dp | Contorno fino de cards e do painel (traço, fora da grade de espaço) | Novo (1.2) |

Tamanhos, espaços e raios novos usam múltiplos de 4. Cantos de pílula não têm token: o raio é metade do tamanho que já é token (`progress.height / 2`, `achievement.size / 2`).

### Sombras (1.2)

**Regra 1.2 — destaque sem brilho.** No Orbity, o destaque vem da superfície, da borda e da cor sólida, nunca de halos coloridos. Brilhos em volta de botões, conquistas, chips e checkbox foram testados no protótipo e descartados porque competiam com o conteúdo. As sombras abaixo são escuras (cor do fundo cósmico) e servem apenas para separar camadas. Os únicos brilhos coloridos permitidos são `glow-planet`, que pertence à ilustração do planeta, e o halo ilustrativo das estrelas e arestas acesas no mapa do Cosmos ([grafo-constelacao.md](04-componentes/grafo-constelacao.md)), que reutiliza os tokens existentes `cosmicTokens.color.streakFlame` (`#FFB52E`) e `cosmicTokens.color.streakFlameCore` (`#FFE48A`).

**Regra 1.4 — três efeitos de luz com lugar marcado.** A regra 1.2 continua valendo para o resto da interface. A 1.4 libera só estes efeitos, cada um num lugar, com os tokens de [Efeitos de luz (1.4)](#efeitos-de-luz-14) e sem carregar informação (o valor sempre está em texto):

- **Reflexo laminado** (`effect.shine.*`): uma faixa clara inclinada atravessa o botão. Só no botão principal da tela (ex.: "Iniciar foco") e nos botões de coletar poeira estelar. Nunca em mais de um tipo de botão por tela, nem em chips, cards ou abas.
- **Carga do ciclo** (`effect.charge.*`): listras de energia, aura e núcleo na ponta da barra do ciclo, só na sessão do Modo Foco. A barra de progresso da Tela Inicial e as demais barras não usam.
- **Luz líquida** (`effect.liquid.*`): dois brilhos borrados que escorrem dentro do trecho preenchido do anel de progresso da Tela Inicial, mascarados pelo arco.

Com movimento reduzido, os três somem e fica a cor sólida.

| Token | Valor | Uso | Origem |
| --- | --- | --- | --- |
| `shadow.bar` | `0 -8px 24px rgba(3, 4, 23, 0.6)` | NavBar, barra de ações contextuais e barra do botão Criar | Novo (1.2) |
| `shadow.bar-top` | `0 8px 24px rgba(3, 4, 23, 0.6)` | Cabeçalho fixo | Novo (1.2) |
| `shadow.sheet` | `0 -12px 32px rgba(3, 4, 23, 0.7)` | Painel deslizante | Novo (1.2) |
| `shadow.dock` | `0 16px 40px rgba(3, 4, 23, 0.8)` | Dock flutuante da seleção | Novo (1.4) |
| `shadow.button` | `0 4px 12px rgba(3, 4, 23, 0.5)` | Botão principal (substitui o halo roxo) | Novo (1.2) |
| `shadow.modal` | `0 24px 64px rgba(3, 4, 23, 0.8)` | Modais | Novo (1.2) |
| `shadow.glow-planet` | `0 0 72px rgba(130, 54, 217, 0.55)` | Somente a ilustração do planeta | Novo (1.2) |

No código, os valores ficam em `shadowTokens` como strings `boxShadow`; `elevation.card` continua como alternativa no Android.

### Divisores e feedback do perfil

| Token | Valor | Uso | Origem |
| --- | --- | --- | --- |
| `divider.width` | 1 dp | Divisores sutis entre métricas | Novo |
| `feedback.pressedOpacity` | 0.8 | Feedback imediato de toque em atalhos | Adaptado |

Os temas exportam `divider.width` e `feedback.pressedOpacity`. Validar o contraste da composição pressionada nos três temas; manter rótulo e foco independentes da opacidade.

### Movimento

| Token                    | Valor                        | Uso                     | Origem   |
| ---                      | ---                          | ---                     | ---      |
| `motion.duration.short`  | 100 ms                       | Feedback de toque       | Adaptado |
| `motion.duration.medium` | 300 ms                       | Transições entre telas  | Adaptado |
| `motion.easing.standard` | `cubic-bezier(0.2, 0, 0, 1)` | Curva padrão            | Adaptado |
| `motion.duration.hold`   | 500 ms, curva linear         | Toque longo: tempo para ativar e duração do preenchimento (fill-on-hold) | Novo (1.3) |
| `motion.scale-pressed`   | `0.96`                       | Escala de botões, ícones, abas e links ao toque | Novo (1.2) |
| `motion.opacity-pressed` | `0.8`                        | Opacidade aplicada junto da escala ao toque     | Novo (1.2) |
| `motion.planet.rotation` | 24 s, linear, contínua       | Volta das crateras do planeta | Novo (1.2) |
| `motion.planet.pulse`    | 4 s, `ease-in-out`, alternada | Pulso do brilho do planeta   | Novo (1.2) |
| `motion.planet.ring-orbit` | 9 s, linear, contínua      | Volta dos aglomerados de poeira do anel do planeta procedural (#221) | Novo (1.4, proposta) |
| `motion.planet.pulsar-sweep` | 3,6 s por volta, linear, contínua | Varredura dos feixes da estrela de nêutrons (nunca abaixo de 2 s, WCAG 2.3.1) | Novo (1.4, proposta) |
| `motion.planet.disk-orbit` | ~4 s por volta no raio interno, mais lenta por fora, contínua | Giro do disco de acreção do buraco negro e do disco de poeira do sistema solar | Novo (1.4, proposta) |
| `motion.ambient.star-cell` | 36 dp                      | Célula da grade do céu animado: no máximo uma estrela por célula (#286). Desde a #373, o céu animado fica só na sessão de foco, no splash e no onboarding | Novo (1.4, proposta) |
| `motion.ambient.twinkle-min` / `twinkle-max` | 2,6 s a 7 s | Ritmo do cintilar de cada estrela, sorteado por estrela | Novo (1.4, proposta) |
| `motion.ambient.shooting-every` | 7 s                   | Intervalo entre estrelas cadentes no fundo | Novo (1.4, proposta) |
| `motion.ambient.shooting-duration` | 1,1 s              | Tempo de uma estrela cadente atravessar a tela | Novo (1.4, proposta) |
| `motion.toast.visible` | 4 s                            | Tempo visível de cada toast de conquista na fila (#216); a entrada e a saída usam `motion.duration.medium` | Novo (1.4, proposta) |
| `motion.toast.guideVisible` | 8 s                       | Tempo visível do [toast guia](04-componentes/toast-guia.md) do Cosmos, que traz uma demonstração em loop | Novo (1.4) |
| `motion.ship.*`        | descida de 4 s (`motion.ship.flight`, `motion.easing.standard`); uma volta do disco a cada 2,4 s (`motion.ship.spin`, linear, contínua) | Descida e giro do disco da [nave de ajuda](04-componentes/nave-ajuda.md) do Cosmos | Novo (1.4) |
| `motion.guide.*`       | volta de 2,4 s (`motion.guide.loop`), toque do dedo a 0,85× (`motion.guide.tapScale`) | Demonstração em loop do [toast guia](04-componentes/toast-guia.md) | Novo (1.4) |
| `motion.coin.flight`   | 760 ms, `cubic-bezier(0.55, 0, 0.3, 1)`, 70 ms entre moedas | Moedas que voam do botão Coletar até o saldo (até 6 por coleta) | Novo (1.4) |
| `motion.coin.bump`     | 480 ms, `cubic-bezier(0.34, 1.56, 0.64, 1)`, escala 1,2 | Pulo do saldo e do contador quando o valor muda | Novo (1.4) |
| `motion.week.float`    | 3,2 s, `ease-in-out`, 4 dp, 0,18 s entre os dias | Onda suave da semana da sequência na Tela Inicial | Novo (1.4) |
| `motion.stagger`       | 60 ms                          | Atraso entre seções que entram em cascata na Tela Inicial (`motion.duration.medium`, 12 dp de subida) | Novo (1.4) |
| `motion.sheet.enter`   | 320 ms, `motion.easing.standard` | Subida da folha de confirmação de exclusão a partir do rodapé | Novo (1.4) |
| `motion.selection.header` | 280 ms, `motion.easing.standard`, descendo 16 dp | Entrada do cabeçalho da seleção | Novo (1.4) |
| `motion.selection.dock` | 320 ms, `cubic-bezier(0.34, 1.3, 0.64, 1)`, subindo 32 dp | Entrada do dock da seleção | Novo (1.4) |
| `motion.selection.pop` | 280 ms, `cubic-bezier(0.34, 1.56, 0.64, 1)`, de escala 0,4 | Pulo do número e das marcas a cada mudança na seleção | Novo (1.4) |
| `motion.selection.card` | 200 ms, `motion.easing.standard` | Troca de fundo e borda do card ao selecionar | Novo (1.4) |
| `motion.pop`           | 360 ms, `cubic-bezier(0.34, 1.56, 0.64, 1)`, de escala 0,4 | Dia estudado da semana ao entrar (200 ms + 50 ms por dia) e ✓ do círculo de concluir em "Para hoje" | Novo (1.4) |
| `motion.unlock.*`      | balanço de 14° (`motion.duration.short` por lado), cadeado a 1,6× ao sumir, pulo do planeta a 1,2× | Revelação do planeta no preview do Cosmos ao completar a constelação ([grafo-constelacao.md](04-componentes/grafo-constelacao.md#meus-astros)) | Novo (1.4) |
| `motion.flame.flicker` | 1,8 s, `ease-in-out`, contínua; escala até 1,05 × 0,96 e giro de ±2°, com a base fixa | Chama da sequência quando há dias de sequência | Novo (1.4) |
| `motion.ring.fill`     | 800 ms, `motion.easing.standard` | Preenchimento do anel de progresso quando o valor muda | Novo (1.4) |
| `motion.bar.fill`      | 500 ms, `motion.easing.standard` | Barra curta da próxima conquista na Tela Inicial | Novo (1.4) |
| `motion.progress.fill` | 600 ms, `motion.easing.standard` | Barra de progresso do Detalhe da rotina quando o valor muda | Novo (1.4) |
| `motion.form.pop`      | 320 ms, `cubic-bezier(0.34, 1.56, 0.64, 1)`, de escala 0,6 | Ícone do quadro do formulário quando a categoria muda | Novo (1.4) |
| `motion.form.tick`     | 240 ms, `motion.easing.standard`, subindo 6 dp | Horário de início e de término quando mudam | Novo (1.4) |
| `motion.form.rise`     | 240 ms, `motion.easing.standard`, subindo 8 dp | Seção que aparece no formulário (Horário, descrição, erro do título) e conteúdo da grade de horas | Novo (1.4) |
| `motion.form.block`    | 400 ms, `motion.easing.standard` | Bloco da faixa do dia quando o horário ou a duração mudam | Novo (1.4) |
| `motion.coin.flip`     | 700 ms, `motion.easing.standard`; volta inteira no eixo vertical, crescendo até 1,25 no meio | Moeda do atalho do saldo quando a poeira estelar do dia é ganha | Novo (1.4) |
| `motion.sheet.item`    | 360 ms, `cubic-bezier(0.34, 1.3, 0.64, 1)`, de 12 dp abaixo e escala 0,96 | Entrada em cascata (`motion.stagger`) dos itens listados na folha de confirmação | Novo (1.4) |

O estado pressionado combina `scale-pressed` e `opacity-pressed` em `motion.duration.short` com `motion.easing.standard`. Isso resolve a lacuna de cor do estado pressionado sem inventar uma cor nova. Com movimento reduzido, a escala, a rotação e o pulso são desligados; a opacidade continua como feedback. O céu animado (`motion.ambient.*`) também para, e a estrela cadente não aparece. O céu é decorativo: usa só `on-surface`, `on-surface-variant` e `focus`, fica fora do leitor de tela e nunca fica atrás de texto solto.

### Variante cósmica

Esta paleta é a direção global escura do Orbity, aplicável a qualquer tela. Os nomes `cosmicTokens` abaixo são referências documentais; `cosmicColors` exporta os valores implementados, e telas e componentes consomem os papéis semânticos de `themes.cosmic`. As tabelas base anteriores continuam representando os contratos legados 1.0.

| Papel global | Tema cósmico | Uso |
| --- | --- | --- |
| `color.surface` | `#030417` | Fundo de qualquer tela |
| `color.surface-variant` | `#141332` | Superfície sólida de cards |
| `color.on-surface` | `#FAF9FF` | Conteúdo principal |
| `color.on-surface-variant` | `#BBB6E3` | Conteúdo secundário |
| `color.action` / `color.on-action` | `#7137F5` / `#FAF9FF` | Ação sólida e seu conteúdo |
| `color.action-subtle` | `#232052` | Fundo do indicador ativo e da tag de categoria |
| `color.focus` / `color.border` | `#D4A3FF` | Foco e contorno de controle |

`button.bg` usa uma cor sólida; o gradiente `#7137F5` → `#703BF6` foi validado no protótipo 1.2 e está exportado em `cosmicGradients.action`, mas o `PrimaryButton` só passa a desenhá-lo quando houver um componente de gradiente no app. A navbar usa fundo `#0D0D29`, indicador `#232052` ocupando a aba inteira, texto ativo `#FAF9FF`, inativo `#9990CB` e fio superior `color.border-subtle` (1.2; antes `#D4A3FF`). Cards de tarefa usam `color.surface-variant`, com gradiente `cosmicGradients.card` e contorno `cosmicBorders.card` como alvo da 1.2.

**Migração 1.1:** selecione e propague `themes.cosmic` para cada tela e componente que adote a identidade escura global. `themes.dark` mantém o escuro 1.0 (`#1B1B1F`); `themes.light` permanece igual. Não há troca automática da preferência do estudante. Novos consumidores devem usar papéis semânticos em vez de cores literais; o modo claro cósmico ainda não foi definido.

| Papel | Valor | Uso | Origem |
| --- | --- | --- | --- |
| `cosmicTokens.color.background` | `#030417` | Fundo global de telas | Adaptado |
| `cosmicTokens.color.desktop` | `#07081F` | Área externa da prévia | Adaptado |
| `cosmicTokens.color.sheet`, `sheetEnd` | `#0D0D29` → `#08091D` | Gradiente do painel | Adaptado |
| `cosmicGradients.card-selected` | `#232052` → `#141332` | Fundo do card selecionado (1.4) | Novo (1.4) |
| `cosmicGradients.focus-card` | `#232052` → `#141332` (60%), diagonal de 135° | Fundo do card do Modo Foco na Tela Inicial, com contorno `cosmicTokens.color.sheetBorder` (1.4) | Novo (1.4) |
| `cosmicGradients.progress-ring` | `#7137F5` → `#8A42FA` (55%) → `#D4A3FF`, diagonal | Trecho preenchido do anel de progresso (1.4); na barra do Detalhe da rotina, horizontal e fixo na trilha inteira (o preenchimento só o revela) | Novo (1.4) |
| `cosmicGradients.hold` | `rgba(113, 55, 245, 0.35)` → `rgba(138, 66, 250, 0.55)` | Preenchimento do toque longo, da esquerda para a direita (1.4) | Novo (1.4) |
| `cosmicTokens.color.sheetBorder` | `#373064` | Contorno do painel | Adaptado |
| `cosmicTokens.color.card`, `cardEnd` | `#141332` → `#0D0E26` | Gradiente dos cards | Adaptado |
| `cosmicTokens.color.cardBorder` | `#232044` | Contorno dos cards | Adaptado |
| `orbit.glow`, `orbit.glow-opacity` | `color.action` (`#7137F5`) a 0,22 → transparente | Brilho radial no canto de cima à direita do [fundo de órbitas](03-fundamentos.md#cor); o pico vira `#1B0F48`, com texto principal a 16,60:1 e secundário a 9,03:1 (#373) | Novo (1.4) |
| `orbit.line-outer`, `orbit.line-middle` | `cosmicTokens.color.cardBorder` (`#232044`), `cosmicTokens.color.sheetBorder` (`#373064`) | Órbitas externa e do meio do fundo de órbitas, traço `border.width-thin` (#373) | Novo (1.4) |
| `orbit.line-inner` | `color.border-control` (`#7A70B8`) a 0,45, tracejado `3 6` | Órbita interna, tracejada (#373) | Novo (1.4) |
| `orbit.planet`, `orbit.moon` | `color.focus` (`#D4A3FF`), `cosmicTokens.color.streakFlame` (`#FFB52E`) | Os dois astros parados nas órbitas (#373) | Novo (1.4) |
| `orbit.body-opacity` | 0,3 | Opacidade dos dois astros. Eles ficam parados enquanto o texto rola e crescem em telas largas e em paisagem; a 0,3, o texto que passa por cima mantém 4,5:1 mesmo no pico do brilho (#508) | Novo (1.4) |
| `cosmicTokens.color.text` | `#FAF9FF` | Texto principal e texto claro da ação | Adaptado |
| `cosmicTokens.color.muted` | `#BBB6E3` | Texto secundário | Adaptado |
| `cosmicTokens.color.inactive` | `#9990CB` | Navegação inativa e chevrons | Adaptado |
| `cosmicTokens.color.action`, `actionEnd` | `#7137F5` → `#703BF6` | Gradiente da ação principal | Adaptado |
| `cosmicTokens.color.actionHover` | `#8648FA` | Realce da ação no hover | Adaptado |
| `cosmicTokens.color.focus` | `#D4A3FF` | Indicador de foco | Adaptado |
| `cosmicTokens.color.track` | `#232052` | Trilha do progresso | Adaptado |
| `cosmicTokens.color.progress`, `progressEnd` | `#8A42FA` → `#8648FA` | Preenchimento do progresso | Adaptado |
| `cosmicTokens.color.unlocked` | `#C47EFF` | Aro de conquista ativa (`cosmicColors.unlocked` na 1.2) | Adaptado |
| `cosmicTokens.color.achievementPendingIcon` | `#8C7BCB` | Ícone de conquista pendente | Adaptado |
| `cosmicTokens.color.achievementPendingBorder` | `#7A70B8` | Contorno de conquista pendente (antes `#2B2654`, 1,29:1; agora 4,14:1 sobre o card) | Adaptado (1.3) |
| `cosmicTokens.color.borderControl` | `#7A70B8` | Contorno de controles (`color.border-control` no cósmico): 4,14:1 sobre o card, 4,68:1 sobre o fundo e 4,37:1 sobre o painel | Novo (1.3) |
| `cosmicTokens.color.iconAccent` | `#A56AF4` | Ícones dos cards do painel (≥ 3:1 sobre fundo, painel e card) | Novo (1.2) |
| `cosmicTokens.color.streakFlame` | `#FFB52E` | Chama da sequência (≥ 3:1 sobre fundo, painel e card) | Novo (1.2) |
| `cosmicTokens.color.streakFlameCore` | `#FFE48A` | Miolo da chama, decorativo | Novo (1.2) |
| `cosmicTokens.planet.highlight` | `#EBACFF` | Realce do planeta | Adaptado |
| `cosmicTokens.planet.light` | `#BD6AFF` | Luz do planeta | Adaptado |
| `cosmicTokens.planet.surface` | `#8840E9` | Superfície do planeta | Adaptado |
| `cosmicTokens.planet.relief` | `#5320B2` | Relevo do planeta | Adaptado |
| `cosmicTokens.planet.shadow` | `#39149A` | Sombra do planeta | Adaptado |
| `cosmicTokens.planet.night` | `#17075B` | Face noturna do planeta | Adaptado |
| `cosmicTokens.planet.border` | `#D08BFF` | Borda do planeta | Adaptado |
| `cosmicTokens.planet.ring` | `#A95BFA` | Anel orbital | Adaptado |
| `cosmicTokens.planet.ringHighlight` | `#E8B5FF` | Realce do anel | Adaptado |
| `cosmicTokens.planet.glow` | `#8236D9` | Brilho decorativo | Adaptado |

No código, `orbitBackgroundTokens` exporta os tokens `orbit.*` (`glow`, `glowOpacity`, `lineOuter`, `lineMiddle`, `lineInner`, `lineInnerOpacity`, `lineInnerDash`, `planet`, `moon` e `bodyOpacity`). `cosmicColors` exporta `iconAccent`, `streakFlame`, `streakFlameCore`, `achievementPendingIcon` e `achievementPendingBorder`, e `planetColors` exporta as camadas do planeta com os nomes desta tabela. Nas linhas com dois nomes, ambos pertencem ao mesmo grupo `cosmicTokens.color`. Os nomes para hover, conquistas pendentes e camadas do planeta formalizam papéis descritos no protótipo, sem afirmar sua implementação.

**Lacunas:** o estado pressionado da ação cósmica foi resolvido na 1.2 por escala e opacidade (ver Movimento). O estado desabilitado ainda precisa de validação visual e de contraste. Os gradientes de ação, painel, card e progresso estão exportados em `cosmicGradients`, mas ainda não são desenhados pelos componentes. O teste `tests/ods-theme.test.cjs` amostra os gradientes de ação e de progresso; os de painel e card não carregam texto direto.

#### Moeda (1.4)

A **poeira estelar**, que se ganha e se gasta, é desenhada como **moeda**: um círculo com gradiente âmbar e uma estrela escura gravada no meio. A estrela comum (sem moeda) fica só para as estrelas de constelação já acesas no Cosmos, para as duas não se confundirem. A moeda reaproveita a chama da sequência e acrescenta dois valores.

| Token | Valor | Uso | Origem |
| --- | --- | --- | --- |
| `coin.light` | `cosmicTokens.color.streakFlameCore` (`#FFE48A`) | Início do gradiente (realce no alto à esquerda) e contorno de 1 dp | Novo (1.4) |
| `coin.base` | `cosmicTokens.color.streakFlame` (`#FFB52E`) | Meio do gradiente: 11,51:1 sobre o fundo, 10,18:1 sobre o card e 8,50:1 sobre `color.action-subtle` | Novo (1.4) |
| `coin.dark` | `#C98A12` | Fim do gradiente (borda de baixo) | Novo (1.4) |
| `coin.glyph` | `#3A2600` | Estrela gravada: 8,17:1 sobre `coin.base` e 4,89:1 sobre `coin.dark` | Novo (1.4) |
| `coin.size.badge` / `text` / `button` / `balance` | 16 / 20 / 20 / 28 dp | Selo de valor, texto e chips, botões e saldo. A estrela gravada ocupa 60% do lado | Novo (1.4) |
| `coin.collected-opacity` | 0.5 | Moeda de um valor já coletado, sempre com o texto "coletada(s)" ao lado | Novo (1.4) |

O **saldo** (`CoinBalance`) é uma pílula de 40 dp de altura com a moeda de `coin.size.balance`, o número em `font.card-title` com algarismos tabulares, fundo `color.surface-variant`, contorno `cosmicTokens.color.sheetBorder` e raio igual à metade da altura. Aparece no topo do Cosmos e das Conquistas e tem rótulo acessível "Poeira estelar: N". A moeda é decorativa: o valor sempre está escrito ao lado.

#### Cores de categoria (1.4)

Cada ícone de categoria ganha um tom claro, usado **só** no ícone e no fundo dele a 12% (`category.tint-opacity`). Os tons têm luminosidade parecida, para nenhuma categoria chamar mais atenção que outra, e a categoria continua identificada pelo nome e pelo ícone, nunca só pela cor (WCAG 1.4.1).

| Token | Valor | Ícones (`CATEGORY_ICON_IDS`) | Contraste (card / fundo do ícone) |
| --- | --- | --- | --- |
| `category.sky` | `#7DD3FC` | `mathematics`, `rocket`, `assignment` | 10,77:1 / 8,43:1 |
| `category.orange` | `#FDBA74` | `reading`, `star` | 10,65:1 / 8,43:1 |
| `category.pink` | `#F9A8D4` | `languages`, `sparkle` | 9,91:1 / 7,87:1 |
| `category.lime` | `#BEF264` | `science`, `bolt` | 13,75:1 / 10,45:1 |
| `category.emerald` | `#6EE7B7` | `programming`, `document` | 11,79:1 / 9,20:1 |
| `category.violet` | `#C4B5FD` | `music`, `tag`, `shapes` | 9,73:1 / 7,74:1 |
| `category.tint-opacity` | 0.12 | Fundo do ícone da categoria (`IconTile`), sobre o card | — |

Sem categoria, o ícone continua em `color.focus` sobre `color.action-subtle`, como no [quadro de ícone](04-componentes/quadro-icone.md).

#### Efeitos de luz (1.4)

| Token | Valor | Uso | Origem |
| --- | --- | --- | --- |
| `effect.shine.color` | `color.on-surface` a 12% no pico | Faixa do reflexo laminado; com 12%, o rótulo branco sobre `color.action` fica em 4,61:1 no pior instante | Novo (1.4) |
| `effect.shine.width` | 45% da largura do botão, inclinada 20° | Largura da faixa | Novo (1.4) |
| `effect.shine.period` | 3,6 s (passagem de 1,26 s e pausa até o próximo ciclo) | Ritmo do reflexo; botões vizinhos começam em momentos diferentes | Novo (1.4) |
| `effect.shine.period-form` | 6 s (mesma passagem de 1,26 s), começando 0,4 s depois de abrir | Reflexo mais calmo nos botões de criar e salvar dos formulários | Novo (1.4) |
| `effect.charge.stripe` | `color.on-surface` a 12%, listras de 4 dp a cada 12 dp | Energia que corre dentro da barra do ciclo do Modo Foco | Novo (1.4) |
| `effect.charge.speed` | 2,4 s → 1,9 s → 1,4 s em três faixas do ciclo (até 50%, até 85% e o fim) | Velocidade das listras (mais rápida perto do fim) | Novo (1.4) |
| `effect.charge.aura` | `cosmicTokens.color.unlocked` a 15% → 45%, 4 → 14 dp | Aura em volta do trecho cheio, que cresce com o progresso | Novo (1.4) |
| `effect.charge.core` | `cosmicTokens.planet.highlight` (`#EBACFF`), 8 → 12 dp, pulso de 2,4 s | Núcleo na ponta da barra, sem faíscas (versão calma: nada salta nem muda o tamanho da barra) | Novo (1.4) |
| `effect.liquid.light` | `#F1DBFF` a 55% e `color.on-surface` a 35%, desfoque de 3 dp | Os dois brilhos do anel de progresso da Tela Inicial | Novo (1.4) |
| `effect.liquid.period` | 3,4 s e 4,6 s, alternados, `cubic-bezier(0.45, 0, 0.55, 1)` | Ritmos diferentes para a luz nunca se repetir igual | Novo (1.4) |
| `effect.liquid.bar` | `#F1DBFF` a 45% (28 dp) e `color.on-surface` a 30% (20 dp), desfoque de 4 dp, 6 dp além da trilha em cima e embaixo | Os dois brilhos da barra de progresso do Detalhe da rotina, nos ritmos de `effect.liquid.period` (o segundo começa 1,2 s adiantado) | Novo (1.4) |
| `effect.progress-label.halo` | `cosmicTokens.color.background`, raio de 4 dp, sem deslocamento | Sombra escura sob a porcentagem no meio da barra, para a luz líquida não derrubar o contraste (decisão do operador em 04/12/2026) | Novo (1.4) |

#### Paleta ilustrativa dos planetas 3D do Cosmos (exceção)

Os mundos do Cosmos são modelos 3D procedurais desenhados com Three.js fora da árvore de componentes. Como na paleta do planeta da Tela Inicial ([08-home-cosmica.md](08-home-cosmica.md)), suas cores são ilustração, não papéis de interface: aprovada pelo operador em 03/12/2026 e ampliada por ele em 14/12/2026 para os astros novos (buraco negro, estrela de nêutrons, hipernova e mini sistema solar), esta exceção permite valores hexadecimais literais **somente** nestes pontos:

| Onde | O que | Por que fica literal |
| --- | --- | --- |
| `src/view/planets/planetBuilder.ts` | Materiais, emissivos, anéis, cristais, luas e detritos | Cor de material 3D (albedo, emissivo, PBR), sem equivalente semântico no ODS |
| `src/view/planets/blackHoleBuilder.ts`, `neutronStarBuilder.ts`, `hypernovaBuilder.ts` e `solarSystemBuilder.ts` | Materiais, brilhos, nuvens de pontos e gradientes (inclusive nos shaders GLSL) dos astros novos | Cor de material 3D e de luz emitida, sem equivalente semântico no ODS |
| `src/view/planets/planetTextures.ts` | Rampas e canais RGB das texturas procedurais | Pintadas pixel a pixel em canvas, fora do React Native |
| `src/view/planets/mountPlanetCanvas.ts` | Luzes direcional, de contorno e hemisférica | Iluminação da cena, compartilhada pela cena ao vivo e pelos pôsteres |
| `src/model/entities/cosmos.ts` (`auraAccent`) | Acento de cada mundo no catálogo | Identidade do mundo, consumida só pela ilustração 3D |

Regras da exceção:

- Nenhum desses valores pode colorir texto, ícone, borda ou superfície de componente. A interface ao redor do planeta continua só com tokens.
- A informação do planeta (nome e etapa de formação) chega pelo rótulo da imagem (`FocusWorldPlanet`) e pelo texto da tela, nunca só pela cor; as cores da ilustração não precisam cumprir os contrastes de 1.4.3 e 1.4.11.
- Alterar essas cores exige regerar a cena e os pôsteres (`npm run build:planet-scene` e `npm run build:planet-posters`).
- Uma cor que passe a ter papel de interface sai da exceção e vira token nesta página.

## 3. Tokens de componente (onde é usado)

| Token | Referência | Origem |
| --- | --- | --- |
| `button.bg`               | `color.action`                               | Adaptado |
| `button.label`            | `color.on-action`                            | Adaptado |
| `button.radius`           | `radius.md`                                  | Adaptado |
| `button.min-height`       | `target.min-size`                            | Herdado  |
| `button.min-width`        | `target.min-size`                            | Herdado  |
| `button.focus-color`      | `color.focus`                                | Adaptado |
| `button.focus-width`      | `focus.ring-width`                           | Herdado  |
| `button.focus-offset`     | `focus.ring-offset`                          | Herdado  |
| `button.bg-hover`         | `color.action` + estado hover                | Adaptado |
| `button.bg-pressed`       | `color.action` + `motion.scale-pressed` + `motion.opacity-pressed` (1.2) | Adaptado |
| `button.shadow`           | `shadow.button` (1.2)                        | Novo     |
| `button.bg-disabled`      | cósmico `color.action-subtle` (`#232052`, 1.2); legados: lacuna, mantém `button.bg` | Adaptado |
| `button.label-disabled`   | cósmico `color.on-surface-variant` (`#BBB6E3`, 7,80:1, 1.2); legados: lacuna, mantém `button.label` | Adaptado |
| `button.opacity-disabled` | `0.6` — não usado no cósmico, onde o desabilitado é sólido; opacidade 0,5 daria 3,08:1 | Novo     |
| `button.bg-destructive`   | `color.error` (`#EF4444`); só no Excluir da folha de confirmação (1.4) | Novo (1.4) |
| `button.label-destructive` | cósmico `color.surface` (`#030417`, 5,40:1, 1.4); legados: lacuna | Novo (1.4) |
| `navbar.bg`               | `color.surface`                              | Adaptado |
| `navbar.item-active`      | `color.action`                               | Adaptado |
| `navbar.item-inactive`    | `color.on-surface`                           | Adaptado |
| `navbar.indicator-bg`     | `color.action-subtle`                        | Adaptado |
| `navbar.indicator-radius` | `radius.lg`, ocupando a aba inteira (1.2)    | Novo     |
| `navbar.border`           | `color.border-subtle` (1.2; cósmico antes `color.focus`) | Novo |
| `navbar.shadow`           | `shadow.bar` (1.2)                           | Novo     |
| `navbar.min-height`       | `target.min-size`                            | Herdado  |
| `navbar.elevation`        | `elevation.card`                             | Adaptado |
| `navbar.focus-color`      | `color.focus`                                | Adaptado |
| `navbar.focus-width`      | `focus.ring-width`                           | Herdado  |
| `navbar.focus-offset`     | `focus.ring-offset`                          | Herdado  |
| `sheet.radius`            | `radius.sheet` (1.2)                         | Novo     |
| `sheet.handle`            | cósmico `cosmicColors.inactive`; legados `color.on-surface-variant` (1.2) | Novo |
| `sheet.scrim`             | `color.scrim` (1.2)                          | Novo     |
| `sheet.shadow`            | `shadow.sheet` (1.2)                         | Novo     |
| `progress.height`         | `size.progress-height` (1.2)                 | Novo     |
| `progress.track`          | `color.action-subtle` (1.2)                  | Novo     |
| `progress.fill`           | cósmico `cosmicColors.progress`; legados `color.action` (1.2) | Novo |
| `achievement.size`        | `size.achievement-badge` (1.2)               | Novo     |
| `achievement.unlocked-bg` | `color.action-subtle` (1.2)                  | Novo     |
| `achievement.unlocked-border` | cósmico `cosmicColors.unlocked`; legados `color.action` (1.2) | Novo |
| `achievement.locked-border` | `color.border-subtle` (1.2)                | Novo     |
| `achievement.list-size` / `achievement.medal-size` | `size.achievement-badge-list` / `size.achievement-medal` (#216) | Novo (1.4, proposta) |
| `achievement.progress-height` | `size.achievement-progress-height`, trilha `progress.track` e preenchimento `progress.fill` (#216) | Novo (1.4, proposta) |
| `constellation.bg`        | `color.surface` (cósmico `#030417`, 1.3)     | Novo     |
| `constellation.node-streak` | `color.on-surface-variant` (cósmico `#BBB6E3`, 10,56:1, 1.3) | Novo |
| `constellation.node-achievement` | cósmico `#D4A3FF` (mesmo valor de `color.focus`, 10,14:1, 1.3) | Novo |
| `constellation.node-selected` | `color.on-surface` com anel de `focus.ring-width` em `color.action` (1.3) | Novo |
| `constellation.node-streak-size` | 8 dp; 12 dp com 4 ligações ou mais (1.3) | Novo |
| `constellation.node-achievement-size` | 24 dp (1.3)                       | Novo     |
| `constellation.hit-streak` / `constellation.hit-achievement` | 28 dp / 40 dp: exceção a `target.min-size`, compensada pela visualização em Lista (1.3) | Novo |
| `constellation.edge`      | `rgba(250, 249, 255, 0.16)`, 1 dp (`border.width-thin`), decorativa (1.3) | Novo |
| `constellation.edge-bridge` | `rgba(250, 249, 255, 0.28)`, 1 dp, tracejada 4/4: ponte entre sequências (1.3) | Novo |
| `constellation.edge-active` | `color.action`, 2 dp (1.3)                 | Novo     |
| `constellation.dim-opacity` | `0.2`: estrelas e ligações fora da seleção (1.3) | Novo |
| `constellation.label`     | `font.caption`; `color.on-surface-variant`, ou `color.on-surface` em conquistas e na seleção (1.3) | Novo |
| `constellation.control-size` | `target.min-size` (48 dp), fundo `cosmicTokens.color.sheet`, contorno `cosmicTokens.color.sheetBorder` (1.3) | Novo |

## 4. Modo escuro

O Orbity possui suporte integral aos modos claro e escuro, mantendo os mesmos nomes de tokens semânticos nos dois temas. A alternância de tema altera previsivelmente os valores primitivos vinculados aos papéis semânticos, preservando a hierarquia da informação, a identidade da marca e o contraste acessível em todas as telas.

### Matriz semântica de cores por modo

Esta matriz registra os temas legados `themes.light` e `themes.dark` de 1.0. Para a identidade global escura de 1.1, consulte a tabela de `themes.cosmic` na seção Variante cósmica acima.

| Papel semântico | Modo Claro | Modo Escuro | Razão de contraste mínima e justificativa |
| :--- | :--- | :--- | :--- |
| `color.action` | `blue-600` (`#4F46E5`) | `purple-400` (`#C084FC`) | **6,29:1** no claro e **6,50:1** no escuro sobre superfície base. Transiciona do anil profundo para o lavanda luminoso, garantindo destaque sem ofuscamento no escuro. |
| `color.on-action` | `neutral-0` (`#FFFFFF`) | `neutral-900` (`#1B1B1F`) | **6,29:1** no claro e **6,50:1** no escuro sobre `color.action`. Garante legibilidade máxima em rótulos de botões primários. |
| `color.action-subtle` | `purple-200` (`#E9D5FF`) | `purple-600` (`#9333EA`) | Utilizado em indicadores de repouso/ativos (ex.: pílula da navbar) e chips de categoria. Fornece distinção suave sem conflitar com a ação principal. |
| `color.surface` | `neutral-0` (`#FFFFFF`) | `neutral-900` (`#1B1B1F`) | Superfície principal de fundo. Proporciona descanso visual no tema escuro e alta clareza no tema claro. |
| `color.surface-variant` | `neutral-100` (`#F3F4F6`) | `neutral-900` (`#1B1B1F`) | Superfície secundária para agrupamentos visuais e cards. No tema escuro, a diferenciação é reforçada pela elevação (`elevation.card`) ou borda sutil. |
| `color.on-surface` | `neutral-900` (`#1B1B1F`) | `neutral-0` (`#FFFFFF`) | **17,17:1** em ambos os modos sobre `color.surface`. Destinado a títulos de tela (`font.title`), textos corridos (`font.body`) e ícones principais. |
| `color.on-surface-variant` | `neutral-600` (`#5F6673`) | `neutral-200` (`#E5E7EB`) | **5,78:1** no claro sobre `color.surface` (`#FFFFFF`), **5,25:1** sobre `color.surface-variant` (`#F3F4F6`) e **13,46:1** no escuro (sobre `#1B1B1F`). Corrigido na 1.2: o valor anterior, `neutral-500` (`#6B7280`), dava 4,83:1 sobre branco, mas só 4,39:1 sobre `#F3F4F6` e reprovava o WCAG 1.4.3 dentro de cards e campos. |
| `color.border` | `neutral-200` (`#E5E7EB`) | `neutral-500` (`#6B7280`) | Bordas divisórias de cards e separadores de listas. Delimita áreas sem criar ruído visual. |
| `color.focus` | `blue-600` (`#4F46E5`) | `purple-400` (`#C084FC`) | **6,29:1** no claro e **6,50:1** no escuro sobre o fundo adjacente. Supera o mínimo de 3,0:1 exigido pela WCAG 1.4.11 (contraste não textual) para anéis de foco visíveis. |
| `color.error` | `error-500` (`#EF4444`) | `error-500` (`#EF4444`) | Sinalização de falhas e erros de validação. No modo claro (3,76:1), deve sempre acompanhar ícone de alerta e mensagem textual em `color.on-surface`. No modo escuro (4,56:1), atinge conformidade total. |
| `color.success` | `success-700` (`#15803D`) | `success-500` (`#22C55E`) | Celebração de metas, conclusão de hábitos e feedback positivo. Aplicado a ícones e badges, sempre acompanhado de texto em `color.on-surface`. |
| `color.warning` | `warning-700` (`#B45309`) | `warning-500` (`#F59E0B`) | Avisos de pendência e prazos próximos. Sempre associado a ícones semânticos de alerta. |
| `color.info` | `info-500` (`#3B82F6`) | `info-500` (`#3B82F6`) | Dicas de estudo e mensagens informativas da jornada. |

### Regras de transição e aplicação de tema

1. **Uso de primitivos de status:** Os tokens de status (`error`, `success`, `warning`, `info`) mantêm o mesmo tom vibrante (`-500`) em ambos os temas para preservar o reconhecimento universal. Como no fundo claro o contraste direto de texto colorido pode ser inferior a 4,5:1, é **obrigatório** aplicar o Princípio de Independência de Cor (WCAG 1.4.1), associando texto em `color.on-surface` e ícone semântico representativo.
2. **Superfícies e elevações no escuro:** No modo escuro, a diferenciação entre `color.surface` e `color.surface-variant` é mediada pela elevação (`elevation.card`) ou por borda delimitadora em `color.border`, evitando contrastes abruptos que gerem cansaço visual.
3. **Equivalência semântica:** Nenhum componente deve realizar checagens manuais como `isDark ? "#FFFFFF" : "#000000"`. A estilização deve consumir estritamente os nomes de tokens semânticos (`theme.color.*`), garantindo consistência total caso novos temas ou ajustes finos de contraste sejam introduzidos.

## 5. (Bônus) Versão legível por máquina

<!-- Opcional: os mesmos tokens no formato do W3C Design Tokens (designtokens.org), em JSON. -->
