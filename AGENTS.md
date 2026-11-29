# Guía de agentes — MDO

Las reglas comunes de trabajo y de código son el «Núcleo de trabajo en proyectos de código» de las reglas globales del equipo (`~/.claude/CLAUDE.md` o `~/.codex/AGENTS.md`). Si no lo ves entre tus instrucciones, léelo ahí antes de empezar. Este archivo añade solo lo propio de MDO y manda donde sea más específico.

## Contexto y alcance

- Empieza en [README.md](README.md). Para contenido consulta [la guía de edición](docs/guia-edicion-y-mantenimiento.md); para estructura, [arquitectura](docs/arquitectura-y-estructura.md). Carga solo el área del encargo.
- Sigue las reglas no negociables del README: `withBase()` para rutas internas, `ButtonLink` para enlaces con apariencia de botón y fuentes documentadas para datos académicos. Omite enlaces desconocidos en vez de inventarlos.
- El README y [la guía de despliegue](docs/despliegue-github-pages.md) localizan el destino y sus límites; no deduzcas publicación desde un build. `dist/` es salida generada y no se edita a mano.
- Antes de tocar dominios o el canónico, lee la sección 0 del README: Vercel es el sitio público y el canónico, y ahí apunta el QR del cartel impreso.
- No publiques, hagas push, cambies dominios ni gastes dinero sin orden específica de Luis.

## Texto visible

Antes de extender una interfaz, contrasta una muestra con la referencia vigente.
Prueba su recorrido en móvil y escritorio, con datos de prueba cuando hagan falta.

- Conserva los campos y estructuras exigidos por el encargo.
- Simplificar no elimina información que cambia una decisión, estados de preparación ni estructuras institucionales exigidas; conserva la fidelidad de las fuentes.

## Operación local

- Solo pnpm: `pnpm install --frozen-lockfile`; los argumentos van sin `--` delante. Arranque: `pnpm run dev` (`http://localhost:8080/`).
- Guardas: `check:enlaces` corre dentro de `build`; `check:pnpm` corre en cada push (`.github/workflows/controles.yml`), y el `preinstall` corta toda instalación que no haga pnpm.
- `pnpm run build` es un build de producción: va por el candado del equipo.

## Verificación

- Solo documentación interna: revisa enlaces, coherencia con README y `git diff --check`.
- Para código o contenido del sitio, sigue el flujo del README: `pnpm run lint`, `pnpm run test`, `pnpm run check:pnpm`, `pnpm run build` y revisión visual local.
- **Excepción de pruebas.** Al compilar una versión nueva para Pages o Vercel deben pasar el análisis estático, Vitest y la compilación. La guarda de pnpm corre por separado en cada subida a GitHub. De la regla global «cada archivo de prueba pertenece a un carril declarado» se aplaza el control que hace fallar la integración continua y la batería completa si un archivo queda sin carril o un caso seleccionado queda sin resultado, incluidos los omitidos. Si un caso corresponde a otro entorno, horario o evento, indica dónde y cuándo se ejecuta y cuéntalo como aprobado solo cuando pase allí. Registra los huecos y continúa tu encargo. Corrígelos solo si el encargo los incluye.
- Reporta archivos cambiados, comprobaciones y pendientes; distingue resultado local de publicación.
