import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './styles.css';

import { initLangSwitch, getLang } from './i18n.js';
import { initWaitlistForm, initRoleLinks } from './form.js';
import { initSmoothScroll, initMotion, scrollToTarget, lenis } from './motion.js';

const root = document.documentElement;

initLangSwitch();
initSmoothScroll();
initRoleLinks();
initWaitlistForm();

/* In-page links: smooth scroll + move focus for keyboard / screen-reader users. */
document.querySelectorAll('[data-scroll-link]').forEach((link) => {
  link.addEventListener('click', (e) => {
    const id = link.getAttribute('href');
    const target = id && id.startsWith('#') ? document.querySelector(id === '#top' ? '#top' : id) : null;
    if (!target) return;
    e.preventDefault();
    closeMenu();
    scrollToTarget(target);
    history.replaceState(null, '', id === '#top' ? location.pathname : id);
    const focusTarget = id === '#waitlist' ? document.querySelector('#email') : target;
    setTimeout(() => {
      if (focusTarget !== target) focusTarget.focus({ preventScroll: true });
      else {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    }, lenis ? 1200 : 300);
  });
});

/* Mobile menu */
const menu = document.querySelector('[data-menu]');
const toggle = document.querySelector('[data-menu-toggle]');
function openMenu() {
  menu.hidden = false;
  requestAnimationFrame(() => root.classList.add('menu-open'));
  toggle.setAttribute('aria-expanded', 'true');
  lenis?.stop();
}
function closeMenu() {
  if (!root.classList.contains('menu-open')) return;
  root.classList.remove('menu-open');
  toggle.setAttribute('aria-expanded', 'false');
  lenis?.start();
  setTimeout(() => { if (!root.classList.contains('menu-open')) menu.hidden = true; }, 450);
}
toggle.addEventListener('click', () => (root.classList.contains('menu-open') ? closeMenu() : openMenu()));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
window.addEventListener('resize', () => { if (window.innerWidth >= 900) closeMenu(); });

document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));

initMotion({ cursorLabel: () => (getLang() === 'es' ? '¡Ñam!' : 'Yum!') });
