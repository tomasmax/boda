/*
 * Sticky navigation:
 * - Solid background and hairline rule after the first scroll (no blur).
 * - Active section via IntersectionObserver (ivory underline).
 * - Mobile menu: full-screen overlay, focus trap, Esc closes it and returns focus.
 */
import { onPage } from './page';

onPage(() => {
  const header = document.querySelector<HTMLElement>('[data-nav]');
  if (!header) return;

  const cleanups: Array<() => void> = [];
  const links = Array.from(header.querySelectorAll<HTMLAnchorElement>('[data-nav-link]'));

  // 1) Solid state after scrolling
  const onScroll = () => header.classList.toggle('is-solid', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  cleanups.push(() => window.removeEventListener('scroll', onScroll));

  // 2) Active section: the one crossing the central band of the screen.
  // Sections without their own link that activate another link: #dress-code activates "LA BODA" (#boda).
  const ALIASES: Record<string, string> = { 'dress-code': 'boda' };

  if ('IntersectionObserver' in window) {
    const byId = new Map(links.map((a) => [a.hash.slice(1), a]));
    const keyFor = (id: string) => (byId.has(id) ? id : ALIASES[id]);

    const ids = new Set([...byId.keys(), ...Object.keys(ALIASES)]);
    const sections = Array.from(ids)
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)
      // In document order: if several sections are in the band, the last one wins.
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));

    const setActive = (key: string | null) => {
      for (const [linkKey, link] of byId) {
        const on = linkKey === key;
        link.classList.toggle('is-active', on);
        if (on) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
    };

    const inBand = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) inBand.add(e.target.id);
          else inBand.delete(e.target.id);
        }
        const current = sections.filter((s) => inBand.has(s.id)).pop();
        setActive(current ? keyFor(current.id) : null);
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    sections.forEach((s) => io.observe(s));
    cleanups.push(() => io.disconnect());
  }

  // 3) Mobile menu
  const toggle = header.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const overlay = header.querySelector<HTMLElement>('[data-menu]');
  const closeBtn = header.querySelector<HTMLButtonElement>('[data-menu-close]');
  const mobile = window.matchMedia('(max-width: 1023.98px)');

  if (toggle && overlay && closeBtn) {
    const siblings = () =>
      Array.from(document.body.children).filter(
        (el): el is HTMLElement => el !== header && el instanceof HTMLElement && el.tagName !== 'SCRIPT',
      );
    const focusables = () => [closeBtn, ...Array.from(overlay.querySelectorAll<HTMLElement>('a[href]'))];

    const open = () => {
      overlay.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      siblings().forEach((el) => el.setAttribute('inert', ''));
      closeBtn.focus();
    };

    const close = (restoreFocus: boolean) => {
      if (overlay.hidden) return;
      overlay.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      siblings().forEach((el) => el.removeAttribute('inert'));
      if (restoreFocus) toggle.focus({ preventScroll: true });
    };

    const onToggle = () => (overlay.hidden ? open() : close(true));
    const onClose = () => close(true);
    const onLink = () => close(false);
    const onKey = (e: KeyboardEvent) => {
      if (overlay.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !items.includes(active as HTMLElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const onMedia = () => {
      if (!mobile.matches) close(false);
    };

    toggle.addEventListener('click', onToggle);
    closeBtn.addEventListener('click', onClose);
    overlay.querySelectorAll('a[href]').forEach((a) => a.addEventListener('click', onLink));
    document.addEventListener('keydown', onKey);
    mobile.addEventListener('change', onMedia);

    cleanups.push(() => {
      close(false);
      toggle.removeEventListener('click', onToggle);
      closeBtn.removeEventListener('click', onClose);
      overlay.querySelectorAll('a[href]').forEach((a) => a.removeEventListener('click', onLink));
      document.removeEventListener('keydown', onKey);
      mobile.removeEventListener('change', onMedia);
    });
  }

  return () => cleanups.forEach((fn) => fn());
});
