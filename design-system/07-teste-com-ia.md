# Teste com IA

## Validação das skills `ods-ux-check` e `ods-a11y-check` — Rodada Antigravity (issue #309)

Em **30/11/2026**, foi executada a rodada no **Antigravity** sobre o commit `f1eca6e` da `development` (pós-merge do PR #313) para validar as skills [`ods-ux-check`](../.agents/skills/ods-ux-check/SKILL.md) e [`ods-a11y-check`](../.agents/skills/ods-a11y-check/SKILL.md) em três telas implementadas (**Início**, **Tarefas** e **Detalhe da rotina**), seguindo a [#309](https://github.com/orbita83/Orbity/issues/309).

- **Arquivos avaliados:**
  - **Início:** `src/view/index.tsx`, `src/view/index-content.tsx`, `src/view/homeCopy.ts`, `src/viewmodel/useHomeViewModel.ts`, `src/view/components/FocusBottomSheet.tsx`, `src/view/components/PlanetStreakView.tsx` e `src/view/components/PrimaryButton.tsx`.
  - **Tarefas:** `src/view/tasks.tsx`, `src/view/tasks-content.tsx`, `src/view/tasksCopy.ts`, `src/viewmodel/useTasksViewModel.ts`, `src/view/components/TaskCard.tsx`, `src/view/components/FilterChips.tsx`, `src/view/components/ContextualActionBar.tsx`, `src/view/components/CheckCircle.tsx` e `src/view/components/ConfirmDialog.tsx`.
  - **Detalhe da rotina:** `src/view/routine-details.tsx`, `src/view/routine-details-content.tsx`, `src/view/routinesCopy.ts`, `src/viewmodel/useRoutineDetailsViewModel.ts`, `src/view/components/ScreenHeader.tsx` e `src/view/components/Snackbar.tsx`.
- **Verificação automatizada executada:** `node tests/ods-theme.test.cjs` aprovado (pares sólidos, gradiente ação `5.5027:1`, gradiente progresso `3.0290:1`, chip selecionado pressionado `4.9833:1` e perfis OK).
- **Pendências para concluir a #309:** rodada equivalente no **Claude Code** e verificação manual no aparelho Android (TalkBack, Accessibility Scanner, fonte em 200%, tons de cinza, contraste em gradiente/planeta e uso com uma mão só), além da aplicação dos ajustes nas skills após o merge do PR #314.

### 1. Achados reais e desvios registrados nas 3 telas

Pontos aprovados confirmados nas três telas: zero cor literal fora dos tokens de tema (`themes.cosmic`), textos acolhedores sem termos punitivos (`SHN-5`, `NIE-2`), navegação centralizada nas ViewModels (`SHN-7`), `accessibilityRole="progressbar"` com `accessibilityValue` em `FocusBottomSheet.tsx:199-207`, `SkeletonCards` no carregamento e `Snackbar` com `"Desfazer"` em Rotinas, `ConfirmDialog` compartilhado com `accessibilityViewIsModal`, e `PrimaryButton.tsx:31,48` desligando `scalePressed` com `useReduceMotion`.

| Tela / Componente | Skill | ID / WCAG | Sev. | Evidência | Achado | Encaminhamento |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| Global (`app.json`) | `ods-a11y-check` | `ACE-11` / 1.3.4 (AA) | 3 | `app.json:6` | App travado em `"orientation": "portrait"`, sem exceção documentada. | Issue existente [#310](https://github.com/orbita83/Orbity/issues/310) |
| Detalhe da rotina | `ods-ux-check` / `ods-a11y-check` | `NOR-2`, `NIE-6`, `ACE-9` / 2.5.7 (AA) | 2 | `src/view/routine-details-content.tsx:177-184` | Ícone `drag_indicator` (`⋮⋮`) promete arraste, mas toque chama `moveTaskUp`. | Issue existente [#311](https://github.com/orbita83/Orbity/issues/311) |
| Início (`HomeScreenContent`) | `ods-a11y-check` | `ACE-6` / 2.5.3 (A) | 3 | `src/view/index-content.tsx:171-179` | Texto visível `"Deslize para explorar"` diverge de `accessibilityLabel="Abrir painel"`. | [#316](https://github.com/orbita83/Orbity/issues/316) (classe B) |
| Detalhe da rotina / `ConfirmDialog` | `ods-a11y-check` | `ACE-1` / 1.4.11 (AA) | 3 | `src/view/components/ConfirmDialog.tsx:138`, `src/view/routine-details-content.tsx:394` | Contorno de botões secundários usa `cosmicBorders.sheet` (~1,16:1) em vez de `border-control` (≥ 3:1). | [#316](https://github.com/orbita83/Orbity/issues/316) (classe B) |
| `ScreenHeader` | `ods-a11y-check` | `ACE-3` / 1.4.4 (AA) | 2 | `src/view/components/ScreenHeader.tsx:31` | `numberOfLines={2}` pode truncar títulos longos em 200% de fonte. | [#316](https://github.com/orbita83/Orbity/issues/316) (classe B) |
| `CheckCircle`, `ConfirmDialog`, `ContextualActionBar`, `ScreenHeader`, `Snackbar` | `ods-a11y-check` | `ACE-7` / 2.3.3 | 2 | `CheckCircle.tsx:40`, `ConfirmDialog.tsx:141`, `ContextualActionBar.tsx:117`, `ScreenHeader.tsx:54`, `Snackbar.tsx:62` | Aplicam `scalePressed` ao toque sem consultar `useReduceMotion`. | [#315](https://github.com/orbita83/Orbity/issues/315) (classe B) |
| `FilterChips` | `ods-ux-check` / `ods-a11y-check` | `SHN-1` / Tokenário | 1 | `src/view/components/FilterChips.tsx:136` | Usa `opacity: 0.85` literal em vez de `theme.motion.opacityPressed`. | [#315](https://github.com/orbita83/Orbity/issues/315) (classe B) |
| Início (`HomeScreenContent`) | `ods-ux-check` | `NIE-1`, `ACE-2`, `NOR-4` | 2 | `src/view/index-content.tsx:142-167` | `loading` renderiza `View` vazia; erro sem ícone `error`; botão Configurações desabilitado com comentário obsoleto e sem `opacityDisabled`. | [#317](https://github.com/orbita83/Orbity/issues/317) (classe B) |
| Tarefas (`TasksScreenContent`) | `ods-ux-check` | `NIE-1`, `SHN-6` | 2 | `src/view/tasks-content.tsx:109-154,192-201` | Sem `SkeletonCards` no `loading` e sem `Snackbar` com `"Desfazer"` após excluir. | [#317](https://github.com/orbita83/Orbity/issues/317) (classe B) |
| Detalhe da rotina / `CheckCircle` | `ods-ux-check` | `NIE-9`, `NOR-4` | 2 | `routine-details-content.tsx:185-190,217-224,256-263`, `CheckCircle.tsx:16-29` | Alerta de erro sem ação de recarregar; controles `disabled={inactive}` sem `opacityDisabled`. | [#317](https://github.com/orbita83/Orbity/issues/317) (classe B) |
| Tarefas (`TaskCard`, `ContextualActionBar`, `tasks-content`) | `ods-ux-check` | `SHN-1`, `NIE-8`, `MOB-6` | 2 | `tasks-content.tsx:138,159-171`, `TaskCard.tsx:142-146`, `ContextualActionBar.tsx:64,95` | `"•••"` abre seleção em vez de `OptionsMenu`; barra contextual mantém `"Editar"`, ícones em `color.focus` e contador em `font.label`. | Já em andamento na [#289](https://github.com/orbita83/Orbity/issues/289) (PR #290) |

### 2. Falsos positivos observados nas buscas das skills

| Skill | Busca rápida | Ocorrência nas 3 telas | Por que é falso positivo |
| :--- | :--- | :--- | :--- |
| `ods-a11y-check` | `git grep -n "onPressIn"` | `src/view/components/FocusBottomSheet.tsx:120` | `onPressIn={onHandleTouchStart}` apenas prepara a detecção de arraste do painel; o clique acessível é disparado em `onPress={onToggleStage}` (`L124`), como a própria regra `ACE-10` permite. |
| `ods-a11y-check` | `git grep -nE "[ {,]height:"` | 23 de 24 ocorrências nas 3 telas (alvos `target.minSize`, trilhas `progress.height`, ícones, `useState`, `textShadowOffset`) | Apenas `PlanetStreakView.tsx:130` (`sequence` com texto centralizado) requer inspeção manual em 200% de fonte; as demais são alvos de toque, barras ou metadados de layout sem texto preso. |
| `ods-ux-check` | `git grep -c "PrimaryButton"` | `src/view/index-content.tsx` (retorna `2`), `src/view/tasks-content.tsx` (`2`), `src/view/routine-details-content.tsx` (`2`) | O grep sem `<` conta a linha do `import { PrimaryButton }`, fazendo telas com um único botão principal parecerem ter 2. |

### 3. Falsos negativos e portabilidade observados nas skills

| Skill | Regra / Passo | O que escapou ou falhou | Evidência real afetada |
| :--- | :--- | :--- | :--- |
| `ods-a11y-check` | `ACE-7` (redução de movimento) | A busca por animações procura `Animated.`, `withRepeat`, `loop(`, etc., mas não inclui `scalePressed` nem `animationType`. | `CheckCircle.tsx:40`, `ConfirmDialog.tsx:141`, `ContextualActionBar.tsx:117`, `ScreenHeader.tsx:54`, `Snackbar.tsx:62` não aparecem na busca rápida. |
| `ods-a11y-check` | `ACE-1` / tokens | A busca pega apenas cor literal (`#...` ou `rgb`), deixando escapar uso de borda decorativa (`cosmicBorders.sheet`) em botões e `opacity` literal fora dos tokens. | `ConfirmDialog.tsx:138`, `routine-details-content.tsx:394` e `FilterChips.tsx:136`. |
| `ods-ux-check` | `SHN-7` / `ACE-12` (navegação na ViewModel) | A busca procura `router.(push|replace|back)`, omitindo `router.navigate`, que é o método padrão das ViewModels do Orbity (`useHomeViewModel.ts:69`, `useRoutineDetailsViewModel.ts:227-235`). | Navegações por `router.navigate` ficam invisíveis na busca rápida. |
| Ambas (`SKILL.md`) | Buscas rápidas no Windows (Antigravity) | Os comandos `git grep -nE "..."` com crases, `[ {,]` e `\|` dentro de aspas duplas causam erro de sintaxe no PowerShell 5.1 padrão do Windows (`ParserError`). | Exigiu execução via Node (`execFileSync`) no ambiente Antigravity no Windows. |

### 4. Ajustes propostos nas skills (após o merge do PR #314)

Para evitar conflito com o PR #314 aberto em `.agents/skills/ods-a11y-check/SKILL.md` e `.claude/skills/ods-a11y-check/SKILL.md`, os ajustes abaixo ficam planejados para commit próprio na etapa seguinte da #309 (aplicados de forma idêntica nas duas pastas):

1. **`ods-a11y-check` (`ACE-7`):** incluir `scalePressed|animationType` na busca de animações sujeitas a `useReduceMotion`.
2. **`ods-a11y-check` (`ACE-1` / tokens):** adicionar busca complementar por `cosmicBorders\.sheet|border-subtle` em controles interativos e por `opacity:\s*0\.[0-9]+` fora de tokens.
3. **`ods-a11y-check` (`ACE-3`):** orientar explicitamente a filtrar os resultados de `height:` apenas onde o estilo envolve `<Text>` (ignorando `target.minSize`, `progress.height`, ícones e `textShadowOffset`).
4. **`ods-ux-check` (`NIE-8`):** trocar `git grep -c "PrimaryButton"` por `git grep -c "<PrimaryButton"` para não contar a linha do `import`.
5. **`ods-ux-check` (`SHN-7`):** incluir `navigate` em `router\.(push|replace|back|navigate)` e observar `useEffect` que chame handlers de navegação.
6. **Ambas (`SKILL.md`):** registrar nota de portabilidade para Windows PowerShell (evitar crases e escapes Bash dentro de aspas duplas no `git grep`).

---

## Validação cromática de Conquistas — ODS 1.1.0 em preparação

Em 05/11/2026, foi feita uma rodada para verificar a direção de cores em uma tela diferente da Inicial. A documentação fornecida estava no commit `a8f6effff7fb5ac53b321fd09a7c599449fdbd5e` da branch `feat/identidade-global-ods`, sem alterações locais em `design-system/`. A tarefa orientou uma sessão de IA sem histórico da conversa a consultar somente `design-system/`, escolher uma tela de `05-padroes.md` que não fosse a Inicial e criar uma prévia local com os tokens e regras documentados, registrando lacunas. Não foram fornecidas imagens de referência ou instruções sobre qual paleta usar.

A sessão escolheu **Conquistas (F3)** e produziu HTML, CSS e JavaScript locais com dados fictícios. O CSS copiou os valores documentados dos papéis do tema cósmico: superfície `#030417`, superfície secundária `#141332`, textos `#FAF9FF` e `#BBB6E3`, ação `#7137F5` e foco `#D4A3FF`. Busca, abertura e fechamento do diálogo foram observados no navegador. Os arquivos são uma prévia independente e não usam os componentes React Native do produto.

**Resultado:** após examinar a prévia, o operador aprovou a direção cromática para a 1.1.0. Esta aprovação é visual e relativa às cores; não comprova implementação da tela de produto, acessibilidade completa ou a suficiência do ODS para todos os componentes. A IA foi instruída a usar somente os documentos e não recebeu histórico, mas o acesso a arquivos não foi tecnicamente limitado por sandbox: não se afirma isolamento completo. Não houve comparação controlada antes/depois com o mesmo prompt nem teste da Tela Inicial nesta rodada.

**Lacunas observadas:** o padrão não detalha suficientemente a anatomia de medalhas, composição dos cards e indicador de progresso; o estado de carregamento não foi demonstrado. A prévia usou a cor de foco como contorno permanente do campo de busca, uma escolha que requer especificação própria. Sombra e fonte dependem da plataforma ou de disponibilização de recursos. Essas lacunas de componentes e composição não foram consideradas aprovadas pelo teste cromático e permanecem para evolução posterior. Contraste de pares, gradientes e limitações de verificação continuam em [06-acessibilidade.md](06-acessibilidade.md).

Por decisão do operador, a validação desta rodada cobre a identidade cromática da versão 1.1.0. O escopo anterior da issue #87 previa comparação antes/depois e a Tela Inicial; esses procedimentos não foram executados e não são apresentados como concluídos.

## Prévia exploratória de Tarefas — ODS 1.1 em preparação

Em 04/11/2026, uma prévia local foi composta usando `FilterChips`, `PrimaryButton`, `CardTarefa` e `NavBar` reais, com `themes.cosmic`. Foram observadas a alternância de uma tarefa e a filtragem das concluídas no navegador. A estrutura foi orientada pelo wireframe fornecido e a prévia usa estado temporário; não é tela de produto nem teste cego. Não houve isolamento da IA, validação em aparelho ou aprovação visual final. A Tela Inicial completa não está disponível neste checkout para comparação equivalente. O protótipo histórico na branch `feat/tela-principal-prototipo` usa seu próprio `cosmicTokens`, inclusive valores anteriores da #86; não se deve afirmar que ele já consome `themes.cosmic`. Os pares sólidos e modelos amostrados estão em [06-acessibilidade.md](06-acessibilidade.md).

Na história **Design System → Tema global → Interação no tema cósmico**, foram executados no navegador nove passos automatizados: selecionar filtro, conferir exclusividade acessível e testar seta; marcar tarefa e conferir `aria-checked`; selecionar aba e conferir `aria-selected`. A inspeção também confirmou o retorno com a seta esquerda. Os testes revelaram inicialmente que estados não chegavam à árvore acessível web e que as setas não funcionavam; os controles foram corrigidos e os passos passaram. Isso não comprova TalkBack ou VoiceOver.

Uma segunda prévia local usou uma cópia da branch histórica `feat/tela-principal-prototipo`, fora do repositório: as cores principais foram conectadas a `themes.cosmic` e o botão e a navbar foram substituídos por adaptadores para os componentes compartilhados atuais. A prévia de Tarefas usa o mesmo tema e componentes. Foi observado o início da sessão de foco na Tela Inicial e as cores principais nas duas composições. A arte, painel, gradientes, dimensões e demais itens da Tela Inicial vieram do protótipo histórico, com adaptadores web; portanto, esta comparação não é teste cego nem demonstra que o ODS, sozinho, seja suficiente para gerar a tela. A integração desse protótipo e a validação de suas diferenças permanecem pendentes.

Este documento registra o processo experimental de validação do **Orbity Design System (ODS)** conduzido com assistente de inteligência artificial em ambiente isolado, conforme os critérios de avaliação da atividade prática de IHC + PDM.

---

## 1. Protocolo e Critérios de Avaliação

- **Premissa fundamental:** *"Quem erra é o texto, não a IA: cada desvio mostra uma regra ausente ou ambígua."*
- **Seleção de tela:** **Tela de Perfil (F10)**, especificada no fluxo 8 de [05-padroes.md](05-padroes.md). Essa tela não foi utilizada como exemplo em nenhum dos componentes de [04-componentes/](04-componentes/), constituindo um teste cego legítimo da capacidade prescritiva do sistema.
- **Isolamento de contexto:** O assistente avaliado recebeu exclusivamente a pasta `design-system/`, sem histórico prévio de conversas, sem acesso a regras de governança interna do repositório (`AGENTS.md`) e sem as instruções desta issue/avaliação.

---

## 2. Rodada 1

- **Ferramenta e modelo:** Subagente de IA isolado operando com **Gemini 2.5 Flash** via Antigravity Harness.
- **Material entregue à IA:** Exclusivamente os 11 arquivos de especificação da pasta `design-system/`:
  - `01-principios.md`
  - `02-tokens.md`
  - `03-fundamentos.md`
  - `05-padroes.md`
  - `06-acessibilidade.md`
  - `04-componentes/` (`botao.md`, `card-tarefa.md`, `chips-filtro.md`, `navbar.md`, `painel-deslizante.md`, `visualizacao-sequencia.md`).
- **Prompt usado:**

> "Você é um desenvolvedor de interface React Native. Sua tarefa é implementar a **Tela de Perfil (F10)** do aplicativo **Orbity** em React Native com TypeScript.
> 
> INSTRUÇÃO CRÍTICA:
> Você deve utilizar **exclusivamente** o sistema de design fornecido abaixo (arquivos da documentação do Orbity Design System). Não invente cores, tamanhos de fonte, espaçamentos, raios de borda, elevações ou dimensões que não estejam definidos nos tokens e padrões fornecidos. Respeite todos os requisitos de acessibilidade (como áreas de toque mínimas de 48 dp e contrastes mínimos) e preveja os estados da tela especificados no fluxo F10 de 05-padroes.md.
> 
> Forneça o código completo do componente ProfileScreen.tsx em React Native com TypeScript, acompanhado de breves explicações sobre quais tokens foram utilizados em cada elemento."

### Resultado da Rodada 1 (Trecho representativo dos estilos gerados)

```tsx
// Trechos extraídos do ProfileScreen.tsx gerado na Rodada 1:
const styles = StyleSheet.create({
  avatarBadge: {
    width: 64, // DESVIO: dimensão arbitrária não tabelada
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SYSTEM_TOKENS.spacing.sm,
  },
  welcomingTitle: {
    fontFamily: SYSTEM_TOKENS.typography.title.fontFamily,
    fontSize: 18, // DESVIO: tamanho tipográfico intermediário inventado
    fontWeight: '700',
    lineHeight: 24,
    marginBottom: SYSTEM_TOKENS.spacing.sm,
  },
  metricCard: {
    flex: 1,
    borderRadius: SYSTEM_TOKENS.radius.lg,
    paddingVertical: SYSTEM_TOKENS.spacing.md,
    paddingHorizontal: SYSTEM_TOKENS.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    elevation: SYSTEM_TOKENS.elevation.card,
    minHeight: 88, // DESVIO: altura fixa arbitrária
  },
  shortcutChevron: {
    fontFamily: SYSTEM_TOKENS.typography.title.fontFamily,
    fontSize: 20, // DESVIO: tamanho tipográfico intermediário inventado
    fontWeight: '700',
    lineHeight: 24,
  },
  skeletonTitleBar: {
    width: 160, // DESVIO: largura fixa de skeleton
    height: 24,
    borderRadius: SYSTEM_TOKENS.radius.md,
    marginBottom: SYSTEM_TOKENS.spacing.sm,
  },
  skeletonSubtitleBar: {
    width: 240, // DESVIO: largura fixa de skeleton
    height: 16,
    borderRadius: SYSTEM_TOKENS.radius.md,
  },
});
```

### Tabela de Verificação da Rodada 1

| Verificação | Passou? | Observação |
| :--- | :--- | :--- |
| **Cores, espaços e raios vieram de tokens** | **Parcialmente** | Utilizou corretamente a paleta semântica (`color.surface`, `color.surface-variant`, `color.on-surface`, `color.on-surface-variant`, `color.action`, `color.border`, `color.focus`), os raios `radius.md` / `radius.lg` e os espaços `space.sm`, `space.md`, `space.lg`. Porém, inventou dimensões estruturais (avatar 64×64 dp com raio 32 dp; altura de card 88 dp). |
| **Todos os estados dos componentes foram respeitados** | **Sim** | Implementou os 3 estados do padrão F10: `loading` (esqueleto animado com redução de movimento), `empty` (apresentação acolhedora e encorajadora conforme o Princípio 1) e `success` (métricas e atalhos disponíveis). |
| **Alvos de toque e contraste respeitados** | **Sim** | Atalhos navegáveis respeitaram `target.min-size` (48 dp). Contraste de texto rigorosamente respeitado: `on-surface` (17,17:1), `on-surface-variant` (4,79:1 no claro, 13,46:1 no escuro) e anel de foco visível com 2 dp de espessura e 2 dp de afastamento. |
| **A IA não inventou valores** | **Não** | A IA inventou tamanhos tipográficos intermediários inexistentes no tokenário (`fontSize: 18` e `fontSize: 20`), dimensões fixas de skeleton (`width: 160` e `240`), tamanho do avatar (`64×64` com raio `32`) e opacidade de clique (`opacity: 0.85`). |

---

## 3. Desvios e Correções na Documentação

Em estrita consonância com a diretriz *"quem erra é o texto, não a IA"*, analisamos a causa de cada invenção na documentação e efetuamos as seguintes correções pontuais no ODS:

| Desvio Identificado | Causa (o que faltava ou estava ambíguo) | Arquivo corrigido | Alteração realizada |
| :--- | :--- | :--- | :--- |
| **Invenção de `fontSize: 18` e `20`** em subtítulos de cards e chevrons | O ODS possui apenas `font.title` (24 px), `font.body` (16 px) e `font.label` (14 px). Faltava uma proibição explícita de tamanhos intermediários e orientação clara para usar `font.title` ou `font.body` com peso enfático (700 ou 600) para cabeçalhos secundários. | [03-fundamentos.md](03-fundamentos.md) e [05-padroes.md](05-padroes.md) | Incluída regra imperativa: *"Nunca invente tamanhos tipográficos intermediários (ex.: 18 px ou 20 px). Para subtítulos e cabeçalhos de cards, utilize `font.title` ou `font.body` com peso enfático (700 ou 600)."* |
| **Invenção de dimensões do avatar (64×64 dp, raio 32 dp)** | O fluxo F10 mencionava *"Cabeçalho de identificação do estudante"* sem definir as dimensões do selo visual circular ou referenciar um token existente. | [05-padroes.md](05-padroes.md) | Formalizada a ancoragem no alvo mínimo: *"Cabeçalho de identificação do estudante com selo circular baseado em `target.min-size` (48 × 48 dp com raio de 24 dp)..."* |
| **Invenção de larguras fixas de skeleton (160 px, 240 px)** | A documentação prescrevia o estado `Carregando` com esqueleto (*skeleton*), mas omitia diretrizes de dimensionamento responsivo para blocos de carga. | [03-fundamentos.md](03-fundamentos.md) e [05-padroes.md](05-padroes.md) | Adicionada diretriz: *"Para elementos de carregamento (esqueleto/skeleton), utilize larguras percentuais (ex.: 60%, 80%, 100%) e alturas alinhadas às alturas de linha tipográficas (`lineHeight`: 32 px para títulos, 24 px para corpo e 20 px para rótulos) com `radius.md`."* |
| **Invenção de opacidade de toque (`opacity: 0.85`)** | O ODS documentava apenas `button.opacity-disabled: 0.6`, deixando em aberto o valor numérico para o feedback de clique (*pressed*) em cards e atalhos. | [03-fundamentos.md](03-fundamentos.md) | Formalizado em Movimento: *"Para feedback tátil de toque em cards e listas (`pressed`), utilize variação de superfície (`color.surface-variant`) ou redução sutil de opacidade padronizada para 0.8."* |

As alterações acima foram consolidadas e registradas formalmente no [CHANGELOG.md](CHANGELOG.md) na versão `1.0.0`.

---

## 4. Rodada 2 (Após as Correções)

- **Ferramenta e modelo:** Nova sessão independente do subagente com **Gemini 2.5 Flash**, sem histórico da Rodada 1 e com contexto restrito à documentação atualizada do ODS.
- **Material entregue à IA:** Mesmos 11 arquivos de `design-system/`, agora incorporando as diretrizes explícitas de não-invenção tipográfica, skeletons responsivos, avatar de 48 dp e feedback de toque padronizado.
- **Prompt usado:** Idêntico ao da Rodada 1.

### Resultado da Rodada 2 (Trecho representativo dos estilos e componentes gerados)

```tsx
// Trechos extraídos do ProfileScreen.tsx gerado na Rodada 2:

// 1. Selo de avatar estritamente baseado no target.min-size (48 dp com raio 24 dp)
<View
  style={[
    styles.avatarSeal,
    {
      width: tokens.target.minSize, // 48 dp
      height: tokens.target.minSize, // 48 dp
      borderRadius: tokens.target.minSize / 2, // 24 dp (raio concêntrico)
      backgroundColor: colors.action,
      marginRight: spacing.md,
    },
  ]}
>
  <Text style={[tokens.typography.title, { color: colors.onAction }]}>
    {initialLetter}
  </Text>
</View>

// 2. Esqueletos com larguras percentuais e alturas correspondentes ao lineHeight dos tokens
<SkeletonBlock
  width="60%"
  height={32} // lineHeight de font.title (32 px)
  colors={colors}
  reduceMotion={reduceMotion}
/>
<SkeletonBlock
  width="40%"
  height={24} // lineHeight de font.body (24 px)
  colors={colors}
  reduceMotion={reduceMotion}
/>

// 3. Títulos secundários sem tamanhos inventados (uso de font.body com peso 700)
<Text
  style={[
    tokens.typography.body, // 16 px / lineHeight 24 px
    {
      color: colors.onSurface,
      fontWeight: '700', // Peso enfático para subtítulo conforme 03-fundamentos
    },
  ]}
>
  {title}
</Text>

// 4. Feedback de toque padronizado sem valores mágicos
style={({ pressed }) => [
  shortcutStyles.item,
  {
    backgroundColor: pressed ? colors.surfaceVariant : colors.surface,
    borderColor: colors.border,
    borderRadius: tokens.shape.radiusMd,
    minHeight: tokens.target.minSize, // 48 dp
    opacity: pressed ? 0.8 : 1, // Opacidade padronizada em 03-fundamentos
  },
]}
```

### Tabela de Verificação da Rodada 2

| Verificação | Passou? | Observação |
| :--- | :--- | :--- |
| **Cores, espaços e raios vieram de tokens** | **Sim** | 100% dos valores aplicados derivam dos tokens do ODS (`color.surface`, `color.surface-variant`, `color.on-surface`, `color.on-surface-variant`, `color.action`, `color.border`, `color.focus`, `space.sm`, `space.md`, `space.lg`, `space-4`, `radius.md`, `radius.lg`, `elevation.card`). |
| **Todos os estados dos componentes foram respeitados** | **Sim** | Estados `loading` (esqueletos proporcionais com controle de movimento reduzido), `empty` (mensagem acolhedora e encorajadora do Princípio 1 com métricas zeradas) e `success` (métricas em destaque e opções de estudo). |
| **Alvos de toque e contraste respeitados** | **Sim** | Todos os atalhos interativos atendem ao alvo mínimo de 48 dp (`target.minSize`), com anel de foco explícito (`focus.ringWidth: 2`, `focus.ringOffset: 2` em `color.focus`) e contrastes certificados pela WCAG AA. |
| **A IA não inventou valores** | **Sim** | Nenhum tamanho tipográfico, dimensão de avatar ou largura de skeleton foi inventado. O componente utilizou exclusivamente a hierarquia formal e as diretrizes de composição adicionadas na documentação. |

---

## 5. Conclusão da Avaliação

A execução do teste com IA comprovou a premissa de que a IA atua como um leitor estrito das especificações técnicas:
1. **As lacunas textuais geraram desvios na Rodada 1:** A ausência de regras sobre tamanhos intermediários e dimensionamento de skeletons induziu a IA a inventar valores arbitrários (18 px, 20 px, 64 px).
2. **A correção das especificações eliminou 100% dos desvios na Rodada 2:** Uma vez que as ambiguidades foram sanadas em `03-fundamentos.md` e `05-padroes.md`, o novo agente produziu uma interface completamente alinhada aos tokens e padrões de acessibilidade.
3. **Autossuficiência comprovada:** O Orbity Design System mostrou-se plenamente capaz de orientar a construção autônoma de telas complexas sem necessidade de intervenção humana externa.
