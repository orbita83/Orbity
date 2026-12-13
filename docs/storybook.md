# Catálogo de componentes

O Storybook do Orbity renderiza os componentes React Native no navegador usando
`@storybook/react-native-web-vite`. A configuração fica em `.storybook/`.

## Executar

```sh
npm ci
npm run storybook:dev
```

O script se chama `storybook:dev`, e não `storybook`, porque o `expo-doctor` acusa conflito entre um script e um binário de mesmo nome em `node_modules/.bin` (#385).

Abra `http://localhost:6006`. Selecione **Design System → Botão primário**.
O comando abre o navegador automaticamente. Mantenha o terminal em execução
enquanto usa o catálogo e pressione Ctrl+C para encerrá-lo. Execute apenas uma
instância por vez: o erro `EADDRINUSE` indica que a porta 6006 já está ocupada.
Use **Controls** para alterar o rótulo e bloquear a interação; use **Tema** para
alternar entre claro e escuro. Os cliques são registrados no painel de ações.
Use Tab para inspecionar o foco por teclado.

## Gerar uma versão estática

```sh
npm run build-storybook
```

A saída fica em `storybook-static/` e não deve ser versionada.
O workflow de CI também executa esse comando em Pull Requests destinados à
`development`; uma falha no catálogo faz o job `storybook` e, com ele, o `validate` falharem. Tornar esse
status obrigatório para o merge é uma configuração administrativa da proteção
da branch `development`.

## Adicionar um componente

1. Especifique o componente em `design-system/04-componentes/`.
2. Implemente-o em `src/view/components/`, usando os tokens de `src/view/theme/`.
3. Adicione um arquivo `NomeDoComponente.stories.tsx` ao lado do componente,
   com o mesmo nome do arquivo do componente (por exemplo, `PrimaryButton.stories.tsx`).
4. Declare `title`, `component`, `args` e `tags: ["autodocs"]`, seguindo o botão.
5. Documente variantes e limitações; exponha propriedades editáveis em Controls.

As stories ficam fora de `src/app/` para não se tornarem rotas do Expo Router.
Os comandos normais do Expo continuam iniciando o aplicativo.
Roboto é carregada localmente no catálogo pelo pacote `@fontsource/roboto`;
a integração nativa deverá carregar a fonte com Expo Font.

As ViewModels navegam com o Expo Router (`RULES.md`, "Navegação na ViewModel"), mas as histórias
renderizam as telas sem um navegador montado. Por isso, o `.storybook/main.ts` substitui o
`expo-router` por `.storybook/mocks/expo-router.ts`: a navegação aparece no painel *Actions*, o foco
da tela roda uma vez ao montar e a rota não tem parâmetros. Para testar os destinos de verdade, use o
aplicativo ou um teste com `renderRouter` (ex.: `src/view/settings-navigation.test.tsx`).

O Skia web e o `react-native-svg` web (15.16+) pedem o registro de assets do React Native
(`react-native/Libraries/Image/AssetRegistry` e `@react-native/assets-registry/registry`), que o
`react-native-web` não tem e o React Native 0.87+ não instala mais. O `.storybook/main.ts` desvia os
dois para `.storybook/mocks/asset-registry.ts`, tanto no Vite (build) quanto no esbuild (pré-empacotamento).

## Catálogo atual

O catálogo possui histórias para `PrimaryButton`, `TaskCard`, `FilterChips`,
`NavBar` e a composição global do ODS. Elas demonstram variantes, estados
interativos e os temas claro, escuro ou cósmico quando aplicáveis. Os valores de
cor, espaço, tipografia e raio implementados vêm de
`design-system/02-tokens.md`.

Os tokens de hover, pressionado e desabilitado ainda não possuem valores
definitivos na especificação. Por isso, esses estados mantêm a aparência padrão
quando não há contrato visual disponível. O estado desabilitado bloqueia a ação
e expõe a semântica acessível, mas ainda não deve ser considerado visualmente
concluído.

O catálogo web permite revisar a apresentação, mas a validação de comportamento
e acessibilidade no Android/iOS deve ocorrer no aplicativo nativo.

## Teste de fumaça

`npm run test:storybook` abre cada história do build estático num Chromium e falha se alguma quebrar ao abrir (#403). O CI roda esse passo depois do `build-storybook`, no job `storybook`, abrindo até quatro histórias ao mesmo tempo. As histórias com a tag `webgl` (`tags: ["webgl"]` no `meta`) abrem uma de cada vez, depois das outras: sem GPU, como no CI, o WebGL roda em software num único processo de GPU, e várias cenas pesadas abertas juntas estouram o tempo de 15 s (#502). Use a tag em histórias que montam uma cena WebGL pesada, como o planeta 3D do Cosmos (`FocusWorldPlanet`). Para rodar localmente:

```sh
npx playwright install chromium   # só na primeira vez; no Linux, use --with-deps
npm run build-storybook
npm run test:storybook
```
