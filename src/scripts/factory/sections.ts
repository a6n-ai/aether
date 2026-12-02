import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, type Cond } from './dom';

// The sections below chapter one: the Leonardo ink accents drift at their own speed, and "How it works" draws
// one line down the page with an amber nib that lights each step as you reach it. One scroll, one ticker.
export function runSections(c: Cond) {
  if (c.still) return;
  const ctx = gsap.context(() => {
    $$('[data-drift]').forEach((el) => {
      const v = Number(el.dataset.drift);
      gsap.fromTo(el, { yPercent: -v }, { yPercent: v, ease: 'none', scrollTrigger: { trigger: el.parentElement!, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    const list = $('.how-list'), fill = $('.how-fill'), nib = $('.how-nib');
    ScrollTrigger.create({ trigger: list, start: 'top 68%', end: 'bottom 55%', scrub: true, onUpdate: (s) => { gsap.set(fill, { scaleY: s.progress }); gsap.set(nib, { top: `${s.progress * 100}%` }); } });
    $$('.how-step').forEach((li) => ScrollTrigger.create({ trigger: li, start: 'top 62%', onEnter: () => li.classList.add('is-lit'), onLeaveBack: () => li.classList.remove('is-lit') }));
  });
  return () => { ctx.revert(); $$('.how-step').forEach((li) => li.classList.remove('is-lit')); };
}
