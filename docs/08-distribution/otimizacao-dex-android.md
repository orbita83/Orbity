# Otimização DEX Android

> Origem: [#356](https://github.com/orbita83/Orbity/issues/356). Diagnóstico iniciado em 03/12/2026.

## Linha de base e rastreabilidade

Dados de **Ver pacote afetado** relatados pelo operador: `2.aab`, `versionCode 2`, `versionName 0.1.0`, upload em 02/12/2026 às 21:47 (horário informado pelo operador), ativo, 32,8 MB para novas instalações, API de destino 36, mínima 24, suporte a páginas de 16 KB confirmado e ofuscação de 1%. Limite apresentado: 25%, prazo em fevereiro de 2027. O AAB não foi inspecionado nesta etapa.

Os [logs do job de produção da execução #7](https://github.com/orbita83/Orbity/actions/runs/46951637083/job/143714381976) confirmam:

- Checkout `353ddff3ef8cead35e038e8e22ba50c2c951d69a`, branch `development`.
- Incremento de `versionCode` de 1 para 2 em 02/12/2026 às 19:27 UTC.
- Build EAS [`b5e1f31c-57e4-44b0-91fb-c0b8d0b1ab00`](https://expo.dev/accounts/mailsons/projects/orbity/builds/b5e1f31c-57e4-44b0-91fb-c0b8d0b1ab00), perfil `production`, resultado `FINISHED` às 21:27 UTC.

A cadeia relaciona o build ao número 2 informado no Console. A equivalência binária do arquivo enviado ainda requer confronto do AAB e SHA-256. O SHA acima é o checkout confirmado no Actions.

## Diagnóstico e configuração

O projeto utiliza CNG: `android/` não é versionado. Na base `4f98355`, não havia configuração de minificação em `app.json` nem dependência direta de `expo-build-properties`. Um Prebuild Android isolado confirmou `android.enableMinifyInReleaseBuilds` com fallback `false`, redução de recursos com fallback `false` e `proguardFiles` usando `proguard-android.txt` e `proguard-rules.pro`.

Isso comprova que a configuração atual gera release sem R8 habilitado. Comprovar a causa no pacote distribuído ainda requer seu AAB e logs Gradle históricos.

A fonte de verdade da correção é `app.json`: `expo-build-properties` habilita `enableMinifyInReleaseBuilds` e `enableShrinkResourcesInReleaseBuilds`. R8 trata Java/Kotlin e dependências DEX; redução de recursos é complementar e Metro/Hermes não substituem R8.

O plugin local `scripts/with-android-r8.cjs` seleciona `proguard-android-optimize.txt`, pois o arquivo padrão antigo desativa otimizações. A partir do Expo SDK 58, o template Android já usa `proguard-android-optimize.txt` e `android.enableMinifyInReleaseBuilds=true`; o plugin passa a não alterar o arquivo e continua como verificação do template. É idempotente e interrompe o Prebuild se o template não contiver exatamente uma chamada reconhecida ou deixar de usar Groovy. As regras específicas do template/bibliotecas são preservadas, sem novas regras amplas de retenção ou supressão.

`preview` e `production` usam release e recebem a configuração; `development` continua com development client/debug. Identidade, assinatura e versões seguem seus documentos de origem.

## Validação e evidências necessárias

1. Executar `npm ci`, lint, tipos, Jest, arquitetura e verificação dos hooks; conferir sincronia do lockfile com o npm do projeto.
2. Executar Prebuild Android em cópia isolada: conferir as duas propriedades `true`, `proguard-android-optimize.txt`, identidade e regras específicas. Repetir para verificar idempotência. Não versionar arquivos nativos gerados.
3. Após revisão/integração, gerar release pelo [fluxo autorizado](./build-sob-demanda.md). Conferir a tarefa R8 da variante release nos logs, sem `SKIPPED`/`NO-SOURCE` indevidos; registrar AGP/R8 efetivos. Analisar regras consolidadas se o indicador continuar baixo.
4. Preservar `android/app/build/outputs/mapping/release/mapping.txt` e relatórios disponíveis (`configuration.txt`, `usage.txt`, `seeds.txt`) em armazenamento autorizado, vinculados a build ID, commit, versão e SHA-256 do AAB. Conferir metadados de desofuscação no AAB e Console. Não versionar artefatos ou credenciais.
5. Validar release em Android: instalação limpa, atualização com assinatura compatível e preservação de dados, início a frio, splash, navegação, tarefas/rotinas, perfil, foco, SQLite após reiniciar, notificações/permissões, política externa e integrações Skia/Reanimated/WebView. Registrar aparelho, API, build e resultados. Testes JavaScript não substituem essa execução.
6. Comparar tamanho DEX/AAB e indicadores com o pacote 2. Com aprovação de submissão, enviar à mesma faixa fechada, preservando participantes e continuidade. Conferir `versionCode` crescente e, após processamento, ofuscação de pelo menos 25% e demais limites aplicáveis. Registrar evidência datada antes de considerar o alerta resolvido.

## Pendências

- Recuperar AAB 2 e logs Gradle por acesso autorizado; conferir hash e configuração histórica.
- Registrar release corrigido, relatórios R8, validação Android e comparação antes/depois.
- Registrar aprovação do envio e resultado do Console; manter #356 aberta até comprovar os critérios correspondentes.

## Referências

- [Expo SDK 57 — BuildProperties](https://docs.expo.dev/versions/v57.0.0/sdk/build-properties/).
- [Android — Ativar R8](https://developer.android.com/topic/performance/app-optimization/enable-app-optimization).
- [Android vitals — Otimização DEX](https://developer.android.com/google/play/vitals/code-optimization).
- [Identidade](./identidade-e-propriedade.md), [versionamento](./versionamento-do-app.md) e [submissão](./submissao-google-play.md).
