// Extiende app.json. EXPO_BASE_URL permite publicar la versión web en una subcarpeta
// (por ejemplo /flow en GitHub Pages) sin afectar a las apps de Android e iOS.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...(config.experiments || {}), ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {}) },
});
