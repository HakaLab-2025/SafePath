# Guía de contribución a SafePath (derivado de HakaPath)

Esta guía resume cómo colaborar en SafePath —la edición Baseline derivada de HakaPath—, qué se espera de cada agente y cómo mantener la trazabilidad de los cambios. Síguela antes de abrir issues o pull requests.

## Propósito del equipo

- Acelerar tareas repetitivas (generación de selectores, validaciones UI, documentación).
- Mantener la coherencia técnica del código, el manifiesto MV3 y las dependencias del front.
- Asegurar que cada decisión automatizada queda documentada y puede auditarse.

## Roles sugeridos

| Rol | Responsabilidades principales | Entregables |
|-----|-------------------------------|-------------|
| **Coding Agent** | Implementar features en `background.js`, `content_script.js` y UI; automatizar conversiones y storage. | Pull requests con código comentado de forma puntual y pruebas manuales descritas. |
| **QA Agent** | Diseñar casos de prueba Lite/Full, validar exportación histórica y compatibilidad multi-idioma. | Informes de validación o issues con pasos detallados. |
| **Research Agent** | Vigilar novedades MV3, recopilar buenas prácticas UX y proponer roadmap. | Resúmenes técnicos con recomendaciones priorizadas. |
| **Ops Agent** | Gestionar empaquetado, publicación y cumplimiento de políticas (manifest, assets, privacidad). | Checklists de publicación y scripts de build/packaging. |

## Flujo de trabajo recomendado

1. Registrar la tarea en el backlog con criterios de aceptación claros.
2. Asignar un rol principal (y opcionalmente uno de apoyo) para revisión cruzada.
3. Elaborar un plan breve antes de tocar código y publicar avances parciales en el issue o README de la iteración.
4. Validar en un navegador real (Chrome/Edge) antes de dar la tarea por lista.
5. Documentar hallazgos relevantes en `README.md`, `CHANGELOG` o la nota de release correspondiente.

## Guardrails esenciales

- No publicar la extensión sin revisar el `manifest.json` y las funciones críticas.
- Evitar manipular `chrome.storage` fuera de los flujos definidos en `background.js` y `content_script.js`.
- Mantener cualquier dato sensible fuera del repositorio.
- Registrar en `CHANGELOG` o en el issue los cambios hechos por agentes autónomos.
- Verificar que cualquier uso de analíticas respete la política de privacidad de Haka Lab.

## Apertura de issues y pull requests

- Describe contexto, comportamiento esperado y pasos para reproducir el problema o feature.
- Trabaja en una rama dedicada y enlaza el issue correspondiente.
- Incluye instrucciones claras para probar el cambio (manuales y/o automatizadas). Las pruebas Playwright se ejecutan con:
  ```bash
  npm run test:smoke
  ```
- Si se añaden scripts o ajustes de build, documenta su uso en el pull request y en `README.md` o `CHANGELOG` según corresponda.
- Resume riesgos abiertos y pendientes antes de pedir revisión humana.

## Validaciones mínimas

- Ejecuta linting o formateo si aplica.
- Usa `npm run build` para verificar que la extensión empaqueta correctamente.
- Para cambios en compatibilidad Baseline, actualiza `public/baseline-compat-min.json` mediante `node scripts/extract-compat.mjs` (si cuentas con acceso a la fuente de datos).
- Documenta el resultado de las pruebas manuales y automáticas en el PR.

## Comunicación y escalamiento

- Centraliza preguntas y decisiones clave en el issue asignado.
- Mantén mensajes breves y accionables, en español o inglés según el equipo.
- Escala bloqueos (APIs obsoletas, permisos, sandbox) de inmediato al responsable humano.

## Próximos pasos sugeridos

- Definir métricas para evaluar el rendimiento de agentes (tiempo de respuesta, bugs detectados, deuda pendiente).
- Crear plantillas de prompts para tareas recurrentes (nuevos idiomas, estrategias XPath).
- Integrar validaciones automáticas (lint, empaquetado) para que se ejecuten antes de la revisión humana.

Para cualquier contribución externa, utiliza `README.md` para entender el producto y consulta este documento para alinear el proceso de colaboración.
