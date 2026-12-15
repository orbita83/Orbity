# Acessibilidade percebida

Origem: [`design-system/09-fundamentos-ihc.md`](../../../design-system/09-fundamentos-ihc.md), Seção 8.1 (teste rápido manual), e [`design-system/06-acessibilidade.md`](../../../design-system/06-acessibilidade.md). As skills `ods-ux-check` e `ods-a11y-check` leem o código; estes casos verificam o que só se percebe no aparelho.

Telas de cada caso: Início, Tarefas (lista e Nova tarefa), Rotinas (lista e detalhe), sessão do Modo Foco e Cosmos.

## CT-0021 — TalkBack

- **Origem:** Seção 8.1, passo 1; WCAG 1.1.1, 1.3.1, 2.4.3 e 4.1.2.
- **Passos:** ligue o TalkBack. Sem olhar a tela, cumpra em cada tela a tarefa principal: concluir um item de "Para hoje", criar uma tarefa, concluir uma rotina, iniciar e pausar o foco e acender uma estrela. Em Nova tarefa, tente salvar com o título vazio para provocar o erro do campo.
- **Resultado esperado:** todo controle é anunciado com nome, papel e estado (marcado, desabilitado, expandido, ocupado). A ordem de leitura segue a da tela. Avisos, o aviso de conquista e o erro "Dê um título para a tarefa." são anunciados sem precisar procurá-los, e o foco vai para o campo com erro ou o erro é lido junto dele. Nenhum controle fica sem nome ("botão", "sem rótulo").

## CT-0022 — Fonte e tamanho de exibição no máximo

- **Origem:** Seção 8.1, passo 2; WCAG 1.4.4 e 1.4.10.
- **Passos:** no Android, leve o tamanho da fonte e o tamanho de exibição ao máximo. Percorra as telas e abra os diálogos e as folhas de confirmação.
- **Resultado esperado:** nenhum texto cortado, sobreposto ou fora da tela. Os títulos das tarefas quebram de linha sem truncar. Os botões continuam alcançáveis, rolando se preciso.

## CT-0023 — Tons de cinza

- **Origem:** Seção 8.1, passo 3; WCAG 1.4.1.
- **Passos:** ative a correção de cor em tons de cinza nas opções de acessibilidade. Então:
  1. Conclua uma tarefa para ter um item concluído e o dia de hoje estudado na semana da Início.
  2. Em Tarefas, segure uma tarefa para abrir a seleção e marque mais uma.
  3. Em Nova tarefa, tente salvar com o título vazio.
- **Resultado esperado:** todo estado continua distinguível sem cor: concluída tem o risco e o ✓, a seleção tem a marca, o erro tem o ícone e o texto, e o dia estudado tem o ✓.

## CT-0024 — Animações removidas e uma mão só

- **Origem:** Seção 8.1, passo 4; `useReduceMotion`; WCAG 2.3.3.
- **Passos:**
  1. Ligue "Remover animações" nas opções de acessibilidade. Abra a Início, conclua um item, colete estrelas e acenda uma estrela no Cosmos.
  2. Desligue a opção. Com o aparelho numa mão só, use o polegar para criar uma tarefa, concluir um item de "Para hoje", iniciar o foco e abrir uma estrela no mapa do Cosmos. Essas ações não gastam conquistas nem poeira estelar.
- **Resultado esperado:** com a opção ligada, a cascata, a chama, o anel, a moeda, os planetas e o aviso aparecem sem animar, e nada some ou deixa de funcionar. Com uma mão, as ações principais ficam ao alcance do polegar.
