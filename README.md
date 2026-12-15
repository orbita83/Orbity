<div align="center">

<img src="design-system/images/brand/orbity-logo.png" alt="Orbity: planeta roxo com anel ao lado do nome Orbity" width="640">

### Organize seus estudos. Construa sua constância. Acompanhe sua órbita.

Aplicativo Android de organização pessoal e hábitos de estudo para estudantes,<br>
com tarefas, rotinas, Modo Foco e uma gamificação cósmica que valoriza o progresso, nunca pune.

<br>

[![React Native](https://img.shields.io/badge/React_Native-0.88-7C3AED?style=for-the-badge&logo=react&logoColor=white)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo_SDK-58-4F46E5?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-2563EB?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Android](https://img.shields.io/badge/Android-alvo_principal-9333EA?style=for-the-badge&logo=android&logoColor=white)](#-build-e-distribuição-android)

[![CI](https://img.shields.io/github/actions/workflow/status/orbita83/Orbity/ci.yml?branch=development&style=flat-square&label=CI&logo=githubactions&logoColor=white)](https://github.com/orbita83/Orbity/actions/workflows/ci.yml)
[![Versão](https://img.shields.io/badge/versão-0.3.0-A855F7?style=flat-square)](./CONTRIBUTING.md#4-processo-de-publicação-e-governança-de-releases)
[![Licença MIT](https://img.shields.io/badge/licença-MIT-6366F1?style=flat-square)](./LICENSE)
[![Storybook](https://img.shields.io/badge/Storybook-10-FF4785?style=flat-square&logo=storybook&logoColor=white)](./docs/storybook.md)
[![Jest](https://img.shields.io/badge/testes-Jest-C21325?style=flat-square&logo=jest&logoColor=white)](./docs/06-quality/guia-testes.md)

[**Sobre**](#-sobre-o-orbity) ·
[**Funcionalidades**](#-funcionalidades) ·
[**Começando**](#-começando) ·
[**Arquitetura**](#%EF%B8%8F-arquitetura) ·
[**Design System**](#-orbity-design-system-ods) ·
[**Contribuindo**](#-contribuindo) ·
[**Documentação**](#-mapa-da-documentação)

</div>

---

## 🪐 Sobre o Orbity

O **Orbity** reúne, em um só lugar, tudo o que o estudante precisa para organizar o dia a dia acadêmico: **tarefas**, **rotinas** e **sessões de foco**. Cada dia de constância alimenta uma **sequência** com a sua semana à vista e rende **poeira estelar**. Com ela, você acende estrelas, completa constelações e libera astros (planetas, um buraco negro, uma estrela de nêutrons, uma hipernova e um mini sistema solar) no seu Cosmos pessoal.

A proposta nasce de uma convicção simples: **organização deve acolher, não cobrar**. Por isso o Orbity:

| | Princípio | Na prática |
| :---: | :--- | :--- |
| 🎯 | **Foco e clareza cognitiva** | Uma tela inicial com o essencial: sua sequência, o progresso do dia e o atalho para o Modo Foco. |
| 🌌 | **Acolhimento visual** | Identidade cósmica em roxo e azul, com fundo espacial escuro aplicado a todas as telas. |
| 🧭 | **Autonomia do estudante** | Você define categorias, dias da rotina e o próprio ritmo. O app sugere, nunca impõe. |
| ♿ | **Acessibilidade nativa** | Contraste mínimo de 4,5:1, alvos de toque de 48 × 48 dp, leitores de tela, fonte ampliada, retrato e paisagem e respeito à redução de movimento. |
| 💜 | **Zero mecânicas punitivas** | Nada de mensagens de culpa ou perda de progresso como castigo. A trajetória é sempre valorizada. |

> [!NOTE]
> O Orbity é desenvolvido por estudantes nas disciplinas de **Interação Humano-Computador (IHC)** e **Programação para Dispositivos Móveis (PDM)**. A plataforma principal é o **Android**, com distribuição prevista pela **Google Play Store**.

---

## ✨ Funcionalidades

<table>
<tr>
<td width="50%" valign="top">

#### 🏠 Tela Início
Sequência com a semana, atalhos de **Poeira estelar** e **Conquistas**, anel de progresso, card do **Modo Foco** e a lista **Para hoje**, para concluir tarefas e rotinas sem sair da tela.

#### ✅ Tarefas
Busca, filtros *Todos / Pendentes / Concluídas*, criação com data, hora, categoria e **lembrete no horário**, **seleção múltipla** para fixar ou excluir em lote e confirmação antes de ações destrutivas.

#### 🔁 Rotinas
Rotinas com ícone, dias da semana e tarefas próprias, com busca. Detalhe com progresso do dia, conclusão item a item, **remoção de uma tarefa** pelo ✕ dela e **Desfazer** após excluir ou remover.

</td>
<td width="50%" valign="top">

#### ⏱️ Modo Foco
Ciclos de 5, 10, 15, 20, 25, 30 ou 45 minutos ligados a uma tarefa ou rotina, com pausas curta e longa e a **poeira estelar** do bloco à vista antes de começar. O fim da pausa com o app fechado chega por notificação. Fica bloqueado com uma orientação enquanto não houver o que vincular.

#### 🔥 Sequência (streak)
Calculada a partir do registro diário em SQLite: concluir tarefas ou rotinas mantém a sequência.

#### 🌠 Cosmos e Conquistas
Conquistas rendem **poeira estelar** para coletar. No **Cosmos**, ela acende as estrelas das constelações e libera astros para equipar.

#### 👤 Perfil
Fica em Configurações (engrenagem do Início): cabeçalho do estudante com nome editável, cards de métricas e atalhos para Conquistas e Categorias.

#### 🏷️ Categorias
Seis categorias iniciais e as que você criar, com nome e ícone próprios, para organizar tarefas e rotinas.

#### 🚀 Onboarding
Apresentação de 4 passos no primeiro uso, com **demonstrações animadas e interativas** e **Pular** em qualquer momento. Para rever, abra **Configurações → Como funciona?**.

#### 🧩 Widgets (Android)
Cinco widgets para a tela inicial do aparelho: **Completo** (4×4), **Tarefas**, **Foco**, **Cosmos** e **Conquistas**. Pelo widget você conclui ou reabre a próxima tarefa e pausa ou retoma o foco, sem abrir o app ([ADR-0007](./docs/05-architecture/decisions/ADR-0007.md)).

</td>
</tr>
</table>

| Módulo | Domínio e casos de uso | Persistência (SQLite) | Tela |
| :--- | :---: | :---: | :---: |
| Início (sequência, progresso, atalhos e "Para hoje") | ✅ | ✅ | ✅ |
| Sessão do Modo Foco (cronômetro) | ✅ | ✅ | ✅ |
| Tarefas | ✅ | ✅ | ✅ |
| Rotinas | ✅ | ✅ | ✅ |
| Sequência | ✅ | ✅ | ✅ |
| Perfil | ✅ | ✅ | ✅ |
| Cosmos | ✅ | ✅ | ✅ |
| Conquistas | ✅ | ✅ | ✅ |
| Categorias | ✅ | ✅ | ✅ |
| Configurações (perfil, atalhos e privacidade) | ✅ | ✅ | ✅ |
| Onboarding (apresentação inicial) | ✅ | ✅ | ✅ |
| Lembretes de tarefa (notificação e alarme exato) | ✅ | ✅ | ✅ |
| Widgets da tela inicial (Android) | ✅ | ✅ | ✅ |

<sub>✅ implementado</sub>

---

## 🧰 Stack tecnológica

<div align="center">

<img src="https://skillicons.dev/icons?i=react,ts,sqlite,jest,vite,githubactions&theme=dark" alt="React, TypeScript, SQLite, Jest, Vite e GitHub Actions">

</div>

| Camada | Tecnologia | Versão |
| :--- | :--- | :--- |
| **UI mobile** | React Native · React | `0.88.2` · `19.3.0` |
| **Plataforma e rotas** | Expo SDK · Expo Router | `~58.1.2` · `~58.0.35` |
| **Linguagem** | TypeScript (`"strict": true`) | `~6.0.3` |
| **Animações e gestos** | Reanimated · Gesture Handler · SVG | `4.7.1` · `~3.3.0` · `15.16.0` |
| **Gráficos e planetas 3D** | Skia · three.js · WebView | `2.14.0` · `0.187.0` · `14.0.1` |
| **Widgets (Android)** | `react-native-android-widget` (config plugin em `app.json`) | `0.26.0` |
| **Lembretes e som** | `expo-notifications` · `expo-audio` · módulo nativo `exact-alarm` (alarme exato no Android) | `~58.1.11` · `~58.0.12` · `modules/exact-alarm` |
| **Persistência local** | `expo-sqlite` (Android) · `node:sqlite` (testes, embutido no Node.js) | `58.0.18` · Node.js 24 |
| **Catálogo de componentes** | Storybook (`react-native-web-vite`) · Vite | `10.6.2` · `6.4.6` |
| **Testes** | Jest · `jest-expo` · Testing Library | `~30.5.2` · `~58.0.16` · `^14.1.0` |
| **Qualidade** | ESLint · Husky · lint-staged · Commitlint | `^9` · `^9.1.7` · `^16.4.0` · `^21.2.3` |
| **Build e distribuição** | EAS CLI (executado por `npx eas-cli@27.11.0`, sem instalar no projeto) | `27.11.0` |

---

## 🚀 Começando

### Pré-requisitos

| Ferramenta | Versão | Observação |
| :--- | :--- | :--- |
| **Node.js** | 24 LTS | Fixado no [`.nvmrc`](./.nvmrc), lido também pelo [CI](./.github/workflows/ci.yml). Os testes usam o `node:sqlite`, embutido no Node.js. |
| **npm** | 11 (`11.19.1`) | Fixado no campo `packageManager` do `package.json` e distribuído com o Node.js 24.22.3. O `package-lock.json` só pode ser gerado com o npm 11 ([`CONTRIBUTING.md` — Seção 2.2](./CONTRIBUTING.md#22-preparação-da-branch)). |
| **Git** | 2.38+ | Com suporte a `git switch`. |
| **Android** *(opcional)* | — | Aparelho com **Expo Go** (SDK 58) ou *development build*, **ou** emulador do Android Studio com `adb`. |

> [!TIP]
> Nenhuma variável de ambiente, chave ou conta externa é necessária para clonar, rodar o app em desenvolvimento, abrir o Storybook ou executar os testes.

### Instalação

```bash
# 1. Clone o repositório
git clone https://github.com/orbita83/Orbity.git
cd Orbity

# 2. Parta da development atualizada
git switch development
git pull --ff-only origin development

# 3. Use a versão do Node.js do projeto (lida do .nvmrc)
nvm use

# 4. Instale as dependências (também ativa os hooks do Husky)
npm ci
```

### Executando

```bash
npm start          # Servidor de desenvolvimento do Expo (Metro)
npm run android    # Compila o app nativo e instala no emulador ou no aparelho via adb (exige o SDK Android)
npm run storybook:dev  # Catálogo de componentes em http://localhost:6006
```

<details>
<summary><b>📜 Todos os scripts do <code>package.json</code></b></summary>

<br>

| Script | Comando | Finalidade |
| :--- | :--- | :--- |
| `npm start` | `expo start` | Servidor de desenvolvimento (Metro Bundler). |
| `npm run android` | `expo run:android` | Compila o app nativo e instala no emulador Android ou no aparelho via `adb`. Exige o SDK Android (Android Studio). Com um cliente já instalado no aparelho, use `npm start` e abra por ele. |
| `npm run ios` | `expo run:ios` | Compila e abre no simulador iOS (macOS + Xcode). Fora do foco atual. |
| `npm run lint` | `expo lint` | Verificação estática com ESLint. |
| `npm run lint:architecture` | `node scripts/lint-architecture.mjs` | Verifica os limites entre as camadas da arquitetura. |
| `npm run typecheck` | `expo customize tsconfig.json && tsc --noEmit` | Regenera rotas tipadas do Expo Router e verifica tipos TypeScript. |
| `npm test` | `jest --watchAll=false` | Suíte completa, não interativa. |
| `npm run test:watch` | `jest --watch` | Jest em modo interativo. |
| `npm run storybook:dev` | `storybook dev -p 6006` | Storybook na porta 6006. |
| `npm run build-storybook` | `storybook build` | Build estático em `storybook-static/`. |
| `npm run test:storybook` | `node scripts/smoke-storybook.mjs` | Teste de fumaça das stories (roda no CI, depois do build do Storybook). |
| `npm run build:planet-scene` | `node scripts/build-planet-bundle.mjs` | Regenera `src/view/planets/planetSceneHtml.ts` (cena 3D dos planetas) depois de alterar `src/view/planets/`. |
| `npm run build:planet-posters` | `node scripts/render-planet-posters.mjs` | Regenera os pôsteres PNG dos planetas em `assets/cosmos/` (precisa de Chrome; `CHROME_BIN` sobrepõe). |

</details>

---

## 🏛️ Arquitetura

O Orbity segue o **MVVM Sofisticado com Clean Architecture**, com **Inversão de Dependências (DIP)** e um único **Composition Root**. Os detalhes estão em [`ARCHITECTURE.md`](./ARCHITECTURE.md) e as convenções em [`RULES.md`](./RULES.md).

```mermaid
flowchart LR
    A["📱 app<br/><sub>rotas Expo Router</sub>"] --> V["🎨 view<br/><sub>telas e componentes</sub>"]
    V --> VM["🧠 viewmodel<br/><sub>estado e navegação</sub>"]
    VM --> UC["⚙️ usecase<br/><sub>regras de negócio</sub>"]
    UC --> M["🪐 model<br/><sub>domínio puro</sub>"]
    I["🗄️ infra<br/><sub>SQLite e serviços</sub>"] --> M
    DI["🔌 di<br/><sub>container.ts</sub>"] -. liga .-> UC
    DI -. liga .-> I

    classDef core fill:#7C3AED,stroke:#4C1D95,color:#fff
    classDef edge fill:#1E1B4B,stroke:#6366F1,color:#E0E7FF
    class M,UC core
    class A,V,VM,I,DI edge
```

```text
src/
├── app/         # Rotas do Expo Router (kebab-case.tsx) que reexportam as telas da view
├── view/        # Telas, componentes reutilizáveis (components/, PascalCase) e tema (theme/)
├── viewmodel/   # Hooks use*ViewModel.ts: estado, ações e navegação
├── usecase/     # Contratos (i*UseCases.ts) e implementações das regras de negócio
├── model/       # Domínio puro: entities/, errors.ts, datasources/ e services/
├── infra/       # Implementações concretas (SQLite, datasources) com tradução para DomainError
└── di/          # Composition Root: único ponto que conecta infra e usecase
```

<details>
<summary><b>🔎 Regras que sustentam a arquitetura</b></summary>

<br>

- **Navegação na ViewModel:** a View não chama hooks de navegação; quem usa o `router` do `expo-router` é a ViewModel.
- **Erros tipados:** a Infra converte falhas técnicas em subclasses de `DomainError`; só a ViewModel usa `try/catch` e decide com `instanceof`. A View apenas lê `error` e `loading`.
- **Persistência isolada:** só `src/infra/database/expoSqlExecutor.ts` importa o `expo-sqlite` ([ADR-0001](./docs/05-architecture/decisions/ADR-0001.md)). Os testes usam um executor sobre o `node:sqlite`, embutido no Node.js.
- **Testabilidade em três níveis:** as ViewModels recebem um `I*UseCases` opcional, o que permite substituir dependências no Use Case, no container ou na ViewModel.
- **Widgets isolados:** só `src/view/widgets/` importa `react-native-android-widget`; a ViewModel do widget usa o `container` e os mesmos casos de uso do app ([ADR-0007](./docs/05-architecture/decisions/ADR-0007.md)).
- **Alias:** `@/*` aponta para `src/*` e `@/assets/*` para `assets/*`.

</details>

---

## 🎨 Orbity Design System (ODS)

O **ODS** adapta o **Material Design 3** à identidade cósmica do Orbity e define princípios, tokens, fundamentos, componentes, padrões e critérios de acessibilidade. Os componentes consomem apenas os tokens de [`src/view/theme/tokens.ts`](./src/view/theme/tokens.ts), espelho de [`02-tokens.md`](./design-system/02-tokens.md). Valores literais de cor, espaçamento, tipografia ou raio não são permitidos.

<div align="center">

| <img src="design-system/images/colors/purple-500.svg" width="48" alt=""> | <img src="design-system/images/colors/purple-400.svg" width="48" alt=""> | <img src="design-system/images/colors/purple-200.svg" width="48" alt=""> | <img src="design-system/images/colors/blue-600.svg" width="48" alt=""> | <img src="design-system/images/colors/neutral-900.svg" width="48" alt=""> | <img src="design-system/images/colors/success-500.svg" width="48" alt=""> |
| :---: | :---: | :---: | :---: | :---: | :---: |
| `purple-500` | `purple-400` | `purple-200` | `blue-600` | `neutral-900` | `success-500` |

</div>

> [!NOTE]
> **Tema:** o app usa a identidade 🌌 **cósmica** (`themes.cosmic`) em todas as telas.

| Documento | Conteúdo |
| :--- | :--- |
| [`01-principios.md`](./design-system/01-principios.md) | Valores de produto e interface. |
| [`02-tokens.md`](./design-system/02-tokens.md) | Tokens primitivos, semânticos e de componente. |
| [`03-fundamentos.md`](./design-system/03-fundamentos.md) | Cor, tipografia, espaçamento, ícones, elevação e movimento. |
| [`04-componentes/`](./design-system/04-componentes/) | Especificação de cada componente. |
| [`05-padroes.md`](./design-system/05-padroes.md) | Fluxos de interação e composição de telas. |
| [`06-acessibilidade.md`](./design-system/06-acessibilidade.md) | Contraste, alvos de toque, foco, leitores de tela e redução de movimento. |
| [`09-fundamentos-ihc.md`](./design-system/09-fundamentos-ihc.md) | Fundamentos de IHC (Norman, Shneiderman, Nielsen, usabilidade e acessibilidade mobile) e critérios da WCAG 2.2, verificados pelas skills `ods-ux-check` e `ods-a11y-check`. |

> [!IMPORTANT]
> Ao alterar `src/view/theme/tokens.ts`, rode `node tests/ods-theme.test.cjs`. Ele valida os valores dos temas e as razões de contraste, e **não** é coletado pelo Jest.

---

## 🧪 Qualidade e testes

O CI ([`ci.yml`](./.github/workflows/ci.yml)) roda em todo Pull Request para `development`. Execute o mesmo checklist localmente antes de commitar:

```bash
npm run lint                     # 1. ESLint
npm run lint:architecture        # 2. Limites entre as camadas da arquitetura
npm run typecheck                # 3. Rotas tipadas do Expo Router + tipos TypeScript (modo estrito)
npm run build-storybook          # 4. Build do Storybook (uma story quebrada falha o CI)
npm run test:storybook           # 5. Teste de fumaça das stories (depois do build)
npm test                         # 6. Jest + Testing Library
node tests/ods-theme.test.cjs    # 7. Contratos de tema e contraste do ODS
node scripts/verify-local-hooks.mjs  # Ao alterar .husky/, scripts/ ou commitlint.config.cjs
```

| Hook do Husky | O que executa |
| :--- | :--- |
| `pre-commit` | ESLint nos arquivos preparados e, se o commit incluir arquivos de `src/`, o linter de arquitetura (lint-staged, em `lint-staged.config.mjs`). |
| `commit-msg` | Commitlint no formato do projeto. |
| `pre-push` | `scripts/validate-branch.mjs` (nome da branch). |

> [!TIP]
> Em máquinas lentas, testes de tela podem estourar o tempo limite na suíte completa. Rode o arquivo isolado (`npx jest caminho/do/arquivo.test.tsx`) ou use `npx jest --maxWorkers=2` antes de concluir que há defeito.

Além dos testes por camada, `tests/integration/` traz testes de persistência e das telas montadas com o container real do app.

O guia completo, com organização por camada, *test doubles* e *fixtures*, está em [`docs/06-quality/guia-testes.md`](./docs/06-quality/guia-testes.md).

---

## 📦 Build e distribuição Android

Os builds usam o **EAS** com o CLI na versão `27.11.0`, chamado por `npx`. Identificador do app: `io.github.orbita83.orbity`.

| Perfil | Artefato | Uso |
| :--- | :--- | :--- |
| `development` | `.apk` com `expo-dev-client` | Depuração e testes internos. |
| `preview` | `.apk` de distribuição interna | Validação em aparelhos sem servidor de desenvolvimento. |
| `production` | `.aab` (Android App Bundle) | Submissão à Google Play Store. |

> [!WARNING]
> Builds na nuvem, credenciais de assinatura e publicação na Google Play são restritos às contas autorizadas. O keystore fica no EAS (`credentialsSource: remote`) e **nunca** é versionado. Para inspecionar a configuração sem login, use `npx --no-install expo config --type public`.

Guias: [EAS Build](./docs/08-distribution/eas-build.md) · [Assinatura](./docs/08-distribution/assinatura-e-builds-android.md) · [Build sob demanda](./docs/08-distribution/build-sob-demanda.md) · [Google Play](./docs/08-distribution/submissao-google-play.md) · [Versionamento](./docs/08-distribution/versionamento-do-app.md)

---

## 🤝 Contribuindo

Todo o fluxo está formalizado no [`CONTRIBUTING.md`](./CONTRIBUTING.md). Em resumo:

```mermaid
%%{init: {'gitGraph': {'mainBranchName': 'development'}}}%%
gitGraph
    commit id: "base atualizada"
    branch feat/minha-funcionalidade
    checkout feat/minha-funcionalidade
    commit id: "feat(tasks): ..."
    commit id: "test(tasks): ..."
    checkout development
    merge feat/minha-funcionalidade id: "PR revisado"
```

| Convenção | Formato | Exemplo |
| :--- | :--- | :--- |
| **Branch** | `<prefixo>/<descricao-curta>` | `feat/filtro-tarefas` |
| **Commit** | `<prefixo>(<escopo>): <descrição em pt-br>` | `feat(tasks): adiciona filtro por prioridade` |
| **Prefixos** | `feat` · `fix` · `docs` · `refactor` · `test` · `chore` | — |
| **Pull Request** | Para `development`, com o [template de desenvolvimento](./.github/PULL_REQUEST_TEMPLATE/development.md) | — |
| **Release** | `development → main`, com o [template de release](./.github/PULL_REQUEST_TEMPLATE/release.md) e tag anotada | `v0.1.0` |

- 🚫 Nunca altere `main` ou `development` diretamente.
- 🚫 Nunca use `--no-verify` nem `HUSKY=0` para contornar os hooks.
- 🌎 **Idioma:** `pt-BR` na interface, na documentação, nos commits, nas issues e nos PRs; inglês nos identificadores de código em `src/`.

---

## 📚 Mapa da documentação

| Área | Onde encontrar |
| :--- | :--- |
| 🧭 **Contribuição e governança** | [`CONTRIBUTING.md`](./CONTRIBUTING.md) · [`.coderabbit.yaml`](./.coderabbit.yaml) |
| 🏛️ **Arquitetura** | [`ARCHITECTURE.md`](./ARCHITECTURE.md) · [ADRs](./docs/05-architecture/decisions/) |
| 📏 **Convenções de código** | [`RULES.md`](./RULES.md) |
| 🤖 **Agentes de IA** | [`AGENTS.md`](./AGENTS.md) · [`CLAUDE.md`](./CLAUDE.md) |
| 🎨 **Design System** | [`design-system/`](./design-system/README.md) |
| 📋 **Requisitos** | [Funcionais](./docs/02-requirements/functional/) · [Não funcionais](./docs/02-requirements/non-functional/) · [Regras de negócio](./docs/02-requirements/business-rules/) |
| 🗂️ **Backlog** | [Épicos e histórias](./docs/03-backlog/) |
| 🔀 **Especificações** | [Casos de uso](./docs/04-specifications/use-cases/) · [Fluxos](./docs/04-specifications/flows/) · [Casos de borda](./docs/04-specifications/edge-cases/) |
| 📐 **Designs técnicos** | [`docs/designs/`](./docs/designs/README.md) |
| 🧪 **Qualidade** | [Guia de testes](./docs/06-quality/guia-testes.md) · [Roteiro manual em aparelho](./docs/06-quality/test-cases/README.md) |
| 📖 **Storybook** | [`docs/storybook.md`](./docs/storybook.md) |
| 📦 **Distribuição** | [`docs/08-distribution/`](./docs/08-distribution/README.md) |

---

## 👩‍🚀 Equipe

<div align="center">

<table>
<tr>
<td align="center"><a href="https://github.com/MailsonSousa88"><img src="https://github.com/MailsonSousa88.png" width="88" alt=""><br><sub><b>Mailson Sousa</b></sub></a></td>
<td align="center"><a href="https://github.com/Cassiosampaio2016"><img src="https://github.com/Cassiosampaio2016.png" width="88" alt=""><br><sub><b>Cássio Sampaio</b></sub></a></td>
<td align="center"><a href="https://github.com/MateusARJ"><img src="https://github.com/MateusARJ.png" width="88" alt=""><br><sub><b>Mateus de Araujo</b></sub></a></td>
<td align="center"><a href="https://github.com/vitorlopes-coder"><img src="https://github.com/vitorlopes-coder.png" width="88" alt=""><br><sub><b>Vitor Lopes</b></sub></a></td>
<td align="center"><a href="https://github.com/AlissonSena7"><img src="https://github.com/AlissonSena7.png" width="88" alt=""><br><sub><b>Alisson Ramires</b></sub></a></td>
</tr>
</table>

</div>

---

<div align="center">

Distribuído sob a licença **MIT**. Veja [`LICENSE`](./LICENSE) para mais detalhes.

<sub>Feito com 💜 por estudantes, para estudantes. Cada dia conta, e nenhum dia apaga o caminho percorrido. 🪐</sub>

</div>
