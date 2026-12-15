# Mapa de constelação

O mapa do Cosmos exibe as posições e conexões do catálogo escolhido em um palco quadrado (`aspectRatio: 1`), garantindo alinhamento entre nós vetoriais, camadas de brilho e área de toque.

## Anatomia e estados visuais

- **Estrela apagada:** núcleo com preenchimento `color.surface-variant` e contorno `color.border-control`, conectado por arestas tracejadas em `color.border-control`.
- **Estrela acesa:** núcleo preenchido em `cosmicTokens.color.streakFlame` com borda `cosmicTokens.color.streakFlameCore` e halo radial suave com os mesmos tokens (exceção ilustrativa da Regra 1.2 em [02-tokens.md](../02-tokens.md)); arestas entre duas estrelas acesas ficam contínuas e iluminadas em `streakFlame` (camada externa translúcida + núcleo nítido).
- **Estrela selecionada:** anel externo de seleção (`color.focus` quando apagada; `streakFlame` quando acesa).
- **Estrelas como botões:** cada estrela do mapa é um botão transparente de `target.min-size` (48 dp) centralizado sobre ela, com rótulo acessível ("Vega, apagada, custa 2 de poeira estelar") e estado `selected`. Não há lista separada abaixo do mapa: os nomes ficam só embaixo de cada estrela. O desenho (linhas, halos, nomes e selo de preço) é decorativo e fica oculto para o leitor de tela (`importantForAccessibility="no-hide-descendants"`); os botões seguem a ordem da constelação. A estrela escolhida ganha o anel de seleção (`focus` nas apagadas, `streakFlame` nas acesas) e, se apagada, o selo de preço acima dela (WCAG 1.4.1: anel e selo, além da cor). Abaixo do mapa, com um respiro de `space.md`, fica a dica (sem estrela escolhida) ou a ação: o botão Acender, ou o nome e a reflexão da estrela já acesa.
- **Nave de ajuda:** quando o estudante trava sem poeira estelar, a [nave de ajuda](nave-ajuda.md) desce devagar pelo mapa e pousa no canto inferior esquerdo, onde não cobre estrelas. Tocar nela abre o tutorial em carrossel.

## Meus astros

- **Botão "Meus astros" (`ShopButton`):** no topo da aba, acima do preview. Botão largo com o gradiente `cosmicGradients.action`, cantos `radius.lg`, ícone planeta com anel (`RingedPlanetIcon`: esfera em degradê `focus` → `iconAccent` → `action` e anel contínuo em `unlocked`) num círculo, "Meus astros" em `font.card-title`, a legenda "N de 8 astros desbloqueados" em `font.caption` (`on-action`) e a miniatura do astro escolhido, com cadeado se ainda estiver bloqueado. Alvo mínimo `target.min-size`; desabilitado enquanto o saldo carrega. A ordem da tela é botão "Meus astros" → preview do astro → mapa da constelação.
- **Pop-up (`PlanetShopDialog`, [modal.md](modal.md) variante Seleção):** véu `color.scrim`, superfície `surface-variant` com `radius.sheet` e no máximo 85% da altura da tela, cabeçalho com planeta com anel (`RingedPlanetIcon`: esfera em degradê `focus` → `iconAccent` → `action` e anel contínuo em `unlocked`), título "Meus astros" e "✕" (48 dp, "Fechar meus astros"). A grade de duas colunas fica num `ScrollView` vertical que rola quando não cabe. Tocar no véu também fecha.
- **Cartão do astro:** miniatura `size.dialog-icon`, nome do astro e linha de estado. O estado não depende só da cor (ODS 1.4): revelado mostra estrela cheia e "Desbloqueado"; bloqueado mostra a miniatura esmaecida (`button.opacity-disabled`) com o cadeado roxo (`lock` em `cosmicColors.iconAccent`, círculo `space.lg`) e "Cygnus · 2/5". O escolhido tem fundo `track`, contorno `focus` e nome em negrito. Papéis `radiogroup`/`radio` com `checked`; rótulo "Jardim Orbital de Cygnus, constelação Cygnus, bloqueado, 2 de 5 estrelas acesas". Escolher fecha o pop-up.
- **Preview bloqueado:** enquanto a constelação não está completa, o astro aparece esmaecido e coberto no centro por um cadeado grande (`lock` `space.lg` num círculo `size.dialog-icon` com fundo `card` e contorno `iconAccent`), com a dica "Acenda as 3 estrelas que faltam em Cygnus para revelar o astro". A constelação fica logo abaixo, com compra normal. Escolher um astro bloqueado abre o [toast guia](toast-guia.md).
- **Revelação:** depois da ignição da última estrela (800 ms), o cadeado do preview balança (`motion.duration.short`), cresce e some (`motion.duration.medium`) e o astro acende com um pulo (`motion.pop`), com as medidas de `motion.unlock.*`. Aparece "Astro revelado: Cristais de Lyra!" abaixo do botão "Meus astros" (região viva `polite`, sempre montada). Com movimento reduzido, o astro é revelado na hora, com o mesmo aviso. Enquanto o saldo carrega, nenhum cadeado aparece.

