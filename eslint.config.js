// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");
const sqliteExecutor = "src/infra/database/expoSqlExecutor.ts";
const notificationService = "src/infra/services/expoNotificationService.ts";
const soundService = "src/infra/services/expoAudioSoundService.ts";
const testDriver = {
  group: ["node:sqlite"],
  message: "O node:sqlite só roda no Node e é só para testes (tests/fixtures).",
};
const sqlitePattern = {
  group: ["expo-sqlite", "expo-sqlite/**"],
  message: `Use ISqlExecutor. Só ${sqliteExecutor} importa o expo-sqlite.`,
};
const notificationPattern = {
  group: ["expo-notifications", "expo-notifications/**"],
  message: `Use INotificationService. Só ${notificationService} importa o expo-notifications.`,
};
const audioPattern = {
  group: ["expo-audio", "expo-audio/**"],
  message: `Use ISoundService. Só ${soundService} importa o expo-audio.`,
};

module.exports = defineConfig([
  expoConfig,
  {
    // .claude/** são as cópias de trabalho do Claude Code (#227), cada uma com o próprio storybook-static.
    ignores: ["dist/*", "storybook-static/**", ".claude/**"],
  },
  {
    // Testes em .js sob tests/ rodam no Node via Jest (#321).
    files: ["tests/**/*.js"],
    languageOptions: {
      globals: {
        __dirname: "readonly",
        __filename: "readonly",
        Buffer: "readonly",
      },
    },
  },
  {
    // ADR-0001, ADR-0002 e ADR-0006: drivers nativos ficam restritos aos seus adaptadores na infraestrutura.
    files: ["src/**"],
    ignores: [sqliteExecutor, notificationService, soundService],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          sqlitePattern,
          notificationPattern,
          audioPattern,
          testDriver,
        ],
      }],
    },
  },
  {
    files: [sqliteExecutor],
    rules: {
      "no-restricted-imports": ["error", { patterns: [notificationPattern, audioPattern, testDriver] }],
    },
  },
  {
    files: [notificationService],
    rules: {
      "no-restricted-imports": ["error", { patterns: [sqlitePattern, audioPattern, testDriver] }],
    },
  },
  {
    files: [soundService],
    rules: {
      "no-restricted-imports": ["error", { patterns: [sqlitePattern, notificationPattern, testDriver] }],
    },
  },
]);
