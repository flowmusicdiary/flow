// Configuración de Metro: añade los modelos .tflite (filtro de voz) como archivos de la app.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('tflite');

// El codificador .mp3 publica su versión "require" como script suelto (sin exports):
// se usa siempre su versión de módulo ES.
const LAME = path.join(__dirname, 'node_modules/@breezystack/lamejs/dist/lamejs.js');
const base = config.resolver.resolveRequest;
config.resolver.resolveRequest = (ctx, name, platform) =>
  name === '@breezystack/lamejs'
    ? { type: 'sourceFile', filePath: LAME }
    : (base ? base(ctx, name, platform) : ctx.resolveRequest(ctx, name, platform));

module.exports = config;
