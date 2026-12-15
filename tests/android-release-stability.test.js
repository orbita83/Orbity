const { describe, expect, it } = require('@jest/globals');
const { disableReleaseLint, setProperties } = require('../scripts/with-android-release-stability.cjs');

describe('estabilidade do build de release no Prebuild', () => {
  const template = 'apply plugin: "com.android.application"\n\nandroid {\n    ndkVersion rootProject.ext.ndkVersion\n}\n';

  it('desliga o lint do release dentro do bloco android', () => {
    const result = disableReleaseLint(template);
    expect(result).toContain('checkReleaseBuilds = false');
    expect(result.indexOf('android {')).toBeLessThan(result.indexOf('lint {'));
  });

  it('é idempotente em Prebuild repetido', () => {
    const once = disableReleaseLint(template);
    expect(disableReleaseLint(once)).toBe(once);
  });

  it('interrompe a geração quando o bloco android não existe', () => {
    expect(() => disableReleaseLint('apply plugin: "x"')).toThrow('bloco android');
  });

  it('define as propriedades do Gradle sem duplicar', () => {
    const result = setProperties([{ type: 'property', key: 'org.gradle.workers.max', value: '8' }], 'production');
    expect(result.filter((item) => item.key === 'org.gradle.workers.max')).toEqual([
      { type: 'property', key: 'org.gradle.workers.max', value: '3' },
    ]);
    expect(result.some((item) => item.key === 'kotlin.daemon.jvmargs')).toBe(true);
    expect(result.find((item) => item.key === 'reactNativeArchitectures').value).toBe('armeabi-v7a,arm64-v8a');
  });

  it('mantem x86 fora do perfil production', () => {
    const result = setProperties([], 'preview');
    expect(result.some((item) => item.key === 'reactNativeArchitectures')).toBe(false);
  });
});
