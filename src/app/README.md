# src/app

## Overview

Camada de roteamento do Orbity baseada em Expo Router (o `package.json` declara `"main": "expo-router/entry"`). Cada arquivo `kebab-case.tsx` deste diretório é um módulo de rota que apenas importa um componente de tela de `src/view/` e o re-exporta como `default`. O arquivo `_layout.tsx` define o layout raiz como uma navegação por abas (`Tabs` de `expo-router`) com barra de abas customizada.

## Interface

| Arquivo | Export `default` | Origem | Rota / aba |
| :--- | :--- | :--- | :--- |
| `_layout.tsx` | `RootLayout` | local | Layout raiz (`Tabs`) |
| `index.tsx` | `HomeScreen` | `../view/index` | `index` — título "Início" |
| `tasks.tsx` | `TasksScreen` | `../view/tasks` | `tasks` — título "Tarefas" |
| `routines.tsx` | `RoutinesScreen` | `../view/routines` | `routines` — título "Rotinas" |
| `cosmos.tsx` | `CosmosScreen` | `../view/cosmos` | `cosmos` — título "Cosmos" |

- `RootLayout` (`_layout.tsx`): renderiza `StatusBar` (`expo-status-bar`, `style="light"`) e `Tabs` com `backBehavior="firstRoute"`, `screenOptions={{ headerShown: false }}` e `tabBar={(props) => <MainTabBar {...props} />}`.
- Dependência de UI: `MainTabBar` (export nomeado de `src/view/components/MainTabBar.tsx`, importado via alias `@/view/components/MainTabBar`).

## Invariants

- Os módulos de rota não contêm lógica própria: apenas `import <Tela> from "../view/<Tela>"` seguido de `export default <Tela>`.
- Cada valor `name` de `Tabs.Screen` em `_layout.tsx` (`index`, `tasks`, `routines`, `cosmos`) corresponde exatamente ao nome de um arquivo de rota deste diretório; adicionar, renomear ou remover uma rota exige atualizar `_layout.tsx` em conjunto.
- A ordem dos `Tabs.Screen` em `_layout.tsx` define a ordem das abas: Início, Tarefas, Rotinas, Cosmos. O perfil fica em `settings` (fora da barra).
- `index` é a rota inicial, por ser a primeira `Tabs.Screen` (o Expo Router 58 não aceita `initialRouteName` no `Tabs`), e o destino do botão voltar (`backBehavior="firstRoute"`).
- As telas fora da barra (`settings`, `achievements`, `categories`, `new-task`, `new-routine`, `routine-details`, `task-details`, `focus-session` e `onboarding`) não usam `href: null`: no Expo Router 58, uma aba oculta não pode ficar em foco e o roteador volta para a aba inicial. Quem as esconde da barra é a `MainTabBar`.
- O cabeçalho nativo fica desativado em todas as abas (`headerShown: false`); a navegação é feita pela `MainTabBar`.

## Side Effects

- `_layout.tsx` configura a barra de status do sistema com `StatusBar style="light"`.
- Nenhum outro efeito colateral (sem I/O, rede ou estado persistente) nos módulos deste diretório.

## Verification

- Run: `npm test`
