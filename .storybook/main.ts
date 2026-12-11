import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "@storybook/react-native-web-vite";

const config: StorybookConfig = {
  stories: ["../src/view/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs"],
  framework: "@storybook/react-native-web-vite",
  core: { disableTelemetry: true },
  // CanvasKit (WebAssembly do Skia) para o planeta procedural nas histórias (#221).
  staticDirs: [{ from: "../node_modules/canvaskit-wasm/bin/full", to: "/" }],
  // As ViewModels usam o Expo Router; nas histórias isoladas não há navegador montado.
  viteFinal: (viteConfig) => {
    const alias = { find: /^expo-router$/, replacement: fileURLToPath(new URL("./mocks/expo-router.ts", import.meta.url)) };
    const assetRegistry = fileURLToPath(new URL("./mocks/asset-registry.ts", import.meta.url));
    // O pacote `expo` instala o runtime do Expo ao ser importado, com `require`, que não existe no navegador.
    // Os módulos nativos que o container importa só usam o que o `expo-modules-core` oferece (#403).
    const expoPackage = { find: /^expo$/, replacement: fileURLToPath(new URL("./mocks/expo.ts", import.meta.url)) };
    // A versão web do expo-sqlite também usa `require`; as histórias não abrem o banco.
    const expoSqlite = { find: /^expo-sqlite$/, replacement: fileURLToPath(new URL("./mocks/expo-sqlite.ts", import.meta.url)) };
    // O react-native-svg 15.16 (web) importa o registro de assets do pacote @react-native/assets-registry,
    // que o React Native 0.87+ não instala mais. O Rollup do build usa este alias.
    const svgAssetRegistry = { find: /^@react-native\/assets-registry\/registry$/, replacement: assetRegistry };
    const current = viteConfig.resolve?.alias;
    const aliases = Array.isArray(current)
      ? [alias, expoPackage, expoSqlite, svgAssetRegistry, ...current]
      : [alias, expoPackage, expoSqlite, svgAssetRegistry, ...Object.entries(current ?? {}).map(([find, replacement]) => ({ find, replacement }))];
    // O Skia web importa o AssetRegistry do React Native, que não existe no react-native-web.
    // As dependências são pré-empacotadas pelo esbuild, que não usa o alias do Vite: o desvio fica aqui também.
    const esbuildOptions = viteConfig.optimizeDeps?.esbuildOptions ?? {};
    const assetRegistryPlugin = {
      name: "orbity-asset-registry",
      setup(build: { onResolve: (o: { filter: RegExp }, cb: () => { path: string }) => void }) {
        build.onResolve(
          { filter: /^(react-native\/Libraries\/Image\/AssetRegistry|@react-native\/assets-registry\/registry)$/ },
          () => ({ path: assetRegistry }),
        );
      },
    };
    return {
      ...viteConfig,
      resolve: { ...viteConfig.resolve, alias: aliases },
      optimizeDeps: {
        ...viteConfig.optimizeDeps,
        esbuildOptions: { ...esbuildOptions, plugins: [assetRegistryPlugin, ...(esbuildOptions.plugins ?? [])] },
      },
    };
  },
};

export default config;
