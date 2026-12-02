import { $, $$, motion, type Cond } from './dom';
import { createBrain } from './brain';

// Four cards, none to click: the brain loops while its card is on screen, the chart draws once its card arrives.
export function runPxParts(c: Cond) {
  const live = !c.still && !motion.paused;
  const brain = createBrain($<HTMLCanvasElement>('.w-brain canvas'), () => {}, live, ['Orders', 'Payments', 'Customers', 'Schedule', 'Staff']);
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    const card = e.target as HTMLElement;
    if (e.isIntersecting) { card.classList.add('seen'); if (card.classList.contains('pcard-brain')) brain.start(); }
    else if (card.classList.contains('pcard-brain')) brain.stop();
  }), { threshold: .3 });
  $$('.pcard').forEach((card) => io.observe(card));
  return () => { io.disconnect(); brain.destroy(); };
}
