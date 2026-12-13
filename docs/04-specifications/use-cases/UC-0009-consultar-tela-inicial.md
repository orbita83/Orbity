# [UC-0009] - Consultar tela inicial

## 1. Identificação

| Campo | Descrição |
|---|---|
| **ID** | UC-0009 |
| **Nome** | Consultar tela inicial |
| **Ator principal** | Estudante |
| **Objetivo** | Acompanhar o dia de estudos e acessar as demais áreas do aplicativo |

## 2. Contexto

A tela inicial mostra de relance o dia do estudante: a sequência com a semana de segunda a domingo ([RF-0016](../../02-requirements/functional/RF-0016.md)), os atalhos de **Poeira estelar** (saldo e constelação em andamento, [RF-0018](../../02-requirements/functional/RF-0018.md)) e de **Conquistas**, o anel de progresso ([RN-0007](../../02-requirements/business-rules/RN-0007.md)), o card do **Modo Foco** (ponto de acesso a essa funcionalidade) e a lista **Para hoje**, com até cinco tarefas e rotinas que podem ser concluídas ali mesmo. Tudo fica na própria tela, sem painel escondido. A composição está em [05-padroes.md](../../../design-system/05-padroes.md#2-navegação-e-modo-foco-f1-f2) (Seção 2).

## 3. Pré-condições

- O aplicativo deve estar em execução, com a aba **Início** acessível na barra de navegação.

## 4. Pós-condições

- A sequência atual e os dias estudados na semana devem estar visíveis.
- O saldo de poeira estelar, as conquistas, o progresso, o Modo Foco e a lista "Para hoje" devem estar disponíveis ao estudante.

## 5. Fluxos relacionados

| ID | Fluxo | Especificação |
|---|---|---|
| FL-0009 | Consulta da tela inicial | [FL-0009](../flows/FL-0009.md) |
