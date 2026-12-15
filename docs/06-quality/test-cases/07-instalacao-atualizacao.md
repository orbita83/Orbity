# Instalação e atualização

Origem: [ADR-0001](../../05-architecture/decisions/ADR-0001.md) (SQLite e migrações), [`docs/08-distribution/versionamento-do-app.md`](../../08-distribution/versionamento-do-app.md) e a política de privacidade.

## CT-0029 — Atualizar por cima da versão publicada, mantendo os dados

- **Origem:** ADR-0001 (migrações); versionamento do app.
- **Pré-condições:** a versão publicada anterior (a última GitHub Release, por exemplo `v0.2.0`) instalada e com dados: tarefas pendentes e concluídas, uma rotina concluída hoje, sequência de alguns dias, estrelas acesas, conquistas coletadas, uma sessão de foco encerrada e uma tarefa com lembrete para daqui a 30 minutos.
- **Passos:** anote os números da Início, de Configurações e do Cosmos. Instale o build novo por cima, sem desinstalar. Abra o app.
- **Resultado esperado:** o app abre sem erro de banco e sem voltar ao onboarding. Todas as tarefas, rotinas, a sequência, o saldo, as estrelas, as conquistas e as horas de estudo estão iguais às anotadas. O lembrete criado antes da atualização aparece no horário, sem precisar editar a tarefa.

## CT-0030 — Instalar do zero

- **Origem:** onboarding ([`design-system/05-padroes.md`](../../../design-system/05-padroes.md), F0); [UC-0009](../../04-specifications/use-cases/UC-0009-consultar-tela-inicial.md).
- **Pré-condições:** app desinstalado.
- **Passos:** instale o build e abra. Passe pelo onboarding. Negue a permissão de notificações quando ela for pedida.
- **Resultado esperado:** o onboarding aparece uma vez e leva à Início vazia, com os convites para criar a primeira tarefa ou rotina. Negar a permissão não bloqueia nada (CT-0010). Ao abrir de novo, o onboarding não volta.
