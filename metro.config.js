// Configuração do Metro necessária para o Firebase JS SDK no React Native.
//
// Objetivo: o pacote `firebase` publica parte dos módulos internos em CommonJS
// (.cjs) e declara "exports" condicionais no package.json. Sem os dois ajustes
// abaixo, o Metro resolve a variante de navegador e o app quebra em tempo de
// execução com "Component auth has not been registered yet".
//
// - sourceExts + 'cjs': permite resolver os arquivos .cjs do SDK.
// - unstable_enablePackageExports = false: faz o Metro usar o campo "main"
//   (build React Native) em vez do mapa "exports" (build de navegador).
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.sourceExts = [...config.resolver.sourceExts, 'cjs'];
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
