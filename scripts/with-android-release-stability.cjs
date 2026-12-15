const { withAppBuildGradle, withGradleProperties } = require('expo/config-plugins');

const LINT_MARKER = '// orbity: sem lint no build de release';

// O lint do release (lintVital) gera um modelo por biblioteca. No EAS, o daemon do Gradle caiu
// logo depois de `react-native-android-widget:generateReleaseLintModel`, nas duas tentativas do
// build de producao da 0.3.0. O lint roda no CI e nos hooks; o AAB nao depende dele.
function disableReleaseLint(contents) {
  if (contents.includes(LINT_MARKER)) return contents;
  const androidBlock = /^android\s*\{/m;
  if (!androidBlock.test(contents)) {
    throw new Error('Lint: nao achei o bloco android do build.gradle; revise o template Android antes do build.');
  }
  return contents.replace(
    androidBlock,
    (match) => `${match}\n    ${LINT_MARKER}\n    lint {\n        checkReleaseBuilds = false\n    }`,
  );
}

const PROPERTIES = {
  'org.gradle.workers.max': '3',
  'kotlin.daemon.jvmargs': '-Xmx2g',
};

// Sem x86/x86_64 (so emulador): metade da compilacao nativa, que sufocava o worker do EAS.
// So no perfil production; o preview continua com x86_64 para validar no emulador.
const PRODUCTION_PROPERTIES = { reactNativeArchitectures: 'armeabi-v7a,arm64-v8a' };

function setProperties(properties, profile = process.env.EAS_BUILD_PROFILE) {
  const wanted = profile === 'production' ? { ...PROPERTIES, ...PRODUCTION_PROPERTIES } : PROPERTIES;
  for (const [key, value] of Object.entries(wanted)) {
    const found = properties.find((item) => item.type === 'property' && item.key === key);
    if (found) found.value = value;
    else properties.push({ type: 'property', key, value });
  }
  return properties;
}

module.exports = function withAndroidReleaseStability(config) {
  config = withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== 'groovy') {
      throw new Error('Lint: o plugin requer o build.gradle Groovy do template Expo SDK 58.');
    }
    mod.modResults.contents = disableReleaseLint(mod.modResults.contents);
    return mod;
  });
  return withGradleProperties(config, (mod) => {
    mod.modResults = setProperties(mod.modResults);
    return mod;
  });
};

module.exports.disableReleaseLint = disableReleaseLint;
module.exports.setProperties = setProperties;
