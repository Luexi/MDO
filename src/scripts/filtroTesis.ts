/**
 * Filtro de tesis por generacion, sin framework.
 * Ver `docs/arquitectura-y-estructura.md`, «6. Islas React y componentes Astro».
 *
 * Sin JavaScript se ven todas las generaciones, cada una bajo su encabezado, y
 * la barra de filtros se oculta: el contenido nunca queda inalcanzable.
 *
 * Contrato del marcado (ver `src/pages/tesis.astro`):
 *   [data-filtro-tesis]                     contenedor
 *   [data-filtro-boton][data-generacion]    boton, con aria-pressed
 *   [data-filtro-panel][data-generacion]    panel de esa generacion
 */

function activarGrupo(contenedor: HTMLElement): void {
  const botones = Array.from(
    contenedor.querySelectorAll<HTMLButtonElement>("[data-filtro-boton]"),
  );
  const paneles = Array.from(
    contenedor.querySelectorAll<HTMLElement>("[data-filtro-panel]"),
  );

  if (botones.length === 0 || paneles.length === 0) return;

  function seleccionar(generacion: string): void {
    botones.forEach((boton) => {
      boton.setAttribute(
        "aria-pressed",
        String(boton.dataset.generacion === generacion),
      );
    });
    paneles.forEach((panel) => {
      panel.hidden = panel.dataset.generacion !== generacion;
    });
  }

  botones.forEach((boton) => {
    boton.addEventListener("click", () => {
      const generacion = boton.dataset.generacion;
      if (generacion) seleccionar(generacion);
    });
  });

  // Respeta la generacion que el servidor marco como activa.
  const inicial =
    botones.find((boton) => boton.getAttribute("aria-pressed") === "true") ??
    botones[0];
  if (inicial?.dataset.generacion) seleccionar(inicial.dataset.generacion);
}

export function initFiltroTesis(raiz: ParentNode = document): void {
  raiz
    .querySelectorAll<HTMLElement>("[data-filtro-tesis]")
    .forEach((contenedor) => activarGrupo(contenedor));
}
