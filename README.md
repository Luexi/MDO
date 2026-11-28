# MDO UAGro - Sitio Web en Astro

Sitio web estatico de la **Maestria en Direccion de Organizaciones (MDO)** de la Universidad Autonoma de Guerrero.

## 0) Donde vive el sitio (leer antes de tocar dominios)

| Direccion | Que es hoy |
| --- | --- |
| <https://mdo-alpha.vercel.app> | **El sitio publico.** Aqui apunta el QR del cartel impreso de la convocatoria y aqui aterriza el dominio de la UAGro |
| <https://maestriadirecciondeorganizaciones.uagro.mx> | Existe y **redirige** a Vercel. No sirve contenido propio: resuelve a un servidor de la Universidad que reenvia |
| <https://luexi.github.io/MDO> | Compila el mismo sitio, pero **nadie lo enlaza**. Se conserva como respaldo |

El **canonico es Vercel**: es lo que declaran las etiquetas `<link rel="canonical">`
de los dos despliegues y el `sitemap`. La logica esta en `src/lib/seo.ts`.

> Este README describio durante un tiempo GitHub Pages como "produccion" y
> Vercel como algo temporal. No es lo que ocurre en la practica, y esa
> descripcion ya llevo dos veces a apuntar la configuracion al sitio
> equivocado. Si vas a cambiar algo de dominios, comprueba primero a donde
> lleva el QR y a donde redirige el dominio de la UAGro.

**Estado deseable:** que `maestriadirecciondeorganizaciones.uagro.mx` sirva el
sitio en vez de redirigir, y pase a ser el canonico. Depende del area de
sistemas. Ver `docs/despliegue-github-pages.md`.

## 1) Stack y enfoque

- Astro 5 (SSG)
- React solo para islas interactivas
- TypeScript
- Tailwind CSS

## 2) Requisitos

- Node.js 26 (`.node-version` fija 26.13.1; `engines` admite cualquier 26). Node 26 ya no trae Corepack: pnpm se instala aparte
- pnpm 12.21.0, fijado en `packageManager`. Se instala solo con pnpm: con npm la instalacion falla a proposito (ver «Solo pnpm» en `docs/contexto-operativo.md`)

## 3) Comandos

```bash
pnpm install --frozen-lockfile
pnpm run dev
pnpm run build
pnpm run preview
pnpm run lint
pnpm run test
pnpm run check:enlaces
pnpm run check:pnpm
```

- `dev`: servidor local en `http://localhost:8080/`
- `build`: valida enlaces, corre `astro check` y genera el sitio en `dist/`
- `preview`: sirve localmente lo generado en `dist/`
- `check:enlaces`: guard que falla si hay URLs de marcador o anclas vacias
- `check:pnpm`: guard que falla si vuelve npm (lockfile, comandos) o una accion de GitHub sin SHA; corre en cada push
- `test:unit`: el mismo `test`, con el nombre del estandar de proyecto del Taller
- Los argumentos van sin `--` delante (`pnpm run dev --open`): pnpm se lo pasa literal al comando

> En local la base es `/`, igual que en Vercel. La subruta `/MDO` es solo la del
> respaldo en GitHub Pages, que la fija con `PUBLIC_BASE_PATH=/MDO` en su
> workflow. Para reproducirla: `PUBLIC_BASE_PATH=/MDO pnpm run dev`; con ella,
> `http://localhost:8080/MDO` responde y `http://localhost:8080/` da 404.

## 4) Flujo recomendado de trabajo

1. Trabaja en una rama local para el cambio.
2. Edita contenido (normalmente en `src/data/*`) o componentes y paginas.
3. Ejecuta `pnpm run lint`, `pnpm run test`, `pnpm run check:pnpm` y `pnpm run build`.
4. Valida visualmente en `pnpm run dev`.
5. Haz commit con mensaje claro. Subir a `main` publica el sitio y solo se hace con la orden de Luis; sin ella, entrega el cambio local.

## 5) Estructura del proyecto (resumen)

