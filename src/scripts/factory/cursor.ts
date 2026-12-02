import { gsap } from 'gsap';
import { ease } from './inkmath';
import type { Cond } from './dom';

// A ring that trails the pointer, a dot that sticks to it, and over anything clickable the ring stretches
// to wrap that element. It sits on top of the normal arrow, never replaces it. Fine pointers only.
const TARGET = 'a, button, [role="tab"]';
const MAX_W = 420, MAX_H = 90;   // wide rows (a whole FAQ question, a card link) keep the plain ring

export function runCursor(c: Cond) {
  if (c.still || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const ring = document.createElement('div'), dot = document.createElement('div');
  ring.className = 'vcursor'; dot.className = 'vc-dot';
  ring.setAttribute('aria-hidden', 'true'); dot.setAttribute('aria-hidden', 'true');
  document.body.append(ring, dot);

  const mouse = { x: innerWidth / 2, y: innerHeight / 2 }, rp = { ...mouse }, dp = { ...mouse };
  let wrap: HTMLElement | null = null;
  const size = (w: number, h: number, r: string) => {
    ring.style.width = `${w}px`; ring.style.height = `${h}px`; ring.style.margin = `${-h / 2}px 0 0 ${-w / 2}px`; ring.style.setProperty('--vc-r', r);
  };
  size(44, 44, '999px');

  const onMove = (e: PointerEvent) => { mouse.x = e.clientX; mouse.y = e.clientY; ring.classList.add('show'); dot.classList.add('show'); };
  const onOver = (e: PointerEvent) => {
    const t = (e.target as Element).closest<HTMLElement>(TARGET);
    if (t === wrap) return;
    wrap = t;
    const r = t?.getBoundingClientRect();
    if (!t || !r || r.width > MAX_W || r.height > MAX_H) { wrap = null; ring.classList.remove('is-wrap'); size(44, 44, '999px'); return; }
    const radius = parseFloat(getComputedStyle(t).borderTopLeftRadius) || 0;
    ring.classList.add('is-wrap');
    size(Math.max(44, r.width + 16), Math.max(44, r.height + 12), `${Math.min(radius + 6, 999)}px`);
  };
  const onLeave = () => { ring.classList.remove('show'); dot.classList.remove('show'); };
  const down = () => ring.classList.add('press'), up = () => ring.classList.remove('press');
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerover', onOver, { passive: true });
  addEventListener('pointerdown', down); addEventListener('pointerup', up);
  document.documentElement.addEventListener('pointerleave', onLeave);

  const tick = (_t: number, ms: number) => {
    const dt = ms / 1000;
    let gx = mouse.x, gy = mouse.y;
    if (wrap?.isConnected) { const r = wrap.getBoundingClientRect(); gx = r.left + r.width / 2; gy = r.top + r.height / 2; }
    rp.x = ease(rp.x, gx, wrap ? 16 : 12, dt); rp.y = ease(rp.y, gy, wrap ? 16 : 12, dt);
    dp.x = ease(dp.x, mouse.x, 40, dt); dp.y = ease(dp.y, mouse.y, 40, dt);
    ring.style.translate = `${rp.x}px ${rp.y}px`; dot.style.translate = `${dp.x}px ${dp.y}px`;
  };
  gsap.ticker.add(tick);
  return () => {
    gsap.ticker.remove(tick);
    removeEventListener('pointermove', onMove); removeEventListener('pointerover', onOver); removeEventListener('pointerdown', down); removeEventListener('pointerup', up);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    ring.remove(); dot.remove();
  };
}
