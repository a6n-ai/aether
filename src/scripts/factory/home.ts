import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, firstInput, type Cond } from './dom';
import { initTheme } from './theme';
import { createForge } from './forge';
import { createRoutes } from './routes';
import { createHands } from './hands';
import { runStatement } from './statement';
import { runParts } from './parts';
import { runIndexRows } from './indexrows';
import { runWorkOrder } from './workorder';
import { runOutputLog } from './outputlog';
import { runClients } from './clients';
import { createGlow } from './glow';
import { createClose } from './close';

gsap.registerPlugin(ScrollTrigger);

const toggle = initTheme();
const close = createClose();
const forge = createForge();
const routes = createRoutes();
const hands = createHands();
const open = $('#open');

gsap.matchMedia().add({
  motion: '(prefers-reduced-motion: no-preference)',
  still: '(prefers-reduced-motion: reduce)',
  wide: '(min-width: 821px)',
}, (ctx) => {
  const c = ctx.conditions as Cond;
  const cleanups: (void | (() => void))[] = [close.run(c)];
  toggle.addEventListener('click', forge.readPal);
  cleanups.push(() => toggle.removeEventListener('click', forge.readPal));
  cleanups.push(forge.run(c));
  createGlow(c).then((off) => { if (off) cleanups.push(off); });
  // the hero runs now; the sections below the fold are built on the visitor's first input, each in its own
  // task, so loading the page does no work nobody can see yet (start-up blocking time on phones)
  const later: (() => void | (() => void))[] = [
    () => hands.run(c),
    () => { routes.run(c); },
    () => runStatement(c), () => runParts(c), () => runIndexRows(c), () => runWorkOrder(c), () => runOutputLog(c), () => runClients(c),
    () => { if (c.motion) $$('.repo', open).forEach((rp, i) => gsap.from($$('.mono .ink, .mono .fill', rp), { opacity: 0, duration: .45, delay: i * .08, ease: 'back.out(2)', scrollTrigger: { trigger: rp, start: 'top 85%', once: true } })); },
  ];
  let alive = true, timer = 0;
  const step = () => {
    if (!alive) return;
    const job = later.shift();
    if (job) { ctx.add(() => cleanups.push(job())); timer = window.setTimeout(step, 0); return; }
    // triggers were made out of page order; put them back in order before measuring
    ScrollTrigger.sort(); ScrollTrigger.refresh();
  };
  firstInput.then(() => { if (alive) timer = window.setTimeout(step, 0); });
  return () => { alive = false; clearTimeout(timer); cleanups.forEach(fn => fn && fn()); };
});
