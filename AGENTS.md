# AGENTS

Este documento **complementa** la *Guía de contribución a HakaPath*. Para detalles sobre cómo abrir issues/pull requests y validaciones específicas del proyecto, consulta la guía.

Este documento describe cómo colaborar con agentes (humanos o asistidos por IA) dentro del proyecto HakaPath. Mantener roles claros y un flujo de comunicación ordenado ayuda a que la extensión evolucione sin fricciones.

## Propósito
- Acelerar tareas repetitivas como generación de XPaths de prueba, validaciones de UI y documentación.
- Mantener la coherencia técnica del código, el manifiesto MV3 (`manifest.json`) y las dependencias del front.
- Garantizar que las decisiones automatizadas queden auditables y documentadas.

## Roles sugeridos

| Rol | Responsabilidades principales | Entregables |
|-----|-------------------------------|-------------|
| **Coding Agent** | Implementar nuevas funcionalidades en `background.js`, `content_script.js` y UI asociada; automatizar conversiones y manejo de `chrome.storage`. | Pull requests con código comentado puntualmente y descripción de pruebas manuales ejecutadas. |
| **QA Agent** | Diseñar casos de prueba para el flujo Lite/Full, validar la exportación histórica y revisar la compatibilidad multi‑idioma. | Informes de validación e issues con pasos para reproducir fallos. |
| **Research Agent** | Analizar novedades de Chrome Extensions (MV3), recopilar buenas prácticas UX y preparar insights para el roadmap. | Resúmenes técnicos y recomendaciones priorizadas. |
| **Ops Agent** | Coordinar empaquetado, publicación y cumplimiento de políticas (manifest, assets, privacidad). | Checklist de publicación y scripts de build/packaging. |

Cada agente debe documentar en la descripción de la tarea **qué archivos modificó**, **qué pruebas ejecutó** y **qué riesgos quedan abiertos**.

## Flujo de trabajo recomendado
1. Registrar la tarea en el backlog (issue o ticket) con criterios de aceptación claros.
2. Asignar el rol principal y, si es necesario, un rol de apoyo para revisión cruzada.
3. Elaborar un plan corto antes de tocar el código e informar resultados parciales en el README de la iteración o en el issue.
4. Validar en un entorno de navegador real (Chrome/Edge) antes de marcar como listo.
4bis. Ejecutar las **validaciones mínimas del proyecto**:
   - Pruebas de humo (Playwright):
     ```bash
     npm run test:smoke
     ```
   - Build/empaquetado de la extensión:
     ```bash
     npm run build
     ```
   - Compatibilidad Baseline (si aplica): actualizar `public/baseline-compat-min.json` con:
     ```bash
     node scripts/extract-compat.mjs
     ```
5. Registrar hallazgos relevantes en `README.md` o en notas de release, y actualizar el `CHANGELOG` o el issue correspondiente para mantener la trazabilidad.

## Comunicación
- Centralizar preguntas y decisiones en el issue asociado.
- Mantener mensajes breves, accionables y en español o inglés según el equipo.
- Cuando un agente detecte bloqueos (API obsoleta, permisos insuficientes, sandbox), escalar inmediatamente al responsable humano.
- Para el **formato de issues y pull requests**, seguir la sección **“Apertura de issues y pull requests”** de la *Guía de contribución a HakaPath*.

## Guardrails
- No publicar la extensión sin revisión manual del `manifest.json` y pruebas de funcionalidad crítica.
- Evitar manipular `chrome.storage` fuera de los flujos definidos en `background.js` y `content_script.js`.
- Mantener datos sensibles (correos de clientes, tokens) fuera del repositorio.
- Registrar en el `CHANGELOG` o en el issue los cambios hechos por agentes autónomos para asegurar trazabilidad.
- Alinear cualquier uso de datos analíticos con la política de privacidad de **Haka Lab**.
- Mantener **actualizado el artefacto de compatibilidad Baseline** cuando cambie el soporte de funcionalidades.

## Próximos pasos
- Definir métricas de rendimiento de agentes (tiempo de respuesta, bugs detectados, deuda pendiente).
- Elaborar plantillas de prompts para tareas recurrentes (nuevos idiomas, nuevas estrategias XPath).
- Integrar validaciones automáticas (lint, empaquetado) en CI para que se ejecuten antes de la revisión humana.

> Nota: Si los flujos *Lite* y *Full* no están documentados, añadir un breve glosario o enlace a su definición para evitar interpretaciones.

Este documento evoluciona con el proyecto. Propuestas de ajuste son bienvenidas a través de issues o pull requests.
