# Nave de ajuda e tutorial do Cosmos (HelpShip, CosmosTutorialDialog)

Origem no sistema base: Material 3, FAB e Dialog, adaptados. Situação: Novo (1.4). Motivo: quando o estudante trava sem poeira estelar no Cosmos, ele precisa entender como os planetas são revelados sem sair da aba (RF-0018 CA-08). A nave convida, e o tutorial explica em 4 passos. As animações são feitas no app com tokens, no lugar de arquivos GIF: elas seguem o tema e param com o movimento reduzido.

Referências locais: [grafo-constelacao.md](grafo-constelacao.md), [toast-guia.md](toast-guia.md), [modal.md](modal.md) e [02-tokens.md](../02-tokens.md).

## Quando usar

- **Nave:** no mapa da constelação, quando o estudante trava:
  - o saldo não dá para nenhuma estrela apagada da constelação aberta; ou
  - ele toca no botão "Faltam N", que também mostra o [toast guia](toast-guia.md) de poeira estelar.
- **Recolher:** abrir o tutorial recolhe a nave até a próxima vez que ele travar (um novo toque em "Faltam N", ou o saldo voltar a não bastar depois de ter bastado).

## Quando não usar

- Não mostre a nave enquanto o saldo carrega, com saldo suficiente para alguma estrela, com a constelação completa ou fora da aba.

## Anatomia

### Nave (`HelpShip`)

1. Nave alienígena (disco voador) minimalista em SVG de 40 dp (`space-32` + `space-8`), num alvo de `target.min-size`: cúpula translúcida em `focus` com contorno `text`, disco em `iconAccent` com contorno `text` e faixa central em `action`.
2. Entrada: desce devagar, de cima do mapa até o canto inferior esquerdo (`space.sm` das bordas), com um balanço lateral leve que zera ao pousar. Nunca sobe. Duração `motion.ship.flight` com `motion.easing.standard`. O canto fica livre de estrelas.
3. O disco gira em torno do próprio eixo: quatro luzes `streakFlame` dão a volta no aro (`motion.ship.spin`), e as que passam por trás ficam menores e mais apagadas.

### Tutorial (`CosmosTutorialDialog`)

1. Véu `color.scrim` e cartão no meio da tela: `color.surface-variant`, `radius.sheet`, contorno `border-subtle`, sombra `shadow.modal`, largura máxima de 384 dp (`size.dialog-icon` × 4).
2. Título "Como revelar planetas" (`font.title`) e ✕ "Fechar tutorial" (`target.min-size`).
3. Carrossel horizontal por páginas. Cada página tem um palco de 144 dp (`size.dialog-icon` × 1,5, fundo `sheet`, `radius.lg`) com a animação em loop (`motion.guide.loop`), um título em `font.card-title` e uma frase em `font.body`:
   1. **Ganhe poeira estelar:** o check de tarefa acende e uma moeda vai para o saldo, que passa de 0 para 1.
   2. **Escolha uma estrela:** o dedo toca a estrela, aparece o anel de seleção (`focus`) e o selo de preço.
   3. **Acenda:** o dedo toca o botão Acender e a estrela fica dourada com um pulo.
   4. **Revele o planeta:** o cadeado balança e some (`motion.unlock.*`) e o planeta da constelação aberta acende.
4. Pontos de página: o atual é mais largo (`space.lg`) e em `focus`; os outros têm `space.sm` e ficam em `border-control`.
5. Ações: "Anterior" (botão de texto, a partir do 2º passo) e "Próximo", que vira "Entendi" no último.

## Estados

| Estado | Aparência (tokens) | Comportamento | Acessibilidade |
| --- | --- | --- | --- |
| Nave descendo | Descida de `motion.ship.flight` | Já é tocável durante a descida | Botão "Abrir tutorial: como revelar planetas" |
| Nave pousada | Disco girando (`motion.ship.spin`) | Toque abre o tutorial | — |
| Passo do tutorial | Só a animação do passo à vista roda | Deslizar, Anterior ou Próximo trocam o passo | "Passo N de 4. Título. Frase", em região viva educada |
| Movimento reduzido | Nave já pousada, com o disco parado; animações no quadro final; troca de página sem rolagem animada | Igual | — |

## Acessibilidade

- Alternativa ao gesto de deslizar (WCAG 2.5.1): os botões Anterior e Próximo.
- O passo atual não depende só da cor (WCAG 1.4.1): o ponto atual é mais largo, e o leitor de tela anuncia "Passo N de 4".
- Movimento (WCAG 2.2.2): o tutorial fecha pelo ✕, pelo Entendi, pelo véu e pelo voltar do Android, e o movimento reduzido para tudo.
- As animações são decorativas e ficam fora do leitor de tela; o texto de cada passo diz o mesmo.

## Código

Implementado em [HelpShip.tsx](../../src/view/components/HelpShip.tsx) e [CosmosTutorialDialog.tsx](../../src/view/components/CosmosTutorialDialog.tsx), com o loop em `src/view/theme/useGuideLoop.ts`. A regra fica em `cosmos-content.tsx`, e a nave entra no mapa pela sobreposição (`children`) do `ConstellationMap`.
