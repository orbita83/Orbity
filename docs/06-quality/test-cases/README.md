# Roteiro de teste e2e manual em aparelho Android

Casos de teste feitos **por uma pessoa num aparelho Android físico**, com registro de cada execução. O roteiro cobre o que os testes automatizados não alcançam ou não conseguem julgar: widgets da tela inicial, notificações e alarmes, som, tela acesa, TalkBack, fonte ampliada, ciclo de vida do app, atualização e a fluidez percebida.

> **Este roteiro não deve ser automatizado.** Os testes e2e automatizados (Maestro) ficam em `e2e/` e nas issues #544, #545 e #546; veja o `guia-testes.md`, Seção 10. Se um caso daqui passar a ser coberto por eles, ele continua aqui enquanto depender do sistema, do launcher, do hardware ou da percepção de quem testa.

## 1. Quando executar

- Antes de cada versão, no Pull Request de publicação (`CONTRIBUTING.md`, Seção 4.5). Esse PR registra a execução completa.
- Depois de uma mudança em widget, notificação, som, tela acesa, migração do banco ou ciclo de vida. Nesse caso, basta repetir os casos da área.

## 2. Aparelhos

- **Referência:** Samsung Galaxy A06 (Android 16, 720 × 1600).
- **Segundo aparelho:** repita em pelo menos um aparelho de outra fabricante. O launcher e a economia de bateria mudam o comportamento dos widgets e dos alarmes.
- **Build:** use o build de release (EAS ou `assembleRelease`), e não o Expo Go, que não tem widgets e pode não ter o módulo de som. Anote o commit ou a versão no registro.

## 3. Privacidade

- Antes de capturar ou gravar a tela, feche ou silencie os apps com conteúdo pessoal e ligue o "Não perturbe" para os outros apps.
- Capturas e gravações do roteiro não podem mostrar notificações, nomes nem dados de outros apps. Se aparecer algo, descarte a captura e faça outra.
- Use dados de teste ("Revisar Cálculo", "Rotina da manhã"), nunca dados reais de estudo de alguém.

## 4. Como executar e registrar

1. Copie o [modelo de registro](registro-execucao-modelo.md) para `execucoes/AAAA-MM-DD-<aparelho>-<commit>-<n>.md`, por exemplo `execucoes/2026-12-20-galaxy-a06-4e8396f-1.md`. O commit é o do build testado, e `<n>` conta as execuções para a mesma data, aparelho e commit, independentemente da build (1, 2, …).
2. Siga os casos na ordem dos arquivos. Cada caso tem pré-condições, passos, resultado esperado e a origem (requisito, fluxo, caso de borda, ADR ou issue).
3. Marque cada caso como **Passou**, **Falhou**, **Bloqueado** (não deu para executar, com o motivo) ou **N/A** (a funcionalidade não existe nesta versão).
4. Cada falha vira uma issue `[FIX]` com o identificador do caso no campo **Origem** (ex.: "Roteiro manual, CT-0007"), salvo se já houver uma issue aberta para a mesma falha: nesse caso, cite a existente. Anote o número da issue no registro.
5. Abra o registro num PR de documentação, ou anexe-o ao PR de publicação.

## 5. Casos por área

| Arquivo | Casos | Área |
| :--- | :--- | :--- |
| [01-widgets.md](01-widgets.md) | CT-0001 a CT-0006 | Widgets da tela inicial (#282, ADR-0007) |
| [02-notificacoes.md](02-notificacoes.md) | CT-0007 a CT-0012 | Lembretes de tarefa (FL-0016, EC-0010, ADR-0002) |
| [03-modo-foco-sistema.md](03-modo-foco-sistema.md) | CT-0013 a CT-0017 | Modo Foco com o sistema (EC-0007, ADR-0005) |
| [04-som.md](04-som.md) | CT-0018 a CT-0020 | Som da moeda e fanfarra da conquista (ADR-0006) |
| [05-acessibilidade.md](05-acessibilidade.md) | CT-0021 a CT-0024 | TalkBack, fonte máxima, tons de cinza e animações removidas |
| [06-ciclo-de-vida.md](06-ciclo-de-vida.md) | CT-0025 a CT-0028 | Abertura a frio, app encerrado pelo sistema, virada do dia e fuso |
| [07-instalacao-atualizacao.md](07-instalacao-atualizacao.md) | CT-0029 a CT-0030 | Atualização com dados e instalação do zero (ADR-0001) |
| [08-desempenho.md](08-desempenho.md) | CT-0031 a CT-0032 | Abertura a frio e fluidez num aparelho de entrada |

Os identificadores não são reaproveitados. Um caso que deixa de valer fica marcado como **Removido**, com o motivo, e o número não volta a ser usado.

## 6. Execuções

Os registros ficam em [`execucoes/`](execucoes/), um por execução.
