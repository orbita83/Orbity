const { withAppBuildGradle } = require('expo/config-plugins');

// O template do SDK 57 usa proguard-android.txt, que desativa otimizações.
// A configuração fica no plugin para sobreviver à regeneração via CNG.
function enableOptimizedProguard(contents) {
  const defaultFile = /getDefaultProguardFile\((["'])proguard-android(?:-optimize)?\.txt\1\)/g;
  const matches = contents.match(defaultFile);
  if (!matches || matches.length !== 1) {
    throw new Error('R8: esperado exatamente um arquivo ProGuard padrão; revise o template Android antes do build.');
  }
  return contents.replace(defaultFile, 'getDefaultProguardFile("proguard-android-optimize.txt")');
}

module.exports = function withAndroidR8(config) {
  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== 'groovy') {
      throw new Error('R8: o plugin requer o build.gradle Groovy do template Expo SDK 57.');
    }
    mod.modResults.contents = enableOptimizedProguard(mod.modResults.contents);
    return mod;
  });
};

module.exports.enableOptimizedProguard = enableOptimizedProguard;
