# Orbity Design System (ODS)

![Identidade visual do Orbity: planeta roxo com anel ao lado do nome Orbity](images/assets/orbity-design-system.png)

> **Versão:** 1.4.0 (em preparação; última publicada: 1.2.0) · **Integrantes:** Mailson Sousa, Cássio Sampaio, Mateus de Araujo, Vitor Lopes, Alisson Ramires · **Disciplinas:** IHC e PDM

## 1. Visão geral

O **Orbity** é um aplicativo de organização pessoal voltado aos estudantes, que reúne tarefas, rotinas, agenda e anotações em um único ambiente. Por meio de elementos de gamificação, como sequências, conquistas e poeira estelar, busca incentivar a constância nos estudos e valorizar o progresso individual.

O **Orbity Design System (ODS)** estabelece princípios, fundamentos, tokens e componentes para orientar a construção de interfaces consistentes, acessíveis e intuitivas, proporcionando uma experiência de organização acolhedora e motivadora.

- **Público-alvo:** estudantes que desejam organizar atividades e desenvolver hábitos de estudo sem perder o controle sobre a própria rotina.
- **Plataforma principal:** Android, com distribuição prevista pela Google Play Store. Uma versão para iOS ainda não foi decidida e não faz parte do foco atual; não há versão Web prevista.
- **Stack:** React Native 0.88, Expo 58, Expo Router e TypeScript.
- **Sistema base:** Material Design 3, adaptado à identidade, aos fluxos e às necessidades de acessibilidade do Orbity.

## 2. As 5 forças que definem o sistema base (MD3)

| Força | Justificativa |
| --- | --- |
| **Usuários** | O Material Design 3 tem como pilar melhorar a experiência do usuário com fluxos previsíveis e familiares, oferecendo uma base clara para apoiar a organização diária dos estudantes. |
| **Acessibilidade** | O sistema base já consolida práticas fortes de contraste, alvos mínimos de toque, foco e leitura de tela, que o Orbity aproveita diretamente e complementa com critérios da WCAG. |
| **Marca e componentes** | A simplicidade e a estrutura dos componentes do MD3 (botões, cards, listas e painéis) são muito próximas das necessidades do aplicativo, facilitando a adaptação à identidade visual do Orbity. |
| **Plataforma** | Fornece convenções consolidadas para Android, plataforma principal do Orbity, cuja distribuição está prevista pela Google Play Store. Uma versão para iOS ainda não foi decidida e não faz parte do foco atual; o projeto não prevê versão Web. |
| **Tecnologia** | Sua arquitetura baseada em tokens (primitivos, semânticos e de componente) e estados bem definidos mapeia de forma simples e direta para componentes em React Native, Expo e TypeScript. |

## 3. Inventário: telas × componentes

