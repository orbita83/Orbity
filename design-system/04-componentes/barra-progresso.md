# Barra de progresso (ProgressBar)

Origem no sistema base: Material 3, Linear progress indicator. Situação: Novo (1.2). Motivo da adaptação: mostrar o avanço do dia com contador textual e porcentagem legível, sem depender da cor nem do contraste do preenchimento.

Referências locais: [05-padroes.md](../05-padroes.md#2-navegação-e-modo-foco-f1-f2) (card Seu progresso; desde a 1.4 a Tela Inicial usa o anel abaixo), [02-tokens.md](../02-tokens.md) e [06-acessibilidade.md](../06-acessibilidade.md).

## Quando usar

- Use no card "Seu progresso" para mostrar as atividades concluídas sobre o total ("1 / 25"): tarefas avulsas pelo total geral e cada rotina de hoje como uma unidade ([RN-0007](../../docs/02-requirements/business-rules/RN-0007.md)).
- Use quando o total for conhecido e o progresso puder ser expresso como proporção.

## Quando não usar

- Não use para tempo de foco: os minutos da sessão ficam no card Última sessão e no cronômetro.
- Não use para carregamento indeterminado; use esqueletos.
- Não use cor de erro ou mensagem de falha quando o progresso estiver baixo.

## Anatomia

1. Linha de texto: rótulo ("Seu progresso") à esquerda; contador "concluídas / total" e porcentagem à direita, em `font.label` com `color.on-surface`. **Na 1.3, a porcentagem vai para o meio da barra** (ver item 2); o contador continua à direita do rótulo. Até a 1.2, a porcentagem ficava fora da barra.
2. Trilha: altura `progress.height` (20 dp), fundo `progress.track` (`color.action-subtle`; cósmico `#232052`), cantos totalmente arredondados (metade da altura).
3. Preenchimento: largura proporcional exata ao valor, `progress.fill` (cósmico `cosmicGradients.progress`, `#8A42FA` → `#8648FA`; legados `color.action`), mesmos cantos.

## Variantes

| Variante | Uso | Tokens |
| --- | --- | --- |
| Padrão | Seu progresso no painel | `progress.height`, `progress.track`, `progress.fill`, `font.label`, `color.on-surface`, `space.sm` |
| Compacta | Futuro uso em listas; não validada | Mesmos tokens com altura menor ainda não definida (lacuna) |

## Estados

| Estado | Aparência (tokens) | Comportamento | Acessibilidade |
| --- | --- | --- | --- |
| Padrão | Trilha e preenchimento proporcionais; texto "1 / 25 · 4%" | Atualiza ao concluir ou desmarcar itens | Papel `progressbar` com `min`, `max`, `now` e texto |
| Vazio | Só a trilha; texto "0 / 25" e mensagem acolhedora | Sem animação | Anuncia "0 de 25 concluídas" |
| Completo | Preenchimento em toda a trilha; texto "25 / 25 · 100%" | Pode acompanhar celebração textual | Anuncia conclusão em texto |
| Hover | Não se aplica | Não interativa | — |
| Pressionado | Não se aplica | Não interativa | — |
| Foco | Não recebe foco; o card pode receber | — | — |
| Desabilitado | Não se aplica | — | — |

## Acessibilidade

- Contraste: contador `#FAF9FF` sobre card `#141332` = 17,16:1. Porcentagem no meio da barra (1.3), em `font.label` e `color.on-surface`: `#FAF9FF` sobre a trilha `#232052` = 14,33:1 e sobre o preenchimento `#8A42FA`/`#8648FA` = 4,95:1/4,86:1, ou seja, AA nas duas partes, inclusive quando o texto fica metade sobre cada uma. Sem sombra nem contorno no texto (regra sem brilho); preenchimento sobre trilha = 3,03:1 a 3,09:1 (ver [06-acessibilidade.md](../06-acessibilidade.md)).
- Leitor de tela: `accessibilityRole="progressbar"` com `accessibilityValue={{ min: 0, max: total, now: concluídas, text: "1 de 25 concluídas, 4%" }}`.
- Movimento: a mudança de largura pode usar `motion.duration.medium`; com movimento reduzido, atualize sem transição.
- Texto ampliado: a linha de texto quebra acima da barra; a barra não encolhe abaixo de `progress.height`.

## Faça e evite

- **Faça:** conte tarefas e rotinas concluídas sobre o total do dia.
- **Faça:** mantenha contador e porcentagem em texto; a porcentagem centralizada na barra e o contador fora dela.
- **Evite:** trocar o preenchimento por uma cor mais clara que `#8648FA` sem refazer o contraste da porcentagem centralizada (precisa de 4,5:1 com `#FAF9FF`).
- **Evite:** adicionar brilho no preenchimento, fora a luz líquida da [barra do Detalhe da rotina](#barra-com-luz-líquida-progressbar-14).

## Anel de progresso (ProgressRing, 1.4)

- Substitui a barra no card "Seu progresso" da Tela Inicial. Anel de `size.progress-ring` (80 dp, traço de 10 dp; revisto em 04/12/2026): trilha `color.action-subtle`, preenchimento em `cosmicGradients.progress-ring` (diagonal, de `color.action` a `color.focus`) começando no topo, sentido horário, com pontas arredondadas. Quando o valor muda, o trecho cresce ou encolhe em `motion.ring.fill` (800 ms); com movimento reduzido, troca direto.
- A porcentagem fica no centro em `font.body` com peso 700. O anel é decorativo: o valor também fica em texto ao lado e no nome acessível do card.
- **Compacto (`size="compact"`, #380):** anel de `size.progress-ring-compact` (56 dp, traço de 8 dp) com a porcentagem em `font.label` de peso 700. Fica dentro do [card de sequência](visualizacao-sequencia.md#sequência-com-a-semana-streakweekcard-14) da Tela Inicial, ao lado de "N de M" e "concluídas". Desde a #380, a Tela Inicial não tem mais o card "Seu progresso" separado.
- **Luz líquida** (`effect.liquid.*`): dois brilhos escorrem só dentro do trecho preenchido, em ritmos de 3,4 s e 4,6 s. Com movimento reduzido, ou sem nada concluído, a luz não aparece.

## Barra com luz líquida (ProgressBar, 1.4)

- Origem: protótipo 0.4, artboard "Detalhe da rotina". Usada no Detalhe da rotina, entre o título "Tarefas da rotina" (com o contador "1/3") e a lista.
- Trilha igual à Padrão (20 dp, `progress.track`). O preenchimento revela `cosmicGradients.progress-ring` na horizontal, **fixo na largura da trilha inteira** (decisão do operador em 04/12/2026): o lavanda só aparece perto de 100%, e o meio da barra, onde fica a porcentagem, está sempre perto de `#8A42FA` (≥ 4,5:1 com `#FAF9FF`). No protótipo o gradiente esticava no trecho preenchido e o "67%" caía para cerca de 2,7:1.
- Quando o valor muda, a largura anda em `motion.progress.fill` (600 ms); com movimento reduzido, troca direto.
- **Luz líquida** (`effect.liquid.bar`): dois brilhos borrados vão e voltam dentro do trecho preenchido, em 3,4 s e 4,6 s. Sem nada concluído ou com movimento reduzido, não aparecem.
- A porcentagem no meio leva `effect.progress-label.halo` para os brilhos não derrubarem o contraste ao passar por baixo dela. É a exceção à regra "sem sombra no texto" desta barra.
- O papel `progressbar`, o nome ("Tarefas concluídas hoje") e o valor em texto ("1 de 3 concluídas, 33%") ficam no componente; o brilho é decorativo.

## Barra do ciclo com carga (ChargeBar, 1.4)

- Só na sessão do Modo Foco. Trilha de `space.sm` (8 dp) com o gradiente `cosmicGradients.progress`, dentro de uma moldura que reserva a altura do núcleo maior (12 dp): a carga nunca muda a altura da barra.
- **Carga** (`effect.charge.*`): listras a 12% correm no trecho cheio (2,4 s, 1,9 s ou 1,4 s, trocando só em três faixas do ciclo, para a animação não reiniciar a cada segundo); a aura em `cosmicColors.unlocked` cresce de 15% e 4 dp até 45% e 14 dp; o núcleo `planet.highlight` cresce de 8 a 12 dp e pulsa a cada 2,4 s. Pausada, nada corre; com movimento reduzido, as listras e o pulso somem.
- O papel `progressbar` com o valor em texto fica no componente pai, como na barra comum. O aviso de pausa ou de ciclo concluído fica num espaço de altura fixa logo abaixo.

## Código

A barra comum continua sem componente próprio (valores em `theme.progress` e `cosmicGradients.progress` em [tokens.ts](../../src/view/theme/tokens.ts)). A barra com luz líquida está em [ProgressBar.tsx](../../src/view/components/ProgressBar.tsx), com histórias em `ProgressBar.stories.tsx`. O anel está em [ProgressRing.tsx](../../src/view/components/ProgressRing.tsx) e a barra com carga em [ChargeBar.tsx](../../src/view/components/ChargeBar.tsx), com histórias em `ChargeBar.stories.tsx`.
