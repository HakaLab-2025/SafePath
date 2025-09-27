import { defineConfig } from '@playwright/test';
import path from 'path';

const extensionRoot = path.resolve(__dirname, '..', '..');

export default defineConfig({
  testDir: path.resolve(__dirname, 'smoke'),
  timeout: 120 * 1000,
  retries: 0,
  use: {
    headless: false,
    viewport: { width: 1280, height: 720 },
    launchOptions: {
      args: [
        `--disable-extensions-except=${extensionRoot}`,
        `--load-extension=${extensionRoot}`,
      ],
    },
  },
  reporter: [['list']],
});
