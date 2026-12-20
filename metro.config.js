// Configuración de Metro: añade los modelos .tflite (filtro de voz) como archivos de la app.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('tflite');

module.exports = config;
