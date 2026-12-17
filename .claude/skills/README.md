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

Para actualizarlas: volver a clonar el repo de origen, **leer el diff**, y
copiar solo la carpeta de la skill. Una skill corre con los mismos permisos que
el agente; no instales nada sin revisarlo.
