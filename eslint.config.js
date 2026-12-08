// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // The 3D world is an imperative three.js scene: refs move the camera from gesture
    // callbacks and useFrame, and JSX props are three.js object properties. These files
    // opt out of the React compiler ('use no memo'), so its render-purity rules do not apply.
    files: ['src/ui/world3d/**', 'src/app/world3d.tsx'],
    rules: {
      'react/no-unknown-property': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/immutability': 'off',
    },
  },
]);
