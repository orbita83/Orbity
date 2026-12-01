# Preparação administrativa do Google Play Console

> Origem: [#177](https://github.com/orbita83/Orbity/issues/177). Registro iniciado em 24/11/2026.

## 1. Estado da execução

**Entrega parcial; cadastro inicial criado pelo titular e conferido em 01/12/2026, em rascunho.** Base documental desta atualização: commit `1048b13ca0c5a5b1257d3fb333a68928fb489fea` da `development`. O recorte inicial de 24/11/2026 utilizou `61daeb136d64c970236cc85354a7c092c1757582`. Este registro acompanha execução e evidências; as decisões administrativas permanecem exclusivamente em [identidade e propriedade](./identidade-e-propriedade.md).

A #177 relata conta pessoal. Segundo relato do titular registrado nesta preparação, a conta exibia notificação de identidade verificada em 19 de novembro e a verificação do dispositivo Android foi concluída em 25/11/2026. Esses resultados não possuem captura sanitizada acessível aos revisores e são tratados somente como relato do titular. A data de criação da conta continuava sem confirmação nesse recorte histórico. O adiamento da criação em 25/11/2026 foi superado: em 01/12/2026, o titular informou a criação e a inspeção autenticada confirmou o nome e o pacote aprovados no documento central, com estado **Rascunho**. A conta foi exibida como pessoal. O painel mostrou exigência de teste fechado, zero testadores participantes e solicitação de produção desabilitada. A data de criação da conta continua desconhecida. A inspeção não comprovou os demais campos salvos, identidade ou dispositivo; não houve envio de build, convite, teste distribuído ou publicação pelo agente.

Este trabalho termina na preparação administrativa. Não criar versões, enviar APK/AAB, iniciar testes distribuídos, solicitar acesso à produção ou publicar. O procedimento futuro de submissão continua em [submissao-google-play.md](./submissao-google-play.md), sem duplicação aqui.

## 2. Execução com o titular

| Etapa | Ação e evidência esperada | Situação atualizada em 01/12/2026 | Responsável pela próxima ação |
| --- | --- | --- | --- |
| Titularidade | Revisar a proposta da Seção 5.4 do documento de identidade; registrar aprovação do PR antes de substituir decisões vigentes | Atualização aprovada e integrada pelo PR #244 em 25/11/2026; histórico preservado no documento central | Equipe Orbity |
| Aprovação de releases/submissões | Confirmar separadamente quem exerce o papel; registrar eventual mudança por revisão | Confirmação separada da titularidade, aprovada e integrada pelo PR #244; preservadas as revisões formais de release | Equipe Orbity |
| Identidade | Conferir status e data no Console; registrar referência sanitizada da notificação | Relato do titular sobre notificação de identidade verificada em 19 de novembro; sem captura sanitizada acessível | Titular informado na #177 |
| Conta | Conferir tipo, data de criação e restrições na conta; registrar resumo sem dados pessoais | Tipo pessoal observado no Console em 01/12/2026; data de criação e demais restrições ainda não conferidas | Titular informado na #177 |
| Dispositivo | Registrar a confirmação do titular e complementar com referência sanitizada do resultado para revisão | Conclusão confirmada pelo titular em 25/11/2026; sem imagem do resultado | Titular informado na #177 |
| Cadastro inicial | Conferir identidade aprovada, decisões da Seção 3 e declarações exibidas antes de criar; registrar nome, status e data | Cadastro criado pelo titular e observado em 01/12/2026: nome e pacote conforme documento central, estado Rascunho (P177-05); demais campos salvos não conferidos | Titular e equipe |
| Acessos | Definir integrantes, tarefas, permissões por app e validade; seguir solicitação da Seção 8.1 do documento de identidade e convite oficial | Sem lista aprovada; nenhum convite enviado | Titular e equipe |
| Ficha | Revisar materiais da Seção 3 e preencher somente informações confirmadas | Textos propostos na Seção 3.1; imagens aprovadas na #197; campos ainda não conferidos ou salvos pelo agente | Equipe Orbity |
| Privacidade | Conferir URL pública e conteúdo revisado da #176 antes de vincular | Publicação e aprovação do operador registradas na #176; pendências da revisão preservadas; vínculo no Console não conferido | Equipe Orbity |
| Conteúdo e dados | Basear cada resposta no inventário e nas conclusões da #79, incluindo SDKs | Inventário parcial; não preencher respostas por suposição | Equipe, com apoio de @MailsonSousa88 |
| Testes e produção | Conferir requisitos segundo data/tipo da conta e registrar situação exibida; apenas identificar próximos passos | Painel exige 12 testadores por 14 dias; zero participantes e solicitação desabilitada em 01/12/2026 (P177-06); execução adiada até terminar a versão, por decisão do operador | Titular informado na #177 |

A verificação de dispositivo requer ação do titular em aparelho físico compatível; a fonte oficial indica Android 10 ou superior, sem root. A verificação de identidade não substitui essa etapa.

Na criação do aplicativo, revisar nome, pacote quando solicitado, idioma, tipo app/jogo, gratuito/pago, contato e declarações apresentadas. Usar apenas identidade já aprovada no documento central. Idioma, preço e contato público devem ser confirmados pela equipe; não derivar contato de dados pessoais do titular. Distinguir campos salvos de campos indisponíveis ou dependentes do primeiro artefato, sem enviar um build para desbloqueá-los nesta tarefa.

## 3. Materiais e declarações a revisar

| Item | Preparação necessária | Dependência para concluir |
| --- | --- | --- |
| Idioma, categoria e contato | Confirmar idioma principal, categoria, e-mail de suporte autorizado e responsável pelo atendimento | Decisão da equipe |
| Nome e descrições | Usar nome aprovado; redigir descrições restritas às funcionalidades disponíveis no commit de referência | Revisão do produto |
| Ícone, imagens e capturas | Conferir especificações vigentes da ficha; capturar a versão real, sem dados pessoais ou promessas de recursos futuros | Materiais e revisão visual da equipe |
| Política de privacidade | Conferir acesso público, conteúdo e versão; registrar URL e data da verificação | #176 |
| Segurança dos dados | Revisar coleta, compartilhamento, SDKs, proteção, retenção e exclusão; manter rastreabilidade das respostas | Inventário da #79 |
| Classificação e público-alvo | Responder questionários com base no conteúdo e público decididos; avaliar requisitos de crianças/famílias quando aplicáveis | Equipe e #79 |
| Anúncios, acesso do revisor e permissões | Conferir comportamento real e manifesto; justificar respostas e requisitos específicos | #79 e artefato pertinente da #78 |

Os materiais visuais foram aprovados pela equipe na [#197](https://github.com/orbita83/Orbity/issues/197#issuecomment-7176754691), encerrada em 25/11/2026. A aprovação não comprova correspondência das capturas antigas com a versão final: reconferir após o fechamento da versão. Os textos abaixo e as declarações ainda exigem revisão; não estão apresentados como salvos no Console. Campos que o Console não disponibilizar devem ser registrados como indisponíveis, com motivo e próxima ação; não como atendidos.

### 3.1. Proposta de ficha em pt-BR

Rascunho editorial para revisão da equipe, sem gravação no Console. Nome e pacote seguem o documento central de identidade; idioma e gratuidade salvos na criação ainda precisam ser conferidos. Categoria sugerida: **Educação**. Contato público já autorizado na #176: `suporte.orbity@gmail.com`; recebimento e monitoramento ainda precisam de confirmação.

**Descrição curta proposta** (limite oficial: 80 caracteres):

> Organize tarefas e rotinas de estudo e acompanhe seu progresso no seu ritmo.

**Descrição completa proposta** (limite oficial: 4.000 caracteres):

> Organize seus estudos no seu ritmo com o Orbity.
>
> Crie tarefas, defina datas e horários e organize suas atividades por categorias. Monte rotinas para os dias da semana e acompanhe a conclusão de cada etapa.
>
> Use o Modo Foco para alternar períodos de estudo e pausas. Consulte seu progresso e sua sequência de dias de estudo em uma experiência com tema cósmico e mensagens acolhedoras.
>
> Os lembretes locais ajudam a acompanhar tarefas com horário, conforme as permissões e configurações do seu aparelho.
>
> Consulte a política de privacidade pelo aplicativo para conhecer as práticas de dados e o canal de contato da equipe.

Base de conferência: contratos de tarefas e rotinas, tela do Modo Foco e acesso à política no commit de referência desta atualização. Não anuncia Cosmos, conquistas, compartilhamento, backup ou onboarding ainda pendentes. Revalidar todas as afirmações contra o build final antes de usar a ficha para distribuição.

**Demais campos:**

| Campo | Preparação / decisão necessária | Responsável |
| --- | --- | --- |
| Nome público do desenvolvedor | Conferir o nome exibido na conta e decidir a identificação correspondente na política; não deduzir do usuário GitHub | Titular e equipe |
| Público-alvo e faixa etária | Decidir e revisar o enquadramento antes de responder o questionário | Equipe, #176 e #79 |
| Classificação indicativa | Responder com base no conteúdo da versão final; não escolher classificação por estimativa | Titular e equipe |
| Segurança dos dados e permissões | Confrontar inventário, SDKs e manifesto com o AAB final | Equipe técnica, #79 |
| Acesso do revisor e anúncios | Preparar com base no comportamento efetivo do build final; não salvar declaração por suposição | Titular e equipe |
| Imagens | Arquivos de `store/google-play/` aprovados na #197; reconferir fidelidade às telas finais antes do envio | Equipe |
| Usuários e permissões | Aprovar lista, tarefas e duração pelo fluxo de acesso do documento central; nenhum convite nesta atualização | Titular e equipe |

## 4. Testes e acesso à produção

A fonte oficial consultada em 24/11/2026 informa que contas pessoais criadas após 13/11/2023 precisam de teste fechado com pelo menos 12 testadores inscritos continuamente por 14 dias antes de solicitar acesso à produção. Não aplicar nem dispensar o requisito sem confirmar a data da conta e as condições exibidas no Console. Cumprir o teste não equivale a aprovação automática do acesso.

Em 01/12/2026, o painel autenticado do app exibiu explicitamente a exigência de publicar teste fechado, obter pelo menos 12 participantes continuamente por 14 dias, zero participantes e o botão de solicitação de produção desabilitado. Isso comprova o enquadramento exibido para o app, sem inferir a data da conta. O operador determinou que os testes aguardem a conclusão da versão.

Esta tarefa apenas registra o enquadramento e os próximos passos. Executar o teste, convidar testadores ou solicitar produção permanece fora de seu escopo.

## 5. Evidências e retorno à auditoria

Para cada etapa executada, registrar: identificador da evidência, data, executor por usuário GitHub, tela/escopo, resultado, referência sanitizada recuperável pelos autorizados, pendência, próxima ação e responsável. Não armazenar documentos pessoais, credenciais, dados financeiros, contatos privados ou nomes de testadores neste repositório.

| Evidência | Data | Escopo e resultado | Limite |
| --- | --- | --- | --- |
| P177-01 | 24/11/2026 | Consulta da #177: titularidade e identidade verificada relatadas; titularidade e aprovação de releases/submissões registradas no [comentário da #177](https://github.com/orbita83/Orbity/issues/177#issuecomment-7150606156) e na Seção 5.4 do documento central | Relato administrativo recuperável na issue; sem inspeção autenticada e aguardando revisão do PR |
| P177-02 | 24/11/2026 | Fontes oficiais abaixo consultadas para preparar cadastro, dispositivo e enquadramento de testes | Requisitos documentais; não comprovam cumprimento pela conta |
| P177-03 | 24/11/2026 | Relato do titular: conta pessoal, ausência de apps cadastrados e notificação de identidade verificada em 19 de novembro | Sem captura sanitizada recuperável pelos revisores; somente relato, sem comprovação independente de dispositivo ou acesso à produção |
| P177-04 | 25/11/2026 | Relato do titular: verificação Android do dispositivo concluída | Confirmação do titular; sem imagem do resultado ou inspeção autenticada independente |

| P177-05 | 01/12/2026 | Titular informou criação; agente observou na lista de apps o nome e o pacote aprovados, atualização em 01/12/2026 e estado Rascunho | Observação autenticada nesta sessão; sem captura sanitizada anexada ao repositório. Revisor autorizado pode reconferir na conta, em Página inicial → Orbity. Não comprova demais campos ou artefato |
| P177-06 | 01/12/2026 | Agente observou em Orbity → Painel: exigência de teste fechado com 12 participantes por 14 dias, zero participantes e solicitação de produção desabilitada | Sem captura sanitizada anexada; revisor autorizado pode reconferir no painel. Data da conta não identificada. Nenhum teste iniciado |
| P177-07 | 01/12/2026 | Reconferidos aprovação e merge do PR #244 e encerramento da #197 com aprovação dos materiais; fontes oficiais de cadastro e testes reconsultadas | Evidências públicas nos links deste documento; não comprovam preenchimento da ficha nem comportamento do AAB |

Aceite da mudança administrativa pelo titular anterior: [comentário de @MateusARJ no PR #244 em 25/11/2026](https://github.com/orbita83/Orbity/pull/244#issuecomment-7163734809). Esse aceite não comprova as etapas do Console descritas em P177-03 e P177-04.

Fornecer à [auditoria da #79](./auditoria-google-play.md) os resultados de GP11, GP18–GP19 e GP22–GP31 à medida que houver evidências. Até lá, os estados pendentes permanecem; o cadastro em rascunho não conclui configuração, declarações ou conformidade. A revisão documental ocorre por PR para `development` conforme `CONTRIBUTING.md`.

## 6. Fontes e procedimento relacionado

Fontes de cadastro/configuração e testes reconsultadas em 01/12/2026; fonte de dispositivo consultada em 24/11/2026. Reconsultar durante a execução:

- [Criar e configurar o aplicativo](https://support.google.com/googleplay/android-developer/answer/9859152).
- [Verificação de dispositivo](https://support.google.com/googleplay/android-developer/answer/14316361).
- [Testes de contas pessoais novas](https://support.google.com/googleplay/android-developer/answer/14151465).
- [Guia de submissão da #81](./submissao-google-play.md): consultar para preparação futura, sem executar envio nesta tarefa.
