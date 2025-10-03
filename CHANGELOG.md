# Changelog

## [Unreleased]
### Changed
- `npm run build` limpia `dist` automáticamente (`rimraf`) previo al empaquetado para evitar residuos entre compilaciones.
- Centralización del estado del elemento capturado en `background.js`, evitando lecturas obsoletas entre popup y pestañas.
- `content_script.js` ahora sincroniza badges y telemetría usando el DOM capturado sin depender de `chrome.storage.local`.
- `tests/smoke/smoke.spec.ts` ejecuta el flujo real de captura con clic derecho y documenta consideraciones MV3 para futuros ajustes.
- Migración de textos a bundles `_locales/*/messages.json` con `chrome.i18n`, incluyendo los switches de CSS/POM.
- Exportación POM: la descarga usa la extensión correcta por lenguaje (`.py`, `.java`, `.js`, `.cs`) y se generan cabeceras/plantillas consistentes.
- README documenta la dependencia en `navigator.userAgentData` (Chrome/Edge ≥90) y cómo ejecutar el escáner `baseline:scan`.
- `.gitignore` ahora ignora explícitamente `node_modules/.package-lock.json` para evitar que se vuelva a versionar.
- `create_pom.js` pasó a módulo ES y el popup (`content_script.js`) importa `activarPOM`/`add_to_pm`, eliminando globals implícitos.
- Dependencias de desarrollo fijadas a versiones exactas en `package.json` para mitigar riesgos de actualizaciones automáticas.

### Added
- Script `test:smoke` en `package.json` para invocar Playwright desde la línea de comandos.
- Paquetes `_locales/es` y `_locales/en` con todas las cadenas traducidas.
- `scripts/baseline-scan.mjs` para auditar APIs JS contra Baseline (Chrome/Edge) y generar `public/baseline-js-report.json`.
- Script npm `baseline:scan` que falla cuando se usan APIs fuera de Baseline.
- Configuración de ESLint (`eslint.config.mjs`, `.browserslistrc`) y script `npm run lint` para linting de `dist/` con reglas de compatibilidad Baseline.
- Popup reorganizado: cada slot muestra XPath y CSS en paralelo con contadores independientes, botón WebElement común y tooltips Baseline contextualizados.
- Contadores integrados dentro de cada input; el estado Lite deshabilita los botones extra conservando el primer slot activo.
- Paleta y tooltips renovados para los campos de selectores, alineados con el análisis Baseline.
- Dataset `baseline-html-compat.min.json` derivado de web-features/BCD para evaluar etiquetas y atributos HTML presentes en los XPath.

### Known Issues
- El escenario "centraliza el elemento capturado por pestaña" en Playwright puede fallar si el service worker MV3 se suspende; ver comentario en la prueba para recomendaciones.

## [1.5.1] - 2025-09-27
### Added
- Suite de humo Playwright (`tests/`) y configuración `tests/playwright.config.ts` para validar la carga del popup.
- Pipeline de build con Rollup y copia de assets (`rollup.config.mjs`, scripts `build`/`build:watch`).
- Plantillas de colaboración: `CONTRIBUTE.md`, `.gitlab/merge_request_templates/default.md` y reglas básicas en `.gitignore`.

### Changed
- README reorganizado con detalles de modo CSS, compatibilidad Baseline, POM y scripts auxiliares.
- Guías operativas actualizadas en `AGENTS.md` y documentación de validaciones mínimas.
- `manifest.json` ajustado a la versión 1.5.1 y documentación de popup (`hakalab.html`) con título acorde.

### Fixed
- Correcciones menores en `content_script.js` (uso de `const`, formato y ruta `IMG/LogoMini_.jpg`).
- `scripts/extract-compat.mjs` ahora soporta cargas CJS/ESM de `web-features`.

### Dependencies
- `package.json` y `package-lock.json` actualizados con Rollup, plugins asociados y `@playwright/test`.
- Se sincroniza `node_modules/.package-lock.json` para reflejar los nuevos paquetes.
