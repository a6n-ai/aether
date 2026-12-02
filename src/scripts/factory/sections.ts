import { $, $$, type Cond } from './dom';

// The sections below chapter one: the Leonardo ink accents drift at their own speed, and "How it works" draws
// one line down the page with an amber nib that lights each step as you reach it. One scroll, one ticker.
export function runSections(c: Cond) {
  // below the hands nothing animates with the scroll; only the panels animate inside themselves
    document.querySelectorAll('.team-card, .how-step').forEach((el) => el.classList.add('in', 'is-lit'));
  $('.vit')?.style.setProperty('--p', '1');
  const off = runIndustries(c);
  const tl = document.querySelector('.tl');
  let io: IntersectionObserver | undefined;
  if (tl) { io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { tl.classList.add('seen'); io?.disconnect(); } }, { threshold: .35 }); io.observe(tl); }
  return () => { off(); io?.disconnect(); };
}


// the industries list: point at one (or wait) and the card beside it describes it; it steps on by itself while in view
function runIndustries(c: Cond) {
  const btns = $$<HTMLButtonElement>('.ind-item'), arts = $$<HTMLImageElement>('.ind-art'), cap = $('.ind-text'), credit = $('.ind-credit'), root = $('.ind');
  if (!btns.length) return () => {};
  const items: { t: string; d: string; by: string; lic: string; url: string }[] = JSON.parse($('#ind-data').textContent!);
  let now = 0, hover = false, seen = false, timer = 0;
  const set = (i: number) => {
    now = i;
    btns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    arts.forEach((a, k) => { a.dataset.on = String(k === i); });
    cap.textContent = items[i].d;
    const a = document.createElement('a'); a.href = items[i].url; a.rel = 'noopener'; a.textContent = items[i].by;
    credit.replaceChildren('Photo: ', a, `, ${items[i].lic}, Wikimedia Commons`);
  };
  const tick = () => { if (seen && !hover && !c.still) set((now + 1) % btns.length); };
  const hs = btns.map((b, i) => { const h = () => { hover = true; set(i); }; b.addEventListener('pointerenter', h); b.addEventListener('focus', h); b.addEventListener('click', h); return h; });
  const leave = () => { hover = false; };
  root.addEventListener('pointerleave', leave);
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .3 });
  io.observe(root); timer = window.setInterval(tick, 3200);
  return () => { clearInterval(timer); io.disconnect(); root.removeEventListener('pointerleave', leave); btns.forEach((b, i) => { b.removeEventListener('pointerenter', hs[i]); b.removeEventListener('focus', hs[i]); b.removeEventListener('click', hs[i]); }); };
}
