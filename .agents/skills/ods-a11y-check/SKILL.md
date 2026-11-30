---
name: ods-a11y-check
description: Verifica se uma tela ou componente do Orbity está alinhado à WCAG 2.2 nível AA pelas regras do ODS (contraste, rótulo, papel e estado, alvos, texto ampliado, movimento, gestos e foco) e devolve um relatório com critério WCAG, ID do ODS, evidência em arquivo:linha e correção. Use ao concluir ou revisar uma tela, ou quando pedirem uma revisão de acessibilidade ou WCAG. Só lê e relata; não altera código.
---

# ods-a11y-check

Verificação rápida de acessibilidade de uma tela ou componente do Orbity pela WCAG 2.2 AA, usando as regras de `design-system/06-acessibilidade.md` e `design-system/09-fundamentos-ihc.md`.

A fonte das regras são os documentos, não esta skill. Se divergirem, vale o documento (`AGENTS.md`, Seção 6).

## Entrada

- **Alvo:** caminho de uma tela (`src/view/<rota>.tsx` ou `src/view/<rota>-content.tsx`) ou de um componente (`src/view/components/<Nome>.tsx`). Aceita mais de um.
- **Sem alvo:** use os arquivos de `src/view/` alterados na branch:
  `git diff --name-only origin/development...HEAD -- src/view`
- **Print (opcional):** use-o para o que o código não mostra (sobreposição com fonte ampliada, foco escondido atrás do rodapé). Diga no relatório o que veio do print.

## Passo a passo

1. **Leia as regras.** Em `design-system/09-fundamentos-ihc.md`, leia as Seções 1 (IDs e severidade), 8 (`ACE`) e 9 (tabela WCAG 2.2). Em `design-system/06-acessibilidade.md`, leia as seções ligadas aos IDs que vai avaliar. Não avalie de memória.
2. **Monte o contexto do alvo.** Leia a tela, o `-content.tsx`, os componentes de `src/view/components/` que ela importa e a especificação de cada um em `design-system/04-componentes/` (seção de acessibilidade).
3. **Faça as buscas rápidas** abaixo e anote as linhas encontradas. Elas indicam onde olhar, não são o veredito.
4. **Rode o teste de contraste** se a tela usa algum par de cor novo ou se `src/view/theme/tokens.ts` mudou na branch:
   `node tests/ods-theme.test.cjs`
