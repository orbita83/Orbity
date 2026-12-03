# Mapa de constelação

O mapa do Cosmos exibe as posições e conexões do catálogo escolhido em um palco quadrado (`aspectRatio: 1`), garantindo alinhamento entre nós vetoriais, camadas de brilho e área de toque.

## Anatomia e estados visuais

- **Estrela apagada:** núcleo com preenchimento `color.surface-variant` e contorno `color.border-control`, conectado por arestas tracejadas em `color.border-control`.
- **Estrela acesa:** núcleo preenchido em `cosmicTokens.color.streakFlame` com borda `cosmicTokens.color.streakFlameCore` e halo radial suave com os mesmos tokens (exceção ilustrativa da Regra 1.2 em [02-tokens.md](../02-tokens.md)); arestas entre duas estrelas acesas ficam contínuas e iluminadas em `streakFlame` (camada externa translúcida + núcleo nítido).
- **Estrela selecionada:** anel externo de seleção (`color.focus` quando apagada; `streakFlame` quando acesa).
- **Alvos de toque e lista equivalente:** cada nó do mapa tem área de toque transparente (`r = 9` no `viewBox` `100×100`), complementada por chips abaixo do mapa (altura mínima `target.min-size`, `48 dp`): estrela vazia + custo para as apagadas, estrela cheia + nome para as acesas. O detalhe fica no rótulo acessível ("Vega, apagada, custa 2 estrelas").

## Fluxo de desbloqueio (pouco texto)

- **Meta:** ao lado do nome da constelação, barra de progresso com `★ 3/5` (`progressbar`, rótulo "3 de 5 estrelas acesas para liberar <planeta>"). A prévia do planeta mostra o selo `+N ★` do bônus enquanto a constelação não está completa.
- **Dica:** "Toque numa estrela" aparece sob o mapa até a primeira seleção.
- **Ação única:** selecionar uma estrela apagada abre uma barra com o nome e um botão `★ Acender N`; sem saldo, o mesmo botão fica desabilitado como `★ Faltam N`. Os rótulos acessíveis dizem a frase completa.
- **Recompensa:** a reflexão da estrela aparece só depois de acesa.
- **Planeta completo:** só a ação `Equipar no foco`.

## Movimento e acessibilidade

- **Ignição:** somente após confirmação da compra, uma onda expansiva em `streakFlameCore` (`700–850 ms`, `useNativeDriver: true`) parte da estrela recém-acesa; erros ou compras rejeitadas não disparam a onda.
- **Cintilação:** as estrelas acesas pulsam suavemente enquanto a aba está visível.
- **Movimento reduzido (`reduceMotion`) ou aba fora de foco:** a onda expansiva e a cintilação são pausadas, preservando o halo estático, preenchimento e aresta contínua para diferenciar estados sem depender apenas de cor.
- **Painel do planeta:** utiliza a imagem do mundo quando o sistema solicita movimento reduzido.
