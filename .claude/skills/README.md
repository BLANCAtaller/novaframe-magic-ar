# Skills del proyecto

Instaladas el 2026-12-16 para el juego de Matías / Villa Pug. Cada archivo se
leyó antes de copiarlo: no hay llamadas de red, ni hooks, ni permisos extra.
Se quitaron las carpetas `agents/` (configuración de otros agentes) y un
script de Godot que no aplica.

| Skill | Origen (commit) | Licencia | Para qué |
|---|---|---|---|
| frontend-design, webapp-testing | anthropics/skills @ c82f95b | ver LICENSE.txt en cada carpeta | Diseño visual con intención; pruebas con Playwright |
| game-feel, game-visuals, game-ui-ux, audio-design, level-design, input-systems, performance-optimization, threejs-scene-setup, threejs-materials-lighting, web-game-playtest, roguelike | gamedev-skills/awesome-gamedev-agent-skills @ 70affc7 | Apache-2.0 (LICENCIA-gamedev-skills…, NOTICE…) | Sensación de juego, look, UI, audio, niveles, controles, rendimiento, three.js, pruebas jugando |
| systematic-debugging, verification-before-completion, writing-plans, test-driven-development | obra/superpowers @ 522986d | MIT | Depurar por causa raíz, verificar antes de dar algo por hecho, planear, TDD |
| incremental-implementation, frontend-ui-engineering | addyosmani/agent-skills @ 57d90c8 | MIT | Avanzar en rebanadas verificables; UI accesible y responsiva |
| web-design-guidelines | vercel-labs/agent-skills @ 18e8440 | MIT | Auditoría de UI contra las Web Interface Guidelines |

### Segunda tanda (2026-12-18), siguiendo el estándar de skills del autor

| Skill | Origen (commit) | Licencia | Para qué |
|---|---|---|---|
| brainstorming, receiving-code-review | obra/superpowers @ 522986d | MIT | Aclarar qué construir antes de empezar (su servidor visual solo escucha en 127.0.0.1); recibir revisiones con criterio |
| architecture, testing-strategy, documentation, tech-debt | anthropics/knowledge-work-plugins (engineering) @ 8c4d399 | Apache-2.0 (LICENCIA-knowledge-work-plugins…) | Decisiones de arquitectura, estrategia de pruebas, documentación, deuda técnica |
| design-critique, accessibility-review, design-system | anthropics/knowledge-work-plugins (design) @ 8c4d399 | Apache-2.0 | Crítica de diseño, accesibilidad, sistema de diseño (colores, tipografía, componentes) |
| camera-systems, shader-programming, dialogue-systems, visual-novel, create-game-assets, game-ai, rpg, threejs-gltf-loading, physics-tuning, save-systems | gamedev-skills/awesome-gamedev-agent-skills @ 70affc7 | Apache-2.0 | Cámara, shaders y efectos, diálogos y cinemáticas, arte, IA de enemigos, RPG, modelos glTF animados, empujes, guardado |

No se instalaron: `executing-plans` y `requesting-code-review` (dependen de
lanzar subagentes; la revisión ya la cubre `/code-review`), las skills de
Unreal (`unreal-*`: este juego corre en el navegador) y **council**
(chaseai-yt/council @ e254e9c, MIT): está bien hecha y no hace nada raro, pero
necesita las CLI de Codex y/o Gemini con su cuenta, que no existen en este
entorno. Sirve instalada en la computadora del autor.

Para actualizarlas: volver a clonar el repo de origen, **leer el diff**, y
copiar solo la carpeta de la skill. Una skill corre con los mismos permisos que
el agente; no instales nada sin revisarlo.
