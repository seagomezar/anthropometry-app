import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const isTest = mode === 'test';
  const rawEnv = loadEnv(mode, process.cwd(), ['VITE_', 'REACT_APP_']);
  const hasAuthGateway = Boolean((rawEnv.REACT_APP_AUTH_GATEWAY_URL || '').trim());
  const GATEWAY_REDACTED_CLIENT_KEYS = new Set([
    'REACT_APP_HASURA_ADMIN_SECRET',
    'REACT_APP_HASURA_API_KEY',
    'REACT_APP_HASHURA_API_KEY',
    'REACT_APP_ADMIN_PASSWORD',
  ]);

  const filteredEnv = Object.keys(rawEnv).reduce(
    (acc, key) => {
      if (hasAuthGateway && GATEWAY_REDACTED_CLIENT_KEYS.has(key)) {
        return acc;
      }
      if (key.startsWith('VITE_') || key.startsWith('REACT_APP_')) {
        acc[key] = rawEnv[key];
      }
      return acc;
    },
    { NODE_ENV: mode }
  );

  const processEnvDefines = isTest
    ? {}
    : {
        ...Object.keys(filteredEnv).reduce((acc, key) => {
          acc[`process.env.${key}`] = JSON.stringify(filteredEnv[key]);
          return acc;
        }, {}),
        'process.env': JSON.stringify(filteredEnv),
      };

  return {
    base: './',
    plugins: [react()],
    define: {
      __DEV__: JSON.stringify(mode !== 'production'),
      ...(isTest ? {} : { global: 'globalThis' }),
      ...processEnvDefines,
    },
    resolve: {
      alias: {
        '@blackbox-vision/ra-language-spanish': '@blackbox-vision/ra-language-spanish/dist-web/index.js',
      },
    },
    optimizeDeps: {
      exclude: ['@huggingface/transformers'],
    },
    worker: {
      format: 'es',
    },
    server: {
      port: 3000,
      open: false,
    },
    build: {
      outDir: 'dist',
      sourcemap: mode !== 'production',
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/setupTests.js',
      testTimeout: 20000,
    },
  };
});
