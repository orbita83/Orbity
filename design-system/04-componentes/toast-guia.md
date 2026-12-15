# Toast guia do Cosmos (CosmosGuideToast)

Origem no sistema base: Material 3, Snackbar, adaptado. Situação: Novo (1.4). Motivo: mostrar, no momento em que a dúvida aparece, onde tocar para acender a primeira estrela ou revelar um planeta escolhido na ["Meus astros"](grafo-constelacao.md#meus-astros) (RF-0018 CA-06 e CA-07). A demonstração é uma animação curta em loop, feita no app com tokens, no lugar de um arquivo GIF: ela segue o tema e para com o movimento reduzido.

Referências locais: [toast-conquista.md](toast-conquista.md), [snackbar.md](snackbar.md) e [02-tokens.md](../02-tokens.md).

## Quando usar

- **Primeira estrela (`star`):** ao abrir a aba Cosmos sem nenhuma estrela acesa, depois de o saldo carregar. Volta a cada abertura até a primeira estrela ser acesa.
- **Planeta bloqueado (`planet`):** a cada escolha, no pop-up "Meus astros", de um planeta cuja constelação ainda não está completa.
- **Falta poeira estelar (`coins`):** a cada toque no botão "Faltam N" (o botão de acender sem saldo, que fica suave mas tocável). Junto com ele, a [nave de ajuda](nave-ajuda.md) entra no mapa, e a instrução convida a tocar nela.

## Quando não usar

- Não use enquanto o saldo carrega nem depois de um erro de carga.
- Não use para avisar que algo deu certo: o desbloqueio é anunciado na região viva abaixo do botão "Meus astros".

## Anatomia

1. Camada da tela: fixa embaixo, acima da barra de abas (laterais `space.lg`, base `space.md`). O topo fica livre para o [toast de conquista](toast-conquista.md), que é global.
2. Superfície igual à do toast de conquista: `color.surface-variant`, contorno `cosmicBorders.sheet`, cantos `radius.md`, sombra `shadow.modal`.
3. Demonstração (decorativa, fora do leitor de tela), num quadro `card` de `target.min-size` + `space.md`:
   - `star`: a moeda e a estrela vazia; o dedo (`touch_app`) chega, toca (`motion.guide.tapScale`) e a estrela acende em `streakFlame` com um pulo (`motion.unlock.pulseScale`).
   - `planet`: a miniatura esmaecida do planeta com o selo de cadeado; o dedo toca, o cadeado some e o planeta acende, como acontece ao acender a última estrela.
   - `coins`: o check de tarefa vazio; o dedo toca e ele vira uma moeda.
   - Cada volta dura `motion.guide.loop`.
4. Título em `font.label` e `color.focus`: "Acenda sua primeira estrela", "Planeta bloqueado" ou "Falta poeira estelar".
5. Instrução em `font.caption` e `color.on-surface`, sem limite de linhas. No planeta, diz qual constelação acender e quantas estrelas faltam.
6. Botão "Fechar" (`close`), alvo `target.min-size`.

## Estados

| Estado | Aparência (tokens) | Comportamento | Acessibilidade |
| --- | --- | --- | --- |
| Entrada | Sobe e aparece (`motion.duration.medium`, `motion.easing.standard`) | Fica `motion.toast.guideVisible` (8 s) | Título e instrução anunciados numa região viva educada |
| Troca | Outro planeta bloqueado escolhido | O guia é substituído, com o tempo zerado; escolher um planeta revelado fecha o guia de planeta | — |
| Fechado | Some | Pelo botão, pelo tempo, por uma estrela acesa ou ao abrir o tutorial da nave | Botão "Fechar orientação" |
| Movimento reduzido | Sem deslocamento e sem loop: mostra o quadro final parado | Mesmo tempo | — |

## Acessibilidade

- Movimento em loop que dura mais de 5 s precisa de como parar (WCAG 2.2.2): o botão de fechar fica sempre visível, e o movimento reduzido mostra o quadro final parado.
- O aviso some sozinho, mas nada se perde: a dica do preview ("Acenda as N estrelas que faltam…") e a dica "Toque numa estrela para ver o custo" continuam na tela (WCAG 2.2.1 não se aplica).
- O nome acessível repete o texto visível: "Planeta bloqueado. Acenda as estrelas de Cygnus, logo abaixo, para revelar este planeta. Faltam 3 estrelas."
- Contraste: os mesmos pares do toast de conquista.

## Código

Implementado em [CosmosGuideToast.tsx](../../src/view/components/CosmosGuideToast.tsx), montado em `cosmos-content.tsx`, que controla qual guia aparece e o tempo na tela.
