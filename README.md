# HakaPath

> Genera XPaths de forma rápida y confiable para acelerar la calidad de tus pruebas automatizadas. Una solución de [Haka Lab](https://www.hakalab.com/hakapath), enfocada en facilitar la automatización QA con prácticas listas para equipos ágiles.

## Tabla de contenidos

- [Visión general](#visión-general)
- [Características principales](#características-principales)
- [Lite vs Full](#lite-vs-full)
- [Requisitos](#requisitos)
- [Instalación en modo desarrollador](#instalación-en-modo-desarrollador)
- [Flujo de uso](#flujo-de-uso)
- [Configuración](#configuración)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Roadmap](#roadmap)
- [Colaboración](#colaboración)
- [Contacto](#contacto)

## Visión general

HakaPath es una extensión para navegadores basados en Chromium que genera XPaths siguiendo la metodología de Haka Lab. Agiliza la identificación de elementos en UI web, reduce el trabajo manual de automatización y entrega fragmentos listos para Selenium/WebDriver en distintos lenguajes. El complemento se abre desde el menú contextual, inspecciona el DOM dinámicamente y ofrece herramientas adicionales para mantener un histórico y validar coincidencias de cada selector.

## Características principales

- **Generación múltiple de XPaths:** analiza el elemento clickeado y propone hasta cuatro alternativas con estrategias basadas en atributos y jerarquías del DOM.
- **Medición de coincidencias:** muestra un badge por cada XPath indicando cuántos nodos coinciden; resalta los duplicados y marca como sugerencia los selectores sin resultados.
- **Conversión a WebElement:** convierte cualquier XPath a snippets para Python, Java, JavaScript y C# con un solo clic, listos para Selenium/WebDriver.
- **Histórico exportable:** almacena los XPaths utilizados recientemente, permite limpiarlos y exportarlos en distintos formatos (`txt`, `py`, `java`, `js`, `cs`).
- **Internacionalización:** interfaz disponible en español e inglés, con traducciones centralizadas en `LENG/translations.json`.
- **Configuraciones persistentes:** guarda preferencias de lenguaje, formato de archivo y tamaño máximo del historial usando `chrome.storage`.

## Lite vs Full

| Capacidad | Lite (estado inicial) | Full |
|-----------|-----------------------|------|
| Cantidad de XPaths habilitados | 1 | 4 |
| Acceso al histórico completo | Solo lectura con mensaje informativo | Histórico editable + exportación |
| Accesos rápidos a WebElement | Deshabilitados | Activos |
| Registro / upgrade | Modal informativo | Registro habilitado |

Para activar el modo Full se utiliza la sección de registro dentro del complemento (controlada por la variable `hakastate`).

## Requisitos

- Google Chrome, Microsoft Edge u otro navegador Chromium compatible con Manifest V3.
- Sistema operativo que soporte el API `chrome.storage` (Windows, macOS o Linux).
- Opcional: cuenta corporativa Haka Lab para desbloquear funciones Full.

## Instalación en modo desarrollador

1. Clona o descarga este repositorio en tu equipo.
2. Abre `chrome://extensions/` en tu navegador.
3. Activa el interruptor **Developer mode / Modo desarrollador**.
4. Selecciona **Load unpacked / Cargar descomprimida** y apunta a la carpeta del proyecto (`hakapath`).
5. Verifica que HakaPath aparezca en la lista y fíjalo a la barra de extensiones para un acceso rápido.

## Flujo de uso

1. Haz clic derecho sobre el elemento que quieres automatizar y elige **Obtener HakaPath** en el menú contextual.
2. El complemento abrirá una ventana centrada que muestra los XPaths generados.
3. Revisa los badges de coincidencias para validar la estabilidad del selector.
4. Usa el botón `</>` para convertir el XPath al WebElement en el lenguaje seleccionado.
5. Copia el selector con el botón correspondiente o guárdalo en el histórico para exportarlo más tarde.

> Consejo: si es la primera vez que usas la extensión, el asistente te pedirá reiniciar el navegador para garantizar el funcionamiento del modo Full.

## Configuración

- **Lenguaje Selenium:** ajusta el lenguaje para la conversión de WebElements (Python, Java, JavaScript o C#).
- **Formato de archivo:** define la extensión por defecto al exportar el histórico.
- **Límite de histórico:** escoge cuántos registros recientes conservar (hasta 30).
- **Idioma de la interfaz:** alterna entre español e inglés desde el modal de configuraciones.

Las preferencias se guardan en `chrome.storage.local`, por lo que se mantienen entre sesiones.

## Estructura del proyecto

- `manifest.json`: manifiesto MV3, permisos declarados y configuración de scripts.
- `background.js`: lógica de menú contextual, apertura de ventana y generación de XPaths.
- `content_script.js`: orquesta la UI, recibe mensajes y gestiona histórico, conversiones e internacionalización.
- `background.html`: interfaz principal del complemento (Bootstrap + FontAwesome).
- `hakalab.html`: ventana ligera para el popup de acción.
- `LENG/translations.json`: diccionario de textos en español e inglés.
- `CSS/`, `JS/`, `IMG/`: recursos estáticos del front (Bootstrap, SweetAlert, íconos, logos).

## Roadmap

- Ajustar el listener de `chrome.tabs.onUpdated` para evitar registros duplicados y garantizar que se usa el `tabId` correcto.
- Añadir fallback a `navigator.userAgent` para sistemas que no soportan `navigator.userAgentData`.
- Corregir la extensión de exportación Java (`.java` en lugar de `.class`) y revisar los templates por lenguaje.
- Completar traducciones faltantes (por ejemplo `title_towe` en español) y unificar textos en `translations.json`.
- Preparar empaquetado para Chrome Web Store (assets, políticas de privacidad, versionado).
- Documentar el proceso de publicación y agregar pruebas automatizadas para la generación de XPaths.

## Colaboración

1. Abre un issue describiendo tu propuesta o bug.
2. Trabaja en una rama con nombre descriptivo.
3. Ejecuta las verificaciones manuales (generación de XPaths, histórico, exportaciones).
4. Envía un merge request explicando el impacto y cómo probarlo.

## Contacto

- Sitio oficial: [www.hakalab.com/hakapath](https://www.hakalab.com/hakapath)
- Equipo Haka Lab: contacto@hakalab.com

HakaPath es un producto de Haka Lab. © Haka Lab. Todos los derechos reservados.

