# Changelog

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
