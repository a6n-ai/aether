import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, firstInput, type Cond } from './dom';
import { initTheme } from './theme';
import { repoGlyphs } from './glyphs';
import { createClose } from './close';
import { createInkHero } from './ink';
import { runChapter } from './chapter';
import { runSections } from './sections';
import { runCursor } from './cursor';
import { createHands } from './hands';
import { runPxParts } from './pxparts';
import { runClients } from './clients';
import { runOutputLog } from './outputlog';

gsap.registerPlugin(ScrollTrigger);

initTheme();
const close = createClose();
const hands = createHands();
const open = $('#open');
repoGlyphs(open);

gsap.matchMedia().add({
  motion: '(prefers-reduced-motion: no-preference)',
  still: '(prefers-reduced-motion: reduce)',
  wide: '(min-width: 821px)',
}, (ctx) => {
  const c = ctx.conditions as Cond;
  const cleanups: (void | (() => void))[] = [close.run(c)];
  // the clear nav over the hero turns solid once the hero is behind it
  const nav = $('.nav');
  const solid = ScrollTrigger.create({ trigger: '.chapter', start: 'bottom 150px', onEnter: () => nav.classList.add('is-solid'), onLeaveBack: () => nav.classList.remove('is-solid') });   // stays solid to the page end
  cleanups.push(() => solid.kill());
  cleanups.push(runChapter(c));
  cleanups.push(runSections(c));
  cleanups.push(runCursor(c));
  cleanups.push(hands.run(c));
  createInkHero(c).then((off) => { if (off) cleanups.push(off); });
  // below the fold waits for the visitor's first input, each job in its own task
  const later: (() => void | (() => void))[] = [
    () => runPxParts(c), () => runClients(c), () => runOutputLog(c),
    () => { if (c.motion) $$('.repo', open).forEach((rp, i) => gsap.from($$('rect', rp), { scale: 0, transformOrigin: 'center', opacity: 0, duration: .4, delay: i * .12, stagger: { each: .02, from: 'random' }, ease: 'back.out(3)', scrollTrigger: { trigger: rp, start: 'top 85%', once: true } })); },
  ];
  let alive = true, timer = 0;
  const step = () => {
    if (!alive) return;
    const job = later.shift();
    if (job) { ctx.add(() => cleanups.push(job())); timer = window.setTimeout(step, 0); return; }
    ScrollTrigger.sort(); ScrollTrigger.refresh();
  };
  firstInput.then(() => { if (alive) timer = window.setTimeout(step, 0); });
  return () => { alive = false; clearTimeout(timer); cleanups.forEach((fn) => fn && fn()); };
});
