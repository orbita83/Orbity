# Acessibilidade

A acessibilidade no Orbity é projetada como um fundamento estrutural, e não como uma adaptação posterior. As diretrizes aqui definidas combinam as recomendações do **Material Design 3 (Assistive Technology & Foundations)** com os critérios de sucesso das **Diretrizes de Acessibilidade para Conteúdo Web (WCAG 2.2)** nos níveis A e AA, garantindo uma experiência inclusiva, equitativa e autônoma para todos os estudantes.

---

## Contraste dos pares de cor

As razões de contraste foram calculadas seguindo o padrão da WCAG:

$$\text{Razão} = \frac{L_1 + 0{,}05}{L_2 + 0{,}05}$$

Onde $L_1$ representa a luminância relativa da cor mais clara e $L_2$ a da mais escura, variando de 1:1 a 21:1.

- **Texto normal (< 24 px em peso normal ou < 18,67 px em negrito):** Mínimo de **4,5:1** (WCAG 1.4.3 Contraste Mínimo — Nível AA).
- **Texto grande (≥ 24 px em peso normal ou ≥ 18,67 px em negrito, como `font.title`):** Mínimo de **3,0:1** (WCAG 1.4.3).
- **Elementos de interface gráficos e foco (`color.focus`):** Mínimo de **3,0:1** em relação ao fundo adjacente (WCAG 1.4.11 Contraste de Não-Texto — Nível AA).

> **Equivalência tipográfica (WCAG vs. Orbity):** A especificação original da WCAG adota pontos tipográficos (18 pt para texto normal e 14 pt para negrito). Em telas digitais e ecossistemas mobile com escala em pixels independentes de densidade ($1\text{ pt} = \frac{4}{3}\text{ px} \approx 1{,}333\text{ px}$), os limiares correspondem a **24 px** para peso normal e **18,67 px** para negrito (peso $\ge 700$). Portanto, o token `font.title` (24 px, peso 700) qualifica-se como texto grande por ambos os parâmetros. Já os tokens `font.label` (14 px, peso 500) e `font.body` (16 px, peso 400) enquadram-se estritamente como texto normal, exigindo razão de contraste mínima de 4,5:1.

### Tabela de validação de pares semânticos

| Par (primeiro plano sobre fundo) | Modo | Cores utilizadas | Razão | Mínimo | Resultado | Origem |
| --- | --- | --- | --- | --- | --- | --- |
| `color.on-action` sobre `color.action` | Claro | `neutral-0` (`#FFFFFF`) sobre `blue-600` (`#4F46E5`) | **6,29:1** | 4,5:1 | **Aprovado** | Adaptado |
| `color.on-action` sobre `color.action` | Escuro | `neutral-900` (`#1B1B1F`) sobre `purple-400` (`#C084FC`) | **6,50:1** | 4,5:1 | **Aprovado** | Adaptado |
| `color.on-surface` sobre `color.surface` | Claro | `neutral-900` (`#1B1B1F`) sobre `neutral-0` (`#FFFFFF`) | **17,17:1** | 4,5:1 | **Aprovado** | Adaptado |
| `color.on-surface` sobre `color.surface` | Escuro | `neutral-0` (`#FFFFFF`) sobre `neutral-900` (`#1B1B1F`) | **17,17:1** | 4,5:1 | **Aprovado** | Adaptado |
| `color.on-surface-variant` sobre `color.surface` | Claro | `neutral-600` (`#5F6673`) sobre `neutral-0` (`#FFFFFF`) | **5,78:1** | 4,5:1 | **Aprovado** (1.2) | Adaptado |
| `color.on-surface-variant` sobre `color.surface-variant` | Claro | `neutral-600` (`#5F6673`) sobre `neutral-100` (`#F3F4F6`) | **5,25:1** | 4,5:1 | **Aprovado** (1.2) | Novo |
| `color.on-surface-variant` sobre `color.surface` | Escuro | `neutral-200` (`#E5E7EB`) sobre `neutral-900` (`#1B1B1F`) | **13,46:1** | 4,5:1 | **Aprovado** | Adaptado |
| `color.error` sobre `color.surface` | Claro | `error-500` (`#EF4444`) sobre `neutral-0` (`#FFFFFF`) | **3,76:1** | 4,5:1 | **Reprovado para texto comum** *(aprovado para texto grande ≥ 24 px ou ≥ 18,67 px em negrito e ícones/elementos ≥ 3,0:1)* | Adaptado |
| `color.error` sobre `color.surface` | Escuro | `error-500` (`#EF4444`) sobre `neutral-900` (`#1B1B1F`) | **4,56:1** | 4,5:1 | **Aprovado** | Adaptado |
| `color.focus` sobre `color.surface` | Claro | `blue-600` (`#4F46E5`) sobre `neutral-0` (`#FFFFFF`) | **6,29:1** | 3,0:1 | **Aprovado** | Adaptado |
| `color.focus` sobre `color.surface` | Escuro | `purple-400` (`#C084FC`) sobre `neutral-900` (`#1B1B1F`) | **6,50:1** | 3,0:1 | **Aprovado** | Adaptado |

