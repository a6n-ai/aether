import { gsap } from 'gsap';
import { $, $$, type Cond } from './dom';

// Chapter one, driven by one scroll value: the headline lifts away, then the statement lights up word by word.
// (The drawing's own drift and push-in read the same scroll in ink.ts.)
export function runChapter(c: Cond) {
  if (c.still) return;
  const chapter = $('.chapter'), words = $$('.chapter .w');
  chapter.dataset.armed = 'true';
  gsap.set(words, { opacity: .4 });
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: chapter, start: 'top top', end: 'bottom bottom', scrub: .5 } });
  tl.to('.hz-copy, .hz-proof', { opacity: 0, y: -70, filter: 'blur(8px)', duration: .2 }, 0)
    .set('.hz-copy, .hz-proof', { pointerEvents: 'none' }, .2)
    .to('.chapter-lit', { opacity: 1, duration: .06 }, .2)
    .to(words, { opacity: (_i, el: HTMLElement) => (el.classList.contains('b') ? 1 : .95), duration: .04, stagger: { amount: .5 } }, .26);
  return () => { tl.scrollTrigger?.kill(); tl.kill(); chapter.removeAttribute('data-armed'); gsap.set([...words, '.hz-copy', '.hz-proof', '.chapter-lit'], { clearProps: 'all' }); };
}
