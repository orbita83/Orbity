# Política de privacidade — implementação e operação

Origem: [#176](https://github.com/orbita83/Orbity/issues/176). Refs [#79](https://github.com/orbita83/Orbity/issues/79), sem encerramento automático. Registro iniciado em 28/11/2026. A página está publicada desde 30/11/2026; cada revisão do texto passa por PR.

## Revisão do texto em 11/12/2026 — versão 0.2.0

Esta revisão atende às pendências que @MailsonSousa88 [registrou em 30/11/2026](https://github.com/orbita83/Orbity/issues/176#issuecomment-7288916362). O texto público deixou de usar linguagem de auditoria interna ("implementação examinada", "artefato de produção ainda precisa ser confrontado") e passou a descrever a versão 0.2.0. Os dados tratados não mudaram em relação à revisão de 04/12/2026.

**Público a partir de 9 anos (decisão do operador em 11/12/2026):** substitui a decisão de 04/12/2026, que era a partir de 13 anos, e acompanha as faixas já declaradas no Play Console (9–12, 13–15, 16–17 e 18+). Como o público inclui crianças, vale a [Política para famílias](https://support.google.com/googleplay/android-developer/answer/9893335). A conferência do app contra ela fica na [auditoria (#79)](https://github.com/orbita83/Orbity/issues/79). Este registro não é parecer jurídico sobre a LGPD, o ECA Digital ou a COPPA.

| Trecho do HTML | Mudança | Evidência |
| --- | --- | --- |
| Cópias de segurança | Afirma que o Android pode incluir os dados do aplicativo em backup e transferência, sem frase de pendência | `allowBackup` padrão `true` ([inventário, atualização de 10/12](./inventario-dados-sdks.md)); a restauração não foi testada |
| Permissões | Explica alarmes no horário exato e as permissões técnicas do manifesto | Manifesto release mesclado ([auditoria, E13](./auditoria-google-play.md#configuração-gerada-pelo-prebuild-em-10122026)); não extraído do AAB |
| Bibliotecas | Inclui efeitos sonoros, tela acesa no foco e o componente Firebase Cloud Messaging, que o app não configura nem usa | `expoAudioSoundService.ts`, `expoKeepAwakeService.ts`, ausência de `googleServicesFile` e de obtenção de token de push no código |
| Crianças e adolescentes | Nova seção: público a partir de 9 anos, acompanhamento de um responsável, dados no aparelho, sem anúncios, compras ou contato com outras pessoas | Código sem rede, login, anúncios, compras com dinheiro ou recurso social |
| Terceiros | Mantém, em linguagem simples, que não se declara ausência absoluta de coleta por terceiros | A rede do AAB não foi inspecionada ([#79](https://github.com/orbita83/Orbity/issues/79)) |

Situação das pendências de 30/11/2026:

- [x] Nome do desenvolvedor no texto ([PR #361](https://github.com/orbita83/Orbity/pull/361)). A igualdade com o nome exibido na ficha da loja é conferida na [#177](https://github.com/orbita83/Orbity/issues/177).
- [x] Linguagem de auditoria interna retirada da página pública (esta revisão).
- [x] Público definido: a partir de 13 anos no PR #361, revisto para a partir de 9 anos em 11/12/2026 (esta revisão).
- [x] Bibliotecas atualizadas, incluindo Skia (PR #361, inventário de 10/12/2026 e esta revisão).
- [x] Teste de navegação no Android com versão identificada: `0.1.0`, `versionCode 2` (relato do operador em 04/12/2026).
- [ ] Envio real para `suporte.orbity@gmail.com`, com confirmação de recebimento e de quem acompanha a caixa. É pré-requisito do envio à loja (#177), não do texto da política.

## Evidência do AAB versionCode 2 e teste da política — 04/12/2026

| Origem | Evidência confirmada | Limite |
| --- | --- | --- |
| Relato do operador sobre o Play Console | Versão `0.1.0`, versionCode `2`, pacote `2.aab`, lançamento em 02/12/2026 às 22:26, ativo e disponível aos testadores na faixa fechada | Horário conforme informado, sem fuso explicitado; não houve inspeção direta do Console nesta atividade |
| [Actions, execução 46951637083](https://github.com/orbita83/Orbity/actions/runs/46951637083/job/143714381976) | Perfil Android `production`; checkout `353ddff3ef8cead35e038e8e22ba50c2c951d69a` em `development`; incremento de versionCode de 1 para 2 em 02/12 às 19:27 UTC; resultado `FINISHED` às 21:27 UTC | Logs confirmam a origem da solicitação e a conclusão do build; não são inspeção independente do AAB enviado |
| EAS identificado pelos logs | Build ID [`b5e1f31c-57e4-44b0-91fb-c0b8d0b1ab00`](https://expo.dev/accounts/mailsons/projects/orbity/builds/b5e1f31c-57e4-44b0-91fb-c0b8d0b1ab00) | A página/JSON do EAS não foi consultada diretamente; não foi lido um valor independente de `gitCommitHash` |
| [Manifesto do checkout](https://github.com/orbita83/Orbity/blob/353ddff3ef8cead35e038e8e22ba50c2c951d69a/app.json) | `expo.version: 0.1.0`, pacote igual à [decisão aprovada](./identidade-e-propriedade.md#33-validação-do-pacote-aprovado) | Configuração de código, sem extração do manifesto binário |
| Confirmação do operador em 04/12/2026 | O teste de acesso à política foi realizado nessa versão `0.1.0`, versionCode `2`, do teste fechado | Relato humano, sem repetição do teste pelo agente; a data exata dessa execução não foi informada |

A correspondência documental entre Console e Actions é sustentada pelo versionCode 2 e pela confirmação do operador. A identidade binária ainda não foi confrontada por SHA-256 do AAB. O build histórico de versionCode 1 é outro artefato e permanece com os limites de seu próprio recorte.

A confirmação de 04/12 não altera a data nem a versão desconhecida do relato histórico de 30/11: esse relato antecede a geração do build 2. O registro atual identifica um teste no build 2 sem atribuir a ele a data anterior. Também não comprova a leitura da revisão de HTML ainda em preparação no PR #361, já que o conteúdo da URL pode mudar independentemente do app.

**Situação:** a pendência de identificar a versão do teste de acesso recebe agora evidência por relato do operador e rastreabilidade documental. Continuam pendentes inspeção de permissões/rede/backup e SDKs do artefato na #79, confirmação operacional do suporte, revisão e publicação da atualização da política e vínculo/declarações pertinentes no Console (#177). Nenhum requisito de conformidade integral, resultado histórico ou issue é encerrado por este registro.

## Decisões e revisão de 04/12/2026 — conclusão da #176 em andamento

O operador confirmou nesta atividade:

- Nome público do desenvolvedor e responsabilidade de manutenção: decisões centralizadas em [identidade e propriedade, Seção 10.1](./identidade-e-propriedade.md#101-identidade-pública-e-manutenção-da-política--04122026), com confirmação do operador e revisão formal da equipe pendente.
- Público-alvo (substituído em 11/12/2026 por **a partir de 9 anos**): **estudantes a partir de 13 anos**, incluindo adolescentes e adultos, com foco em organização acadêmica, produtividade e gerenciamento de tarefas e rotinas.
- E-mail oficial de suporte: **suporte.orbity@gmail.com**. A confirmação do endereço não comprova recebimento de mensagem de teste ou acompanhamento da caixa; essas evidências continuam pendentes.

O HTML foi atualizado com essas decisões e com dados de conquistas, Cosmos e apresentação inicial, além das bibliotecas gráficas do recorte `4f98355a890d826297c3bb044f6614e513f403db`. O [complemento do inventário](./inventario-dados-sdks.md#complemento-de-04122026--preparação-da-conclusão-da-176) registra os campos e as 30 dependências diretas de execução resolvidas no lockfile. A seção de inscrição de testadores integrada em 02/12 foi preservada.

A faixa etária é decisão de produto; não comprova preenchimento de Público-alvo e conteúdo, classificação indicativa, enquadramento de todas as jurisdições ou aprovação no Play Console. Esses registros ficam na #177/#79. Foram consultadas em 04/12/2026 as fontes oficiais de [Dados do usuário](https://support.google.com/googleplay/android-developer/answer/10144311) e [Público-alvo e conteúdo](https://support.google.com/googleplay/android-developer/answer/9867159); não se presume dispensa de requisitos apenas pela idade mínima de 13 anos.

O relato do teste Android no versionCode 2 e a rastreabilidade do build constam no complemento acima. Ainda faltam confirmação operacional do suporte, verificação pertinente do artefato na #79 e revisão/publicação desta atualização. As limitações do artefato permanecem explícitas; nenhuma inspeção de binário, captura de tráfego, restauração, envio de e-mail ou alteração do Console foi realizada. A #176 permanece aberta.

## Decisões aprovadas pelo operador

- Hospedagem: GitHub Pages, em `https://orbita83.github.io/Orbity/privacidade/`.
- Contato: `suporte.orbity@gmail.com`, informado como criado, configurado e disponível; nenhum e-mail de teste foi enviado nesta tarefa.
- Responsabilidade de manutenção: consultar [identidade e propriedade, Seção 10.1](./identidade-e-propriedade.md#101-identidade-pública-e-manutenção-da-política--04122026); aprovação pelos revisores da equipe.
- Revisão a cada seis meses e sempre que mudarem práticas de dados, permissões, SDKs ou serviços externos.
- Processo: Issue → implementação → Pull Request → revisão → publicação.
- Histórico: commits, PRs e data da última atualização no texto. Mudanças relevantes devem ser comunicadas aos usuários; definir o canal na respectiva atualização, pois não existe comunicação automática implementada.

## Referência de dados e limites

Inspeção estática da `development` em `17c0c30ed488e88baef2045755446f84f93f9b31`, anterior às alterações desta tarefa. Essa base é posterior ao inventário do [#245](https://github.com/orbita83/Orbity/pull/245); não foi tratado como inventário atualizado do binário. A versão nominal `0.1.0` não comprova equivalência com o AAB histórico.

| Prática | Evidência na base | Conteúdo correspondente |
| --- | --- | --- |
| Nome e identificador do perfil persistidos | `src/di/persistence.ts`, `src/infra/datasources/sqliteProfileDataSource.ts`, migração v8 | Perfil local editável em SQLite; sem conta remota |
| Tarefas, rotinas, categorias e ocorrências | Migrações v2–v6 e adapters `sqliteTaskDataSource`, `sqliteRoutineDataSource`, `sqliteCategoryDataSource` | Campos, finalidade, exclusão física de tarefa/categoria e lógica de rotina |
| Sessões de foco | Migração v7, `sqliteFocusSessionDataSource.ts`, `focusUseCases.ts` | Alvo e cópia de título, fases, ciclos, duração, pausas e histórico; encerrar não equivale a excluir |
| Atividade e estrelas | Migrações v1/v5, adapters de atividade e estrelas | Sequência e progresso preservados; sem expiração automática |
| Lembretes locais | `expoNotificationService.ts`, `taskUseCases.ts`, `focusUseCases.ts`, `notificationUseCases.ts` | Permissão, título de tarefa/atividade em avisos de tarefa e de fim de ciclo/pausa, conteúdo visível e limites do cancelamento |
| SQLite sem SQLCipher configurado | `expoSqlExecutor.ts`, `app.json` | Sem alegação de criptografia própria |
| Rede, SDKs e backup | Busca por rede, analytics, tokens push, autenticação em código de produto; `package.json`, lockfile, `app.json`, `eas.json` | Ausência de integração explícita não prova ausência de transmissão nativa; artefato, manifesto e restauração continuam pendentes na #79 |
| Consulta da política | Caso de uso de privacidade e serviço de link desta entrega | Somente URL HTTPS fixa, sem dados do estudante ou query string |
| Site e suporte | Decisões do operador; HTML sem scripts/formulários/recursos remotos; políticas dos provedores | GitHub Pages recebe conexão; Gmail recebe mensagens voluntárias. Não foi feita auditoria das contas dos provedores |

Não foram realizados build, instalação Android, inspeção do AAB, captura de tráfego, teste de restauração ou acesso ao Play Console. Não foi presumida coleta zero. A política é conteúdo preparado para revisão, não certificação integral da LGPD ou de Segurança dos dados. Revisores devem confirmar a identificação jurídica aplicável ao responsável pelo tratamento, o enquadramento das bases legais e do público-alvo e os fatos ainda dependentes do artefato antes de usá-la na loja. Não foram inventados razão social, CNPJ, endereço, encarregado ou faixa etária.

## Sincronização com o inventário integrado

Em **29/11/2026**, a branch da #176 foi atualizada com `development` em `fe87b21`, que contém a integração do inventário pelo #245 (`8556e07`) e a correção de contraste do #285. Os conflitos do índice e da abertura da auditoria foram resolvidos preservando as duas entregas. As alterações de código recebidas desde `17c0c30` limitam-se ao contraste de controles de rotina e não mudam as práticas de dados descritas na política.

| Referência | Uso e diferenças |
| --- | --- |
| Inventário #245, `8de4d221` | Recorte histórico: perfil de fixture em memória; lembretes de tarefas; não inventaria sessões de foco posteriores |
| Implementação analisada pela #176, `17c0c30` | Perfil real persistido (migração v8), sessões de foco (v7) e avisos de fim de ciclo/pausa com título da atividade; fatos incorporados ao HTML |
| Base sincronizada, `fe87b21` | Integra o inventário e corrige contraste de botões de rotina; mantém os modelos, a persistência, os serviços e o lockfile analisados pela #176 |

Os documentos têm referências temporais diferentes, identificadas explicitamente. As tabelas históricas do inventário não foram reinterpretadas como comportamento atual nem substituem a inspeção do artefato de produção. GP17/GP18 e a #79 permanecem pendentes nos termos já registrados.

**Validação da sincronização em 29/11/2026:** lint, typecheck, Storybook, arquitetura (274 arquivos), ODS, geração/verificação do HTML, links dos quatro documentos e `git diff --check` aprovados. A suíte completa, executada em cópia limpa pela limitação local da #291, aprovou **84 suítes e 688 testes**, sem alterar a configuração nem excluir testes. As 26 resoluções de dependências diretas do inventário continuam iguais na base sincronizada. As dependências já instaladas foram reutilizadas; publicação, navegação externa e revisão humana continuam pendentes.

## Arquivos e acesso no app

- Texto público: [`site/privacidade/index.html`](../../site/privacidade/index.html), HTML sem autenticação, formulário ou scripts.
- Estilos: [`site/privacy.css`](../../site/privacy.css); valores do ODS gerados a partir de `src/view/theme/tokens.ts`, sem fonte remota.
- Gerador: `node scripts/build-privacy-site.mjs`, saída ignorada `.dev/privacy-site/`. Apenas essa pasta é enviada ao Pages, não `docs/`, `src/` ou arquivos privados.
- Verificação reproduzível: depois do gerador, executar `python scripts/verify-privacy-site.py` (Python 3, biblioteca padrão). Confere estrutura, âncoras, rótulos, assets, contato e correspondência da URL com o app; não acessa a rede nem substitui a validação externa.
- App: Perfil → Configurações → botão **Política de privacidade**, com indicação de navegador externo/internet, carregamento, prevenção de toques duplicados e mensagem de falha com endereço selecionável.
- O retorno continua levando ao Perfil. Não há rota nova nem solicitação extra de permissões.
- Componentes: `ScreenHeader` e `PrimaryButton`. Tokens: `color.surface`, `color.on-surface`, `color.on-surface-variant`, `font.title`, `font.body`, `space.md` e os tokens de botão/foco já existentes.

`Linking.openURL` só confirma a entrega ao sistema; não informa status HTTP, erro 404 ou carregamento da política no navegador. O app não mostra mensagem de sucesso ou de conformidade após essa entrega. A validação automatizada usa dublês; a navegação externa real continua pendente até publicação e teste em Android.

## Configuração manual exata do GitHub Pages

O conector não oferece administração do Pages; o controle do navegador foi interrompido e não foi reutilizado. Nenhuma configuração remota foi alterada nesta tarefa.

1. Um administrador deve abrir **Settings → Pages** no repositório `orbita83/Orbity` e conferir a configuração atual. Se já houver site ou domínio personalizado, não substituir sua origem: reconciliar o conteúdo e a configuração antes de executar este workflow, pois o deploy substitui o site publicado por todo o artefato gerado.
2. Sem site existente a preservar, em **Build and deployment → Source**, selecionar **GitHub Actions**. Não selecionar `/docs`, não publicar a raiz do repositório e não configurar domínio personalizado.
3. Em **Settings → Environments → github-pages**, permitir deployment da branch **development**. Preservar as proteções e os revisores existentes; caso haja aprovador obrigatório, aguardar seu aceite. Não desativar proteção para liberar deploy.
4. Conferir que a política da organização permite as actions oficiais usadas pelo workflow. As permissões mínimas declaradas são `contents: read` no build e `pages: write` + `id-token: write` no deploy; não é necessário token pessoal nem alterar permissões globais de outros workflows.
5. Após aprovação e merge manual deste PR em `development`, a alteração em `site/` dispara **Política de privacidade no Pages**. Nenhum merge é realizado pelo agente. O workflow só publica `development`, sem builds/publicações do app e sem disparo por PR.
6. Se o workflow falhar por Pages ainda não configurado, completar os passos anteriores e usar **Actions → execução correspondente → Re-run failed jobs**. O `workflow_dispatch` também foi preparado, mas o botão **Run workflow** só aparece quando o arquivo existir na branch padrão (`main`); não mudar a branch padrão nem antecipar uma release para contornar isso.
7. Em Pages, confirmar **Enforce HTTPS** habilitado quando disponível. A URL deve permanecer `https://orbita83.github.io/Orbity/privacidade/`.
8. Após deploy bem-sucedido, abrir essa URL em sessão sem autenticação e conferir HTTP 200, certificado HTTPS, texto correto, data, contato, estilos, links e leitura em tela estreita/zoom de 200%. Registrar URL da execução, SHA publicado e data do teste. Não usar apenas a conclusão do workflow como prova de conteúdo correto.
9. Testar Perfil → Configurações → Política em Android com internet e retorno ao app. Registrar versão/commit e evidências sanitizadas. Só depois reavaliar GP17/GP18. O vínculo no Console é responsabilidade da #177 e não é concluído por este deploy.

## Manutenção

A próxima revisão periódica está prevista para **28/05/2027**, antecipada se houver mudanças relevantes. Não foi criada automação de lembrete. Cada atualização deve abrir ou vincular uma Issue, conferir código/SDKs/permissões/artefato, editar o HTML e sua data, executar as validações, obter revisão em PR, integrar conforme governança e verificar a publicação. A aprovação do texto fica registrada no PR e a execução do Pages identifica o SHA publicado.

Ao mudar dados, permissões, SDKs ou serviços, revisar também a auditoria #79 e as declarações pertinentes da #177. Registrar na Issue/PR o meio de comunicação das mudanças relevantes e a evidência de execução; não presumir notificação ao usuário só porque o HTML foi atualizado.

## Evidências e situação dos requisitos

**Situação em 11/12/2026:** a página está publicada desde 30/11/2026 e o acesso pelo app foi testado no `0.1.0`, `versionCode 2`, por relato do operador. A revisão do texto para a versão 0.2.0 depende da aprovação e do merge do seu PR. O vínculo no Console continua na [#177](https://github.com/orbita83/Orbity/issues/177), e a avaliação de GP17 e GP18 segue na [#79](https://github.com/orbita83/Orbity/issues/79).

**Registro histórico de 28/11/2026, anterior à publicação:**

GP17 tem acesso implementado e testes com dublês; publicação e execução externa em Android ainda não comprovadas. GP18 tem HTML e URL definidos, mas publicação, adequação final e vínculo no Console ainda pendentes. Nenhum dos dois é marcado como atendido nesta entrega. A disponibilidade da URL não foi comprovada pela consulta web de 28/11/2026; isso não é diagnóstico de status HTTP específico.

Resultados dos comandos locais e SHA da implementação são consolidados no PR e no comentário de entrega da #176. Aprovação humana, publicação manual e validação externa permanecem necessárias para o fechamento.

### Validações locais de 28/11/2026

Ambiente de execução: Node **24.22.3**, npm **11.19.1**, versões temporárias no cache, sem alteração global nem dos manifestos/lockfile. A instalação inicial incompleta foi sincronizada por `npm ci --offline --no-audit --no-fund` após os downloads, com scripts e Husky habilitados; a consulta adicional de auditoria npm não é evidência desta entrega.

| Verificação | Resultado |
| --- | --- |
| `npm run lint` | Aprovado |
| `npm run typecheck` | Aprovado, com regeneração das rotas |
| `npm test -- --maxWorkers=2` | **84 suítes e 688 testes aprovados**, na cópia limpa descrita abaixo; inclui navegação Perfil → Configurações e entrega da URL a dublê de `Linking` |
| `npm run build-storybook` | Aprovado, incluindo as três histórias de Configurações; sem inspeção visual pelo navegador |
| `npm run lint:architecture` | 274 arquivos verificados, sem violações |
| `node tests/ods-theme.test.cjs` | Aprovado |
| `node scripts/verify-local-hooks.mjs` | Aprovado fora do sandbox após restrição Git/MSYS; verificou lint, arquitetura, mensagens e branches sem desabilitar hooks |
| Gerador + `python scripts/verify-privacy-site.py` | Aprovados: HTML, nove âncoras, rótulos, assets locais, tokens, contato e URL do app; sem recurso remoto automático |
| YAML do workflow e `git diff --check` | Aprovados |

Avisos não fatais de rotas extraneous nos testes e de shim/chunks do Storybook constam nos logs; não foram apresentados como falhas funcionais ou resolvidos fora do escopo. Não houve teste visual, leitor de tela, aparelho Android ou URL pública funcional. Resultados com dublês não aprovam GP17/GP18.

### Desvio local de validação

A tentativa de Jest na raiz detectou colisão com o worktree preexistente `.dev/worktrees/issue-79`. A configuração `jest.config.js` é a mesma da `development` e não foi alterada. O desvio fora do escopo está registrado na [#291](https://github.com/orbita83/Orbity/issues/291), classe B, relacionado à #227 (que tratou de `.claude/worktrees`). A tentativa foi interrompida e a suíte foi encaminhada para uma cópia limpa integral dos arquivos preparados, com a mesma configuração, todos os testes e as dependências do lockfile, sem flags de exclusão. Não foi alterado o worktree da #79. O resultado dessa execução é registrado no PR.

## Fontes consultadas em 28/11/2026

- [Google Play — Dados do usuário e política de privacidade](https://support.google.com/googleplay/android-developer/answer/10144311).
- [Google Play — Segurança dos dados](https://support.google.com/googleplay/android-developer/answer/10787469).
- [LGPD — texto oficial, especialmente arts. 6º, 7º, 9º, 14, 15–18 e 46](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm).
- [GitHub Pages — origem de publicação](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
- [GitHub Pages — workflows, permissões e ambiente](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
- [GitHub Actions — execução manual e exigência da branch padrão](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
- [GitHub — privacidade](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) e [Google — privacidade](https://policies.google.com/privacy).
- [React Native — abertura de links](https://reactnative.dev/docs/0.86/linking), versão usada pelo app nesta data.
- Atualização de 10/12/2026: com a migração para o React Native 0.88 ([PR #384](https://github.com/orbita83/Orbity/pull/384)), a página equivalente é [React Native 0.88 — abertura de links](https://reactnative.dev/docs/0.88/linking).
