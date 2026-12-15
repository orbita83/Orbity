# Inventário de dados e SDKs

> Origem: T0013 — [#79](https://github.com/orbita83/Orbity/issues/79). Inspeção estática em 25/11/2026 para revisão da equipe.

## Atualização de 14/12/2026 — tempo de estudo do Perfil ([#540](https://github.com/orbita83/Orbity/issues/540))

O campo `studyHours` do perfil, que no inventário histórico abaixo era um indicador fixo da fixture, foi substituído por `studyMinutes` no [PR #542](https://github.com/orbita83/Orbity/pull/542). O valor não é guardado: o `ProfileUseCases` o calcula a cada consulta, somando o `accumulated_focus_ms` das sessões de foco encerradas e o tempo da sessão ativa até agora, em minutos inteiros. As sessões de foco já constam no complemento de 04/12/2026; nenhum dado novo é coletado, persistido ou enviado. O inventário histórico continua com `studyHours`, que descreve o código de 25/11/2026.

## Atualização de 10/12/2026 — Expo SDK 58 ([#386](https://github.com/orbita83/Orbity/issues/386))

O app passou do Expo SDK 57 para o SDK 58 no [PR #384](https://github.com/orbita83/Orbity/pull/384) (React Native 0.88, `expo-notifications` 58, `expo-sqlite` 58, `react-native-webview` 14). As tabelas de versões das Seções "Dependências e renderização" e 4 foram atualizadas para o lockfile atual, e as verificações V05 e V07 foram refeitas nos pacotes do SDK 58. Resultado da revisão estática:

- **Novas dependências diretas:** `expo-asset` (peer obrigatório do `expo-audio`, sem permissões no manifesto) e `expo-audio`, já usado para efeitos curtos. Com o plugin configurado no `app.json`, o `expo-audio` não pede microfone; declara apenas `MODIFY_AUDIO_SETTINGS`, que não dá acesso a dados do estudante.
- **Notificações (V07):** o manifesto do `expo-notifications` 58 declara as mesmas permissões (`POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`) e o mesmo serviço de mensagens Firebase do SDK 57.
- **Backup (V05):** o `@expo/config-plugins` 58 mantém `allowBackup` padrão `true` quando o `app.json` não define o campo.
- **SQLite:** o `expo-sqlite` 58 continua escolhendo SQLCipher só com `expo.sqlite.useSQLCipher=true`, e o banco segue sem criptografia própria.

Nenhuma dessas mudanças altera os dados tratados pelo app, o texto da [política de privacidade](./politica-de-privacidade.md) ou as respostas de Segurança dos dados. Os limites das seções abaixo continuam valendo: é uma revisão do código e das bibliotecas instaladas, não do AAB.

## Complemento de 04/12/2026 — preparação da conclusão da #176

Inspeção estática da `development` em `4f98355a890d826297c3bb044f6614e513f403db`. Este complemento descreve código e lockfile desse commit; preserva o inventário histórico abaixo e não identifica o AAB instalado ou distribuído. As alterações locais de outra atividade Android não fazem parte deste recorte.

### Dados adicionados ou alterados desde o inventário histórico

| Grupo | Dados e finalidade observados | Persistência e retenção observadas | Evidência no recorte |
| --- | --- | --- | --- |
| Perfil | `id`, `name`; identificação e personalização local | SQLite, migração v8; substitui o adapter em memória do recorte histórico | `src/di/persistence.ts`, `src/infra/datasources/sqliteProfileDataSource.ts` |
| Sessões de foco | Identificador, tipo/id/título da atividade, duração, fase, estado, ciclos, tempos de início/fim/pausa, tempo acumulado e atualização | SQLite, migrações v7/v10; sem expiração automática ou operação de apagar histórico identificada no adapter | `src/infra/database/migrations.ts`, `src/infra/datasources/sqliteFocusSessionDataSource.ts` |
| Conquistas | Identificador da conquista, instante/data de desbloqueio; contagem diária de tarefas concluídas para avaliar conquistas | SQLite, migrações v9/v11; sem exclusão ou expiração automática identificada no adapter | `src/infra/datasources/sqliteAchievementDataSource.ts` |
| Cosmos | Estrela adquirida, constelação e custo líquido; mundo equipado. Saldo calculado com estrelas, foco e aquisições | SQLite, migração v10; sem expiração automática ou operação de excluir aquisições identificada no adapter. Não representa pagamento em dinheiro | `src/infra/datasources/sqliteCosmosDataSource.ts`, `src/di/persistence.ts` |
| Onboarding | Chave `onboarding_completed`, valor `true`; evitar repetir a apresentação inicial | SQLite, migração v11; sem prazo automático identificado | `src/infra/datasources/sqliteOnboardingDataSource.ts` |

A persistência de produção é composta em `src/di/persistence.ts`. A alternativa Cosmos em memória depende de `__DEV__` e de uma variável de desenvolvimento positiva; não é a persistência padrão de produção. Limpar os dados do aplicativo não comprova exclusão de backups do sistema ou mensagens de suporte.

### Dependências e renderização a incorporar à revisão

Versões atualizadas em 10/12/2026 para o `package-lock.json` da `development` após a migração para o Expo SDK 58 ([PR #384](https://github.com/orbita83/Orbity/pull/384)). `expo-build-properties` só configura o build e não entra nesta tabela.

| Dependência direta de execução | Versão resolvida no lockfile |
| --- | --- |
| `@expo/dom-webview` | `58.0.2` |
| `@expo/ui` | `58.1.1` |
| `@shopify/react-native-skia` | `2.14.0` |
| `expo` | `58.1.2` |
| `expo-asset` | `58.0.21` |
| `expo-audio` | `58.0.12` |
| `expo-constants` | `58.0.16` |
| `expo-dev-client` | `58.0.22` |
| `expo-device` | `58.0.5` |
| `expo-font` | `58.0.12` |
| `expo-glass-effect` | `58.0.6` |
| `expo-image` | `58.0.19` |
| `expo-keep-awake` | `58.0.4` |
| `expo-linking` | `58.0.17` |
| `expo-notifications` | `58.1.11` |
| `expo-router` | `58.0.35` |
| `expo-splash-screen` | `58.0.15` |
| `expo-sqlite` | `58.0.18` |
| `expo-status-bar` | `58.0.6` |
| `expo-symbols` | `58.0.5` |
| `expo-system-ui` | `58.0.7` |
| `react` | `19.3.0` |
| `react-dom` | `19.3.0` |
| `react-native` | `0.88.2` |
| `react-native-gesture-handler` | `3.3.0` |
| `react-native-reanimated` | `4.7.1` |
| `react-native-safe-area-context` | `5.11.1` |
| `react-native-screens` | `4.31.0` |
| `react-native-svg` | `15.16.0` |
| `react-native-web` | `0.21.4` |
| `react-native-webview` | `14.0.1` |
| `react-native-worklets` | `0.13.0` |
| `three` | `0.187.0` |

Skia é usado na renderização gráfica (`src/view/components/CosmicSkyCanvas.tsx`, `ProceduralPlanetCanvas.tsx`). Three.js e React Native WebView participam da cena de planetas (`src/view/planets/planet-scene.tsx`, `planetWebEntry.ts`). A WebView recebe HTML embutido e uma URL-base `https://orbity.local/`; a presença dessa URL-base não comprova uma requisição remota. A ponte recebe/envia mensagens da cena; o comportamento nativo e o tráfego efetivo continuam sujeitos à verificação do artefato.

A busca estática por `fetch`, `XMLHttpRequest`, `WebSocket` e URLs no código TS/TSX de produto, excluindo o bundle gerado, encontrou a URL pública da política e a URL-base da cena, sem integração explícita de backend de estudos identificada. Isso não certifica ausência de rede por bibliotecas, código gerado, desenvolvimento ou serviços do Android.

### Evidências ainda necessárias para concluir a #176

- Público-alvo confirmado pelo operador em 04/12: estudantes a partir de 13 anos, incluindo adolescentes e adultos. Para nome público e responsabilidade de manutenção, consultar a fonte única em [identidade e propriedade, Seção 10.1](./identidade-e-propriedade.md#101-identidade-pública-e-manutenção-da-política--04122026). As decisões foram aplicadas à revisão do HTML; revisão formal e publicação continuam pendentes.
- Confirmar recebimento de mensagem de teste e acompanhamento do canal de suporte; nenhum e-mail foi enviado nesta atividade.
- Revisar o HTML com os dados atuais acima, mantendo o conteúdo da inscrição de testadores já integrado em 02/12; conferir separadamente a operação desse formulário e dos provedores.
- O operador confirmou em 04/12 navegação da política no versionCode 2 (`0.1.0`). O [registro da política](./politica-de-privacidade.md#evidência-do-aab-versioncode-2-e-teste-da-política--04122026) identifica o build EAS e o checkout do Actions. A data exata desse teste e a identidade binária por hash não foram verificadas; não reatribuir a data do relato histórico de 30/11 ao build de 02/12.
- Revisar o artefato de referência e registrar o que foi comprovado sobre permissões, rede e backup na #79; retirar linguagem provisória da página pública apenas com fatos suficientes.
- Consolidar aprovação e critérios de aceitação. O vínculo no Play Console continua na #177 e não é declarado concluído por este levantamento.

## 1. Referência e limites

**Nota de integração de 29/11/2026 — #176:** este inventário preserva o recorte de 25/11/2026 descrito abaixo. A política do PR #292 considera uma implementação posterior, incluindo perfil persistido em SQLite, sessões de foco e avisos de fim de ciclo/pausa. Consulte a [comparação de referências](./politica-de-privacidade.md#sincronização-com-o-inventário-integrado) antes de reutilizar a linha de perfil em memória ou o levantamento de lembretes como descrição do app atual. Essa nota não certifica o AAB nem encerra as verificações de produção da #79.

Código e lockfile de referência: `8de4d221af25b35c355d707d429d97adf00778a4`, integrado à `development` pelo [PR #246](https://github.com/orbita83/Orbity/pull/246). A referência foi atualizada em 25/11/2026 após conferir o diff desde o recorte inicial `61daeb136d64c970236cc85354a7c092c1757582`: os modelos de dados, a persistência, o perfil e as notificações descritos abaixo permanecem aplicáveis nesse recorte; o lockfile atualiza o SQLite. Este é um inventário datado desse commit, não uma certificação de alterações posteriores na `development`. Aplicativo declarado como versão `0.1.0`, Android versionCode `1`. O número de versão não demonstra equivalência com o AAB histórico: seu commit de origem ainda precisa ser identificado. Este inventário complementa a [auditoria](./auditoria-google-play.md), principalmente GP16, GP19 e GP20; não reclassifica a conformidade integral do artefato.

Foram inspecionados modelos, migrações, composição de dependências, adapters SQLite, perfil em memória, notificações locais, casos de uso, configuração Expo/EAS e lockfile. Buscas em `src/` por chamadas de rede, URLs, tokens push, analytics, autenticação, armazenamento, exclusão e criptografia foram confrontadas com os arquivos relevantes. Testes, histórias e fixtures não são tratados como comportamento de produção; a fixture de perfil é explicitamente incluída porque o container de produção a instancia.

Não foram gerados builds nem executados prebuild, captura de tráfego, instalação ou inspeção do AAB. A instalação local de dependências não contém o manifesto de expo-notifications no caminho consultado, portanto sua análise nativa não foi apresentada como concluída. Versões abaixo são resoluções do lockfile, não versões comprovadas do binário.

## 2. Campos de dados e ciclo de vida

O banco local chama-se `orbity.db`, aberto por `createPersistence` via `ExpoSqlExecutor`. Não há prazo automático de expiração identificado nos adapters consultados. Exclusão lógica e remoção SQL não devem ser descritas como apagamento seguro de todos os vestígios ou cópias de backup.

| Grupo | Campos efetivamente definidos | Origem e finalidade | Local e destinatário identificado no código | Retenção e exclusão observadas | Evidência |
| --- | --- | --- | --- | --- | --- |
| Perfil | `id`, `name`, `streakDays`, `achievementsCount`, `studyHours` | Perfil inicial de fixture; usuário pode editar nome | Memória do processo, sem envio externo identificado | Nome alterado não é persistido pelo adapter; não confundir indicadores da fixture com métricas pessoais calculadas | [Perfil](../../src/model/entities/studentProfile.ts), [adapter](../../src/infra/datasources/memoryProfileDataSource.ts), [ViewModel](../../src/viewmodel/useProfileViewModel.ts) |
| Tarefas | `id`, `title`, `description`, `start_date`, `start_time`, `end_date`, `end_time`, `category`, `completed`, `pinned`, `created_at`, `updated_at`, `routine_id`, `position` | Conteúdo fornecido pelo estudante e metadados gerados; organizar tarefas e vínculos | SQLite no aparelho | `deleteMany` remove linhas selecionadas; sem prazo automático. Exclusão não implica apagar histórico de atividade e estrelas | [Migrações](../../src/infra/database/migrations.ts), [tarefas](../../src/infra/datasources/sqliteTaskDataSource.ts) |
| Rotinas | `id`, `title`, `description`, `icon`, `days`, `created_at`, `updated_at`, `deleted_at` | Conteúdo e dias escolhidos; organizar repetição de estudo | SQLite no aparelho | `markDeleted` preenche `deleted_at`; a linha permanece e pode ser restaurada. Não há purga automática identificada | [Rotinas](../../src/infra/datasources/sqliteRoutineDataSource.ts) |
| Ocorrências e marcações | `routine_occurrences`: `routine_id`, `local_date`, `completed_at`; `routine_task_checks`: `routine_id`, `task_id`, `local_date` | Registrar conclusão de rotina e tarefas em cada dia | SQLite no aparelho | Reabrir ocorrência remove marcações do dia; edição pode remover checks de tarefas excluídas. Não há prazo global identificado | [Migrações](../../src/infra/database/migrations.ts), [adapter](../../src/infra/datasources/sqliteRoutineDataSource.ts) |
| Atividade diária | `local_date`, `recorded_at` | Datas de atividade para sequência de estudos | SQLite no aparelho | Sem expiração ou operação de exclusão identificada no adapter | [Atividade](../../src/infra/datasources/sqliteDailyActivityDataSource.ts) |
| Estrelas | `id`, `source_type`, `event_key`, `earned_date`, `created_at` | Recompensas e idempotência; chaves podem incorporar datas de atividade | SQLite no aparelho | Sem expiração ou operação de exclusão identificada no adapter | [Estrelas](../../src/infra/datasources/sqliteStarDataSource.ts) |
| Categorias | `id`, `name`, `name_key`, `icon`, `is_default`, `created_at`, `updated_at` | Padrões e personalização do estudante; `name_key` normaliza o nome | SQLite no aparelho | Exclusão remove categoria, desvincula tarefas e altera ícones das rotinas para o geral; não remove as tarefas | [Categorias](../../src/infra/datasources/sqliteCategoryDataSource.ts) |
| Lembretes | Identificador derivado do id da tarefa, título, corpo com título da tarefa, horário de disparo, `route`, `taskId`, `__orbityTriggerAt`; status de permissão e canal | Avisar início de tarefa e abrir a tela pertinente | Serviço nativo de notificações do aparelho; conteúdo pode ser exibido na notificação | Agendar, listar e cancelar; reconciliação cancela lembretes órfãos; cancelamento não é comprovação de remoção de notificações já entregues | [Caso de uso](../../src/usecase/taskUseCases.ts), [serviço](../../src/infra/services/expoNotificationService.ts) |

Datas locais e instantes vêm do relógio do aparelho. Identificadores de tarefa, categoria, rotina e evento são identificadores internos de registros; não foram identificados como identificadores de publicidade ou de conta remota. Campos livres, como título, descrição, categoria e nome, podem conter informação pessoal escrita pelo estudante; não presumir conteúdo anônimo.

## 3. Rede, terceiros e permissões

No código de produto consultado, não foram encontradas chamadas explícitas a `fetch`, Axios, WebSocket ou XMLHttpRequest, URLs HTTP, obtenção de tokens Expo/FCM nem inicialização de SDK de analytics/Sentry/Firebase. Isso não equivale a ausência de transmissão por bibliotecas, módulos nativos, ferramentas de desenvolvimento ou backup do sistema.

O adapter de notificações chama APIs de permissão, canal, agendamento local, cancelamento, listagem e resposta. O payload do lembrete inclui o título da tarefa, portanto o sistema pode exibi-lo conforme as configurações do aparelho. Nenhum backend push foi identificado no código consultado. A capacidade do pacote de obter tokens remotos não significa que o aplicativo a utiliza.

O manifesto local de `expo-image` declara `INTERNET`, `ACCESS_NETWORK_STATE` e `READ_EXTERNAL_STORAGE` até API 32. Essas são declarações da biblioteca consultada, não a lista final de permissões do aplicativo. `app.json` contém plugins de Router, Splash Screen, SQLite e Notifications (desde 10/12/2026 também Audio, Asset, Build Properties e o plugin local de R8). Permissão de notificação e demais permissões finais devem ser conferidas no manifesto mesclado do artefato de referência.

O `eas-cli` saiu das dependências do projeto (#385); antes disso, o lockfile continha `@sentry/node` como dependência dele, o que não comprovava telemetria Sentry no aplicativo instalado. `expo-updates-interface` também aparece transitivamente; não comprova uma configuração ativa de atualizações remotas. Serviços de build e o aplicativo distribuído são escopos distintos.

## 4. Bibliotecas diretas

A tabela abaixo lista as dependências diretas de execução de `package.json`, com resolução de `package-lock.json`. `@expo/dom-webview`, `@shopify/react-native-skia`, `react-native-webview` e `three` foram incluídas em 10/12/2026 pela [#387](https://github.com/orbita83/Orbity/issues/387), com o uso conferido em `src/`. O agrupamento indica a área a verificar, não certifica ausência de coleta. Dependências transitivas Java/Gradle, código nativo e versões efetivamente incluídas exigem o artefato e seus logs.

| Biblioteca | Versão resolvida | Área de verificação |
| --- | --- | --- |
| `@expo/dom-webview` | `58.0.2` | Módulo nativo dos componentes DOM do Expo, também dependência do próprio `expo` e do `@expo/log-box` (sobreposição de erros de desenvolvimento). Sem importação nem componente `"use dom"` identificados em `src/`; o manifesto Android da biblioteca não declara permissões. Sem integração de envio de dados de produto identificada; inclusão no AAB não certificada. |
| `@expo/ui` | `58.1.1` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `@shopify/react-native-skia` | `2.14.0` | Renderização gráfica do céu e dos planetas (`src/view/components/CosmicSkyCanvas.tsx`, `ProceduralPlanetCanvas.tsx` e as variantes `.web.tsx`), desenhada no aparelho. O manifesto Android da biblioteca não declara permissões. Sem integração de envio de dados de produto identificada; comportamento nativo não certificado. |
| `expo` | `58.1.2` | Runtime e módulos nativos; avaliar composição e serviços efetivos do build. |
| `expo-asset` | `58.0.21` | Peer obrigatório do `expo-audio` desde o SDK 58; resolve arquivos de mídia empacotados. O manifesto Android da biblioteca não declara permissões. |
| `expo-audio` | `58.0.12` | Efeitos sonoros curtos (ADR-0006). O plugin, com `microphonePermission: false` e `recordAudioAndroid: false` no `app.json`, não pede `RECORD_AUDIO`; o manifesto da biblioteca e o plugin declaram `MODIFY_AUDIO_SETTINGS`. Sem gravação nem envio de dados identificados. |
| `expo-constants` | `58.0.16` | Metadados/configuração; também dependência de notifications; conferir uso transitivo. |
| `expo-dev-client` | `58.0.22` | Ferramentas de desenvolvimento; perfil development habilita developmentClient. Conferir conteúdo do production. |
| `expo-device` | `58.0.5` | Declarada, sem importação identificada em src; conferir inclusão e uso transitivo no binário. |
| `expo-font` | `58.0.12` | Fontes; verificar se os recursos efetivos são locais ou remotos no artefato. |
| `expo-glass-effect` | `58.0.6` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `expo-image` | `58.0.19` | Manifesto local declara rede e leitura legada de armazenamento; não prova solicitação no app. |
| `expo-keep-awake` | `58.0.4` | Mantém a tela acesa durante o foco em execução no Modo Foco, pelo serviço `src/infra/services/expoKeepAwakeService.ts` (ADR-0005). Não lê nem grava dados do estudante. O manifesto Android da biblioteca não declara permissões, e no relatório do manifest merger do Prebuild de 10/12/2026 (E13 da [auditoria](./auditoria-google-play.md)) nenhuma permissão tem origem nele. Inclusão no AAB não certificada. |
| `expo-linking` | `58.0.17` | Integração de links/rotas; sem URL HTTP de produto encontrada na busca. |
| `expo-notifications` | `58.1.11` | Adapter local ativo; conferir manifesto, módulos e comportamento nativo. |
| `expo-router` | `58.0.35` | Entrada e navegação ativas; conferir integrações transitivas. |
| `expo-splash-screen` | `58.0.15` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `expo-sqlite` | `58.0.18` | Persistência local utilizada pelo executor; conferir backup e proteção do banco. Atualização integrada pelo [PR #246](https://github.com/orbita83/Orbity/pull/246), que registra a correção dos binários para as quatro ABIs; não comprova a versão incluída no AAB histórico. |
| `expo-status-bar` | `58.0.6` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `expo-symbols` | `58.0.5` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `expo-system-ui` | `58.0.7` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `react` | `19.3.0` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `react-dom` | `19.3.0` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `react-native` | `0.88.2` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `react-native-gesture-handler` | `3.3.0` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `react-native-reanimated` | `4.7.1` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `react-native-safe-area-context` | `5.11.1` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `react-native-screens` | `4.31.0` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `react-native-svg` | `15.16.0` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `react-native-web` | `0.21.4` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `react-native-webview` | `14.0.1` | Exibe a cena 3D dos planetas (`src/view/planets/planet-scene.tsx`) a partir de HTML embutido no app (`planetSceneHtml.ts`, gerado por `scripts/build-planet-bundle.mjs`), com a URL-base `https://orbity.local/`, JavaScript ativo e troca de mensagens pela ponte `onMessage`/`postMessage`. A URL-base não comprova requisição remota, e a busca no HTML gerado não encontrou `fetch`, `XMLHttpRequest` nem `WebSocket`. O manifesto da biblioteca declara um `FileProvider` interno e consultas de intents de pagamento do Chromium, sem permissões. A WebView do sistema e o tráfego efetivo continuam sujeitos à verificação do artefato. |
| `react-native-worklets` | `0.13.0` | Interface, renderização, gestos ou suporte de plataforma; sem integração de envio de dados de produto identificada na busca. Inclusão e comportamento nativo não certificados. |
| `three` | `0.187.0` | Constrói a cena 3D dos planetas (`src/view/planets/mountPlanetCanvas.ts`, `planetBuilder.ts` e `planetTextures.ts`, com texturas procedurais) e entra no HTML embutido da WebView. Sem carregamento de recursos remotos identificado no código nem chamadas de rede no HTML gerado. Sem coleta de dados identificada; não certifica o comportamento no artefato. |

## 5. Proteção, backup e exclusão

O executor abre o SQLite sem chave ou pragma de criptografia identificado; o plugin não configura `useSQLCipher` em `app.json`. Não afirmar criptografia própria do banco nem criptografia de tráfego sem evidência. A documentação Expo descreve SQLCipher como configuração específica, separada do uso básico do SQLite.

A configuração consultada não define `allowBackup`, `dataExtractionRules` ou exclusões de backup. A documentação Android descreve backup automático e regras de inclusão de bancos em condições aplicáveis. É necessário inspecionar o manifesto e as regras efetivas do build, versão do Android e transferência entre aparelhos antes de afirmar que os dados permanecem exclusivamente no dispositivo ou são eliminados definitivamente com a desinstalação.

Não foi identificado fluxo de criação de conta remota no recorte consultado. O perfil local não deve ser descrito como conta de autenticação. Também não foi identificada ação geral de apagar todos os dados no código de produto. Não prometer exclusão completa, prazo de retenção, contato de privacidade ou procedimento de solicitação até a equipe definir e validar esses pontos na #176.

## 6. Pendências para fechar o inventário de produção

| Pendência | Próxima ação verificável | Responsável pelo encaminhamento |
| --- | --- | --- |
| Correspondência com o AAB | Identificar commit e lockfile do build; comparar com este recorte e inspecionar manifesto, módulos e dependências nativas | Responsável Expo/EAS, com coordenação da #79 |
| Bibliotecas e rede em produção | Revisar comportamento e documentos dos SDKs incluídos; observar tráfego e inicialização no artefato autorizado | Equipe técnica da #79 |
| Backup e proteção | Conferir regras efetivas e comportamento de restauração; registrar proteção comprovada sem presumir SQLCipher | Equipe técnica da #79 |
| Retenção e exclusão | Aprovar o texto que distingue remoção de tarefa, exclusão lógica de rotina, histórico remanescente e cópias do sistema | Equipe de produto e #176 |
| Conteúdo e contato público | Definir responsável pela política, hospedagem, contato e revisão do texto com base neste inventário | Equipe da #176 |
| Declarações Play | Classificar tipos de dados e exceções conforme comportamento comprovado, incluindo SDKs; revisar antes de preencher | Titular e equipe na #177, usando conclusões da #79 |

Para Segurança dos dados, a fonte oficial distingue processamento somente no aparelho de transmissão para fora dele e exige considerar bibliotecas/SDKs. A tabela de campos é insumo para essa avaliação, não uma resposta pronta de “nenhuma coleta”. GP16 e GP19 permanecem pendentes quanto à produção até as lacunas pertinentes serem verificadas. A #176 pode usar os fatos locais para preparar o texto, explicitando o que ainda precisa de confirmação; este documento não conclui a #79 inteira.

## 7. Fontes e verificação documental

Fontes oficiais consultadas em 25/11/2026 nas páginas da Expo SDK 57, mantidas abaixo como registro dessa data. Na revisão de 10/12/2026 (#386), as páginas equivalentes da Expo SDK 58, versão instalada após o PR #384, foram consultadas e acrescentadas.

- [Google Play — Segurança dos dados](https://support.google.com/googleplay/android-developer/answer/10787469).
- 25/11/2026: [Expo SDK 57 — Notifications](https://docs.expo.dev/versions/v57.0.0/sdk/notifications/).
- 25/11/2026: [Expo SDK 57 — SQLite](https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/).
- 10/12/2026: [Expo SDK 58 — Notifications](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/).
- 10/12/2026: [Expo SDK 58 — SQLite](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/).
- 10/12/2026: [Expo SDK 58 — Audio](https://docs.expo.dev/versions/v58.0.0/sdk/audio/).
- 10/12/2026: [Expo SDK 58 — Asset](https://docs.expo.dev/versions/v58.0.0/sdk/asset/).
- [Android — Auto Backup](https://developer.android.com/identity/data/autobackup).

Evidências locais adicionais: [composição](../../src/di/container.ts), [persistência](../../src/di/persistence.ts), [executor](../../src/infra/database/expoSqlExecutor.ts), [configuração](../../app.json), [perfis EAS](../../eas.json), [dependências declaradas](../../package.json) e [resoluções](../../package-lock.json).

Revisão humana e aprovação pendentes. Nenhuma prática de dados, biblioteca, permissão ou configuração foi alterada nesta entrega.

## 8. Registro de trabalho local — não serve como evidência de produção

Verificação de 25/11/2026, sem executar build, instalação ou geração nativa. V04 a V08 registram observações do ambiente local e de fontes de biblioteca, sem proveniência comprovada do artefato de produção. Não usar esses itens como evidência de produção, para concluir GP16/GP19 ou para preencher declarações de Segurança dos dados; primeiro reproduzir e verificar no artefato identificado. Os achados abaixo não alteram o recorte versionado da Seção 1: arquivos locais ignorados podem ser anteriores e não representam automaticamente esse commit.

| ID | Verificação | Resultado e limite |
| --- | --- | --- |
| V01 | AAB/APK existente no workspace | Busca incluindo arquivos ignorados, excluindo dependências, metadados Git e worktrees de outras atividades, não encontrou AAB ou APK. Nenhum binário foi inspecionado. |
| V02 | Consulta do build histórico no EAS | A página do build de produção registrada na documentação não foi acessível pela ferramenta web. O CLI local, em consulta `whoami --non-interactive`, retornou `Not logged in`. Não foi realizado login nem solicitado token; commit de origem, hash e dependências do AAB permanecem desconhecidos. |
| V03 | Evidência de execução GitHub Actions | Consulta à coleção de runs com evento `workflow_dispatch` retornou zero execuções. Isso não nega builds solicitados diretamente no EAS e não fornece o commit de origem do AAB histórico. |
| V04 | Backup no projeto nativo local preexistente | `android/app/src/main/AndroidManifest.xml` contém `android:allowBackup="true"`; manifesto mesclado `debug/processDebugManifest` também. Datas locais de modificação: 16/11 e 18/11/2026 respectivamente. Nenhum é versionado; não há proveniência suficiente para atribuí-los ao AAB ou ao código atual. Nenhuma regra `dataExtractionRules` ou `fullBackupContent` foi encontrada nos XML de fonte e manifestos mesclados consultados. |
| V05 | Origem potencial de backup | O plugin instalado `@expo/config-plugins` 58.0.14 (usado pelo `@expo/cli` do SDK 58; em 25/11 era o 57.0.10), arquivo `build/android/AllowBackup.js`, usa `config.android?.allowBackup ?? true`. A ausência do campo no app.json não significa backup desabilitado. O resultado do plugin não substitui a inspeção do manifesto final de produção. |
| V06 | Criptografia SQLite no ambiente local | `expo-sqlite/android/build.gradle` seleciona SQLCipher somente quando `expo.sqlite.useSQLCipher` é `true`; a propriedade não foi encontrada em `android/gradle.properties`, e não há chave/pragma no executor da aplicação. Não foi comprovada criptografia SQLCipher no AAB. |
| V07 | Componentes remotos de Notifications | O manifesto oficial da branch SDK 58, igual ao instalado em `node_modules/expo-notifications` 58.1.11 e ao da SDK 57 consultado em 25/11, declara `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED` e serviço de mensagens Firebase. É uma fonte de biblioteca, não o pacote exato resolvido nem manifesto do build. A busca no código do app não identificou obtenção de tokens push; não se conclui ausência de componentes ou comunicação nativa só por isso. |
| V08 | Debug e produção | O manifesto mesclado local inclui Dev Launcher e componentes ML Kit/Firebase e marca Expo Updates como desabilitado. Esses componentes de debug não foram atribuídos ao AAB production nem classificados automaticamente como coleta do produto. |

Fontes adicionais consultadas nesta data: [manifesto oficial de Notifications na SDK 58](https://github.com/expo/expo/blob/sdk-58/packages/expo-notifications/android/src/main/AndroidManifest.xml) (reconsultado em 10/12/2026; em 25/11 foi usada a [branch SDK 57](https://github.com/expo/expo/blob/sdk-57/packages/expo-notifications/android/src/main/AndroidManifest.xml)) e [coleção de execuções manuais do repositório](https://api.github.com/repos/orbita83/Orbity/actions/runs?per_page=10&event=workflow_dispatch). As constatações dos arquivos instalados e do projeto Android local são evidências específicas deste ambiente; reproduzir na referência de build antes de usá-las para declarações de produção.

**Próxima entrada necessária:** o proprietário Expo/EAS deve disponibilizar, por canal privado autorizado, o AAB existente e seus metadados sanitizados (commit de origem, perfil e identificação do build), sem tokens ou credenciais. Com o arquivo será possível calcular hash, listar manifesto/permissões e módulos e comparar o código de origem. A análise de tráfego e restauração continua dependente de um ambiente de execução representativo e não foi realizada. O inventário está concluído quanto aos campos do código consultado, mas a verificação do artefato permanece pendente; nenhuma resposta de Segurança dos dados foi aprovada.
