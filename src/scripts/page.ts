/*
 * Script lifecycle. Without ClientRouter every navigation is a real page load (init runs on load);
 * the astro:* events are kept in case it is enabled again.
 * A script module runs only once; initialisation repeats on every "astro:page-load",
 * and cleanup runs before each page change.
 * init() returns a cleanup function (or nothing).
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

  // If the module arrives after the first "astro:page-load", initialise anyway.
  if (document.readyState !== 'loading') run();
}
