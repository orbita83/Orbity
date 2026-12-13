const { withAppBuildGradle } = require('expo/config-plugins');

// O template do SDK 57 usava proguard-android.txt, que desativa otimizações. O do SDK 58 já usa
// proguard-android-optimize.txt: aqui o plugin não muda nada, mas continua garantindo o arquivo
// otimizado e interrompe o Prebuild se um template futuro deixar de ser reconhecido (CNG).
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
      throw new Error('R8: o plugin requer o build.gradle Groovy do template Expo SDK 58.');
    }
    mod.modResults.contents = enableOptimizedProguard(mod.modResults.contents);
    return mod;
  });
};

module.exports.enableOptimizedProguard = enableOptimizedProguard;