## Mapa do céu

- **Entrada:** botão redondo com o ícone `auto_awesome` no cabeçalho do Cosmos, ao lado do saldo (alvo `48 dp`, rótulo "Abrir mapa do céu"). Fica desabilitado enquanto o saldo carrega.
- **Anatomia:** tela cheia (`Modal`) com o título "Seu céu", um céu único, de no mínimo 320 dp de lado (numa janela menor ele passa da borda e se navega por arraste, para as regiões nunca ficarem abaixo de 48 dp nem a menos de 8 dp uma da outra), com as oito constelações em posições fixas (três fileiras de 3, 2 e 3 regiões, sem sobreposição) e fundo de estrelas decorativas. Constelação completa aparece inteira (arestas e estrelas em `streakFlame`/`streakFlameCore`, halo estático), com o nome e a miniatura do astro. Incompleta mostra só as estrelas já acesas, sem nome, para o céu crescer com o progresso. Sem nenhuma completa, a legenda "Complete uma constelação para vê-la aqui".
- **Gestos:** pinça aproxima (1× a 3×), arraste navega dentro dos limites e duplo toque centraliza.
- **Alternativa por toque (`MOB-6`):** botões visíveis Afastar (`remove`), Centralizar (`filter_center_focus`) e Aproximar (`add`), além de Fechar (`close`) e do voltar do Android.
- **Interação:** tocar numa constelação completa fecha o mapa e a abre no detalhe da aba.
- **Acessibilidade:** o desenho é decorativo; cada constelação completa é um botão com rótulo "Lyra, Cristais de Lyra, completa". Com movimento reduzido, o zoom pelos botões é aplicado sem transição e o mapa abre sem fade. Não há animação contínua.

## Fluxo de desbloqueio (pouco texto)

- **Meta:** ao lado do nome da constelação, barra de progresso com `★ 3/5` (`progressbar`, rótulo "3 de 5 estrelas acesas para liberar <planeta>"). A prévia do planeta mostra o selo do bônus, `+N` com a [moeda](moeda.md), enquanto a constelação não está completa.
- **Dica destacada:** "Toque numa estrela para ver o custo" fica fixa sob o mapa, acima do botão Acender, enquanto a constelação não está completa (continua com uma estrela escolhida), com o rótulo "Dica" em `font.caption` e `focus` acima do texto, num bloco de 48 dp com fundo `track`, contorno `focus`, ícone `touch_app` em `focus` e texto `font.label` em `text` (o destaque não depende só da cor: contorno e ícone).
- **Ação única:** selecionar uma estrela apagada abre uma barra com o nome e um botão com a [moeda](moeda.md) e o texto `Acender N`; sem saldo, o texto vira `Faltam N`, com aparência suave, mas continua tocável: cada toque mostra o [toast guia](toast-guia.md) de poeira estelar e chama a [nave de ajuda](nave-ajuda.md). Ele só fica desabilitado enquanto uma operação do Cosmos está em andamento (`busy`: acender uma estrela, equipar ou voltar ao Observatório). Os rótulos acessíveis começam pelo texto visível e completam a frase ("Acender 2 de poeira estelar em Vega", `ACE-6`).
- **Recompensa:** a reflexão da estrela aparece só depois de acesa.
- **Planeta completo:** só a ação `Equipar no foco`.

## Movimento e acessibilidade

- **Ignição:** somente após confirmação da compra, uma onda expansiva em `streakFlameCore` (`700–850 ms`, `useNativeDriver: true`) parte da estrela recém-acesa; erros ou compras rejeitadas não disparam a onda.
- **Cintilação:** as estrelas acesas pulsam suavemente enquanto a aba está visível.
- **Movimento reduzido (`reduceMotion`) ou aba fora de foco:** a onda expansiva e a cintilação são pausadas, preservando o halo estático, preenchimento e aresta contínua para diferenciar estados sem depender apenas de cor.
- **Painel do planeta:** utiliza a imagem do mundo quando o sistema solicita movimento reduzido.
