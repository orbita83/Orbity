# [UC-0009] - Consultar tela inicial

## 1. Identificação

| Campo | Descrição |
|---|---|
| **ID** | UC-0009 |
| **Nome** | Consultar tela inicial |
| **Ator principal** | Estudante |
| **Objetivo** | Acompanhar a sequência de estudos e acessar o painel da tela inicial |

## 2. Contexto

A tela inicial apresenta o visualizador de sequência com o contador de dias e as órbitas diárias conquistadas ao redor do planeta conforme os tipos de atividade concluídos no dia ([RF-0022](../../02-requirements/functional/RF-0022.md), [RN-0012](../../02-requirements/business-rules/RN-0012.md)). Com um movimento de deslizar (*swipe*), o estudante abre o painel que reúne o acesso ao modo foco (único ponto de acesso a essa funcionalidade), a barra de progresso, que permanece visível, e o atalho para **Conquistas**.

## 3. Pré-condições

- O aplicativo deve estar em execução, com a aba **Início** acessível na barra de navegação.

## 4. Pós-condições

- O visualizador de sequência deve estar visível com o valor atual da sequência e as órbitas diárias de `0` a `3` correspondentes ao dia local.
- O painel com modo foco, progresso e atalho para conquistas deve estar disponível ao estudante.

## 5. Fluxos relacionados

| ID | Fluxo | Especificação |
|---|---|---|
| FL-0009 | Consulta da tela inicial e painel deslizante | [FL-0009](../flows/FL-0009.md) |
