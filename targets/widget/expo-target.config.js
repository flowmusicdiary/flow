/** Widget de iPhone: tiempo de hoy, racha y objetivo. Lee los datos que guarda la app en el App Group. */
/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'FlowWidget',
  displayName: 'Flow',
  deploymentTarget: '17.0',
  colors: {
    $accent: { light: '#8A5A2B', dark: '#D9A66B' },
    $widgetBackground: { light: '#EFE9DC', dark: '#1F1D1A' },
    accent: { light: '#8A5A2B', dark: '#D9A66B' },
    background: { light: '#EFE9DC', dark: '#1F1D1A' },
    ink: { light: '#2A2722', dark: '#ECE5D6' },
    muted: { light: '#6F685C', dark: '#A59D8D' },
    line: { light: '#D6CEBD', dark: '#3A362F' },
  },
  entitlements: {
    'com.apple.security.application-groups': config.ios.entitlements['com.apple.security.application-groups'],
  },
});
