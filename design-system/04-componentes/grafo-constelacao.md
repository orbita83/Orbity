# Mapa de constelação

O mapa do Cosmos exibe as posições e conexões do catálogo escolhido em um palco quadrado (`aspectRatio: 1`), garantindo alinhamento entre nós vetoriais, camadas de brilho e área de toque.

## Anatomia e estados visuais

- **Estrela apagada:** núcleo com preenchimento `color.surface-variant` e contorno `color.border-control`, conectado por arestas tracejadas em `color.border-control`.
- **Estrela acesa:** núcleo preenchido em `cosmicTokens.color.streakFlame` com borda `cosmicTokens.color.streakFlameCore` e halo radial suave com os mesmos tokens (exceção ilustrativa da Regra 1.2 em [02-tokens.md](../02-tokens.md)); arestas entre duas estrelas acesas ficam contínuas e iluminadas em `streakFlame` (camada externa translúcida + núcleo nítido).
- **Estrela selecionada:** anel externo de seleção (`color.focus` quando apagada; `streakFlame` quando acesa).
- **Alvos de toque e lista equivalente:** cada nó do mapa tem área de toque transparente (`r = 9` no `viewBox` `100×100`), complementada pela lista textual abaixo do mapa com nome, estado, preço e altura mínima `target.min-size` (`48 dp`).

## Movimento e acessibilidade

- **Ignição:** somente após confirmação da compra, uma onda expansiva em `streakFlameCore` (`700–850 ms`, `useNativeDriver: true`) parte da estrela recém-acesa; erros ou compras rejeitadas não disparam a onda.
- **Cintilação:** as estrelas acesas pulsam suavemente enquanto a aba está visível.
- **Movimento reduzido (`reduceMotion`) ou aba fora de foco:** a onda expansiva e a cintilação são pausadas, preservando o halo estático, preenchimento e aresta contínua para diferenciar estados sem depender apenas de cor.
- **Painel do planeta:** utiliza a imagem do mundo quando o sistema solicita movimento reduzido.
