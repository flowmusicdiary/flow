/**
 * Icono de la app a elegir en Android (claro u oscuro).
 * Android no cambia el icono según el modo del sistema, así que Flow ofrece dos "alias" de la
 * actividad principal, cada uno con su icono, y activa uno u otro desde Ajustes.
 */
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const DARK_BG = '#1F1D1A';

function withIconFiles(config) {
  return withDangerousMod(config, ['android', async (cfg) => {
    const root = cfg.modRequest.projectRoot;
    const res = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');
    const put = (dir, name, from) => {
      fs.mkdirSync(path.join(res, dir), { recursive: true });
      fs.copyFileSync(path.join(root, from), path.join(res, dir, name));
    };
    put('drawable-nodpi', 'ic_launcher_dark_foreground.png', 'assets/android-icon-foreground-dark.png');
    put('drawable-nodpi', 'ic_launcher_dark_monochrome.png', 'assets/android-icon-monochrome.png');
    // Android 7 (sin iconos adaptativos): icono completo.
    put('mipmap-nodpi', 'ic_launcher_dark.png', 'assets/icon-dark.png');
    fs.mkdirSync(path.join(res, 'mipmap-anydpi-v26'), { recursive: true });
    fs.writeFileSync(path.join(res, 'mipmap-anydpi-v26', 'ic_launcher_dark.xml'),
      '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n' +
      '  <background android:drawable="@color/flowIconDarkBackground"/>\n' +
      '  <foreground android:drawable="@drawable/ic_launcher_dark_foreground"/>\n' +
      '  <monochrome android:drawable="@drawable/ic_launcher_dark_monochrome"/>\n</adaptive-icon>\n');
    fs.mkdirSync(path.join(res, 'values'), { recursive: true });
    fs.writeFileSync(path.join(res, 'values', 'flow_icon_colors.xml'),
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n  <color name="flowIconDarkBackground">${DARK_BG}</color>\n</resources>\n`);
    return cfg;
  }]);
}

function withIconAliases(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application[0];
    const main = app.activity.find((a) => a.$['android:name'] === '.MainActivity');
    if (!main) return cfg;
    const isLauncher = (f) => (f.category || []).some((c) => c.$['android:name'] === 'android.intent.category.LAUNCHER');
    // El lanzador pasa de la actividad a los alias.
    main['intent-filter'] = (main['intent-filter'] || []).filter((f) => !isLauncher(f));
    const launcher = [{ action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }], category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }] }];
    const alias = (name, icon, enabled) => ({
      $: {
        'android:name': name, 'android:targetActivity': '.MainActivity', 'android:enabled': String(enabled),
        'android:exported': 'true', 'android:icon': icon, 'android:roundIcon': icon,
      },
      'intent-filter': launcher,
    });
    app['activity-alias'] = (app['activity-alias'] || []).filter((a) => !['.IconLight', '.IconDark'].includes(a.$['android:name']));
    app['activity-alias'].push(alias('.IconLight', '@mipmap/ic_launcher', true), alias('.IconDark', '@mipmap/ic_launcher_dark', false));
    return cfg;
  });
}

module.exports = (config) => withIconAliases(withIconFiles(config));
