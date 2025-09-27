import { test, expect, chromium } from '@playwright/test';
import * as fs from 'fs';
import * as os from 'os';
import path from 'path';

const extensionPath = path.resolve(__dirname, '..', '..');
const normalizedExtensionPath = path.resolve(extensionPath);

async function launchExtension() {
  // Usamos un perfil temporal para simular la primera ejecución de la extensión.
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hakapath-smoke-'));
  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: false,
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`,
    ],
  });

  const extensionId = await getExtensionId(userDataDir);
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/hakalab.html`);

  return { context, page, userDataDir };
}

test.describe('Smoke básico de HakaPath', () => {
  test('carga la extensión y muestra el popup base', async () => {
    const { context, page, userDataDir } = await launchExtension();

    try {
      await page.waitForLoadState('domcontentloaded');
      await expect(page).toHaveTitle(/HakaPath/i);
      const image = page.locator('img[src="IMG/degradado.png"]');
      await expect(image).toBeVisible();
      const naturalWidth = await image.evaluate((img: HTMLImageElement) => img.naturalWidth);
      expect(naturalWidth).toBeGreaterThan(0);
    } finally {
      await context.close();
      fs.rmSync(userDataDir, { recursive: true, force: true });
    }
  });
});

async function getExtensionId(userDataDir: string): Promise<string> {
  const prefPath = path.join(userDataDir, 'Default', 'Preferences');
  const deadline = Date.now() + 15000;

  while (Date.now() < deadline) {
    if (fs.existsSync(prefPath)) {
      try {
        const raw = fs.readFileSync(prefPath, 'utf-8');
        const prefs = JSON.parse(raw);
        const settings = prefs?.extensions?.settings;
        if (settings) {
          const entries = Object.entries(settings);
          for (const [id, value] of entries) {
            const candidatePath = value?.path || value?.manifest?.path;
            const manifestName = value?.manifest?.name;
            if (candidatePath && path.resolve(candidatePath) === normalizedExtensionPath) {
              return id;
            }
            if (manifestName && manifestName.toLowerCase() === 'hakapath') {
              return id;
            }
          }
          if (entries.length === 1) {
            return entries[0][0];
          }
        }
      } catch (_err) {
        // file may be in-flight; wait and retry
      }
    }

    await delay(250);
  }

  throw new Error('No fue posible determinar el ID de la extensión.');
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
