---
name: pr-signature-and-labels
description: Padroniza a criação, rascunho e atualização de Pull Requests no repositório Orbity. Utilize esta skill sempre que preparar, criar, editar ou abrir um Pull Request via GitHub CLI (gh pr create ou gh pr edit). Garante que o PR seja atribuído ao autor (--assignee "@me") e rotulado com as labels adequadas conforme o prefixo do PR e a branch de destino. Acione esta skill sempre que o operador mencionar 'abrir PR', 'criar PR', 'subir PR', 'preparar PR', 'assinar PR' ou solicitar a abertura de um Pull Request.
---

# Pull Request Signature & Labels (Orbity)

Esta skill define o padrão obrigatório para criação e atualização de Pull Requests no repositório Orbity utilizando a ferramenta **GitHub CLI (`gh`)**.

O objetivo é garantir rastreabilidade e organização imediata: todo PR aberto deve estar atribuído ao autor (assignee) e conter as labels adequadas ao seu tipo de alteração e branch de destino.

---

## 1. Atribuição / Assinatura do PR via `gh`

Todo Pull Request deve ser atribuído ao seu criador no momento da abertura ou logo após:

- Utilize a flag `--assignee "@me"` no `gh pr create`.
- Caso o PR já tenha sido criado sem assignee, execute:
  ```bash
  gh pr edit <numero-do-pr> --add-assignee "@me"
  ```

---

## 2. Mapeamento de Labels

As labels do PR devem refletir o tipo de contribuição (definido pelo prefixo do commit/título conforme o `CONTRIBUTING.md`) e a branch de destino.

### Label obrigatória de destino
- Branch de destino `development`: inclua sempre a label `development`.
- Branch de destino `main` (apenas releases/hotfixes homologados): inclua a label `production`.

### Label por prefixo do título do PR
| Prefixo do PR | Label correspondente |
| :--- | :--- |
| `feat(...)` | `feature` |
| `fix(...)` | `fix` |
| `docs(...)` | `docs` |
| `chore(...)` | `chore` |
| `test(...)` | `test` |

### Labels contextuais complementares (quando aplicável)
- Alterações em design, telas e interface: adicionar `design`, `ui` ou `ux`.
- Alterações em GitHub Actions e fluxos CI/CD: adicionar `ci` ou `cd`.

---

## 3. Fluxo de Criação do PR

Ao preparar o comando `gh pr create`:

1. Identifique o prefixo do título (ex: `feat`, `fix`, `docs`, etc.).
2. Determine as labels combinadas (ex: `feature,development`).
3. Monte e execute o comando:

```bash
gh pr create \
  --base development \
  --assignee "@me" \
  --label "<label-do-tipo>,development" \
  --title "<prefixo>(<escopo>): <descricao curta em pt-br>" \
  --body "<corpo formatado conforme o template oficial>"
```

### Exemplo Prático:

```bash
gh pr create \
  --base development \
  --assignee "@me" \
  --label "feature,development" \
  --title "feat(auth): adiciona validacao do login" \
  --body "## Descrição\n..."
```

---

## 4. Verificação Pós-Abertura

Após executar o comando, confirme se o PR foi criado com o assignee e as labels corretas:

```bash
gh pr view --json number,title,assignees,labels
```

Se faltar alguma label ou o assignee, corrija imediatamente:

```bash
gh pr edit <numero-do-pr> --add-assignee "@me" --add-label "<label-faltante>"
```
