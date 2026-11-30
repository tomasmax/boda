/*
 * Ciclo de vida de los scripts. Sin ClientRouter cada navegación es una carga real (init en la carga);
 * los eventos astro:* se mantienen por si se vuelve a activar.
 * Un módulo de script se ejecuta una sola vez; la inicialización se repite en cada
 * "astro:page-load" y la limpieza se hace antes de cada cambio de página.
 * init() devuelve una función de limpieza (o nada).
 */
type Cleanup = () => void;

export function onPage(init: () => Cleanup | void): void {
  let cleanup: Cleanup | undefined;

  const run = () => {
    cleanup?.();
    cleanup = init() || undefined;
  };

  document.addEventListener('astro:page-load', run);
  document.addEventListener('astro:before-swap', () => {
    cleanup?.();
    cleanup = undefined;
  });

  // Si el módulo llega después del primer "astro:page-load", inicializa igualmente.
  if (document.readyState !== 'loading') run();
}
