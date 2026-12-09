const { describe, expect, it } = require('@jest/globals');
const { enableOptimizedProguard } = require('../scripts/with-android-r8.cjs');

describe('configuração R8 do Prebuild', () => {
  it('ativa o arquivo otimizado preservando regras específicas e assinatura', () => {
    const original = `release {
      signingConfig signingConfigs.debug
      proguardFiles getDefaultProguardFile("proguard-android.txt"), "proguard-rules.pro"
    }`;
    expect(enableOptimizedProguard(original)).toBe(original.replace('proguard-android.txt', 'proguard-android-optimize.txt'));
  });

  it('aceita aspas simples e é idempotente em Prebuild repetido', () => {
    const result = enableOptimizedProguard("proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'");
    expect(enableOptimizedProguard(result)).toBe(result);
  });

  it.each(['', 'proguardFiles "custom.pro"', 'getDefaultProguardFile("proguard-android.txt")\ngetDefaultProguardFile("proguard-android.txt")'])(
    'interrompe a geração quando o template deixa de ser reconhecido: %s',
    (contents) => expect(() => enableOptimizedProguard(contents)).toThrow('esperado exatamente um'),
  );
});
