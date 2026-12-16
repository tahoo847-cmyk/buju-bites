import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

const BG = { cream: '#F8F4EC', lime: '#E6ED94', orange: '#F36A3F', green: '#23352B' };

/* ------------------------------------------------------------------ */
/* Smooth scrolling                                                    */
/* ------------------------------------------------------------------ */
export let lenis = null;

export function initSmoothScroll() {
  if (reduceMotion) return;
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 0.95 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

export function scrollToTarget(target) {
  if (!target) return;
  if (lenis) lenis.scrollTo(target, { duration: 1.5, easing: (x) => 1 - Math.pow(1 - x, 4) });
  else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
}

/* ------------------------------------------------------------------ */
/* Hero: opening-night intro + scroll                                  */
/* ------------------------------------------------------------------ */
function peekValues() {
  const mobile = window.innerWidth < 900;
  return mobile ? { l: 0.075, r: 0.085 } : { l: 0.2, r: 0.24 };
}

function heroIntro() {
  const peek = peekValues();
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });

  tl.fromTo('[data-plaque] img', { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 1 }, 0.1)
    .fromTo('[data-plaque] span', { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0.45)
    .to('[data-plaque]', { opacity: 0, y: -20, duration: 0.5, ease: 'power2.in' }, 1.45)
    .to('[data-curtain="left"]', { '--s': peek.l, '--pinch': 1, duration: 1.9, ease: 'expo.inOut' }, 1.6)
    .to('[data-curtain="right"]', { '--s': peek.r, '--pinch': 1, duration: 1.9, ease: 'expo.inOut' }, 1.6)
    .fromTo('[data-hero-photo]', { scale: 1.22 }, { scale: 1, duration: 2.6 }, 1.75)
    .to('.hero .line__in', { yPercent: 0, duration: 1.3, stagger: 0.11 }, 2.35)
    .to('[data-hero-fade]', { opacity: 1, y: 0, duration: 1.1, stagger: 0.09 }, 2.7)
    .fromTo('[data-nav] > *', { y: -40, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: 0.08 }, 2.6)
    .fromTo('[data-tape="a"]', { xPercent: -60, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.6 }, 2.6)
    .fromTo('[data-tape="b"]', { xPercent: 60, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.6 }, 2.7)
    .set('[data-plaque]', { display: 'none' })
    .set('[data-nav] > *', { clearProps: 'transform' });
  return tl;
}

function heroScroll() {
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 },
  });
  tl.to('[data-curtain="left"]', { xPercent: -100 }, 0)
    .to('[data-curtain="right"]', { xPercent: 100 }, 0)
    .to('[data-hero-photo]', { yPercent: 18, scale: 1.08 }, 0)
    .to('.hero__title .line', { y: (i) => -60 - i * 50 }, 0)
    .to('.hero__content', { opacity: 0.15 }, 0.3)
    .to('[data-tape="a"] .tape__inner', { xPercent: -18 }, 0)
    .to('[data-tape="b"] .tape__inner', { xPercent: 18 }, 0);
}

/* ------------------------------------------------------------------ */
/* Section helpers                                                     */
/* ------------------------------------------------------------------ */
function splitTitles() {
  $$('[data-split]').forEach((title) => {
    gsap.to($$('.line__in', title), {
      yPercent: 0,
      duration: 1.2,
      ease: 'expo.out',
      stagger: 0.1,
      scrollTrigger: { trigger: title, start: 'top 85%', once: true },
    });
  });
}

function reveals() {
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08 }),
  });
}

function backgroundShifts() {
  root.classList.add('bg-managed');
  const sections = $$('main [data-bg]:not(.hero)');
  gsap.set(document.body, { backgroundColor: BG.cream });
  sections.forEach((section) => {
    ScrollTrigger.create({
      trigger: section,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (self) => {
        if (self.isActive) gsap.to(document.body, { backgroundColor: BG[section.dataset.bg], duration: 0.7, ease: 'power2.out', overwrite: 'auto' });
      },
    });
  });
}

/* ------------------------------------------------------------------ */
/* 01 · Taste — pinned horizontal showcase (desktop)                   */
/* ------------------------------------------------------------------ */
function tasteShowcase() {
  const mm = gsap.matchMedia();
  // Off-screen (transformed) images in the track would lazy-load late: warm them up early.
  ScrollTrigger.create({
    trigger: '.taste', start: 'top bottom+=1200', once: true,
    onEnter: () => $$('.taste img').forEach((img) => { img.loading = 'eager'; }),
  });

  mm.add('(min-width: 900px)', () => {
    const pin = $('[data-taste-pin]');
    const track = $('[data-taste-track]');
    const bar = $('[data-taste-bar]');
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);

    const move = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: pin,
        start: 'top top',
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
        onUpdate: (self) => gsap.set(bar, { scaleX: self.progress }),
      },
    });

    $$('.dish', track).forEach((dish) => {
      const word = $('.dish__word', dish);
      const frames = $$('.dish__frame', dish);
      if (word) {
        gsap.fromTo(word, { xPercent: 5 }, {
          xPercent: -5, ease: 'none',
          scrollTrigger: { trigger: dish, containerAnimation: move, start: 'left right', end: 'right left', scrub: true },
        });
      }
      frames.forEach((frame, i) => {
        gsap.fromTo(frame, { clipPath: 'inset(12% 12% 12% 12%)', scale: 0.86 }, {
          clipPath: 'inset(0% 0% 0% 0%)', scale: 1, ease: 'power2.out',
          scrollTrigger: { trigger: frame, containerAnimation: move, start: 'left 95%', end: 'left 55%', scrub: true },
        });
        const img = $('img', frame);
        if (img) {
          gsap.fromTo(img, { xPercent: -7 - i * 2 }, {
            xPercent: 7 + i * 2, ease: 'none',
            scrollTrigger: { trigger: frame, containerAnimation: move, start: 'left right', end: 'right left', scrub: true },
          });
        }
      });
    });
    return () => gsap.set(track, { clearProps: 'transform' });
  });

  // Mobile: native swipe track, just reveal frames as they arrive.
  mm.add('(max-width: 899px)', () => {
    gsap.utils.toArray('.dish__frame').forEach((frame) => {
      gsap.from(frame, { scale: 0.9, opacity: 0, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '.taste__track', start: 'top 85%', once: true } });
    });
  });
}

