import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, afterLoad, motion, type Cond } from './dom';

// The hero's colour field, drawn by vgpu on the GPU. WebGPU only: browsers without it keep the plain paper.
// Loaded after the page's own load event, so it never competes with the headline for the first paint.
export async function createGlow(c: Cond) {
  const canvas = $<HTMLCanvasElement>('.glow');
  if (!('gpu' in navigator)) return;
  const { init, clock, effect, frame, surface } = await afterLoad(() => import('vgpu'));
  const { default: shader } = await import('./glow.wgsl');
  let gpu: Awaited<ReturnType<typeof init>>;
  try { gpu = await init(); } catch { return; }

  const view = surface(gpu, canvas, { dpr: [1, 1.5] });
  const rgb = (v: string): [number, number, number, number] => {
    const el = document.createElement('i'); el.style.color = getComputedStyle(document.documentElement).getPropertyValue(v).trim(); document.body.append(el);
    const m = getComputedStyle(el).color.match(/[\d.]+/g)!.map(Number); el.remove();
    return [m[0] / 255, m[1] / 255, m[2] / 255, 1];
  };
  const colours = () => ({ bg: rgb('--paper'), c0: rgb('--butter'), c1: rgb('--lilac'), c2: rgb('--teal'), c3: rgb('--coral'), c4: rgb('--cobalt') });
  const glow = effect(gpu, shader, { set: { params: { time: 0, tint: 0, texel: view.texelSize, pointer: [.7, .4], pick: rgb('--cobalt'), ...colours() } } });
  view.onResize(() => glow.set({ params: { texel: view.texelSize } }));
  const time = clock(gpu);

  const aim = { x: .7, y: .4, tint: 0 };
  const hero = $('.hero');
  const onMove = (e: PointerEvent) => { const r = hero.getBoundingClientRect(); aim.x = (e.clientX - r.left) / r.width; aim.y = (e.clientY - r.top) / r.height; };
  const onPick = (e: Event) => {
    const { colour } = (e as CustomEvent<{ colour: string | null }>).detail;
    if (colour) glow.set({ params: { pick: rgb(colour) } });
    gsap.to(aim, { tint: colour ? 1 : 0, duration: .9, ease: 'expo.out' });
  };
  const onTheme = () => glow.set({ params: colours() });
  document.querySelector('.toggle')?.addEventListener('click', () => requestAnimationFrame(onTheme));

  const smooth = { x: aim.x, y: aim.y };
  const draw = (_t: number, ms: number) => {
    time.advance(c.still ? 0 : ms / 1000);
    smooth.x += (aim.x - smooth.x) * .06; smooth.y += (aim.y - smooth.y) * .06;
    glow.set({ params: { time: time.time, tint: aim.tint, pointer: [smooth.x, smooth.y] } });
    frame(gpu, (f) => f.pass(view, glow));
  };

  canvas.dataset.on = 'true';
  if (c.still) { draw(0, 0); return; }
  hero.addEventListener('pointermove', onMove);
  addEventListener('forge-pick', onPick);
  let live = true;
  ScrollTrigger.create({ trigger: '.hero', start: 'top bottom', end: 'bottom top', onToggle: (s) => { live = s.isActive; } });
  const tick = (t: number, ms: number) => { if (live && !motion.paused) draw(t, ms); };
  gsap.ticker.add(tick);
  return () => { gsap.ticker.remove(tick); hero.removeEventListener('pointermove', onMove); removeEventListener('forge-pick', onPick); gpu.dispose(); };
}
