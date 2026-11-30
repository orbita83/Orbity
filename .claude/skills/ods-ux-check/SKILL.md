---
name: ods-ux-check
description: Verifica se uma tela ou componente do Orbity segue os fundamentos de IHC do ODS (Norman, Shneiderman, Nielsen, estilos de interação e usabilidade mobile) e devolve um relatório com IDs, evidência em arquivo:linha, severidade e correção pelo ODS. Use ao concluir ou revisar uma tela, ou quando pedirem uma revisão de UX, usabilidade ou heurísticas. Só lê e relata; não altera código.
---

# ods-ux-check

Verificação rápida de usabilidade de uma tela ou componente do Orbity pelos fundamentos de IHC registrados em `design-system/09-fundamentos-ihc.md`.

A fonte das regras é o documento, não esta skill. Se os dois divergirem, vale o documento (`AGENTS.md`, Seção 6).

## Entrada

- **Alvo:** caminho de uma tela (`src/view/<rota>.tsx` ou `src/view/<rota>-content.tsx`) ou de um componente (`src/view/components/<Nome>.tsx`). Aceita mais de um.
- **Sem alvo:** use os arquivos de `src/view/` alterados na branch:
  `git diff --name-only origin/development...HEAD -- src/view`
- **Print (opcional):** se o operador anexar um print, use-o para o que o código não mostra (hierarquia visual, posição na zona do polegar, densidade). Diga no relatório o que veio do print.

## Passo a passo

1. **Leia as regras.** Em `design-system/09-fundamentos-ihc.md`, leia as Seções 1 (IDs e severidade) e 2 a 7 (`NOR`, `SHN`, `NIE`, `EST` e `MOB`). Não avalie de memória.
2. **Monte o contexto do alvo.** Leia, sem pular:
   - a tela e o seu `-content.tsx`, quando houver;
   - os componentes de `src/view/components/` que ela importa;
   - o arquivo de textos da tela (`src/view/*Copy.ts`);
   - a ViewModel (`src/viewmodel/use<Nome>ViewModel.ts`), para saber quais estados existem (`loading`, `error`, vazio) e o que dispara navegação;
   - o padrão da tela em `design-system/05-padroes.md` e as especificações em `design-system/04-componentes/`;
   - o inventário da Seção 3 de `design-system/README.md`, para não cobrar o que está só planejado.
3. **Faça as buscas rápidas** abaixo e anote as linhas encontradas. Elas indicam onde olhar, não são o veredito.
4. **Avalie cada ID das Seções 3 a 7** como **Aprova**, **Reprova**, **N/A** (não se aplica ao alvo) ou **Manual** (só dá para confirmar no aparelho). Toda reprovação tem evidência em `arquivo:linha` ou no print.
5. **Atribua a severidade** de Nielsen (0 a 4) a cada reprovação, pela tabela da Seção 1 do 09.
6. **Escreva o relatório** no formato abaixo.
7. **Classifique o que for fora do escopo** da tarefa atual pela Seção 3 do `AGENTS.md` (desvios). Antes de sugerir issue, procure duplicatas: o 09 já cita issues abertas (ex.: #310, #311).

## Buscas rápidas

Rode na raiz do repositório, trocando `ALVO` pelos arquivos do passo 2. `git grep` funciona igual no Linux, no macOS e no Git Bash do Windows.

Gestos sem alternativa visível (`NOR-1`, `MOB-5`, `MOB-6`):

```bash
git grep -nE "onLongPress|PanResponder|Gesture\.|onSwipe" -- ALVO
```

Exclusão sem confirmação ou desfazer (`SHN-5`, `SHN-6`). Para cada linha, confira se o fluxo passa por `ConfirmDialog` ou mostra `Snackbar` com "Desfazer":

```bash
git grep -niE "delete|remove|exclu" -- ALVO
```

Estados de carregamento, erro e vazio (`NIE-1`, `NIE-9`):

```bash
git grep -nE "loading|error|isEmpty|length === 0|SkeletonCards" -- ALVO
```

Navegação ou mudança sem ação do estudante (`SHN-7`, `ACE-12`). Troque `<Nome>` pela ViewModel da tela e veja se alguma navegação acontece dentro de `useEffect`, sem gesto do estudante:

```bash
git grep -nE "router\.(push|replace|back)|useEffect" -- src/viewmodel/use<Nome>ViewModel.ts
```

Mais de uma ação principal na tela (`NIE-8`):

```bash
git grep -c "PrimaryButton" -- ALVO
```

Ícones sem rótulo e sinal visual que não corresponde à ação (`NIE-6`, `NOR-2`). Compare cada ícone com o texto ao lado e com o `onPress` do controle:

```bash
git grep -n "MaterialSymbol" -- ALVO
```

Teclado e preenchimento dos campos (`MOB-10`):

```bash
git grep -nE "TextField|TextInput|keyboardType|autoComplete" -- ALVO
```

Termos técnicos nos textos (`NIE-2`): leia o `*Copy.ts` da tela e procure "registro", "ID", "null", "undefined", "erro desconhecido" ou "falha ao" sem dizer o que fazer.

## Formato do relatório

Responda em português (pt-BR), neste formato:

```markdown
## ods-ux-check · <tela ou componente>

- **Arquivos lidos:** <lista>
- **Base:** `design-system/09-fundamentos-ihc.md` · commit `<git rev-parse --short HEAD>`
- **Resumo:** <N> reprovações (sev. 4: <n> · 3: <n> · 2: <n> · 1: <n>) · <N> para verificação manual

### Reprovações

| ID | Sev. | Evidência | Problema | Correção pelo ODS |
| :--- | :---: | :--- | :--- | :--- |
| `NIE-9` | 3 | `src/view/tasks-content.tsx:120` | O erro mostra "Falha ao salvar" sem dizer o que fazer. | Mensagem com saída, ícone `error` e texto em `color.on-surface` (`06-acessibilidade.md`, "Regras de uso de cor e estados de erro"). |

### Verificação manual

| ID | O que conferir no aparelho |
| :--- | :--- |
| `MOB-1` | A ação principal fica ao alcance do polegar com uma mão só. |

### Aprovados e N/A

<IDs aprovados, separados por vírgula> · N/A: <IDs com o motivo em poucas palavras>

### Desvios fora do escopo

<Achados que viram issue pela Seção 3 do AGENTS.md, com a issue existente quando houver; ou "Nenhum".>
```

## Regras

- **Não altere código nem documentos.** Esta skill só lê e relata. A correção é uma tarefa à parte.
- **Não invente regras, tokens ou componentes.** Toda correção aponta para algo que existe no ODS ou diz que é lacuna.
- **Sem evidência, sem reprovação.** Se o código não permite concluir, marque **Manual**.
- **Não cobre o que está planejado.** Componente ou tela marcada como planejada no inventário não reprova por "não implementado".
- **Valorize o que está certo.** Liste os aprovados: o relatório também serve de evidência para a disciplina e para o PR.
- Para acessibilidade (WCAG, contraste, leitor de tela, fonte), use a skill `ods-a11y-check`.
