# Toast de conquista (AchievementToast)

Origem no sistema base: Material 3, Snackbar, adaptado. Situação: Novo (1.4, proposta). Motivo: avisar, de qualquer tela, que o estudante acabou de alcançar uma conquista, sem interromper o que ele está fazendo (issue #216, `docs/designs/conquistas.md` D5). A ideia de um aviso curto que desce do topo e entra em fila vem do aviso de conquista de jogos como o Minecraft; o visual é do Orbity, sem arte nem som de terceiros.

Referências locais: [snackbar.md](snackbar.md), [cartao-conquista.md](cartao-conquista.md) e [02-tokens.md](../02-tokens.md).

## Quando usar

- Use logo depois da ação que liberou a conquista (concluir tarefa ou rotina, encerrar uma sessão de foco).
- Use ao completar uma constelação no Cosmos para felicitar o desbloqueio do planeta correspondente na mesma fila global.
- Use uma vez por conquista ou desbloqueio de planeta. Vários avisos na mesma ação entram em fila.

## Quando não usar

- Não use para o retroativo de quem vem da 0.1.0: esse progresso é liberado em silêncio (D4).
- Não use para erros nem para confirmações de ação; use o [snackbar](snackbar.md) ou um [modal](modal.md).

## Anatomia

1. Camada global: fixa no topo, acima das abas, com respiro da área segura (`insets.top` + `space.sm`, laterais `space.md`). Não bloqueia toques fora do aviso.
2. Superfície: `color.surface-variant`, contorno de 1 dp `cosmicBorders.sheet`, cantos `radius.md`, sombra `shadow.modal`, altura mínima `target.min-size`.
3. Medalha: [caixa de conquista](cartao-conquista.md) desbloqueada com lado `target.min-size` (48 dp).
4. Título: "Conquista alcançada!" (ou "Conquista secreta descoberta!") em `font.label` e `color.focus`.
5. Nome da conquista em `font.card-title` e `color.on-surface`, sem limite de linhas.
6. Recompensa (1.4): [moeda](moeda.md) `coin.size.badge` e "N de poeira estelar para coletar" em `font.caption` com `color.on-surface-variant`. A poeira estelar só entra no saldo quando o estudante coleta na tela Conquistas.
7. Fila (opcional): "+N na fila" em `font.caption` com `cosmicColors.inactive`.
8. Dispensar: botão com o ícone `close` (`space.md`, `color.on-surface-variant`) na borda direita, alvo de `target.min-size` sem área extra de toque, separado do resto do aviso por `space.sm`, com o nome "Dispensar aviso". Sem ele, o conteúdo tem respiro `space.md` à direita (#539).

## Variantes

| Variante | Uso | Diferença |
| --- | --- | --- |
| Conquista | Conquista do catálogo visível | Título "Conquista alcançada!" |
| Secreta | Conquista secreta descoberta (D13) | Título "Conquista secreta descoberta!" |
| Planeta desbloqueado | Constelação concluída no Cosmos | Pôster transparente do planeta (`48 × 48 dp`, `contain`, sem recorte nem borda) no lugar da medalha, título "Planeta desbloqueado!", nome do planeta, recompensa "+N de poeira estelar de bônus" e toque apenas dispensa o aviso |
| Com fila | Mais de uma conquista na mesma ação | Mostra "+N na fila" |

## Estados

| Estado | Aparência (tokens) | Comportamento | Acessibilidade |
| --- | --- | --- | --- |
| Entrada | Desce do topo e aparece (`motion.duration.medium`, `motion.easing.standard`) | Fica `motion.toast.visible` (4 s) | Anunciado em região ao vivo educada |
| Saída | Sobe e some em `motion.duration.medium` | O próximo da fila entra depois | — |
| Pressionado | `motion.scale-pressed` + `motion.opacity-pressed` | Abre a tela Conquistas com o detalhe da conquista aberto (#333) e dispensa o aviso | Papel `button`, nome com título, conquista e recompensa |
| Arrastado para cima | O aviso acompanha o dedo, só para cima | A partir de metade de `target.min-size` (24 dp), contados desde o toque, soltar dispensa o aviso sem abrir nada; menos que isso, ele volta ao lugar. Tira o aviso da frente do cabeçalho da tela (#539) | Botão "Dispensar aviso" e ação de acessibilidade de mesmo nome, com o mesmo efeito |
| Dispensado pelo botão | O botão `close` pressionado fica com `motion.opacity-pressed` | Dispensa o aviso sem abrir nada, como o arrasto (#539) | Papel `button`, nome "Dispensar aviso" |
| Movimento reduzido | Sem deslocamento: só aparece e some | Mesmo tempo | — |
| Desabilitado | Não se aplica | — | — |

## Acessibilidade

- Contraste: mesmos pares do [snackbar](snackbar.md) (`on-surface` e `focus` sobre `surface-variant`), mais `on-surface-variant` na recompensa; os valores ainda precisam ser calculados e registrados em `06-acessibilidade.md`.
- O nome acessível repete o texto visível, na ordem (WCAG 2.5.3): "Conquista alcançada! Primeira tarefa. 1 de poeira estelar para coletar. Toque para ver suas conquistas."
- Com movimento reduzido, o toque não aplica `motion.scale-pressed`; fica só a opacidade.
- O nome da conquista não tem limite de linhas: com a fonte ampliada, o cartão cresce.
- O som respeita o modo silencioso do aparelho, não interrompe o áudio de outro app e nunca é o único aviso: o toast mostra e anuncia o mesmo em texto.
- O gesto de arrastar tem alternativa por toque simples num controle visível: o botão "Dispensar aviso" (WCAG 2.5.1 e 2.5.7, `MOB-6`, `ACE-9`). O leitor de tela também oferece a ação de mesmo nome no aviso, e ele some sozinho em 4 s. Com movimento reduzido, o aviso ainda acompanha o dedo, porque é movimento comandado pelo estudante.
- O aviso some sozinho, mas nada se perde: a conquista e a data ficam na tela Conquistas (WCAG 2.2.1 não se aplica a um aviso que não exige ação).

## Faça e evite

- **Faça:** mostre um aviso por vez, em fila.
- **Faça:** ao desbloquear uma conquista, toque a fanfarra curta (`assets/sounds/achievement.wav`, [ADR-0006](../../docs/05-architecture/decisions/ADR-0006.md)), uma vez por ação, mesmo com várias na fila.
- **Evite:** vibração ou brilho em volta do cartão, e som no aviso de planeta desbloqueado.
- **Evite:** cobrir a barra de abas: o aviso fica no topo. Ali ele pode cobrir o cabeçalho (botão Voltar e título); por isso some sozinho, tem o botão de dispensar e pode ser arrastado para cima.

## Código

Implementado em [AchievementToast.tsx](../../src/view/components/AchievementToast.tsx) e [AchievementToastHost.tsx](../../src/view/components/AchievementToastHost.tsx), montado em `src/app/_layout.tsx`. A fila e o tempo ficam em `useAchievementToastViewModel`.
