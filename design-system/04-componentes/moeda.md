# Moeda e saldo (CoinIcon, CoinBalance, CollectStarsButton, CoinFlight)

Origem no sistema base: nenhuma (ilustração própria). Situação: Novo (1.4). Motivo: o app tem uma moeda, a **poeira estelar**. Ela é ganha na sequência, nas conquistas e no foco, e gasta para acender estrelas no Cosmos. Por isso precisa de uma marca única em todas as telas.

## Nome

A moeda se chama **poeira estelar** em todo o app (#454). "Estrela" fica só para as estrelas das constelações, acesas com ela no Cosmos. As quantidades seguem a forma "N de poeira estelar", que não flexiona, e o saldo vem com o nome na frente: "Poeira estelar: N". Os textos saem de `src/view/stardustCopy.ts`.

## Quando usar

- `CoinIcon`: onde um número for **poeira estelar para gastar ou ganhar**: saldo, preço de uma estrela do Cosmos, recompensa de conquista, bônus de constelação, rendimento por bloco do Modo Foco e o atalho do saldo na Tela Inicial.
- `CoinBalance`: no cabeçalho das telas que mudam o saldo (Conquistas e Cosmos).
- `CollectStarsButton`: na conquista alcançada com poeira estelar ainda não coletada e no aviso "Coletar tudo".
- `CoinFlight`: depois de coletar, para levar as moedas do botão até o saldo.

## Quando não usar

- Não use a moeda para as estrelas **acesas de uma constelação** nem para a contagem "3/5" das estrelas do mapa: essas continuam com o ícone `star` em `cosmicColors.streakFlame`.
- Não use o caractere "★" solto como moeda.

## Anatomia

1. Moeda: círculo com gradiente radial `coin.light` → `coin.base` → `coin.dark` e estrela gravada em `coin.glyph`, ocupando 60% do lado. Tamanhos `coin.size.badge` (16), `text` (20), `button` (20) e `balance` (28). Coletada: `coin.collected-opacity` (0,5).
2. Saldo: pílula de `coin.balance-height` (40 dp) com a moeda `balance` e o número em `font.card-title`.
3. Botão Coletar: `PrimaryButton` com a moeda `button`, o valor e o reflexo laminado (`effect.shine.*`); depois da coleta vira o texto "N de poeira estelar coletada" com a moeda a 50%, sem reflexo.

4. Selo de moedas a resgatar (#435): pílula no canto do atalho do troféu, na Tela Inicial, com o total ("+1", "+5") em `font.caption` com peso 700 e `coin.glyph` sobre `coin.base`, com `radius.md`. Não leva a moeda desenhada e só aparece quando há algo a coletar.

## Estados

| Estado | Aparência | Comportamento | Acessibilidade |
| --- | --- | --- | --- |
| Saldo padrão | Pílula com moeda e número | Muda quando o saldo muda | "Poeira estelar: N" |
| Saldo mudou | Pulo `motion.coin.bump` (480 ms, escala 1,2) | Sem pulo com movimento reduzido | O novo valor é anunciado pela tela que coletou |
| Coletar | Botão com valor e reflexo | Toque credita, toca o som da moeda e dispara o voo | "Coletar N de poeira estelar de <conquista>" |
| Coletando | Botão ocupado | Ignora toques repetidos (idempotente) | `busy` |
| Coletadas | Moeda a 50% e texto "N de poeira estelar coletada" | Sem ação | Estado em texto, não só na opacidade |
| Voo | Até 6 moedas em `motion.coin.flight` (760 ms, 70 ms entre elas) | Some com movimento reduzido | Decorativo, fora do leitor de tela |

## Acessibilidade

- A moeda é decorativa: o valor sempre aparece em texto ao lado.
- O som da moeda (`assets/sounds/coin.wav`, [ADR-0006](../../docs/05-architecture/decisions/ADR-0006.md)) respeita o modo silencioso do aparelho e nunca é o único aviso: a tela também anuncia "+N de poeira estelar coletada. Saldo: M." numa região viva.
- O botão Coletar tem 48 dp de altura; o rótulo branco sobre `color.action` fica em 4,61:1 no pior instante do reflexo.

## Código

`src/view/components/CoinIcon.tsx`, `CoinBalance.tsx`, `CollectStarsButton.tsx`, `CoinFlight.tsx` e `ShineSweep.tsx`; histórias em `CoinBalance.stories.tsx`.
