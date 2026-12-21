// Firma propia para Android: si existen las variables FLOW_KEYSTORE_PATH y FLOW_KEYSTORE_PASSWORD
// (las pone el flujo de GitHub a partir de sus secretos), la versión "release" se firma con la
// clave de Flow. Si no existen, se usa la clave de pruebas, como antes.
const { withAppBuildGradle } = require('expo/config-plugins');

const SIGNING = `
        release {
            if (System.getenv('FLOW_KEYSTORE_PATH')) {
                storeFile file(System.getenv('FLOW_KEYSTORE_PATH'))
                storePassword System.getenv('FLOW_KEYSTORE_PASSWORD')?.trim()
                keyAlias 'flow'
                keyPassword System.getenv('FLOW_KEYSTORE_PASSWORD')?.trim()
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let g = cfg.modResults.contents;
    if (!g.includes("FLOW_KEYSTORE_PATH")) {
      g = g.replace(/signingConfigs\s*\{/, (m) => m + SIGNING);
      g = g.replace(
        /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/,
        "$1signingConfig System.getenv('FLOW_KEYSTORE_PATH') ? signingConfigs.release : signingConfigs.debug"
      );
    }
    cfg.modResults.contents = g;
    return cfg;
  });
};