5. **Avalie cada critério da tabela da Seção 9 do 09** que se aplica ao alvo, pelo ID do ODS indicado nela: **Aprova**, **Reprova**, **N/A** ou **Manual** (só dá para confirmar no aparelho). Toda reprovação tem evidência em `arquivo:linha`, no teste ou no print.
6. **Atribua a severidade.** Reprovação em critério A ou AA vale no mínimo **3** (Seção 1 do 09). Critérios marcados com *(2.2)* são relatados, mas não bloqueiam a integração enquanto a #312 estiver aberta: diga isso no achado.
7. **Escreva o relatório** no formato abaixo e inclua sempre o teste rápido manual da Seção 8.1 do 09 como pendência, a não ser que o operador informe que já o fez.
8. **Classifique o que for fora do escopo** pela Seção 3 do `AGENTS.md` (desvios). Antes de sugerir issue, procure duplicatas: o 09 já cita issues abertas (ex.: #310, #311, #312).

## Buscas rápidas

Rode na raiz do repositório, trocando `ALVO` pelos arquivos do passo 2. `git grep` funciona igual no Linux, no macOS e no Git Bash do Windows.

Cor literal fora dos tokens (`ACE-1`; reprova direto pelo `AGENTS.md`, Seção 3). A busca pega cores entre aspas, para não confundir com referências a issues (`#137`) nos comentários:

```bash
git grep -nE "[\"'\`]#[0-9A-Fa-f]{3,8}[\"'\`]|rgba?\(" -- ALVO
```

Controles tocáveis. Para cada linha, confira `accessibilityRole`, `accessibilityLabel` (ou texto visível dentro do controle) e `accessibilityState` quando houver seleção, conclusão ou desabilitação (`ACE-5`):

```bash
git grep -nE "<Pressable|<Touchable|onPress=" -- ALVO
git grep -nE "accessibilityRole|accessibilityLabel|accessibilityState" -- ALVO
```

Rótulo acessível diferente do texto visível (`ACE-6`). Compare cada rótulo com o texto que aparece no controle:

```bash
git grep -n "accessibilityLabel" -- ALVO
```

Decorativos ocultos do leitor de tela (`ACE-5`, WCAG 1.1.1):

```bash
git grep -nE "importantForAccessibility|accessible=\{false\}|accessibilityElementsHidden" -- ALVO
```

Texto que não acompanha a fonte do sistema ou fica cortado (`ACE-3`). `allowFontScaling={false}` só passa em elemento decorativo; `height` fixo em container com texto reprova:

```bash
git grep -nE "allowFontScaling=\{false\}|numberOfLines|maxFontSizeMultiplier" -- ALVO
git grep -nE "[ {,]height:" -- ALVO
```

Alvos de toque (`MOB-2`, WCAG 2.5.8):

```bash
git grep -nE "hitSlop|minHeight|minWidth|target\.|button\.min" -- ALVO
```

Animação contínua sem respeitar o movimento reduzido (`ACE-7`). Toda animação que repete ou roda sozinha precisa consultar `useReduceMotion`:

```bash
git grep -nE "Animated\.|withRepeat|withTiming|withSpring|loop\(|useFrameCallback|requestAnimationFrame" -- ALVO
git grep -n "useReduceMotion" -- ALVO
```

Ação disparada ao encostar o dedo (`ACE-10`, WCAG 2.5.2):

```bash
git grep -n "onPressIn" -- ALVO
```

Gestos e arraste sem alternativa por toque (`ACE-9`, WCAG 2.5.1 e 2.5.7):

```bash
git grep -nE "onLongPress|PanResponder|Gesture\.|drag" -- ALVO
```

Mensagens de status anunciadas sem mover o foco (`ACE-15`, WCAG 4.1.3):

```bash
git grep -nE "accessibilityLiveRegion|announceForAccessibility|Snackbar|SuccessDialog" -- ALVO
```

Conteúdo escondido atrás de barras fixas e do teclado (`ACE-8`, WCAG 2.4.11 *(2.2)*). Veja se a lista rola até o fim acima do rodapé e se os campos usam `SafeInputArea`:

```bash
git grep -nE "position: \"absolute\"|SafeInputArea|KeyboardAvoidingView|contentContainerStyle" -- ALVO
```

## Formato do relatório

Responda em português (pt-BR), neste formato:

```markdown
## ods-a11y-check · <tela ou componente>

- **Arquivos lidos:** <lista>
- **Base:** `06-acessibilidade.md` e `09-fundamentos-ihc.md` · WCAG 2.2 AA · commit `<git rev-parse --short HEAD>`
- **Testes executados:** `node tests/ods-theme.test.cjs` <passou | falhou | não executado: motivo>
- **Resumo:** <N> reprovações (A: <n> · AA: <n> · só 2.2: <n>) · <N> para verificação manual

### Reprovações

| Critério | ID | Sev. | Evidência | Problema | Correção pelo ODS |
| :--- | :--- | :---: | :--- | :--- | :--- |
| 2.5.3 Rótulo no nome (A) | `ACE-6` | 3 | `src/view/components/Exemplo.tsx:42` | O botão mostra "Excluir", mas anuncia "Remover item". | `accessibilityLabel` começando pelo texto visível: "Excluir tarefa Estudar cálculo". |

### Verificação manual (teste rápido, Seção 8.1 do 09)

- [ ] TalkBack: cumprir a tarefa principal sem olhar a tela
- [ ] Fonte e tamanho de exibição no máximo
- [ ] Tons de cinza
- [ ] Uma mão só
- <outros pontos marcados como Manual, com o ID>

### Aprovados e N/A

<critérios e IDs aprovados> · N/A: <critérios com o motivo em poucas palavras>

### Desvios fora do escopo

<Achados que viram issue pela Seção 3 do AGENTS.md, com a issue existente quando houver; ou "Nenhum".>
```

## Regras

- **Não altere código nem documentos.** Esta skill só lê e relata. A correção é uma tarefa à parte.
- **Não declare conformidade que o código não prova.** Contraste de gradiente, composição sobre o planeta, ordem de foco real e leitura do TalkBack são **Manual**, a não ser que um teste os cubra.
- **Não invente pares de contraste.** Use as tabelas do `06-acessibilidade.md` e o `tests/ods-theme.test.cjs`. Par que não está em nenhum dos dois é **Manual** e vira pendência de cálculo.
- **Use o nome do critério em português** como na Seção 9 do 09, com o número e o nível.
- **Valorize o que está certo.** Liste os aprovados: o relatório também serve de evidência de WCAG para a disciplina (#287) e para o PR.
- Para usabilidade (heurísticas, Norman, Shneiderman, gestos e formulários), use a skill `ods-ux-check`.
