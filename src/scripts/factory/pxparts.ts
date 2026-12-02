import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, motion, type Cond } from './dom';

// the four parts: scrolling steps through them on wide screens; the buttons (and arrow keys) work everywhere
export function runPxParts(c: Cond) {
  const root = $('.px'), tabs = $$<HTMLButtonElement>('.px-tab'), items = $$('.px-item'), wins = $$('.px-win');
  let now = 0;
  const set = (i: number, fromUser?: boolean) => {
    if (i === now && !fromUser) return;
    now = i;
    items.forEach((it, k) => { it.dataset.active = String(k === i); });
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    wins.forEach((w, k) => { w.hidden = k !== i; });
    if (!c.still && !motion.paused) gsap.fromTo(wins[i], { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'expo.out', overwrite: true });
  };
  let st: ScrollTrigger | undefined;
  if (c.wide) st = ScrollTrigger.create({ trigger: root, start: 'top top', end: 'bottom bottom', onUpdate: (s) => set(Math.min(tabs.length - 1, Math.floor(s.progress * tabs.length))) });
  const click = (i: number) => () => {
    set(i, true);
    if (st) scrollTo({ top: st.start + (st.end - st.start) * ((i + .5) / tabs.length), behavior: c.still ? 'auto' : 'smooth' });
  };
  const key = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (now + d + tabs.length) % tabs.length;
    click(n)(); tabs[n].focus();
  };
  const handlers = tabs.map((t, i) => { const h = click(i); t.addEventListener('click', h); return h; });
  const list = $('.px-list');
  list.addEventListener('keydown', key);
  return () => { st?.kill(); tabs.forEach((t, i) => t.removeEventListener('click', handlers[i])); list.removeEventListener('keydown', key); };
}
