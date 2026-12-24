# Fundamentos de IHC

<!-- Regras de usabilidade e acessibilidade que justificam e verificam as telas do Orbity. Os valores visuais continuam em 02-tokens.md; aqui ficam os fundamentos, cada um com um ID que as skills de verificação citam. -->

Este documento registra os fundamentos de Interação Humano-Computador (IHC) que orientam e verificam as telas do Orbity: os princípios de Norman, as regras de ouro de Shneiderman, as heurísticas de Nielsen, os estilos de interação, a usabilidade mobile e a acessibilidade mobile, com os critérios da WCAG 2.2 que se aplicam ao app.

Ele não repete o que já está definido. Cada regra aponta para onde o ODS já a atende (token, componente, padrão ou regra de acessibilidade) e diz como verificá-la. Quando o ODS ainda não atende, a regra fica marcada como **lacuna**, com a issue correspondente quando houver.

- **Quando ler:** ao criar, editar ou revisar uma tela, junto com [01-principios.md](01-principios.md), [03-fundamentos.md](03-fundamentos.md), [05-padroes.md](05-padroes.md) e [06-acessibilidade.md](06-acessibilidade.md).
- **Quando verificar:** ao concluir uma tela ou componente, rode as skills `ods-ux-check` (Seções 2 a 7) e `ods-a11y-check` (Seções 8 e 9). Elas ficam em `.claude/skills/` e `.agents/skills/` ([`AGENTS.md`](../AGENTS.md), Seção 6).
- **Fontes:** slides da disciplina de IHC do Prof. Iallen Gábio de Sousa Santos (IFPI Campus Piripiri): *Introdução a IHC*, *Teorias, princípios e regras básicas de design de interação*, *Introdução aos Sistemas de Design*, *Unidade 5 — Sistemas de Design* e *Acessibilidade e usabilidade em sistemas mobile*; [WCAG 2.2](https://www.w3.org/TR/WCAG22/); [10 Usability Heuristics (NN/g)](https://www.nngroup.com/articles/ten-usability-heuristics/); [Material 3 — Accessibility](https://m3.material.io/foundations/overview/principles).

---

## 1. Como usar este documento

### IDs das regras

Cada regra tem um ID estável, citado nos relatórios das skills, nos PRs e nas issues:

| Prefixo | Seção | Fonte |
| :--- | :--- | :--- |
| `NOR` | [3. Norman](#3-norman-design-centrado-no-usuário) | Donald Norman |
| `SHN` | [4. Shneiderman](#4-shneiderman-8-regras-de-ouro) | Ben Shneiderman |
| `NIE` | [5. Nielsen](#5-nielsen-10-heurísticas) | Jakob Nielsen |
| `EST` | [6. Estilos de interação](#6-estilos-de-interação) | Slides de IHC (aula 02) |
| `MOB` | [7. Usabilidade mobile](#7-usabilidade-mobile) | Slides de IHC (sistemas mobile), Material 3 e Apple HIG |
| `ACE` | [8. Acessibilidade mobile](#8-acessibilidade-mobile) | Slides de IHC (sistemas mobile) e WCAG 2.2 |

Não renumere nem reaproveite IDs. Se uma regra deixar de valer, marque-a como **Retirada** e mantenha o ID.

### Etiquetas de origem

As regras seguem as etiquetas da [Seção 5 do README](README.md#5-etiquetas-de-origem). Os fundamentos de IHC não vêm do Material 3; por isso, as regras daqui são **Adaptado** (partem do autor citado e foram traduzidas para o contexto do Orbity) ou **Herdado** (quando reproduzem um critério da WCAG sem alteração relevante).

### Severidade dos problemas

Ao relatar um problema de usabilidade, use a escala de severidade de Nielsen:

| Nota | Significado | Quando usar no Orbity |
| :---: | :--- | :--- |
| 0 | Não é problema | A regra foi verificada e está atendida. |
| 1 | Cosmético | Só corrigir se sobrar tempo. Não atrapalha nenhuma tarefa. |
| 2 | Menor | Atrasa ou confunde, mas o estudante conclui a tarefa sozinho. |
| 3 | Maior | O estudante erra, desiste ou precisa de ajuda. Corrigir antes da próxima versão. |
| 4 | Catástrofe | Impede a tarefa ou causa perda de dados. Corrigir antes de integrar. |

Uma reprovação em critério WCAG de nível A ou AA conta no mínimo como **3**, porque impede o uso por alguém.

---

## 2. Fatores humanos

Toda decisão de interface afeta três tipos de fator humano. Use-os para explicar **por que** uma regra existe.

| Fator | O que considera | Onde aparece no Orbity |
| :--- | :--- | :--- |
| **Cognitivo** | Memória, atenção e carga mental | Estudante que alterna entre aulas e tarefas, com atenção fragmentada: o essencial à vista ([Princípio 3](01-principios.md)), [`NIE-6`](#5-nielsen-10-heurísticas) e [`SHN-8`](#4-shneiderman-8-regras-de-ouro). |
| **Físico** | Visão, audição e motricidade | Uso com uma mão, no ônibus ou em pé: alvos de 48 dp e zona do polegar ([`MOB-1`](#71-alcance-e-alvos) e [`MOB-2`](#71-alcance-e-alvos)). |
| **Emocional** | Frustração e satisfação | Sequência interrompida não pune ([Princípio 1](01-principios.md)); erros explicam a saída ([`NIE-9`](#5-nielsen-10-heurísticas)). |

---

## 3. Norman: design centrado no usuário

| ID | Princípio | Regra no Orbity | Onde o ODS atende | Como verificar |
| :--- | :--- | :--- | :--- | :--- |
| `NOR-1` | **Visibilidade** | Mostre as ações possíveis e o estado atual sem exigir que o estudante adivinhe. Ações escondidas atrás de gestos têm um controle visível equivalente. | `NavBar` visível em todas as telas da barra, fora da seleção (F1); "•••" visível em cada card ([menu-opcoes.md](04-componentes/menu-opcoes.md)); botão "Dispensar aviso", alternativa ao arraste do aviso de conquista ([toast-conquista.md](04-componentes/toast-conquista.md)). | Para cada ação da tela, existe um controle visível? Toque longo e swipe têm alternativa visível? |
| `NOR-2` | **Mapeamento natural** | O sinal visual corresponde à ação e ao resultado: ícone, posição e direção prometem o que o controle faz. | Ícones da navbar ([03-fundamentos.md](03-fundamentos.md#ícones)); arrastar o aviso de conquista para cima o tira da tela pelo mesmo lado por onde ele entrou ([toast-conquista.md](04-componentes/toast-conquista.md)); botão `arrow_upward` em Rotinas promete "mover para cima" ([#311](https://github.com/orbita83/Orbity/issues/311), resolvido). | O ícone escolhido tem o significado convencional da ação? A direção do gesto corresponde ao movimento do conteúdo? |
| `NOR-3` | **Feedback** | Toda ação produz resposta perceptível e imediata, e o resultado fica visível depois dela. | `motion.opacity-pressed` e `motion.scale-pressed` ao toque ([03-fundamentos.md](03-fundamentos.md#movimento)); `SuccessDialog`, `Snackbar` e `CheckCircle` com estado. | Todo `Pressable` tem estado pressionado? Toda ação que altera dados mostra o resultado? |
| `NOR-4` | **Restrições** | Impeça o erro antes que ele aconteça: desabilite o que não pode ser feito agora e diga por quê. | `CheckCircle` desabilitado fora dos dias da rotina, com o motivo em texto (README, inventário); botão de salvar com `{ disabled: true }` ([06-acessibilidade.md](06-acessibilidade.md#estados-dinâmicos-accessibilitystate)). | Ações indisponíveis estão desabilitadas, anunciadas como tal e com o motivo visível? |

---

## 4. Shneiderman: 8 regras de ouro

| ID | Regra | Regra no Orbity | Onde o ODS atende | Como verificar |
| :--- | :--- | :--- | :--- | :--- |
| `SHN-1` | **Consistência** | A mesma ação tem o mesmo nome, ícone, cor e posição em todas as telas. Use os componentes do ODS em vez de criar variantes locais. | Tokens semânticos ([02-tokens.md](02-tokens.md)); padrão único do "•••" e do toque longo em Tarefas e Rotinas (1.3); `ConfirmDialog` compartilhado (#151). | A tela usa componentes de `src/view/components/`? O rótulo da ação é igual ao das outras telas ("Excluir", não "Apagar" numa e "Remover" noutra)? |
| `SHN-2` | **Atalhos para usuários experientes** | Ofereça caminhos mais rápidos sem tirar o caminho básico. | Toque longo para seleção múltipla (F6); concluir pelo círculo de "Para hoje" na Início, sem abrir Tarefas ou Rotinas (F2). | O atalho tem um caminho equivalente para quem não o conhece ([`NOR-1`](#3-norman-design-centrado-no-usuário))? |
| `SHN-3` | **Feedback informativo** | A resposta tem o tamanho da ação: discreta para ações frequentes, explícita para ações raras ou importantes. | Opacidade ao toque (frequente); `Snackbar` após excluir; `SuccessDialog` após criar tarefa (F4). | Ações frequentes não abrem diálogo? Ações destrutivas ou raras têm mensagem explícita? |
| `SHN-4` | **Fechamento de diálogos** | Sequências de ações têm começo, meio e fim claros, com confirmação de conclusão. | F4 termina no modal de sucesso e volta à lista atualizada; F8 termina em "Concluir rotina". | O fluxo termina num estado que diz "pronto" e devolve o estudante a um lugar previsível? |
| `SHN-5` | **Prevenção de erros** | Prefira impedir o erro a explicá-lo: seletores em vez de texto livre, validação antes de enviar, confirmação antes de destruir. | `TaskPickerModal` para data, hora e categoria; `ConfirmDialog` antes de excluir ([modal.md](04-componentes/modal.md)). | Datas e horários usam seletor? Exclusão pede confirmação? Campos obrigatórios avisam antes do envio? |
| `SHN-6` | **Reversão fácil** | Toda ação destrutiva ou em lote pode ser desfeita, e o caminho de volta é óbvio. | `Snackbar` com "Desfazer" ([snackbar.md](04-componentes/snackbar.md)); "Desmarcar todos" na rotina (F8); concluir tarefa é reversível pelo mesmo `CheckCircle`. | Depois de excluir ou concluir, existe "Desfazer" ou caminho de volta na mesma tela? |
| `SHN-7` | **Controle do usuário** | O estudante inicia as ações; o app não muda contexto, conclui, exclui ou navega sozinho. | [Princípio 2](01-principios.md) ("O controle pertence ao estudante"). | Algo muda sem toque do estudante (navegação automática, tarefa concluída sozinha, foco movido sem motivo)? |
| `SHN-8` | **Redução da carga de memória** | Mostre as informações necessárias na própria tela; não exija lembrar de uma tela para usar outra. | [Princípio 3](01-principios.md) ("O essencial deve estar à vista"); contador "N selecionada(s)" na seleção múltipla; progresso "N de M concluídas" no resumo do dia da Início. | O estudante precisa lembrar algo de outra tela para decidir aqui? Rótulos e valores atuais estão visíveis? |

---

## 5. Nielsen: 10 heurísticas

| ID | Heurística | Regra no Orbity | Onde o ODS atende | Como verificar |
| :--- | :--- | :--- | :--- | :--- |
| `NIE-1` | **Visibilidade do status do sistema** | Mostre o que está acontecendo: carregando, salvando, concluído, vazio ou com erro. | `SkeletonCards` no carregamento ([03-fundamentos.md](03-fundamentos.md#espaçamento)); estados vazios com planeta (1.3); `{ busy: true }` ([06-acessibilidade.md](06-acessibilidade.md#estados-dinâmicos-accessibilitystate)). | A tela trata os estados `loading`, `error` e vazio da ViewModel? |
| `NIE-2` | **Correspondência com o mundo real** | Use as palavras do estudante e metáforas conhecidas; nada de termos técnicos ("registro", "ID", "null"). | Textos em `*Copy.ts`; metáfora do universo (sequência, estrelas, constelação) definida no [glossário](README.md#6-glossário). | Algum texto expõe termo técnico ou do código? O ícone corresponde ao significado convencional? |
| `NIE-3` | **Controle e liberdade do usuário** | Ofereça saída clara de qualquer estado: voltar, cancelar, fechar e desfazer. | "✕", `Escape` e gesto de voltar fecham modais ([06-acessibilidade.md](06-acessibilidade.md#redução-de-movimento-wcag-233-e-material-3)); "Cancelar" na barra contextual; `Snackbar` com "Desfazer". | Todo modal, seleção ou fluxo tem saída sem perder dados? O voltar do Android funciona? |
| `NIE-4` | **Consistência e padrões** | Siga o ODS dentro do app e as convenções do Android fora dele. | Material 3 como sistema base ([README, Seção 2](README.md#2-as-5-forças-que-definem-o-sistema-base-md3)); [`SHN-1`](#4-shneiderman-8-regras-de-ouro). | Algum componente diverge da especificação em `04-componentes/`? Algum gesto contraria o padrão do Android? |
| `NIE-5` | **Prevenção de erros** | Mesma regra de [`SHN-5`](#4-shneiderman-8-regras-de-ouro), mais: elimine condições propensas a erro, como alvos pequenos ou próximos demais. | `ConfirmDialog`, seletores, `target.min-size` e `space.sm` entre alvos ([06-acessibilidade.md](06-acessibilidade.md#alvos-de-toque)). | Ações destrutivas estão longe das ações frequentes? |
| `NIE-6` | **Reconhecer em vez de lembrar** | Opções, rótulos e valores atuais visíveis; ícones com rótulo de texto quando o significado não for universal. | Navbar com ícone e rótulo; rótulos sempre visíveis nos campos ([campos-formulario.md](04-componentes/campos-formulario.md)); [`SHN-8`](#4-shneiderman-8-regras-de-ouro). | Algum ícone aparece sem rótulo e sem significado universal? Algum campo usa só placeholder como rótulo? |
| `NIE-7` | **Flexibilidade e eficiência de uso** | Atalhos para quem já conhece, sem prejudicar quem está começando. | [`SHN-2`](#4-shneiderman-8-regras-de-ouro); filtros por status em Tarefas ([chips-filtro.md](04-componentes/chips-filtro.md)). | A tarefa mais frequente da tela leva no máximo dois toques? |
| `NIE-8` | **Design estético e minimalista** | Cada elemento da tela compete pela atenção; mostre só o que serve à tarefa. Uma ação principal por tela. | [`03-fundamentos.md`](03-fundamentos.md#cor) (`color.action` só na ação principal; sem brilho, exceto o planeta); camada ambiente sutil (#287). | Há mais de uma ação em `color.action` competindo? A animação ambiente atrapalha a leitura? |
| `NIE-9` | **Ajudar a reconhecer, diagnosticar e corrigir erros** | Diga o que aconteceu, por quê e como sair, em linguagem simples, sem culpar o estudante. | Erros com ícone e texto ([06-acessibilidade.md](06-acessibilidade.md#regras-de-uso-de-cor-e-estados-de-erro)); [Princípio 1](01-principios.md) (sem mensagens punitivas). | A mensagem de erro diz o que fazer em seguida? Fica perto do campo com problema? |
| `NIE-10` | **Ajuda e documentação** | Ofereça ajuda contextual curta onde a dúvida surge, sempre no mesmo lugar. | "Como funciona?" em Configurações reabre a apresentação (F0, F10). | Funcionalidades novas ou pouco óbvias têm explicação acessível na própria tela? |

---

## 6. Estilos de interação

O Orbity usa três dos cinco estilos de interação vistos em IHC. Escolha o estilo pela tarefa, não pela novidade.

| ID | Estilo | Uso no Orbity | Regra | Onde o ODS atende |
| :--- | :--- | :--- | :--- | :--- |
| `EST-1` | **Menus** | Navbar, menu do "•••", filtros e seletores | Use para escolher entre poucas opções conhecidas. Mantenha a ordem estável e no máximo um nível de submenu. | [navbar.md](04-componentes/navbar.md), [menu-opcoes.md](04-componentes/menu-opcoes.md), [seletor-opcoes.md](04-componentes/seletor-opcoes.md) |
| `EST-2` | **Formulários** | Nova tarefa, nova rotina, categorias e nome do perfil | Use para entrada estruturada. Siga [`MOB-9`](#74-formulários). | [campos-formulario.md](04-componentes/campos-formulario.md) |
| `EST-3` | **Manipulação direta** | Concluir no `CheckCircle`, arrastar o aviso de conquista para cima, explorar o grafo do Cosmos | O objeto reage ao toque como um objeto físico, com resultado visível e reversível. Ofereça alternativa por toque simples a todo arraste ([`ACE-9`](#8-acessibilidade-mobile)). | [circulo-concluir.md](04-componentes/circulo-concluir.md), [toast-conquista.md](04-componentes/toast-conquista.md), [grafo-constelacao.md](04-componentes/grafo-constelacao.md) |
| `EST-4` | **Linguagem de comandos** | Não usado | Não introduza comandos digitados no app. | — |
| `EST-5` | **Linguagem natural** | Não usado | Se um dia houver busca ou assistente em linguagem natural, ofereça também o caminho por menus e formulários. | — |

---

## 7. Usabilidade mobile

Usabilidade é a eficácia, a eficiência e a satisfação com que o estudante cumpre suas tarefas num contexto de uso. No celular, o contexto muda: tela pequena, toque em vez de mouse, uso em movimento e atenção fragmentada.

### 7.1. Alcance e alvos

| ID | Regra | Onde o ODS atende | Como verificar |
| :--- | :--- | :--- | :--- |
| `MOB-1` | **Zona do polegar:** coloque a ação principal e a navegação na parte inferior da tela, ao alcance do polegar. Deixe ações raras ou destrutivas fora da zona de toque acidental. | Navbar inferior (F1); "Marcar como concluída" (2.4) e "Concluir rotina" (F8) fixos no rodapé; `PrimaryButton` no fim dos formulários. | A ação principal da tela está na metade inferior? Excluir está longe da ação frequente? |
| `MOB-2` | **Lei de Fitts:** quanto maior e mais perto, mais fácil de acertar. Todo alvo tem no mínimo 48 × 48 dp, com 8 dp entre alvos vizinhos. | `target.min-size`, `button.min-height`, `space.sm` e `hitSlop` ([06-acessibilidade.md](06-acessibilidade.md#alvos-de-toque)). Exceção documentada: estrelas do grafo. | Algum `Pressable` tem área menor que `target.min-size` sem `hitSlop`? Alvos vizinhos ficam a menos de `space.sm`? |

### 7.2. Navegação

| ID | Regra | Onde o ODS atende | Como verificar |
| :--- | :--- | :--- | :--- |
| `MOB-3` | Mantenha de 3 a 5 destinos principais numa barra inferior, cada um com ícone **e** rótulo. | `NavBar` com 4 abas e rótulo em `font.caption` ([navbar.md](04-componentes/navbar.md)). | Não ultrapasse o limite de cinco abas (o app usa quatro). Rotas secundárias ficam fora da barra (`href: null`). |
| `MOB-4` | O caminho de volta está sempre disponível: botão voltar no cabeçalho das telas secundárias e gesto ou botão voltar do Android funcionando. | `ScreenHeader` ([cabecalho-tela.md](04-componentes/cabecalho-tela.md)). | Toda tela fora da navbar tem voltar visível? O voltar do Android fecha modal antes de sair da tela? |

### 7.3. Gestos

| ID | Regra | Onde o ODS atende | Como verificar |
| :--- | :--- | :--- | :--- |
| `MOB-5` | Gestos são fáceis de descobrir: há uma dica visual (alça, ícone ou texto) de que o gesto existe. | Preenchimento do toque longo (`motion.duration.hold`). **Lacuna:** não têm dica de que o gesto existe o arraste para cima do aviso de conquista e a pinça e o arraste do mapa do céu do Cosmos (`SkyMap`). Os dois têm a alternativa por toque do [`MOB-6`](#73-gestos): o botão "Dispensar aviso" e os botões Aproximar, Afastar e Centralizar. | O gesto tem sinal visível ou `accessibilityHint`? |
| `MOB-6` | Todo gesto tem uma alternativa por toque simples num controle visível. | O aviso de conquista sai pelo arraste para cima ou pelo botão "Dispensar aviso" ([toast-conquista.md](04-componentes/toast-conquista.md)); "•••" para ações de um item, além do toque longo; Lista e zoom no Cosmos. | Para cada `onLongPress`, `PanResponder` ou gesto: existe um botão que faz o mesmo? |
| `MOB-7` | Gestos não exigem precisão: nada de alvos minúsculos, caminhos exatos ou tempo curto demais. | `motion.duration.hold` de 500 ms; o arraste do aviso de conquista dispensa a partir de 24 dp (metade de `target.min-size`), contados desde o toque. | O gesto falha por poucos dp de diferença? Exige velocidade? |
| `MOB-8` | Use os gestos padrão da plataforma com o significado padrão (voltar, rolar, puxar para atualizar). Não reutilize um gesto do sistema para outra função. | Material 3 como sistema base. | Algum gesto conflita com o voltar do Android ou com a rolagem? |

### 7.4. Formulários

| ID | Regra | Onde o ODS atende | Como verificar |
| :--- | :--- | :--- | :--- |
| `MOB-9` | Peça só os campos necessários, com rótulo sempre visível (nunca só placeholder) e indicação de opcional ou obrigatório. | [campos-formulario.md](04-componentes/campos-formulario.md); `GroupLabel` com "opcional" em Nova rotina. | Algum campo pode sair? Todos têm rótulo visível? |
| `MOB-10` | Abra o teclado certo para o campo e permita preenchimento automático quando o dado for do estudante (nome, e-mail). | `TextField` aceita as props do `TextInput`. **Lacuna:** o ODS não define `keyboardType` nem `autoComplete` por tipo de campo. | Campos numéricos usam `keyboardType` adequado? O campo de nome do perfil tem `autoComplete="name"`? |
| `MOB-11` | Datas, horários e listas fechadas usam seletor, não texto livre. | `TaskPickerModal` ([`SHN-5`](#4-shneiderman-8-regras-de-ouro)). | Há data ou hora digitada à mão? |

### 7.5. Feedback e status

| ID | Regra | Onde o ODS atende | Como verificar |
| :--- | :--- | :--- | :--- |
| `MOB-12` | Mostre o que está acontecendo, confirme ações importantes e dê saída clara aos erros ([`NIE-1`](#5-nielsen-10-heurísticas), [`SHN-3`](#4-shneiderman-8-regras-de-ouro), [`NIE-9`](#5-nielsen-10-heurísticas)). | `Snackbar`, `SuccessDialog`, `ConfirmDialog`, estados vazios. | Ver as heurísticas citadas. |
| `MOB-13` | Feedback importante chega por mais de um canal: tela, mais som ou vibração quando fizer sentido (fim do ciclo do Modo Foco, lembrete). Nunca só por som ou só por vibração. | Notificação local do fim de ciclo ([modo-foco-pomodoro.md](../docs/designs/modo-foco-pomodoro.md)). | O aviso também aparece na tela ou na notificação, em texto? |

---

## 8. Acessibilidade mobile

Acessibilidade é o uso por **todas** as pessoas, sem barreiras, com autonomia. Não é um extra: é um direito previsto na Lei Brasileira de Inclusão (Lei 13.146/2015). No Brasil, 14,4 milhões de pessoas (7,3% da população, IBGE, Censo 2022) têm alguma deficiência, e as limitações podem ser **permanentes** (surdez), **temporárias** (braço engessado) ou **situacionais** (bebê no colo, lugar barulhento, sol forte na tela). O que serve a uma pessoa com deficiência serve a todos (efeito rampa).

**Meta do projeto:** **WCAG 2.2 nível AA**, definida no [RNF-0003](../docs/02-requirements/non-functional/RNF-0003.md). Os critérios aplicáveis estão na [Seção 9](#9-critérios-wcag-22-aplicáveis-ao-orbity) e organizam-se pelos quatro princípios POUR: **P**erceptível, **O**perável, **C**ompreensível (*Understandable*) e **R**obusto. As regras técnicas detalhadas estão em [06-acessibilidade.md](06-acessibilidade.md); as regras abaixo resumem o que verificar e preenchem o que o 06 ainda não cobria.

| ID | Princípio | Regra | Onde o ODS atende | Como verificar |
| :--- | :--- | :--- | :--- | :--- |
| `ACE-1` | Perceptível | Contraste mínimo de 4,5:1 para texto comum, 3:1 para texto grande, ícones e contornos de controles. | [06-acessibilidade.md](06-acessibilidade.md#contraste-dos-pares-de-cor) e `node tests/ods-theme.test.cjs`. | O par usado está na tabela do 06 ou no teste? Valor literal de cor no código reprova direto. |
| `ACE-2` | Perceptível | Não dependa só da cor: estado, erro, seleção e progresso têm também ícone, texto ou forma. Teste a tela em tons de cinza. | [06-acessibilidade.md](06-acessibilidade.md#regras-de-uso-de-cor-e-estados-de-erro). | Em tons de cinza, todo estado continua distinguível? |
| `ACE-3` | Perceptível | O texto acompanha a fonte do sistema até 200%, sem corte nem sobreposição. Nada de altura fixa em container com texto. | [06-acessibilidade.md](06-acessibilidade.md#texto-ampliado-wcag-144-e-material-3). | `allowFontScaling={false}` só em elemento decorativo (ex.: inicial do avatar); `height` fixo em container com `Text` reprova. |
| `ACE-4` | Perceptível | Instruções não dependem só de forma, posição, cor ou som ("toque no botão roxo à direita"). Diga o nome da ação. | **Lacuna** no 06; regra nova aqui (WCAG 1.3.3). | Textos de ajuda e dicas citam o rótulo do controle? |
| `ACE-5` | Operável | Todo elemento tocável tem rótulo, papel e estado para o leitor de tela (TalkBack): **rótulo** diz o que é, **papel** diz o que faz, **estado** diz como está. Decorativos ficam ocultos. | [06-acessibilidade.md](06-acessibilidade.md#leitor-de-tela). | Todo `Pressable` tem `accessibilityRole` e `accessibilityLabel`? Seleções e conclusões têm `accessibilityState`? |
| `ACE-6` | Operável | O rótulo acessível contém o texto visível do controle, na mesma ordem, para quem usa comando de voz (Voice Access). | **Lacuna** no 06; regra nova aqui (WCAG 2.5.3). | Botão com texto "Excluir" não pode ter `accessibilityLabel="Remover item"`. |
| `ACE-7` | Operável | Respeite "Remover animações" do sistema e permita parar o que se move sozinho. Nada pisca mais de 3 vezes por segundo. | [06-acessibilidade.md](06-acessibilidade.md#redução-de-movimento-wcag-233-e-material-3); `useReduceMotion` no `CosmicSky` e no planeta. | Toda animação contínua consulta `useReduceMotion`? |
| `ACE-8` | Operável | O elemento com foco não fica escondido atrás de navbar, rodapé fixo, painel ou teclado. | **Lacuna** no 06 (WCAG 2.4.11 da 2.2); regra nova aqui. | Navegando por foco (teclado ou switch), algum item fica atrás do rodapé ou da navbar? |
| `ACE-9` | Operável | Todo arraste tem alternativa por toque simples (WCAG 2.5.7) e todo gesto de caminho tem alternativa por toque (WCAG 2.5.1). | [`MOB-6`](#73-gestos); reordenar por toque simples em Rotinas com `arrow_upward` ([#311](https://github.com/orbita83/Orbity/issues/311), resolvido). | Ver [`MOB-6`](#73-gestos). |
| `ACE-10` | Operável | Acione a ação ao soltar o dedo, não ao encostar, para permitir cancelar arrastando para fora. | Comportamento padrão de `onPress` do `Pressable`. | Ações usam `onPress`, nunca `onPressIn`. `onPressIn` só serve para iniciar arraste ou feedback visual. |
| `ACE-11` | Operável | O app funciona em retrato e paisagem, a não ser que uma orientação seja essencial e documentada. | [06-acessibilidade.md](06-acessibilidade.md#orientação-wcag-134) e `app.json` (`"orientation": "default"`). | A tela continua utilizável em retrato e paisagem, sem corte, sobreposição ou colisão com recortes de tela? |
| `ACE-12` | Compreensível | Linguagem simples, fluxos curtos e previsíveis, sem mudança de contexto ao focar ou digitar. | [Princípio 3](01-principios.md); [`SHN-7`](#4-shneiderman-8-regras-de-ouro). | Algum texto tem jargão? Focar ou digitar num campo navega, envia ou abre algo sozinho? |
| `ACE-13` | Compreensível | Não peça de novo o que o estudante já informou no mesmo fluxo; preencha ou ofereça para escolher. | **Lacuna** no 06; regra nova aqui (WCAG 3.3.7). | Algum fluxo pede o mesmo dado duas vezes? |
| `ACE-14` | Compreensível | Tempo ajustável: nenhum limite de tempo imposto pelo app sem forma de desligar, estender ou ajustar. Mensagens com ação ("Desfazer") ficam tempo suficiente para ler e agir. | Pomodoro é escolhido pelo estudante (não é limite imposto); [snackbar.md](04-componentes/snackbar.md) fixa 6 s para todo aviso com "Desfazer" (#588); os demais avisos ficam com a tela. | O `Snackbar` some antes de o leitor de tela terminar de anunciá-lo? |
| `ACE-15` | Robusto | Use componentes nativos e do ODS; mensagens de status são anunciadas sem mover o foco. | `accessibilityLiveRegion` ([06-acessibilidade.md](06-acessibilidade.md#dicas-de-interação-e-anúncios-em-tempo-real)). | Mensagens de sucesso e erro têm `accessibilityLiveRegion`? |

### 8.1. Teste rápido manual

As skills leem o código, mas não substituem o teste no aparelho. Antes de concluir uma tela, faça os quatro passos (cerca de 5 minutos):

1. **Leitor de tela:** ligue o TalkBack e cumpra a tarefa principal da tela sem olhar. Tudo é anunciado com rótulo, papel e estado?
2. **Fonte máxima:** aumente a fonte e o tamanho de exibição ao máximo. Algo cortou, sobrepôs ou sumiu?
3. **Tons de cinza:** ative a correção de cor em tons de cinza. Todo estado continua distinguível?
4. **Uma mão só:** cumpra a tarefa com o polegar da mão que segura o aparelho. Alguma ação ficou fora de alcance?

Ferramentas de apoio: Accessibility Scanner (Android), TalkBack e o teste de contraste do `tests/ods-theme.test.cjs`.

---

## 9. Critérios WCAG 2.2 aplicáveis ao Orbity

Critérios de nível A e AA da WCAG 2.2 que se aplicam a um app Android nativo sem áudio, vídeo ou login. **Coberto:** o ODS tem regra e verificação. **Parcial:** há regra, mas falta verificação ou parte do critério. **Lacuna:** o ODS ainda não trata. **N/A:** não se aplica ao app hoje (reavaliar se a condição mudar).

| Critério | Nível | Situação | Onde no ODS | Regra |
| :--- | :---: | :--- | :--- | :--- |
| 1.1.1 Conteúdo não textual | A | Coberto | [06, Leitor de tela](06-acessibilidade.md#diretrizes-de-rótulo-e-conteúdo-accessibilitylabel) | `ACE-5` |
| 1.2.1 a 1.2.5 Mídia baseada em tempo | A/AA | N/A | O app não tem áudio nem vídeo. | — |
| 1.3.1 Informações e relações | A | Coberto | [06, Papéis](06-acessibilidade.md#papéis-e-atributos-semânticos-accessibilityrole) | `ACE-5` |
| 1.3.2 Sequência com significado | A | Coberto | [06, Ordem do foco](06-acessibilidade.md#ordem-e-gestão-do-foco-wcag-243-e-212) | — |
| 1.3.3 Características sensoriais | A | Lacuna | Este documento | `ACE-4` |
| 1.3.4 Orientação | AA | Coberto | [06, Orientação](06-acessibilidade.md#orientação-wcag-134) e `app.json` (`"orientation": "default"`) | `ACE-11` |
| 1.3.5 Identificar o propósito de entrada | AA | Lacuna | Este documento | `MOB-10` |
| 1.4.1 Uso de cor | A | Coberto | [06, Uso de cor](06-acessibilidade.md#regras-de-uso-de-cor-e-estados-de-erro) | `ACE-2` |
| 1.4.2 Controle de áudio | A | N/A | O app não toca áudio automático. | — |
| 1.4.3 Contraste (mínimo) | AA | Coberto | [06, Contraste](06-acessibilidade.md#contraste-dos-pares-de-cor) e `tests/ods-theme.test.cjs` | `ACE-1` |
| 1.4.4 Redimensionar texto | AA | Coberto | [06, Texto ampliado](06-acessibilidade.md#texto-ampliado-wcag-144-e-material-3) | `ACE-3` |
| 1.4.5 Imagens de texto | AA | Parcial | Texto é sempre `Text`; a exceção é a logo. Sem regra escrita até aqui. | `ACE-3` |
| 1.4.10 Refluxo | AA | Parcial | Containers flexíveis do 06; sem teste em 360 dp com fonte ampliada. | `ACE-3` |
| 1.4.11 Contraste não textual | AA | Coberto | [06, Contraste](06-acessibilidade.md#contraste-dos-pares-de-cor) | `ACE-1` |
| 1.4.12 Espaçamento do texto | AA | Parcial | Containers flexíveis do 06 (o app não oferece ajuste de espaçamento). | `ACE-3` |
| 1.4.13 Conteúdo em foco ou hover | AA | N/A | Não há tooltip nem conteúdo que apareça ao focar. | — |
| 2.1.1 Teclado | A | Coberto | [06, Foco](06-acessibilidade.md#foco) | — |
| 2.1.2 Sem bloqueio do teclado | A | Coberto | [06, Ordem do foco](06-acessibilidade.md#ordem-e-gestão-do-foco-wcag-243-e-212) | — |
| 2.1.4 Atalhos de teclado por caractere | A | N/A | O app não tem atalhos de uma tecla. | — |
| 2.2.1 Tempo ajustável | A | Parcial | [snackbar.md](04-componentes/snackbar.md) | `ACE-14` |
| 2.2.2 Pausar, parar, ocultar | A | Parcial | Céu e planeta param com movimento reduzido do sistema (`useReduceMotion`); não há controle de pausa no app. | `ACE-7` |
| 2.3.1 Três flashes | A | Coberto | [06, Redução de movimento](06-acessibilidade.md#redução-de-movimento-wcag-233-e-material-3) | `ACE-7` |
| 2.4.2 Título da página | A | Coberto | `ScreenHeader` com `accessibilityRole="header"` | `ACE-5` |
| 2.4.3 Ordem do foco | A | Coberto | [06, Ordem do foco](06-acessibilidade.md#ordem-e-gestão-do-foco-wcag-243-e-212) | — |
| 2.4.4 Finalidade do link (no contexto) | A | Coberto | [06, Rótulos](06-acessibilidade.md#diretrizes-de-rótulo-e-conteúdo-accessibilitylabel) | `ACE-5` |
| 2.4.6 Cabeçalhos e rótulos | AA | Coberto | [06, Rótulos](06-acessibilidade.md#diretrizes-de-rótulo-e-conteúdo-accessibilitylabel) | `ACE-5`, `MOB-9` |
| 2.4.7 Foco visível | AA | Coberto | [06, Aparência do foco](06-acessibilidade.md#aparência-do-foco-visível-wcag-247) | — |
| 2.4.11 Foco não obscurecido (mínimo) | AA | Lacuna | Este documento | `ACE-8` |
| 2.5.1 Gestos de acionamento | A | Coberto | [`MOB-6`](#73-gestos) | `ACE-9` |
| 2.5.2 Cancelamento do acionamento | A | Coberto | `onPress` do `Pressable` | `ACE-10` |
| 2.5.3 Rótulo no nome | A | Lacuna | Este documento | `ACE-6` |
| 2.5.4 Atuação por movimento | A | N/A | Não há ação por sacudir ou inclinar. | — |
| 2.5.7 Movimentos de arrastar | AA | Coberto | Alternativas por toque no aviso de conquista (botão "Dispensar aviso") e no grafo; reordenação de rotinas via botão `arrow_upward` ([#311](https://github.com/orbita83/Orbity/issues/311)). | `ACE-9` |
| 2.5.8 Tamanho do alvo (mínimo) | AA | Coberto | `target.min-size` (48 dp, acima dos 24 px do critério); estrelas do grafo com 28 e 40 dp. | `MOB-2` |
| 3.1.1 Idioma da página | A | Parcial | Textos em pt-BR; o leitor de tela usa o idioma do aparelho. | — |
| 3.2.1 Em foco | A | Lacuna | Este documento | `ACE-12` |
| 3.2.2 Em entrada | A | Lacuna | Este documento | `ACE-12` |
| 3.2.3 Navegação consistente | AA | Coberto | `NavBar` fixa (F1) | `MOB-3` |
| 3.2.4 Identificação consistente | AA | Coberto | Componentes do ODS | `SHN-1` |
| 3.2.6 Ajuda consistente | A | Coberto | "Como funciona?" fica sempre em Configurações, seção Ajuda e privacidade ([05-padroes.md](05-padroes.md#8-perfil-em-configurações-f10)) | `NIE-10` |
| 3.3.1 Identificação do erro | A | Coberto | [06, Uso de cor e erros](06-acessibilidade.md#regras-de-uso-de-cor-e-estados-de-erro) | `NIE-9` |
| 3.3.2 Rótulos ou instruções | A | Coberto | [campos-formulario.md](04-componentes/campos-formulario.md) | `MOB-9` |
| 3.3.3 Sugestão de erro | AA | Parcial | Erros com texto; sem regra sobre sugerir a correção | `NIE-9` |
| 3.3.4 Prevenção de erros (dados) | AA | Coberto | `ConfirmDialog` e `Snackbar` com "Desfazer" | `SHN-5`, `SHN-6` |
| 3.3.7 Entrada redundante | A | Lacuna | Este documento | `ACE-13` |
| 3.3.8 Autenticação acessível (mínimo) | AA | N/A | O app não tem login. | — |
| 4.1.2 Nome, função, valor | A | Coberto | [06, Leitor de tela](06-acessibilidade.md#leitor-de-tela) | `ACE-5` |
| 4.1.3 Mensagens de status | AA | Coberto | [06, Anúncios](06-acessibilidade.md#dicas-de-interação-e-anúncios-em-tempo-real) | `ACE-15` |

O ODS também adota um critério AAA de forma voluntária: **2.3.3 Animação a partir de interações**, por meio da redução de movimento.
