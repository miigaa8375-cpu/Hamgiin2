import './style.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initUI } from './ui.js';

gsap.registerPlugin(ScrollTrigger);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lenis = reduced ? null : new Lenis({ duration: 1.15, smoothWheel: true, touchMultiplier: 1.15 });
if (lenis) {
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

import('./scene.js')
  .then(({ startScene }) => startScene(document.querySelector('#scene')))
  .catch(() => document.body.classList.add('no-webgl'));

initUI();

gsap.utils.toArray('.section-heading, .section-lead, .category-card, .result-card, .winner-card').forEach((element, index) => {
  if (reduced) return;
  gsap.fromTo(element, { autoAlpha: 0, y: 22 }, {
    autoAlpha: 1, y: 0, duration: .75, ease: 'power3.out', delay: Math.min(index % 5, 3) * .035,
    scrollTrigger: { trigger: element, start: 'top 92%', once: true },
  });
});

document.addEventListener('pointermove', event => {
  const card = event.target.closest('.category-card');
  if (!card || matchMedia('(max-width: 700px)').matches || reduced) return;
  const rect = card.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;
  card.style.setProperty('--pointer-x', `${x * 100}%`);
  card.style.setProperty('--pointer-y', `${y * 100}%`);
  card.style.setProperty('--tilt-x', `${(0.5 - y) * 7}deg`);
  card.style.setProperty('--tilt-y', `${(x - 0.5) * 8}deg`);
});
document.addEventListener('pointerout', event => {
  const card = event.target.closest?.('.category-card');
  if (card && !card.contains(event.relatedTarget)) {
    card.style.setProperty('--tilt-x', '0deg');
    card.style.setProperty('--tilt-y', '0deg');
  }
});
document.addEventListener('pointermove', event => {
  const button = event.target.closest('.button.primary');
  if (!button || matchMedia('(max-width: 700px)').matches || reduced) return;
  const rect = button.getBoundingClientRect();
  gsap.to(button, { x: (event.clientX - rect.left - rect.width / 2) * .08, y: (event.clientY - rect.top - rect.height / 2) * .1, duration: .35, ease: 'power3.out' });
});
document.addEventListener('pointerout', event => {
  const button = event.target.closest?.('.button.primary');
  if (button && !button.contains(event.relatedTarget)) gsap.to(button, { x: 0, y: 0, duration: .55, ease: 'elastic.out(1,.45)' });
});

window.addEventListener('load', () => {
  const loader = document.querySelector('#app-loading');
  const number = loader.querySelector('[data-load-number]');
  gsap.to({ value: 0 }, { value: 100, duration: .85, ease: 'power3.out', onUpdate() { number.textContent = `${Math.round(this.targets()[0].value)}%`; }, onComplete() { loader.classList.add('done'); } });
});