O inventário abaixo foi consolidado a partir dos fluxos descritos em [05-padroes.md](05-padroes.md) e do código. Neste documento, **planejada** significa que a tela ou o fluxo está especificado, mas ainda não existe como tela de produto em `src/app/`; **parcial** indica que há ao menos um componente implementado, ainda sem integração na respectiva tela. A Tela Inicial está descrita no [padrão F1/F2](05-padroes.md#2-navegação-e-modo-foco-f1-f2), reescrito na 1.4.

| Tela                          | Componentes necessários                                                                                            | Situação e evidência                                                                                                                            |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Splash e onboarding           | Logo e slogan, carrossel de quatro etapas, indicadores de etapa, botão Próximo e botão Pular                       | Parcial: onboarding de quatro passos implementado em `src/app/onboarding.tsx` (`src/view/onboarding.tsx`), com indicadores, Próximo, Voltar e Pular, exibido só na primeira abertura (`OnboardingGate`); splash com logo e slogan e o caminho para rever o onboarding ainda não implementados. |
| Tela inicial                  | Cabeçalho com data, saudação e Configurações; sequência com a semana; atalhos do saldo e do troféu; anel de progresso; card do Modo Foco; "Para hoje"; navbar de quatro abas | Implementada na 1.4 (`index-content.tsx`): `StreakWeekCard`, `CoinIcon`, `ProgressRing`, `PrimaryButton` com reflexo, `IconTile` pequeno com cor de categoria e `CheckCircle`. O planeta e o painel deslizante saíram. |
| Modo foco                     | Configuração (atividade, duração e rendimento), cronômetro, barra do ciclo com carga e controles | Implementada (`focus-session-content.tsx`): na 1.4, o preparo tem o planeta, a pílula do astro com o pop-up "Astro do foco" (`PlanetShopDialog`, #611), o botão da atividade (`TaskPickerModal`), os minutos grandes entre − e +, o rendimento com a moeda e o **Iniciar foco** fixo no rodapé (#557); a barra do ciclo usa `ChargeBar`. |
| Lista de tarefas              | Filtros Todos/Pendentes/Concluídas, botão Nova tarefa, cards com tag de categoria, controles de conclusão e menu de opções | Implementada (`TasksScreen`): filtros, `TaskCard` com `CategoryTag` (issues #25 e #213), `CheckCircle` e o [botão flutuante estendido](04-componentes/botao-flutuante.md) `ExtendedFab` (#408), com tarefas e categorias salvas no SQLite. Sem filtro por categoria nesta iteração. |
| Nova tarefa e confirmação     | Modal de formulário, `FormFields`, seletores, botão Criar, mensagens de validação e `Modal` de sucesso            | Implementada (`NewTaskScreen`, 1.4): `IconTile` `lg`/`xl`, `HeroTitleField`, `CategoryChooser` com as categorias salvas no DataSource (#213), `DayStrip` com Outra data (`TaskPickerModal`), atalhos de período, − e +, `DayTimeBar`, chips de duração, `TimeGridDialog`, `SuccessDialog` com ilustração e `PrimaryButton` com o reflexo de formulário; a tarefa é salva pelo domínio de Tarefas. |
| Seleção múltipla de tarefas   | `ContextualActionBar` (cabeçalho com número e Selecionar todas/Limpar; dock com Fixar e Excluir com selo, 1.4)    | Implementada: `ContextualHeader`, `ContextualActionBar` e `DeleteConfirmSheet` (folha de exclusão, 1.4) na tela de Tarefas; fixar, desafixar e excluir em lote passam pelo domínio de Tarefas. |
| Lista e criação de rotinas    | Cards de rotina, botão Nova rotina, formulário, seleção de dias e tarefas da rotina                    | Implementada (`RoutinesScreen` e `NewRoutineScreen`): busca (`SearchField`), filtros Todos/Pendentes/Concluídas, "Outros dias" e "Concluídas (N)" (#467), cards com `IconTile` e `CheckCircle` (desabilitado fora dos dias da rotina, com o motivo em texto), formulário da 1.4 com `IconTile` `lg`/`xl`, `HeroTitleField`, `CategoryChooser` alimentado pelas categorias do DataSource (#213, mantendo `general` como primeira opção), dias em círculos com atalhos, tarefas com sugestões, descrição recolhida e o `ConfirmDialog` de descarte sem ícone; as rotinas são salvas no SQLite pelo domínio de Rotinas. |
| Detalhe da rotina             | Cards de turno, itens reordenáveis, controles de conclusão e botões Concluir rotina e Desmarcar todos        | Implementada (`RoutineDetailsScreen`): resumo, progresso do dia, conclusão item a item ou total, Desmarcar todos, estado vazio "Nenhuma tarefa nesta rotina", exclusão com `ConfirmDialog` e `Snackbar` com Desfazer; os dados vêm do domínio de Rotinas. Edição pendente (UC-0007). |
| Lista e detalhe de conquistas | Campo de busca, `AchievementBadge`, indicadores de progresso, `Modal` de detalhes, botão Compartilhar, botão Fechar e `AchievementToast` | Parcial: lista com busca, progresso e secretas implementada (`achievements-content.tsx`, `AchievementBadge`, `AchievementListItem`), e o [toast de conquista](04-componentes/toast-conquista.md) global (`AchievementToast`) também (#216); o `Modal` de detalhe (`AchievementDetailDialog`, #333) também; na 1.4, saldo `CoinBalance` no cabeçalho, valor de cada conquista e **Coletar**/**Coletar tudo** com som e moedas voando ([moeda.md](04-componentes/moeda.md)); falta só o Compartilhar (#219). |
| Menu do "•••" (tarefa e rotina) | `OptionsMenu` ([menu-opcoes.md](04-componentes/menu-opcoes.md)): Editar, Fixar e Excluir para um item, com confirmação antes de excluir | Especificado na 1.3 a partir dos protótipos 2 · Lista de tarefas e 3 · Rotinas; não implementado em `src/` |
| Detalhe da tarefa             | Voltar e Editar no cabeçalho, resumo com quadro da categoria e selo de estado, card Quando com linha do tempo e duração, "Marcar como concluída" ou "Desmarcar conclusão" no rodapé | Implementada (`TaskDetailsScreen`, 1.4): `IconTile` `md`, selo Pendente/Concluída, `CategoryTag` com tom, `TextButton` (Editar e Definir data), `PrimaryButton` com o reflexo de formulário e `SecondaryButton` tonal; a tarefa vem do domínio de Tarefas. |
| Seleção múltipla de rotinas   | `ContextualActionBar` (cabeçalho com número e Selecionar todas/Limpar; dock com Excluir e selo, 1.4) e `DeleteConfirmSheet` | Implementada na tela de Rotinas: `ContextualHeader`, `ContextualActionBar`, `SelectionMark` e `DeleteConfirmSheet`; a exclusão em lote passa pelo domínio de Rotinas. |
| Cosmos e detalhe da estrela   | Saldo, botão e pop-up "Meus astros" (`ShopButton`, `PlanetShopDialog`), preview com cadeado até completar a constelação, toast guia (`CosmosGuideToast`), nave de ajuda e tutorial (`HelpShip`, `CosmosTutorialDialog`), mapa com estrelas acessíveis (`ConstellationMap`), detalhe da estrela, prévia do planeta e mapa do céu (`SkyMap`) ([grafo-constelacao.md](04-componentes/grafo-constelacao.md)) | Implementada (`CosmosScreen`, `cosmos-content.tsx`): `CoinBalance`, `ShopButton`, `PlanetShopDialog`, `CosmosGuideToast`, `ConstellationMap`, `FocusWorldPlanet`, `PrimaryButton` e `SkyMap`; compras e planeta equipado salvos no SQLite. |
| Perfil (em Configurações)     | Cabeçalho do estudante, Sua jornada, Seu cosmos, atalhos, campo de código e Ajuda e privacidade                                      | Implementada dentro de Configurações (`SettingsScreen`, sem aba própria; refino da #379): cabeçalho tocável com o planeta explorado e edição de nome (`EditProfileNameModal`), grade 2 × 2 de métricas, cartão Seu cosmos (`ProfileCosmosCard`), atalhos para Conquistas e Categorias com resumo e a seção Ajuda e privacidade ("Como funciona?" e a política como link). |
| Categorias (Configurações → Categorias) | Cabeçalho, botão Nova categoria, lista de categorias com `IconTile` e ações Editar/Excluir, modal de formulário e confirmação de exclusão | Implementada (`CategoriesScreen`, issue #213): `ScreenHeader`, `PrimaryButton`, lista de cards com `IconTile`, modal de criação/edição com `TextField` e grade de ícones (`radiogroup`), `ConfirmDialog` na exclusão (#151) e `SkeletonCards`. |

## 4. Mapa dos arquivos

| Arquivo                                      | Responsabilidade                                                                                                                           |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| [01-principios.md](01-principios.md)         | Define os valores que orientam decisões de produto e interface, incluindo valorização da trajetória, autonomia e hierarquia da informação. |
| [02-tokens.md](02-tokens.md)                 | Registra tokens primitivos, semânticos e de componente, além do comportamento dos temas claro e escuro.                                    |
| [03-fundamentos.md](03-fundamentos.md)       | Estabelece regras de uso para cor, tipografia, espaçamento, ícones, elevação e movimento.                                                  |
| [04-componentes/](04-componentes/)           | Reúne a especificação de cada componente, com origem, anatomia, variantes, estados, acessibilidade e vínculo com o código.                 |
| [05-padroes.md](05-padroes.md)               | Documenta fluxos de interação, composição de telas, estados e lacunas funcionais conhecidas.                                               |
| [06-acessibilidade.md](06-acessibilidade.md) | Centraliza requisitos e verificações de contraste, alvos de toque, foco, leitores de tela, texto ampliado e redução de movimento.          |
| [07-teste-com-ia.md](07-teste-com-ia.md)     | Reserva o registro das rodadas de validação do ODS com assistentes de IA e das correções decorrentes.                                      |
| [08-home-cosmica.md](08-home-cosmica.md)     | Registro histórico do protótipo da Tela Inicial cósmica, com valores alinhados aos tokens da 1.2.                                         |
| [09-fundamentos-ihc.md](09-fundamentos-ihc.md) | Registra os fundamentos de IHC (Norman, Shneiderman, Nielsen, estilos de interação, usabilidade e acessibilidade mobile) com IDs verificáveis, ligados ao ODS e aos critérios da WCAG 2.2 AA. Base das skills `ods-ux-check` e `ods-a11y-check`. |
| [CHANGELOG.md](CHANGELOG.md)                 | Mantém o histórico de versões, responsáveis e mudanças do ODS.                                                                             |

## 5. Etiquetas de origem

Cada token, componente, princípio ou regra deve receber uma das etiquetas abaixo. A etiqueta descreve a relação com o sistema base; ela não indica o estágio de implementação.

- **Herdado:** adotado do Material Design 3 ou de uma diretriz de acessibilidade sem alteração relevante. Deve citar a diretriz ou o token de origem. Exemplos documentados: grade de espaçamento de 8 pontos, `target.min-size` e `focus.ring-width`.
- **Adaptado:** parte de uma referência existente, mas foi ajustado ao contexto do Orbity. Deve registrar a origem e o motivo da adaptação. Exemplos documentados: `color.action`, `font.title` e o botão primário baseado no Material 3 Filled button.
- **Novo:** criado para uma necessidade específica do Orbity sem equivalente direto adotado do sistema base. Deve justificar essa necessidade. Exemplos documentados: os princípios “Valorizar a trajetória, não apenas os resultados” e “O controle pertence ao estudante”, além do token primitivo `success-500`.

Não atribua uma origem por semelhança visual. Quando a evidência não estiver documentada, registre a lacuna antes de classificar o item.

## 6. Glossário

| Termo               | Significado no ODS                                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| ODS                 | Sigla de Orbity Design System, o conjunto versionado de princípios, tokens, fundamentos, componentes e padrões do Orbity.         |
| Token               | Decisão de design nomeada e reutilizável que associa uma função a um valor ou a outro token, como `color.action` → `blue-600`.    |
| Token primitivo     | Valor bruto da escala visual, sem contexto de uso específico, como `blue-600` ou `space-16`.                                      |
| Token semântico     | Token que expressa uma finalidade de interface e pode mudar conforme o tema, como `color.surface`.                                |
| Token de componente | Token que relaciona uma parte ou estado de um componente a um token semântico ou primitivo, como `button.bg`.                     |
| Componente          | Unidade reutilizável de interface com anatomia, variantes, estados, comportamento e requisitos de acessibilidade documentados.    |
| Padrão              | Combinação recorrente de componentes e regras para resolver um fluxo ou interação do produto.                                     |
| Sequência           | Período de constância do estudante; deve incentivar continuidade sem apagar ou desvalorizar o progresso acumulado após uma pausa. |
| Conquista           | Marco associado ao progresso do estudante, com critério de desbloqueio e estado identificável.                                    |
| Estrela             | Unidade visual de progresso desbloqueada no módulo Cosmos.                                                                        |
| Poeira estelar      | Moeda do app: ganha na sequência, nas conquistas e no foco, e gasta para acender estrelas no Cosmos.                              |
| Tarefa da rotina    | Cada item de uma rotina; chamada de "tarefa" no formulário, na lista, no detalhe e no leitor de tela, nunca de "passo" (#500).      |
| Constelação         | Representação acumulativa da jornada do estudante, formada por estrelas e preservada sem regressões punitivas.                    |
| Tema                | Conjunto de valores associados aos mesmos tokens semânticos nos modos claro e escuro.                                             |

## 7. Quem mantém

O Orbity Design System (ODS) adota um modelo de governança **híbrida**, combinando decisões centralizadas de produto com autonomia dos integrantes nas decisões de implementação.

As decisões de produto, que definem a direção, os objetivos e a experiência do Orbity, são tomadas de forma centralizada pela equipe responsável.

As decisões de implementação ficam a cargo dos integrantes responsáveis por cada atividade, que possuem autonomia para definir as soluções técnicas. Todas as decisões tomadas durante a implementação devem ser comunicadas a Mailson Sousa, responsável por acompanhar e manter o alinhamento técnico do projeto.

**Responsáveis pela manutenção:**

- Mailson Sousa (`@MailsonSousa88`)
- Cássio Sampaio (`@Cassiosampaio2016`)
- Mateus de Araujo (`@MateusARJ`)
- Vitor Lopes (`@vitorlopes-coder`)
- Alisson Ramires (`@AlissonSena7`)

## 8. Uso de IA na redação

> [!NOTE]
> **IA como ferramenta, não como muleta.**

### Atuação da IA

A IA foi utilizada de forma sistemática como ferramenta de apoio à redação dos documentos e ao processo de criação do Orbity Design System. Sua atuação consistiu em estruturar, organizar e expressar tecnicamente os conteúdos produzidos ao longo das atividades, sempre com base nas decisões e nos requisitos fornecidos pelos integrantes.

### Responsabilidade da equipe

As decisões de produto, design e implementação permaneceram sob responsabilidade dos integrantes. A equipe definiu as soluções com base em discussões internas, ideias desenvolvidas pelos integrantes, requisitos do projeto e prototipação iterativa. O Material Design 3 foi utilizado como principal fonte de inspiração e referência para fundamentar as ideias que orientaram a criação do ODS.

### Validação humana

A validação humana foi realizada por meio da revisão das tarefas e de seus respectivos resultados. Em cada revisão, os integrantes verificaram se a entrega atendia ao objetivo esperado e definido para a atividade. A IA não substituiu esse processo de avaliação nem a decisão da equipe sobre a aceitação do conteúdo produzido.

## 9. Instruções para assistentes de IA

A composição, os estados, as interações e as decisões visuais da Tela Inicial estão incorporados à [Seção 2 — Navegação e Modo Foco (F1, F2)](05-padroes.md#2-navegação-e-modo-foco-f1-f2). Consulte esse padrão junto às especificações dos componentes envolvidos.

Para escolher as cores, aplique o mesmo tema selecionado pelo estudante em todas as telas e componentes, por meio dos papéis de [02-tokens.md](02-tokens.md). `themes.cosmic` é a identidade escura global; `themes.dark` preserva o tema legado e `themes.light` preserva o claro. A escolha é explícita até haver integração da preferência de tema no aplicativo.

> [!WARNING]
> Ao gerar, revisar ou alterar uma interface do Orbity:

1. Leia, antes de agir, [01-principios.md](01-principios.md), [02-tokens.md](02-tokens.md), [03-fundamentos.md](03-fundamentos.md), os arquivos aplicáveis em [04-componentes/](04-componentes/), [05-padroes.md](05-padroes.md), [06-acessibilidade.md](06-acessibilidade.md) e [09-fundamentos-ihc.md](09-fundamentos-ihc.md).
2. Verifique no inventário e no código se a tela ou o componente está implementado, parcial ou apenas planejado. Não apresente documentação planejada como funcionalidade concluída.
3. Use exclusivamente os tokens documentados. Não escreva valores literais de cor, espaçamento, tipografia ou raio no código e não crie aliases implícitos.
4. Preserve a anatomia, as variantes e todos os estados documentados do componente, incluindo padrão, hover quando aplicável, pressionado, foco e desabilitado.
5. Respeite os padrões de interação e os requisitos de acessibilidade, incluindo contraste, alvo de toque, foco, semântica, texto ampliado, redução de movimento e indicadores perceptíveis além da cor.
6. Não invente tokens, valores, componentes, estados, telas ou decisões. Se faltar uma definição, solicite esclarecimento ou registre a lacuna no documento adequado antes de implementar.
7. Mantenha a experiência acolhedora, preserve o controle do estudante e não introduza mensagens ou mecânicas punitivas.
8. Ao entregar uma interface, liste os tokens, componentes e padrões utilizados e informe quais validações foram realmente executadas.
9. Crie destaque com superfície, borda e cor sólida. Não adicione brilho colorido em volta de componentes. Os únicos brilhos permitidos são `shadow.glow-planet`, na ilustração do planeta, o halo das estrelas e arestas acesas no mapa do Cosmos ([grafo-constelacao.md](04-componentes/grafo-constelacao.md)) e o brilho de canto do fundo de órbitas (`orbit.glow`, atrás do conteúdo); fora deles, a proibição continua (1.2; fundo na 1.4). A 1.4 acrescenta três efeitos de luz, cada um só no seu lugar: o reflexo laminado no botão principal da tela e nos botões de coletar poeira estelar, a carga da barra do ciclo na sessão do Modo Foco e a luz líquida no anel de progresso da Tela Inicial ([02-tokens.md](02-tokens.md#efeitos-de-luz-14)). Não os use em outros componentes.
10. Antes de entregar, verifique a tela com as skills `ods-ux-check` (fundamentos de IHC) e `ods-a11y-check` (WCAG 2.2 AA) e cite nos achados os IDs de [09-fundamentos-ihc.md](09-fundamentos-ihc.md) (ex.: `NIE-9`, `ACE-6`). As skills leem o código; o teste rápido manual da Seção 8.1 do 09 continua necessário (1.3).
