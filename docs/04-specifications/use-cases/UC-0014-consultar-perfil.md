# [UC-0014] - Consultar perfil

## 1. Identificação

| Campo | Descrição |
|---|---|
| **ID** | UC-0014 |
| **Nome** | Consultar perfil |
| **Ator principal** | Estudante |
| **Objetivo** | Consultar as métricas de estudo e acessar as opções do perfil |

## 2. Contexto

A tela **Meu perfil** apresenta o nome do estudante e as métricas de dias de sequência, conquistas adquiridas e tempo de estudo no Modo Foco (em minutos abaixo de uma hora, depois em horas inteiras), além das opções **Conquistas** e **Categorias**. Ela é a seção **Meu perfil** da tela **Configurações**, aberta pela engrenagem da tela inicial; o perfil não tem aba própria.

*Ponto pendente de refinamento:* a tela de Configurações não está representada no protótipo. A opção **Categorias** leva ao gerenciamento de categorias ([UC-0015](UC-0015-gerenciar-categorias.md)).

## 3. Pré-condições

- A tela **Configurações** deve estar acessível pela engrenagem da tela inicial.

## 4. Pós-condições

- As métricas do estudante devem ser exibidas.
- As opções do perfil devem estar disponíveis para navegação.

## 5. Fluxos relacionados

| ID | Fluxo | Especificação |
|---|---|---|
| FL-0014 | Consulta do perfil | [FL-0014](../flows/FL-0014.md) |