**Correção 1.2:** o valor anterior do texto secundário claro, `neutral-500` (`#6B7280`), dava 4,83:1 sobre `#FFFFFF` (a tabela 1.0 registrava 4,79:1), mas apenas **4,39:1** sobre `color.surface-variant` (`#F3F4F6`), reprovado para prazos e legendas dentro de cards e campos. O novo primitivo `neutral-600` (`#5F6673`) aprova os dois fundos. `tests/ods-theme.test.cjs` passou a verificar ambos.

### Regras de uso de cor e estados de erro

- **Independência de cor (WCAG 1.4.1):** Nunca utilize a cor como o único meio para comunicar status, conclusão de tarefa, rotina pendente ou erro de validação. Sempre associe um ícone semântico (ex.: `error` ou `check_circle`) e uma mensagem textual explicativa. (Herdado)
- **Adequação do `color.error` no tema claro:** Como o par `error-500` sobre `neutral-0` atinge 3,76:1 (insuficiente para texto comum de 14–16 px), mensagens de erro de formulário no tema claro devem utilizar o texto padrão em `color.on-surface` acompanhado de um ícone indicador em `color.error`, ou utilizar peso e tamanho que assegurem legibilidade. (Adaptado)

### Verificação dos pares cósmicos globais

Os seguintes pares sólidos também se aplicam à composição de Tarefas: texto de ação `#FAF9FF` em `#7137F5` = **5,62:1**; texto secundário `#BBB6E3` em card `#141332` = **9,34:1**; contorno de checkbox `#7137F5` em card `#141332` = **3,05:1**; item inativo `#9990CB` em navbar `#0D0D29` = **6,51:1**; foco `#D4A3FF` em card `#141332` = **8,97:1**. A margem do contorno do checkbox é pequena; mudanças na cor ou no fundo precisam ser revalidadas.

`node tests/ods-theme.test.cjs` verifica amostras de gradientes com interpolação linear em canais sRGB, sem transparência, arredondadas para canais de 8 bits: em 10.001 posições, o menor contraste do texto sobre o gradiente de ação foi **5,5027:1** e o do preenchimento de progresso sobre a trilha foi **3,0290:1**. O mesmo teste modela o chip selecionado com opacidade de 0,85 sobre `color.surface`, resultando em **4,9833:1** para o texto. São resultados do modelo e das posições amostradas: não comprovam renderização de gradientes por todas as plataformas, composição com outras camadas ou outras superfícies. O botão implementado usa cor sólida.

