# HakaPath

> Generador de localizadores (XPath y CSS) con verificación Baseline y plantillas POM listo para integrarse a flujos de automatización QA.

## Tabla de contenidos

- [Visión general](#visión-general)
- [Características principales](#características-principales)
- [Modo CSS y compatibilidad Baseline](#modo-css-y-compatibilidad-baseline)
- [Generador Page Object Model (POM)](#generador-page-object-model-pom)
- [Lite vs Full](#lite-vs-full)
- [Requisitos](#requisitos)
- [Preparar entorno de desarrollo](#preparar-entorno-de-desarrollo)
- [Instalación en modo desarrollador](#instalación-en-modo-desarrollador)
- [Flujo de uso](#flujo-de-uso)
- [Configuración](#configuración)
- [Datos enviados a Haka Lab](#datos-enviados-a-haka-lab)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Scripts auxiliares](#scripts-auxiliares)
- [Pruebas](#pruebas)
- [Roadmap](#roadmap)
- [Cómo contribuir](#cómo-contribuir)
- [Contacto](#contacto)

## Visión general

HakaPath es una extensión de Chrome/Edge (Manifest V3) que captura elementos mediante el menú contextual y genera múltiples localizadores listos para usarse en suites de automatización. La versión actual combina:

- Generación de hasta cuatro estrategias por elemento (atributos, jerarquía, texto, alternativa del nodo padre).
- Conteo inmediato de coincidencias en el DOM y avisos cuando el selector requiere ajustes.
- Conversión del locator a WebElement/Selenium en Python, Java, JavaScript o C#.
- Un modo alternativo de “CSS selectors” con análisis de compatibilidad Baseline + Chrome.
- Creación automática de un Page Object Model (POM) reutilizable en los mismos lenguajes soportados.

## Características principales

- **Captura contextual:** clic derecho (o gestos equivalentes) en la página para registrar el elemento y abrir HakaPath desde el menú "Obtener HakaPath".
- **Multi-localizadores:** cuatro slots con estrategias diferentes (selector directo, padre + hijo, buscador alternativo), disponibles por completo en modo Full.
- **Conteo de coincidencias:** badges `btnCantRes*` muestran cuántas veces aparece el locator en el DOM (`success`, `danger`, `info`).
- **Conversión a WebElement:** botón `</>` transforma el locator activo en snippets Selenium en el lenguaje elegido.
- **Histórico configurable:** guarda N resultados (hasta 30) y permite exportarlos como TXT/Python/Java/JavaScript/C#.
- **Internacionalización:** interfaz bilingüe (es/en) y textos centralizados en `_locales/<idioma>/messages.json`.
- **Registro y activación Full:** flujo de registro conectado a Supabase para habilitar funciones avanzadas (slots extra, POM, configuraciones extendidas).

## Modo CSS y compatibilidad Baseline

- Switch `Crear CSS selectors` guarda la preferencia en `chrome.storage.sync` y fuerza a HakaPath a construir selectores CSS junto con sus equivalentes XPath.
- Cada slot muestra un badge "Baseline" alimentado por `public/baseline-compat-min.json`. El comando `onLocatorSet` consulta el dataset y pinta el estado (`OK`, `Limited`, etc.) además de mostrar riesgos de compatibilidad por navegador.
- Slot 3 genera una alternativa compatible con Chrome (sin `:has()`), mientras que el slot 4 ilustra un selector con `:has()` (marcado como Limited por Baseline).
- El dataset puede actualizarse ejecutando `node scripts/extract-compat.mjs` (requiere acceso a la fuente de datos original) y reemplazando el JSON en `public/`.

## Generador Page Object Model (POM)

- El interruptor `Crear POM` habilita una textarea dedicada (`textoArea_POM`) donde se automatiza la construcción de atributos POM en el lenguaje configurado.
- Cada vez que se copia un locator (`Copiar Xpath/CSS`) se agrega automáticamente a la plantilla POM correspondiente (`create_pom.js`).
- El exportador detecta si el switch está activo y aplica envoltorios básicos según el lenguaje (clase Python/Java, namespace C#, etc.).
- Las descargas respetan la extensión correcta (`.py`, `.java`, `.js`, `.cs`) y adjuntan cabeceras mínimas para cada lenguaje.
- Para cambiar de lenguaje sin perder consistencia, se exige limpiar el POM almacenado.

## Lite vs Full

| Capacidad | Lite (estado inicial) | Full |
|-----------|-----------------------|------|
| Localizadores habilitados | 1 slot + badges básicos | 4 slots (XPath o CSS) con conversión WebElement completa |
| Baseline y modo CSS | Lectura de badges, sin switch persistente | Switch activo + generación automática de candidatos CSS |
| Histórico | Mensaje informativo, sin exportar | Histórico editable + exportación multi-formato |
| Generación POM | Deshabilitada | Disponible (switch `Crear POM`) |
| Registro remoto de XPaths | No guarda e-mail | Al copiar, registra `xpath` + `url` + `mail` en Supabase |
| Configuración avanzada | Ajustes limitados | Lenguaje Selenium, idioma UI, límite histórico |

## Requisitos

- Navegador Chromium con soporte MV3 (Chrome, Edge, Brave).
- Node.js 18+ para construir y ejecutar las pruebas Playwright (`npm v11` recomienda Node ≥20, aunque la build funciona con 18, ver warning).
- Acceso de red para los endpoints Supabase si deseas habilitar registro de usuarios y logging de XPaths.

## Preparar entorno de desarrollo

- **Instalar dependencias:** `npm install`
- **Build local:** `npm run build` regenera el dataset Baseline y empaqueta la extensión con Rollup en `dist/`, copiando `public/` y recursos estáticos.
  - Nota: las imágenes que se copian a `dist/IMG` están listadas manualmente en `rollup.config.mjs`. Si se añade un nuevo asset, recuerda incorporarlo allí antes de generar el paquete.
- **Instalar navegadores de prueba (una vez):** `npx playwright install chromium`
- **Ejecutar smoke tests:** `npm run test:smoke`
- **Actualizar dataset Baseline (opcional):** `node scripts/extract-compat.mjs` y reemplaza `public/baseline-compat-min.json`.
- **Auditar APIs JS vs Baseline:** `npm run baseline:scan` genera `public/baseline-js-report.json` y falla si se detectan APIs fuera del objetivo. 
- **Lint de bundles:** `npm run lint` ejecuta ESLint sobre `dist/` (usa `eslint-plugin-compat` + targets Baseline definidos en `.browserslistrc`).
- **Popup modular:** `content_script.js` importa directamente los helpers del POM (`activarPOM`, `add_to_pm`) desde `create_pom.js`, evitando globals implicitos.
- **Restricción actual:** dependemos de `navigator.userAgentData` (User-Agent Client Hints), disponible sólo en Chrome/Edge ≥90; por ello, la extensión no apunta a Firefox/Safari.

## Instalación en modo desarrollador

1. Compila la extensión (`npm run build`).
2. Abre `chrome://extensions/` y activa **Developer mode**.
3. Usa **Load unpacked** apuntando a la carpeta `dist/`.
4. Fija HakaPath a la barra del navegador para que el content script pueda comunicarse correctamente.

## Flujo de uso

1. Haz clic derecho sobre un elemento en cualquier página y elige **Obtener HakaPath**.
2. El popup se centra y carga los localizadores (XPath por defecto). Activa el switch de CSS si quieres alternativas CSS.
3. Revisa los badges de coincidencias y los badges Baseline para validar compatibilidad.
4. Copia el locator o conviértelo a WebElement. Si estás en modo Full y el switch POM está activo, el atributo se añadirá a la plantilla POM.
5. Exporta el histórico o el POM según necesites compartirlo con el equipo.

## Configuración

- **Lenguaje Selenium (`selLenguajeWE`):** define cómo se formatean los WebElements / POM.
- **Idioma UI (`sellenguaje`):** español o inglés.
- **Límite histórico (`maxHist`):** 1..30 entradas guardadas.
- **Modo CSS (`cssModeSwitch`):** sincronizado vía `chrome.storage.sync` para que se mantenga entre ventanas.
- **Registro POM:** al cambiar de lenguaje con POM poblado, se solicita limpiar el registro para evitar inconsistencias.

## Datos enviados a Haka Lab

- **Registro:** `Api_conection` envía (Nombre, Email, Cargo) a Supabase (`Users`).
- **Copiar localizador:** `Api_conection_xpath` registra `xpath/css`, URL origen y usuario (si está guardado) en Supabase (`Xpaths`).
- El API key se genera desde `_gT()` (string Base64). Si necesitas desactivar esta telemetría, comenta las llamadas asociadas en `content_script.js`.

## Estructura del proyecto

- `manifest.json`: permisos (`contextMenus`, `tabs`, `storage`, `windows`) y declaración MV3.
- `background.js`: service worker con menú contextual, generación XPath/CSS y orquestación entre tabs.
- `content_script.js`: captura del elemento, badges, histórico, registro, telemetría y helpers de compatibilidad.
- `background.html`: UI principal (Bootstrap + FontAwesome) con switches de CSS/POM y badges Baseline.
- `create_pom.js`: lógica de generación POM por lenguaje.
- `baseline-hook.js` / `baseline-client.js`: renderizado y análisis de compatibilidad Baseline.
- `public/baseline-compat-min.json`: dataset comprimido con reglas utilizados por Baseline.
- `CSS/`, `JS/`, `IMG/`, `_locales/`: recursos estáticos (Bootstrap, SweetAlert, traducciones, íconos).
- `tests/`: smoke suite Playwright (`npm run test:smoke`).

## Scripts auxiliares

- `npm run build`: ejecuta Rollup tras regenerar el dataset Baseline y deja el paquete listo en `dist/`.
- `npm run build:watch`: recompila automáticamente al detectar cambios mientras desarrolla.
- `npm run test:smoke`: abre Chromium con la extensión y valida flujo básico.
- `npm run lint`: analiza `dist/` con ESLint y reporta advertencias de compatibilidad Baseline (`eslint-plugin-compat`).
- `content_script.js` (popup) funciona como módulo ES e importa `create_pom.js` para evitar fugas de ámbito.
- `node scripts/extract-compat.mjs`: refresca el dataset Baseline a partir de la fuente oficial (requiere credenciales de acceso a la API correspondiente).
- `npm run verify:baseline`: ejecuta la validación CI para comprobar que `public/baseline-compat.min.json` está sincronizado.

## Pruebas

La suite `tests/smoke/smoke.spec.ts` (Playwright) valida:
- Inyección de localizadores en el popup.
- Render de badges/count.
- Persistencia del histórico/POM.
- Exportación de archivos (`historicoXpaths.*`).

Para ejecutarla:
```bash
npx playwright test --config tests/playwright.config.ts
```
Asegúrate de tener Chromium instalado (`npx playwright install chromium`).

## Roadmap
- Añadir controles UI para habilitar/deshabilitar telemetría Supabase.

## Cómo contribuir

Si quieres ayudar en el proyecto, consulta `CONTRIBUTE.md` para conocer el flujo de trabajo, roles sugeridos, guardrails y los requisitos antes de abrir un issue o pull request.

## Contacto

- Sitio oficial: [www.hakalab.com/hakapath](https://www.hakalab.com/hakapath)
- Equipo Haka Lab: contacto@hakalab.com

HakaPath es un producto de Haka Lab. © Haka Lab. Todos los derechos reservados.
