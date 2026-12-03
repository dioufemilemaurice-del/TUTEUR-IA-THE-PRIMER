// Extends app.json. LEON_SINGLE_BUNDLE=1 builds the web demo as one bundle
// (no async route chunks) so it can be inlined into a single self-contained page.
module.exports = ({ config }) => {
  if (process.env.LEON_SINGLE_BUNDLE !== '1') return config;
  return {
    ...config,
    plugins: (config.plugins ?? []).map((p) => (p === 'expo-router' ? ['expo-router', { asyncRoutes: { web: false, default: false } }] : p)),
  };
};
