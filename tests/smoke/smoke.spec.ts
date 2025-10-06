import { test, expect, chromium, Page } from '@playwright/test';
import * as fs from 'fs';
import * as os from 'os';
import path from 'path';

const extensionPath = path.resolve(__dirname, '..', '..');
const normalizedExtensionPath = path.resolve(extensionPath);

async function launchExtension() {
  // Usamos un perfil temporal para simular la primera ejecución de la extensión.
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'safepath-smoke-'));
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

test.describe('Smoke básico de SafePath', () => {
  test('carga la extensión y muestra el popup base', async () => {
    const { context, page, userDataDir } = await launchExtension();

    try {
      await page.waitForLoadState('domcontentloaded');
      await expect(page).toHaveTitle(/SafePath/i);
      const image = page.locator('img[src="IMG/degradado.png"]');
      await expect(image).toBeVisible();
      const naturalWidth = await image.evaluate((img: HTMLImageElement) => img.naturalWidth);
      expect(naturalWidth).toBeGreaterThan(0);
    } finally {
      await context.close();
      fs.rmSync(userDataDir, { recursive: true, force: true });
    }
  });

  // NOTE: MV3 service workers pueden entrar en suspensión entre la captura y la consulta.
  // Si necesitas reproducir manualmente, fija la extensión, reinicia el navegador y abre el popup
  // justo después del clic secundario para mantener vivo al worker.
  test('centraliza el elemento capturado por pestaña', async () => {
    const { context, page: extensionPage, userDataDir } = await launchExtension();

    async function queryTabIdByTitle(page: Page, title: string): Promise<number | null> {
      return page.evaluate((targetTitle) => {
        return new Promise<number | null>((resolve, reject) => {
          chrome.tabs.query({}, (tabs) => {
            if (chrome.runtime.lastError) {
              reject(chrome.runtime.lastError.message);
              return;
            }
            const match = tabs.find((tab) => tab.title === targetTitle);
            resolve(match ? match.id ?? null : null);
          });
        });
      }, title);
    }

    async function getCapturedForTab(page: Page, tabId: number) {
      return page.evaluate((targetTabId) => {
        return new Promise<{ success: boolean; payload?: any }>((resolve, reject) => {
          chrome.runtime.sendMessage({ action: 'SafePath.getCapturedElement', tabId: targetTabId }, (response) => {
            if (chrome.runtime.lastError) {
              reject(chrome.runtime.lastError.message);
              return;
            }
            resolve(response);
          });
        });
      }, tabId);
    }

    async function waitForCapturedElement(page: Page, tabId: number, timeoutMs = 5000) {
      const deadline = Date.now() + timeoutMs;
      let lastResponse: { success: boolean; payload?: any } | null = null;

      while (Date.now() < deadline) {
        try {
          lastResponse = await getCapturedForTab(page, tabId);
        } catch (error) {
          lastResponse = null;
        }

        if (lastResponse?.success && lastResponse.payload?.elementoWeb?.id) {
          return lastResponse.payload;
        }

        await page.waitForTimeout(120);
      }

      throw new Error(`No se obtuvo captura para la pestaña ${tabId} dentro del tiempo esperado. Última respuesta: ${JSON.stringify(lastResponse)}`);
    }

    try {
      const captureAPage = await context.newPage();
      const captureAHtml = '<!doctype html><html><head><title>Capture A</title></head><body><button id="target-a">Capture A</button></body></html>';
      await captureAPage.goto(`data:text/html,${encodeURIComponent(captureAHtml)}`);
      await captureAPage.waitForLoadState('domcontentloaded');
      await captureAPage.click('#target-a', { button: 'right' });
      await captureAPage.keyboard.press('Escape');
      await captureAPage.waitForTimeout(200);

      const tabIdA = await queryTabIdByTitle(extensionPage, 'Capture A');
      expect(tabIdA, 'tabId para Capture A').not.toBeNull();
      const payloadA = await waitForCapturedElement(extensionPage, tabIdA!);
      expect(payloadA.elementoWeb?.id).toBe('target-a');
      expect(payloadA.domSnapshot).toContain('Capture A');
      expect(payloadA.sourceUrl || '').toContain('data:text/html');

      const captureBPage = await context.newPage();
      const captureBHtml = '<!doctype html><html><head><title>Capture B</title></head><body><div id="wrapper"><span id="target-b">Capture B</span></div></body></html>';
      await captureBPage.goto(`data:text/html,${encodeURIComponent(captureBHtml)}`);
      await captureBPage.waitForLoadState('domcontentloaded');
      await captureBPage.click('#target-b', { button: 'right' });
      await captureBPage.keyboard.press('Escape');
      await captureBPage.waitForTimeout(200);

      const tabIdB = await queryTabIdByTitle(extensionPage, 'Capture B');
      expect(tabIdB, 'tabId para Capture B').not.toBeNull();
      const payloadB = await waitForCapturedElement(extensionPage, tabIdB!);
      expect(payloadB.elementoWeb?.id).toBe('target-b');
      expect(payloadB.elementoWebPadre?.tipo || '').toBe('div');

      const payloadAAgain = await waitForCapturedElement(extensionPage, tabIdA!);
      expect(payloadAAgain.elementoWeb?.id).toBe('target-a');

      await captureAPage.close();
      await captureBPage.close();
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
            if (manifestName && manifestName.toLowerCase() === 'safepath') {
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
