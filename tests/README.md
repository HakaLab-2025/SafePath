# Smoke tests for HakaPath

Este directorio contiene una suite mínima de Playwright para validar rápidamente que la extensión se carga correctamente en Chromium.

## Requisitos

1. Node.js 18+
2. Dependencias del proyecto instaladas:
   ```bash
   npm install
   npx playwright install chromium
   ```

## Ejecución

```bash
npx playwright test --config tests/playwright.config.ts
```

La prueba abre Chromium con la extensión cargada mediante un perfil temporal y valida que el popup base (hakalab.html) muestre la imagen `IMG/degradado.png`.

## Resultados esperados

- El título de la página es `HakaPath`.
- La imagen `IMG/degradado.png` se renderiza correctamente.

Si la prueba falla, revisa la consola del service worker y de `background.html` desde `chrome://extensions` para confirmar que la extensión se cargó sin errores.