- `src/pages/`: rutas del sitio en Astro.
- `src/layouts/BaseLayout.astro`: layout global (head, navbar, footer, skip link).
- `src/components/layout/`: layout visual reusable.
- `src/components/islands/`: React hidratado para interaccion. Hoy solo el visor de galeria.
- `src/components/cards/`: tarjetas reutilizables por seccion.
- `src/components/ui/`: primitives de UI usadas por cards e islas.
- `src/data/`: contenido editable del sitio (fuente principal).
- `src/assets/`: imagenes y fuentes que Astro optimiza en el build.
- `src/lib/paths.ts`: helper `withBase()` para rutas con base de despliegue.
- `src/lib/seo.ts`: host canonico compartido por los dos destinos de despliegue.
- `src/scripts/`: comportamiento vanilla compartido (navbar, tabs, filtro de tesis).
- `src/styles/`: `global.css` (tokens y tema) y `fonts.css` (tipografia).
- `src/test/`: pruebas de rutas, navegacion, guard de enlaces y datos.
- `public/assets/`: recursos que necesitan una URL estable (logos, fotos de profesores, cartel).
- `scripts/check-enlaces.mjs`: guard de enlaces y marcado previo al build.
- `.github/workflows/deploy.yml`: despliegue a GitHub Pages.
- `docs/`: documentacion tecnica del proyecto.

## 6) Documentacion completa

- Arquitectura y estructura detallada: `docs/arquitectura-y-estructura.md`
- Guia de edicion y mantenimiento: `docs/guia-edicion-y-mantenimiento.md`
- Despliegue y cambio de dominio: `docs/despliegue-github-pages.md`
- Historial de migracion a Astro: `docs/migracion-astro.md`
- Contexto operativo y decisiones recientes: `docs/contexto-operativo.md`

## 7) Reglas que no se negocian

### Rutas internas

Toda ruta interna (imagenes, enlaces, manifest, favicon) se escribe con `withBase()`:

```astro
---
import { withBase } from "@/lib/paths";
---
<a href={withBase("/convocatoria")}>Convocatoria</a>
<img src={withBase("/assets/logos/logo-uagro.webp")} alt="UAGro" />
```

Escribir `/assets/...` directo funciona en local y se rompe en produccion.

### Enlaces a documentos

Si un documento todavia no tiene URL publica, **omite el campo `linkDrive`**. La
tarjeta se renderiza con la insignia "En proceso". No inventes URLs:
`pnpm run build` falla si detecta marcadores.

### Enlaces con apariencia de boton

Usa `ButtonLink` (`src/components/ui/`, hay version `.tsx` y `.astro`). **Nunca
envuelvas un `Button` en un `<a>`**: `<a>` no admite contenido interactivo, y el
guard de build rechaza ese patron.

```astro
---
import ButtonLink from "@/components/ui/ButtonLink.astro";
import { withBase } from "@/lib/paths";
---
<ButtonLink href={withBase("/convocatoria")} size="lg">Ver convocatoria</ButtonLink>
<ButtonLink href={documento.linkDrive} variant="outline" externo>Abrir en Drive</ButtonLink>
```

`externo` se encarga de `target`, `rel` y del aviso "se abre en una pestaña
nueva" para lectores de pantalla.

### Imagenes

- Fotos de galeria: `src/assets/galeria/`, **importadas** en `src/data/galeria.ts`.
  Astro genera las variantes y el WebP.
- Logos, retratos y el cartel: `public/assets/` con `withBase()`, porque
  necesitan una URL estable.
- Toda `<img>` declara `width` y `height`.

### Datos del Nucleo Academico

- Fuente principal: `profesores/NUCLEO ACADEMICO.pdf`
- Fuente complementaria: `profesores/*.txt` individuales
- Regla de conflicto: si hay diferencia entre ficha individual y PDF, **gana el PDF**

## 8) Deploy

Cada push a `main` lo compilan por separado Vercel, que sirve el sitio publico,
y GitHub Actions, que publica la copia de respaldo en GitHub Pages. Los dos
corren lint, pruebas y build, en ese orden; si algo falla, ese destino no publica
y sigue con la version anterior. En Vercel el orden lo fija `buildCommand` en
`vercel.json`. Un push que solo toca documentacion no dispara ninguno de los dos.
Ver `docs/despliegue-github-pages.md` para los tres destinos, lo que ese freno no
cubre y el procedimiento de cambio al dominio propio.

## 9) Nota importante

No edites archivos dentro de `dist/`. Esa carpeta es salida de build y se
regenera en cada compilacion.
