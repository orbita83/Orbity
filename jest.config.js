module.exports = {
  preset: 'jest-expo',
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|standard-navigation|three/)',
  ],
  // O Jest usa a primeira regra que casar: a específica de assets precisa vir antes da genérica.
  moduleNameMapper: {
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testMatch: [
    '**/?(*.)+(spec|test).[jt]s?(x)',
  ],
  // Worktrees locais ficam em .claude/worktrees (#227) e .dev/worktrees (#291). Sem estas regras, o Jest
  // roda os testes dessas cópias e indexa um segundo package.json "orbity" no haste map.
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/.claude/', '<rootDir>/.dev/'],
  modulePathIgnorePatterns: ['<rootDir>/.claude/', '<rootDir>/.dev/'],
  watchPathIgnorePatterns: ['<rootDir>/.claude/', '<rootDir>/.dev/'],
  clearMocks: true,
  // O primeiro teste de cada arquivo de tela monta a tela inteira pela primeira vez e, no runner do
  // CI, pode passar dos 5 s padrão do Jest sem nenhuma falha real (ex.: tasks-content.test.tsx).
  testTimeout: 15000,
  globalSetup: '<rootDir>/tests/setup/timezone.cjs',
  setupFiles: ['<rootDir>/tests/setup/skia.cjs', '<rootDir>/tests/setup/webview.cjs', 'react-native-gesture-handler/jestSetup', '<rootDir>/tests/setup/reanimated.cjs'],
};
