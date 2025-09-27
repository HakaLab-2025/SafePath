import { defineConfig } from 'rollup';
import commonjs from '@rollup/plugin-commonjs';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import copy from 'rollup-plugin-copy';

const sharedPlugins = [nodeResolve(), commonjs()];

const copyStaticAssets = copy({
  targets: [
    {
      src: [
        'manifest.json',
        'background.html',
        'hakalab.html',
        'popup.html',
        'icono.png',
        'create_pom.js',
        'baseline-client.js',
        'baseline-hook.js',
      ],
      dest: 'dist',
    },
    {
      src: ['CSS', 'JS', '_locales', 'public'],
      dest: 'dist',
    },
    {
      src: [
        'IMG/degradado.png',
        'IMG/icon16.png',
        'IMG/icon48.png',
        'IMG/icon128.png',
        'IMG/logo_color.png',
        'IMG/LogoMini_.jpg',
      ],
      dest: 'dist/IMG',
    },
  ],
  hook: 'writeBundle',
});

export default defineConfig([
  {
    input: 'background.js',
    output: {
      file: 'dist/background.js',
      format: 'iife',
      sourcemap: true,
    },
    plugins: [...sharedPlugins, copyStaticAssets],
    treeshake: false,
  },
  {
    input: 'content_script.js',
    output: {
      file: 'dist/content_script.js',
      format: 'iife',
      sourcemap: true,
    },
    plugins: [...sharedPlugins],
    treeshake: false,
  },
]);