Os valores vêm da [variante cósmica](02-tokens.md#variante-cósmica). A tabela verifica pares sólidos e as paradas documentadas, usando luminância relativa sRGB e a fórmula acima. As razões são exibidas com duas casas decimais; a comparação com os limiares usa a precisão integral, sem aprovar valores que arredondem para o mínimo. Paradas aprovadas não comprovam todo o gradiente.

| Uso e tokens | Primeiro plano | Fundo ou paradas | Razão pontual | Mínimo | Resultado |
| --- | --- | --- | --- | --- | --- |
| Texto principal `text` / `background` | `#FAF9FF` | `#030417` | 19,41:1 | 4,5:1 | Aprovado para o par sólido |
| Texto principal `text` / painel `sheet`, `sheetEnd` | `#FAF9FF` | `#0D0D29`, `#08091D` | 18,13:1; 18,80:1 | 4,5:1 | Paradas aprovadas; gradiente pendente |
| Texto principal `text` / card `card`, `cardEnd` | `#FAF9FF` | `#141332`, `#0D0E26` | 17,16:1; 18,11:1 | 4,5:1 | Paradas aprovadas; gradiente pendente |
| Texto secundário `muted` / painel `sheet`, `sheetEnd` | `#BBB6E3` | `#0D0D29`, `#08091D` | 9,86:1; 10,23:1 | 4,5:1 | Paradas aprovadas; gradiente pendente |
| Texto secundário `muted` / card `card`, `cardEnd` | `#BBB6E3` | `#141332`, `#0D0E26` | 9,34:1; 9,85:1 | 4,5:1 | Paradas aprovadas; gradiente pendente |
| Rótulo `text` / ação `action`, `actionEnd` | `#FAF9FF` | `#7137F5`, `#703BF6` | 5,62:1; 5,50:1 | 4,5:1 | Paradas aprovadas; gradiente pendente |
| Rótulo `text` / hover `actionHover` | `#FAF9FF` | `#8648FA` | 4,64:1 | 4,5:1 | Aprovado para o par sólido |
| Preenchimento `progress`, `progressEnd` / trilha `track` | `#8A42FA`, `#8648FA` | `#232052` | 3,03:1; 3,09:1 | 3:1 quando a distinção gráfica é necessária | Paradas aprovadas; gradiente e necessidade funcional pendentes |
| Foco `focus` / fundo `background` | `#D4A3FF` | `#030417` | 10,14:1 | 3:1 | Aprovado para o par sólido |
| Foco `focus` / painel `sheet`, `sheetEnd` | `#D4A3FF` | `#0D0D29`, `#08091D` | 9,47:1; 9,82:1 | 3:1 | Paradas aprovadas; adjacência e gradiente pendentes |
| Foco `focus` / card `card`, `cardEnd` | `#D4A3FF` | `#141332`, `#0D0E26` | 8,97:1; 9,46:1 | 3:1 | Paradas aprovadas; adjacência e gradiente pendentes |
| Texto principal `text` / pico do brilho `orbit.glow` (#373) | `#FAF9FF` | `#1B0F48` | 16,60:1 | 4,5:1 | Aprovado (`tests/ods-theme.test.cjs`); o brilho só clareia o fundo até esse pico |
| Texto secundário `muted` / pico do brilho `orbit.glow` (#373) | `#BBB6E3` | `#1B0F48` | 9,03:1 | 4,5:1 | Aprovado (`tests/ods-theme.test.cjs`) |
| Texto principal `text` e secundário `muted` / astro do fundo de órbitas a `orbit.body-opacity` sobre o pico do brilho (#508) | `#FAF9FF`, `#BBB6E3` | `#533B7F` (planeta), `#5F4140` (lua) | 8,66:1 a 8,72:1; 4,71:1 a 4,75:1 | 4,5:1 | Aprovado (`tests/ods-theme.test.cjs`); os astros ficam fixos enquanto o texto rola e crescem em paisagem |
| Contorno `border-control` e foco `focus` / pico do brilho `orbit.glow` (#373) | `#7A70B8`, `#D4A3FF` | `#1B0F48` | 4,00:1; 8,67:1 | 3:1 | Aprovado (`tests/ods-theme.test.cjs`) |

#### Pares novos da 1.2

| Uso e tokens | Primeiro plano | Fundo | Razão | Mínimo | Resultado |
| --- | --- | --- | --- | --- | --- |
| Porcentagem do progresso `text`, fora da barra / card `card` | `#FAF9FF` | `#141332` | 17,16:1 | 4,5:1 | Aprovado |
| Alça do painel `sheet.handle` (`inactive`) / painel `sheet` | `#9990CB` | `#0D0D29` | 6,51:1 | 3:1 | Aprovado |
| Contorno de conquista desbloqueada `unlocked` / preenchimento `action-subtle` | `#C47EFF` | `#232052` | 5,55:1 | 3:1 | Aprovado |
| Contorno de conquista desbloqueada `unlocked` / card `card` | `#C47EFF` | `#141332` | 6,65:1 | 3:1 | Aprovado |
| Ícone de conquista bloqueada `achievementPendingIcon` / card `card` | `#8C7BCB` | `#141332` | 4,97:1 | 3:1 | Aprovado |
| Rótulo da aba ativa `text` / indicador `track` (aba inteira) | `#FAF9FF` | `#232052` | 14,33:1 | 4,5:1 | Aprovado |

#### Pares novos da 1.3

| Uso e tokens | Primeiro plano | Fundo | Razão | Mínimo | Resultado |
| --- | --- | --- | --- | --- | --- |
| Porcentagem no meio da barra `text` / trilha `action-subtle` | `#FAF9FF` | `#232052` | 14,33:1 | 4,5:1 | Aprovado |
| Porcentagem no meio da barra `text` / preenchimento (início e fim) | `#FAF9FF` | `#8A42FA`, `#8648FA` | 4,95:1; 4,86:1 | 4,5:1 | Aprovado |
| Ícones da barra de seleção `on-surface-variant` / `navbar.bg` | `#BBB6E3` | `#0D0D29` | 9,4:1 | 3:1 | Aprovado |
| Borda do card selecionado `action` / card `card` | `#7137F5` | `#141332` | 3,05:1 | 3:1 | Aprovado |
| Contorno de controle `border-control` / card `card` | `#7A70B8` | `#141332` | 4,14:1 | 3:1 | Aprovado (#262) |
| Contorno de controle `border-control` / fundo `background` | `#7A70B8` | `#030417` | 4,68:1 | 3:1 | Aprovado (#262) |
| Contorno de controle `border-control` / painel `navbar.bg` | `#7A70B8` | `#0D0D29` | 4,37:1 | 3:1 | Aprovado (#262) |
| Contorno de conquista bloqueada `achievementPendingBorder` / card `card` | `#7A70B8` | `#141332` | 4,14:1 | 3:1 | Aprovado (#262; antes 1,29:1) |
| Contorno de controle, tema claro `border-control` / `surface`, `surface-variant` | `#6B7280` | `#FFFFFF`, `#F3F4F6` | 4,83:1; 4,39:1 | 3:1 | Aprovado (#262; antes 1,24:1 com `border`) |
| `color.success` e `color.warning`, tema claro / `surface` | `#15803D`, `#B45309` | `#FFFFFF` | 5,02:1; 5,02:1 | 3:1 | Aprovado (#262; antes 2,28:1 e 2,15:1 com `success-500` e `warning-500`) |
| Texto sobre o preenchimento do toque longo `text` / `action-subtle` | `#FAF9FF` | `#232052` | 14,33:1 | 4,5:1 | Aprovado |
| Prazo sobre o preenchimento do toque longo `on-surface-variant` / `action-subtle` | `#BBB6E3` | `#232052` | 7,80:1 | 4,5:1 | Aprovado |
| Botão secundário de Rotinas: contorno `border-control` / fundo `action-subtle` | `#7A70B8` | `#232052` | 3,46:1 | 3:1 | Aprovado (#284; antes 2,55:1 com `action`) |
| Botão de ícone "+" de Rotinas: fundo `action` / rodapé e campo `navbar.bg` | `#7137F5` | `#0D0D29` | 3,22:1 | 3:1 | Aprovado (#284; antes 1,26:1 com `action-subtle`) |
| Ícone do botão "+" `on-action` / `action` | `#FAF9FF` | `#7137F5` | 5,62:1 | 3:1 | Aprovado (#284) |

#### Pares novos da 1.4

Verificados em `tests/ods-theme.test.cjs` ("Moeda, cores de categoria e reflexo (1.4)"); os valores completos estão em [02-tokens.md](02-tokens.md#moeda-14).

| Uso e tokens | Primeiro plano | Fundo | Razão | Mínimo | Resultado |
| --- | --- | --- | --- | --- | --- |
| Moeda `coin.base` / fundo, card e `action-subtle` | `#FFB52E` | `#030417`, `#141332`, `#232052` | 11,51:1; 10,18:1; 8,50:1 | 3:1 | Aprovado |
| Estrela gravada `coin.glyph` / `coin.base` e `coin.dark` | `#3A2600` | `#FFB52E`, `#C98A12` | 8,17:1; 4,89:1 | 3:1 | Aprovado |
| Ícones de categoria `category.*` / card | seis tons | `#141332` | 9,73:1 a 13,75:1 | 3:1 | Aprovado |
| Ícones de categoria `category.*` / fundo tingido a 12% | seis tons | card com o tom a 12% | 7,74:1 a 10,45:1 | 3:1 | Aprovado |
| Rótulo do botão no pico do reflexo `on-action` / `action` + `effect.shine` | `#FAF9FF` | `#7137F5` com branco a 12% | 4,61:1 | 4,5:1 | Aprovado |
| Cadeado do planeta bloqueado `iconAccent` / selo `card` | `#A56AF4` | `#141332` | 5,11:1 | 3:1 | Aprovado |
| "Editar" do cabeçalho do Perfil `focus` / pílula `sheet` (#379) | `#D4A3FF` | `#0D0D29` | 9,47:1 | 4,5:1 | Aprovado |

Na 1.2, a porcentagem do progresso ficava **fora da barra**, ao lado do contador. Na 1.3, ela vai para o meio da barra: o branco passa nas duas partes (trilha e preenchimento), então o texto continua legível em qualquer avanço, inclusive metade sobre cada parte. Se o preenchimento ficar mais claro que `#8648FA`, refaça essa conta. O fio `color.border-subtle` (1,16:1 sobre o card) é decorativo e só serve para separar camadas, junto com a diferença de superfície e a sombra. **Nenhum controle pode depender dele** (WCAG 1.4.11): campos, seletores, chips e opções usam `color.border-control`, com no mínimo 3:1. O estado pressionado por escala e opacidade não altera texto nem fundo de forma persistente; a opacidade 0,8 é momentânea, durante o toque.

**Correções em preparação para 1.1.0:** o hover anterior `#8252FC` resultava em 4,40:1 com `text`, abaixo de 4,5:1 para texto comum. A parada final anterior `#713BF5` resultava em 2,60:1 sobre `track`, abaixo de 3:1 quando o indicador gráfico precisa ser distinguido. A nova cor `#8648FA` foi escolhida para ambos os papéis; os resultados acima não comprovam os gradientes inteiros.

**Pendências:** o modelo amostrado não substitui a avaliação da interpolação, composição e região efetiva em cada implementação. Texto sobre o planeta, brilho, imagem ou transparência exige avaliar a composição real. A alça e a ação pressionada foram definidas na 1.2 (tabela acima e escala/opacidade); o estado desabilitado da ação ainda não possui par calculável; não infira cores. A navbar sólida do tema global possui fundo e item inativo verificados acima; outras composições exigem nova verificação. O estado desabilitado tem exceção aos critérios WCAG de contraste aplicáveis a componentes inativos, mas sua legibilidade deve ser considerada; não marque estados sem valores como aprovados. Mantenha texto ou outro indicador perceptível para progresso e seleção, além da cor.

Os limiares e exceções são descritos em [WCAG 1.4.3 — Contraste mínimo](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) e [WCAG 1.4.11 — Contraste de conteúdo não textual](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). A verificação de cores sólidas não substitui os testes visuais e de acessibilidade em uma implementação real.

#### Tag de categoria (issue #25)

A [tag de categoria](04-componentes/tag-categoria.md) usa texto e ícone em `color.on-surface` sobre `color.action-subtle` nos três temas. O rótulo usa `font.label`, por isso o mínimo é 4,5:1. `tests/ods-theme.test.cjs` verifica os três pares.

| Uso e tokens | Tema | Primeiro plano | Fundo | Razão | Mínimo | Resultado |
| --- | --- | --- | --- | --- | --- | --- |
| Rótulo e ícone `color.on-surface` / `color.action-subtle` | Cósmico | `#FAF9FF` | `#232052` | 14,33:1 | 4,5:1 | Aprovado |
| Rótulo e ícone `color.on-surface` / `color.action-subtle` | Escuro | `#FFFFFF` | `#9333EA` | 5,38:1 | 4,5:1 | Aprovado |
| Rótulo e ícone `color.on-surface` / `color.action-subtle` | Claro | `#1B1B1F` | `#E9D5FF` | 12,61:1 | 4,5:1 | Aprovado |

O fundo da tag é decorativo: sobre o card, dá 1,20:1 no cósmico, 3,19:1 no escuro e 1,24:1 no claro. A informação está no rótulo e no ícone, e a tag não é interativa, então o limite dela não precisa de 3:1 (WCAG 1.4.11). Não use `color.focus` no ícone da tag: no escuro, `#C084FC` sobre `#9333EA` dá 2,04:1.

---

## Alvos de toque

Para garantir usabilidade por pessoas com deficiências motoras, tremores ou em situações de mobilidade reduzida:

- **Dimensão mínima do alvo (Material 3 e WCAG 2.5.5 / 2.5.8):** Todo elemento tocável deve possuir área interativa mínima de **48 × 48 dp** (Android/Material) ou **44 × 44 pt** (iOS). (Herdado)
- **Expansão de toque em elementos visuais menores:** Quando o elemento visual for menor que 48 dp (como ícones de ação de 24 dp, checkboxes de 20 dp ou chips compactos), a área interativa deve ser expandida internamente através de padding ou da propriedade `hitSlop` do componente. (Adaptado)
- **Espaçamento entre alvos adjacentes:** Mantenha um espaçamento mínimo de **8 dp** (`space.sm`) entre as bordas de áreas clicáveis vizinhas, evitando acionamentos acidentais. (Herdado)

### Especificação por tipo de componente

| Componente | Tamanho visual padrão | Área de toque mínima | Implementação / Estratégia |
| --- | --- | --- | --- |
| Botão de Ação (`button.bg`) | Altura 48 dp (Herdado - Material 3), largura variável | 48 × 48 dp (ou largura total) | `minHeight: 48`, alinhamento vertical centralizado com padding vertical via `space.sm` (8 px) ou `space.md` (16 px) e padding horizontal `space.md`. |
| Botão de Ícone (fechar, voltar, menu) | Ícone de 24 dp (`space-24`) | 48 × 48 dp (Herdado - Material 3) | Container delimitado de 48 × 48 dp centralizando o ícone de tamanho `space-24`. |
| Campo de texto (Input) | Altura 56 dp (Herdado - Material 3) | 56 dp de altura | Altura padrão de 56 dp do container de Input herdada do Material 3, superando a meta mínima de 48 dp. |
| Checkbox / Conclusão de Tarefa | Caixa de 24 × 24 dp (`space-24`) | 48 × 48 dp (Herdado - Material 3) | Caixa delimitada ou expansão via `hitSlop: { top: 12, bottom: 12, left: 12, right: 12 }` (compensação calculada: $(48 - 24) / 2 = 12\text{ dp}$). |
| Itens de Lista / Cards de Rotina | Variável (conteúdo dinâmico com padding `space.md`) | Altura mínima de 48 dp | Container de card clicável com `minHeight: 48` e área de toque contínua em toda a superfície. |
| Estrela do Grafo de constelação (1.3) | Ponto de 8–12 dp ou estrela de 24 dp | **Exceção:** 28 × 28 dp (sequência) e 40 × 40 dp (conquista) | Alvos de 48 dp se sobreporiam num grafo denso. A exceção vale só para as estrelas e é compensada pela visualização em Lista, com cards de 48 dp ou mais, e pelo zoom. Ver [grafo-constelacao.md](04-componentes/grafo-constelacao.md). |

### Registro de tokens e lacunas de componente (Seção 9 do README)

Conforme estabelecido na Seção 9 do guia do Design System (*"Se faltar um token, componente ou regra, pergunte ou registre a lacuna. Não invente valores"*), as dimensões derivadas das diretrizes de plataforma devem indicar se já foram formalizadas em `02-tokens.md`:

| Dimensão / Regra | Medida literal | Origem | Situação |
| --- | --- | --- | --- |
| **Alvo interativo mínimo** | `48 × 48 dp` | Herdado (Material 3 / WCAG 2.5.5) | Formalizado como `target.min-size`; botões apontam para ele por `button.min-height` e `button.min-width`. |
| **Altura padrão de Input** | `56 dp` | Herdado (Material 3 Text Field) | Lacuna: proposta de token `input.height`. |
| **Altura mínima de Botão** | `48 dp` | Herdado (Material 3 Button) | Formalizado como `button.min-height`. |
| **Compensação geométrica (hitSlop)** | `12 dp` | Calculado: $(48 - 24) / 2$ | Lacuna: cálculo utilitário sem token; proposta `hit-slop.compact`. |

A geometria do foco também foi formalizada em `02-tokens.md`: `focus.ring-width` e `focus.ring-offset` definem os 2 dp estabelecidos nesta diretriz, enquanto os tokens de componente `button.focus-width` e `button.focus-offset` apontam para esses valores.

---

## Foco

A indicação e a ordem de foco asseguram a navegabilidade completa por teclado físico, switches de acessibilidade, D-Pads ou leitores de tela acoplados.

### Aparência do foco visível (WCAG 2.4.7)

- **Token de foco:** Utilizar `color.focus` (`blue-600` no modo claro; `purple-400` no modo escuro). (Adaptado)
- **Geometria do anel de foco:**
  - Espessura de **2 dp** em linha sólida.
  - Afastamento (*outline offset*) de **2 dp** em relação à borda do componente, prevenindo sobreposição com o fundo ou a borda nativa do componente.
  - A curvatura do anel acompanha o raio do elemento correspondente (`radius.md` para botões e campos, `radius.lg` para cards).
- **Contraste do anel:** o mínimo de 3:1 do anel de foco vem da WCAG 1.4.11 (contraste não textual, AA). Na WCAG 2.2, o critério 2.4.11 é **Foco não obscurecido (mínimo)**: o elemento focado não pode ficar escondido atrás de navbar, rodapé fixo ou painel ([`ACE-8`](09-fundamentos-ihc.md#8-acessibilidade-mobile)). A geometria de 2 dp segue a ideia do 2.4.13 (Aparência do foco, AAA), adotado voluntariamente. (Correção, 1.3)
- **Sem ocultação de foco:** É proibido suprimir o indicador visual de foco ou o realce nativo sem fornecer uma alternativa com contraste superior a 3:1. (Herdado)

### Ordem e gestão do foco (WCAG 2.4.3 e 2.1.2)

- **Fluxo sequencial:** A navegação deve seguir uma sequência lógica e previsível: de cima para baixo e da esquerda para a direita (LTR), correspondendo à hierarquia visual da tela de estudos. (Herdado)
- **Confinamento de foco (*focus trap*):** Ao abrir diálogos, modais ou painéis inferiores (bottom sheets) para criação de tarefas ou edição de rotinas, o foco deve ser transferido imediatamente para o primeiro elemento interativo do diálogo e confinado dentro dele até o fechamento. (Adaptado)
- **Restauração de foco:** Ao fechar um modal ou confirmação, o foco deve retornar exatamente ao elemento que disparou a abertura, evitando desorientação do estudante. (Herdado)
- **Sem armadilhas de teclado (WCAG 2.1.2):** Nenhum controle pode reter o foco indefinidamente; teclas padrão (como `Tab`, `Shift+Tab` ou `Esc`) devem sempre permitir avançar, retroceder ou fechar o elemento ativo. (Herdado)

---

## Leitor de tela

O Orbity oferece suporte completo aos leitores de tela padrão das plataformas móveis suportadas (TalkBack no Android e VoiceOver no iOS), alinhando-se ao critério WCAG 4.1.2 (Nome, Papel, Valor).

### Papéis e atributos semânticos (`accessibilityRole`)

Todo elemento deve declarar seu papel semântico correto por meio de `accessibilityRole` no React Native:

- **Botões e ações:** `accessibilityRole="button"`.
- **Cabeçalhos e seções:** `accessibilityRole="header"` para títulos de tela e subtópicos (`font.title`), permitindo navegação rápida por seções.
- **Campos de formulário:** `accessibilityRole="none"` associado a `TextInput` nativo para entrada de dados.
- **Seleções e alternadores:** `accessibilityRole="checkbox"`, `accessibilityRole="radio"` ou `accessibilityRole="switch"`.
- **Links de navegação externa:** `accessibilityRole="link"`.

### Diretrizes de rótulo e conteúdo (`accessibilityLabel`)

- **Botões apenas com ícone:** Devem possuir obrigatoriamente um `accessibilityLabel` claro e descritivo que expresse a ação e seu contexto. Exemplo: um botão com ícone de engrenagem deve anunciar *"Configurações de estudo"*, nunca *"ícone engrenagem"* ou *"botão"*. (Herdado)
- **Campos de texto:** O rótulo visível deve ser associado ao campo. Em campos com máscaras ou formatos específicos (como horários de estudo), utilize `accessibilityLabel` incluindo a instrução de formato (ex.: *"Horário de início da rotina, formato horas e minutos"*). (Adaptado)
- **Elementos puramente decorativos (WCAG 1.1.1):** Ilustrações de fundo, constelações decorativas ou ícones que acompanhem texto idêntico devem ser ocultados do leitor de tela utilizando `accessible={false}` ou `importantForAccessibility="no-hide-descendants"`. (Herdado)

### Estados dinâmicos (`accessibilityState`)

Os componentes devem comunicar dinamicamente suas alterações de estado via `accessibilityState`:

- **Conclusão:** `{ checked: true | false }` em itens de verificação de tarefas e metas de rotina.
- **Desabilitação:** `{ disabled: true }` quando uma ação não estiver disponível (ex.: botão de salvar com campos pendentes). O leitor deve anunciar o estado desabilitado.
- **Seleção:** `{ selected: true | false }` em abas de navegação, filtros de disciplina ou dias da semana.
- **Carregamento:** `{ busy: true }` quando o componente estiver executando uma sincronização ou salvamento assíncrono.

### Dicas de interação e anúncios em tempo real

- **Dicas de ação (`accessibilityHint`):** Usadas somente quando a consequência do acionamento não for evidente pelo rótulo. Exemplo: `accessibilityHint="Conclui a tarefa e registra seu progresso na constelação"`. (Adaptado)
- **Regiões ativas (*Live Regions*):** Mensagens de feedback imediato, erros de preenchimento ou celebração de conclusão de tarefas devem utilizar `accessibilityLiveRegion="polite"` (para leitura assim que o usuário concluir a leitura atual) ou `"assertive"` em erros impeditivos, sem roubar abruptamente o foco visual. (Herdado)

---

## Texto ampliado e movimento

A interface do Orbity é flexível e se adapta às necessidades sensoriais e cognitivas individuais do usuário.

### Texto ampliado (WCAG 1.4.4 e Material 3)

- **Respeito à preferência do sistema:** O aplicativo respeita a escala de tamanho de fonte configurada pelo usuário nas opções de acessibilidade do sistema operacional (Dynamic Type / Escala de Fonte do Android), suportando ampliações de até **200%** sem perda de conteúdo ou funcionalidade. (Herdado)
- **Configuração no código:** Manter `allowFontScaling={true}` (padrão no React Native) habilitado em todos os textos da aplicação. (Herdado)
- **Containers flexíveis:**
  - Não utilizar alturas fixas (`height`) rígidas em elementos que contenham texto (`font.title`, `font.body`, `font.label`).
  - Utilizar `minHeight`, permitindo que o container cresça verticalmente para acomodar quebras de linha adicionais.
  - Prover rolagem vertical (`ScrollView`) em todas as telas com formulários ou listas para evitar que o conteúdo excedente seja cortado.
- **Linhas com vários elementos (1.4, #418):** a partir de `text.large-scale` (150% da fonte do sistema), avatar, ícone, resumo e seta não disputam a largura com o texto. O hook `useLargeText` (`src/view/theme/useLargeText.ts`) avisa o componente, que empilha (o resumo desce para baixo do título, a grade vira uma coluna) ou tira o que é só decorativo. Assim o texto quebra entre palavras, nunca no meio delas. Primeiro uso: o Perfil em Configurações. (Novo)
- **Controle de truncamento:** Textos com `numberOfLines` e reticências devem ser restritos a prévias resumidas que permitam expansão através de toque ou navegação para detalhe, nunca sendo aplicados a instruções críticas, botões ou mensagens de erro. (Adaptado)

### Redução de movimento (WCAG 2.3.3 e Material 3)

- **Detecção de preferência:** A aplicação deve consultar o estado de preferência do sistema (por meio de `AccessibilityInfo.isReduceMotionEnabled()` no React Native). (Herdado)
- **Comportamento com movimento reduzido ativo:**
  - Desativar animações complexas, como transições de constelações, efeitos de partículas, translações laterais longas e zooms.
  - Substituir transições de tela por transições instantâneas ou por um desvanecimento suave de opacidade (*crossfade*) com duração ultra curta (`motion.duration.short` de 100 ms ou 0 ms).
  - Manter feedback de interação instantâneo para preservar a percepção de resposta tátil da interface sem deslocamento espacial. (Adaptado)
  - Desligar a escala `motion.scale-pressed` e manter apenas `motion.opacity-pressed` no toque; o hook `useReduceMotion` (`src/view/theme/useReduceMotion.ts`) expõe a preferência aos componentes. (Novo, 1.2)
  - Parar a rotação (24 s) e o pulso (4 s) do planeta, exibindo-o estático. (Novo, 1.2)
- **Conteúdo em movimento automático (WCAG 2.2.2):** se o carrossel de conquistas girar sozinho, ofereça pausa visível; até a decisão aberta da 1.2, use rolagem pelo dedo. (Novo, 1.2)
- **Modais (1.2):** confine o foco no modal, feche por "✕", `Escape` e gesto de voltar, anuncie o título e devolva o foco ao elemento de origem. (Novo)
- **Prevenção de convulsões e reações vestibulares (WCAG 2.3.1):** É expressamente proibido qualquer componente com efeitos visuais que pisquem ou oscilem mais de 3 vezes por segundo (limiar de convulsões fotossensíveis). (Herdado)

### Orientação (WCAG 1.3.4)

- **Suporte a retrato e paisagem (`app.json`):** O Orbity mantém `"orientation": "default"` em `app.json`, sem travar a interface em retrato nem exigir rotação específica (WCAG 2.2 **1.3.4 Orientação — Nível AA**, regra `ACE-11`).
- **Área segura horizontal:** Telas, cabeçalhos (`ScreenHeader`, `ContextualHeader`), rodapés, barra de abas (`MainTabBar`) e avisos flutuantes (`Snackbar`) aplicam `insets.left` e `insets.right` para manter textos e alvos de toque fora de recortes de câmera e barras laterais do sistema em paisagem, preservando o fundo cósmico em tela cheia.
- **Modais e diálogos roláveis:** Todos os diálogos e modais (`ConfirmDialog`, `SuccessDialog`, `EditProfileNameModal`, `TaskPickerModal`, `OptionsMenu` e o modal de categorias) declaram `supportedOrientations={["portrait", "landscape"]}`, usam largura máxima proporcional aos tokens e envolvem o conteúdo em `ScrollView` para manter campos e ações acessíveis mesmo em altura reduzida ou com o teclado aberto.
- **Geometria adaptativa do planeta:** O Modo Foco limita o tamanho do planeta pela largura e pela altura úteis da tela (`focus-session-content.tsx`), evitando sobreposição entre o cabeçalho, o planeta e os controles em paisagem. A Tela Inicial da 1.4 não tem planeta nem painel; até a 1.3, ela usava `computeHomeHeroLayout` para o mesmo fim (#518).