/* ------------------------------------------------------------------ */
/* 02 · Story                                                          */
/* ------------------------------------------------------------------ */
function story() {
  $$('[data-pill]').forEach((pill, i) => {
    gsap.fromTo(pill, { '--p': 0 }, {
      '--p': 1, ease: 'power2.out',
      scrollTrigger: { trigger: '.story__title', start: `top ${85 - i * 8}%`, end: 'top 35%', scrub: 0.6 },
    });
  });
  gsap.to('.story__title .line__in', {
    yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12,
    scrollTrigger: { trigger: '.story__title', start: 'top 85%', once: true },
  });
  $$('[data-parallax]').forEach((pic) => {
    const img = $('img', pic) || pic;
    gsap.fromTo(img, { yPercent: -9 }, {
      yPercent: 9, ease: 'none',
      scrollTrigger: { trigger: pic.closest('[data-parallax-wrap]'), start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
  gsap.to('[data-badge]', {
    rotation: 300, ease: 'none',
    scrollTrigger: { trigger: '.story', start: 'top bottom', end: 'bottom top', scrub: 0.5 },
  });
}

/* ------------------------------------------------------------------ */
/* 03 · Vendors                                                        */
/* ------------------------------------------------------------------ */
function vendors() {
  const st = { trigger: '.vendors', start: 'top bottom', end: 'bottom top', scrub: 0.7 };
  gsap.fromTo('[data-phone]', { y: 140, rotation: -14 }, { y: -50, rotation: -6, ease: 'none', scrollTrigger: st });
  gsap.fromTo('[data-plate]', { rotation: -40, y: 80 }, { rotation: 50, y: -60, ease: 'none', scrollTrigger: { ...st } });
  gsap.fromTo('[data-chef]', { y: 120, rotation: 10 }, { y: -90, rotation: 4, ease: 'none', scrollTrigger: { ...st } });
  gsap.fromTo('[data-bubble]', { scale: 0, opacity: 0, rotation: -12 }, {
    scale: 1, opacity: 1, rotation: 4, duration: 0.9, ease: 'back.out(2)',
    scrollTrigger: { trigger: '[data-phone]', start: 'top 70%', once: true },
  });
}

/* ------------------------------------------------------------------ */
/* 04 · Waitlist floaters                                              */
/* ------------------------------------------------------------------ */
function waitlist() {
  $$('[data-float]').forEach((el) => {
    const amt = Number(el.dataset.float);
    gsap.fromTo(el, { y: -amt }, {
      y: amt, ease: 'none',
      scrollTrigger: { trigger: '.waitlist', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
    });
  });
}

/* ------------------------------------------------------------------ */
/* Navigation state                                                    */
/* ------------------------------------------------------------------ */
function navState() {
  const nav = $('[data-nav]');
  ScrollTrigger.create({
    trigger: '.hero',
    start: 'bottom 80px',
    onEnter: () => nav.classList.add('is-solid'),
    onLeaveBack: () => nav.classList.remove('is-solid'),
  });
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      const past = self.scroll() > window.innerHeight * 0.8;
      nav.classList.toggle('is-hidden', past && self.direction === 1 && !root.classList.contains('menu-open'));
    },
  });
}

/* ------------------------------------------------------------------ */
/* Micro-interactions                                                  */
/* ------------------------------------------------------------------ */
function magnetic() {
  if (!finePointer || reduceMotion) return;
  $$('.magnetic').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.28);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.4);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

function cursor(getLabel) {
  const el = $('[data-cursor]');
  if (!finePointer || reduceMotion || !el) return;
  root.classList.add('has-cursor');
  const label = $('[data-cursor-label]', el);
  const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); el.classList.add('is-visible'); }, { passive: true });
  document.addEventListener('pointerleave', () => el.classList.remove('is-visible'));

  document.addEventListener('pointerover', (e) => {
    const dish = e.target.closest('.dish__frame, .story__photo, .floater');
    const link = e.target.closest('a, button, label, input');
    el.classList.toggle('is-link', !!link && !dish);
    el.classList.toggle('is-label', !!dish);
    if (dish) label.textContent = getLabel();
  });
}

/* ------------------------------------------------------------------ */
export function initMotion({ cursorLabel }) {
  root.classList.add('ready');

  if (reduceMotion) {
    // Everything is visible via CSS; just keep the nav state.
    navState();
    return;
  }

  // Hand initial states to GSAP (CSS hid them pre-paint under .anim).
  gsap.set('.line__in', { yPercent: 110, y: 0 });
  gsap.set('[data-hero-fade]', { opacity: 0, y: 24 });
  gsap.set('[data-reveal]', { opacity: 0, y: 40 });
  gsap.set('[data-curtain]', { '--s': 1, '--pinch': 0 });

  heroIntro();
  heroScroll();
  splitTitles();
  reveals();
  tasteShowcase();
  backgroundShifts(); // after the pin, so its spacer is accounted for
  story();
  vendors();
  waitlist();
  navState();
  magnetic();
  cursor(cursorLabel);

  // Fonts and late images can change layout: re-measure once everything settles.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
}
