import { gsap } from 'gsap';
import { $$, type Cond } from './dom';

// each client row rises into place once, as it enters the screen
export function runClients(c: Cond) {
  if (c.still) return;
  const rows = $$('.cl');
  gsap.from(rows, { y: 40, opacity: 0, duration: .8, stagger: .12, ease: 'expo.out', scrollTrigger: { trigger: '.cl-list', start: 'top 82%', once: true } });
}
