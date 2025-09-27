# AGENTS

Este documento describe cómo colaborar con agentes (humanos o asistidos por IA) dentro del proyecto HakaPath. Mantener roles claros y un flujo de comunicación ordenado ayuda a que la extensión evolucione sin fricciones.

## Propósito
- Acelerar tareas repetitivas como generación de XPaths de prueba, validaciones de UI y documentación.
- Mantener la coherencia técnica del código, el manifiesto MV3 y las dependencias front.
- Garantizar que las decisiones automatizadas quedan auditables y documentadas.

## Roles sugeridos

| Rol | Responsabilidades principales | Entregables |
|-----|-------------------------------|-------------|
| **Coding Agent** | Implementar nuevas features en `background.js`, `content_script.js` y front asociado; automatizar conversiones y manejo de storage. | Pull requests con código comentado mínimamente y pruebas manuales descritas. |
| **QA Agent** | Diseñar casos de prueba para el flujo Lite/Full, validar la exportación histórica y revisar la compatibilidad multi-idioma. | Informes de validación, issues con pasos para reproducir fallos. |
| **Research Agent** | Analizar novedades de Chrome Extensions (MV3), recopilar buenas prácticas UX y preparar insights para roadmap. | Resúmenes técnicos, recomendaciones priorizadas. |
| **Ops Agent** | Coordinar empaquetado, publicación y cumplimiento de políticas (manifest, assets, privacidad). | Checklist de publicación y scripts de build/packaging. |

Cada agente debe documentar en la descripción de la tarea qué archivos tocó, qué pruebas ejecutó y qué riesgos quedan abiertos.

## Flujo de trabajo recomendado
1. Registrar la tarea en el backlog (issue o ticket) con criterios de aceptación claros.
2. Asignar el rol principal y, si es necesario, un rol de apoyo para revisión cruzada.
3. Elaborar un plan corto antes de tocar el código e informar resultados parciales en el README de la iteración o en el issue.
4. Validar en un entorno de navegador real (Chrome/Edge) antes de marcar listo.
5. Registrar hallazgos relevantes en el `README.md` o en notas de release.

## Comunicación
- Centralizar preguntas y decisiones en el issue asociado.
- Mantener mensajes breves, accionables y en español o inglés según el equipo.
- Cuando un agente detecte bloqueos (API obsoleta, permisos insuficientes), escalar inmediatamente al responsable humano.

## Guardrails
- No publicar la extensión sin revisión manual del manifiesto y pruebas de funcionalidad crítica.
- Evitar manipular `chrome.storage` fuera de los flujos definidos en `background.js` y `content_script.js`.
- Mantener datos sensibles (correos de clientes, tokens) fuera del repositorio.
- Registrar en `CHANGELOG` o issue los cambios hechos por agentes autónomos para asegurar trazabilidad.
- Alinear cualquier uso de datos analíticos con la política de privacidad de Haka Lab.

## Próximos pasos
- Definir métricas de rendimiento de agentes (tiempo de respuesta, bugs detectados, deuda pendiente).
- Elaborar plantillas de prompts para tareas recurrentes (nuevos idiomas, nuevas estrategias XPath).
- Integrar validaciones automáticas (lint, empaquetado) para que los agentes puedan ejecutarlas antes de pedir revisión humana.

Este documento evoluciona con el proyecto. Propuestas de ajuste son bienvenidas a través de issues o pull requests.
