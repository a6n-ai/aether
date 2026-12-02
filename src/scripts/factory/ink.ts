import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, afterLoad, motion, type Cond } from './dom';
import { coverScale, ease, hoverGoal, layerOffset, pointerUV, type Pt } from './inkmath';
import { LAYERS, WASH_BASE } from './ink-layout';

const rgb = (hex: string, w = 1): [number, number, number, number] => [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255, w];
// The palette comes from the CSS tokens, so html[data-palette] re-colours the drawing without touching this file.
const token = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const palette = () => ({ paper: rgb(token('--a6n-night')), ink: rgb(token('--a6n-cream')), c1: rgb(token('--a6n-wash-1')), c2: rgb(token('--a6n-wash-3')), c3: rgb(token('--a6n-wash-2')), ai: rgb(token('--a6n-ai')) });
const TRAIL = 12, TRAIL_LIFE = 950;   // samples kept, and how long (ms) a streak takes to fade
const GHOST = .72;   // how much of the drawing shows before the mouse wakes it up
const AMP = 26;      // px a nearest layer drifts at the screen edge
const DRIFT = .9;    // screen heights the nearest layer rises over the whole scroll chapter

// The home hero drawing, painted on the GPU with vgpu. A still picture sits underneath from first paint (it is the
// hero without WebGPU and the first frame for everyone); the live canvas fades in over it.
export async function createInkHero(c: Cond) {
  const canvas = $<HTMLCanvasElement>('.hz-canvas');
  if (!('gpu' in navigator)) return;
  const root = document.documentElement;
  const { init, clock, effect, frame, surface, texture, sampler } = await afterLoad(() => import('vgpu'));
  const { default: shader } = await import('./ink.wgsl');
  let gpu: Awaited<ReturnType<typeof init>>;
  try { gpu = await init(); } catch { root.classList.remove('gpu'); return; }

  const view = surface(gpu, canvas, { dpr: [1, innerWidth < 820 ? 1 : 1.5] });
  const usage: ('texture_binding' | 'copy_dst' | 'render_attachment')[] = ['texture_binding', 'copy_dst', 'render_attachment'];
  const blank = () => texture(gpu, { kind: '2d', size: [1, 1], format: 'rgba8unorm', usage });
  const maps = await Promise.all(LAYERS.map(async (l) => {
    try {
      const bmp = await createImageBitmap(await (await fetch(l.src)).blob());
      const tex = texture(gpu, { kind: '2d', size: [bmp.width, bmp.height], format: 'rgba8unorm', usage });
      gpu.gpu.queue.copyExternalImageToTexture({ source: bmp }, { texture: tex.gpu }, [bmp.width, bmp.height]);
      return { tex, aspect: bmp.width / bmp.height };
    } catch { return { tex: blank(), aspect: 1 }; }
  }));
  const slot = (i: number) => maps[i]?.tex ?? blank();

  const hero = $('.hz');
  const places = (shift: Pt, s: number) => {
    const va = canvas.clientWidth / Math.max(1, canvas.clientHeight), W = Math.max(1, canvas.clientWidth), H = Math.max(1, canvas.clientHeight);
    return [0, 1, 2, 3].map((i) => {
      const l = LAYERS[i], m = maps[i];
      if (!l) return [0, 0, 0, 0];
      const o = layerOffset(shift, l.depth, AMP), k = 1 + s * l.zoom;
      let cx = .5, cy = .5, hw: number, hh: number;
      if (l.place.mode === 'cover') { const { sx, sy } = coverScale(va, m.aspect); hw = .5 / sx; hh = .5 / sy; }
      else { cx = l.place.cx; cy = l.place.cy; hw = l.place.h * m.aspect / va / 2; hh = l.place.h / 2; }
      return [.5 + (cx - .5) * k + o.x / W, .5 + (cy - .5) * k + o.y / H - s * l.depth * DRIFT, hw * k, hh * k];
    });
  };
  const tints = () => [0, 1, 2, 3].map((i) => (LAYERS[i] ? rgb(token(`--a6n-${LAYERS[i].tint}`), WASH_BASE) : [0, 0, 0, 0]));
  const kind = [0, 1, 2, 3].map((i) => LAYERS[i]?.kind ?? 0) as [number, number, number, number];

  const samples: { x: number; y: number; t: number }[] = [];   // newest first
  // the mouse trail: the last few pointer positions, each fading with age; the shader draws a streak through them
  const push = (p: Pt) => {
    const last = samples[0];
    if (last && Math.hypot((p.x - last.x) * 1.78, p.y - last.y) < .012) { last.x = p.x; last.y = p.y; last.t = performance.now(); return; }
    samples.unshift({ x: p.x, y: p.y, t: performance.now() });
    samples.length = Math.min(samples.length, TRAIL);
  };
  const trailUniform = (strength: number) => {
    const t = performance.now();
    return Array.from({ length: TRAIL }, (_, i) => {
      const s = samples[i] ?? samples[samples.length - 1] ?? { x: .5, y: .5, t: 0 };
      return [s.x, s.y, samples[i] ? Math.max(0, 1 - (t - s.t) / TRAIL_LIFE) * strength : 0, 0];
    });
  };
  // the mouse's drawing: a small 2D canvas the pointer paints on (white on black); it fades slowly and is copied to a texture each frame it changes
  const MW = 384, MH = 216, BRUSH = 64, MASK_LIFE = 14000;
  const maskCanvas = Object.assign(document.createElement('canvas'), { width: MW, height: MH });
  const mctx = maskCanvas.getContext('2d')!;
  mctx.fillStyle = '#000'; mctx.fillRect(0, 0, MW, MH);
  const maskTex = texture(gpu, { kind: '2d', size: [MW, MH], format: 'rgba8unorm', usage });
  const uploadMask = () => gpu.gpu.queue.copyExternalImageToTexture({ source: maskCanvas }, { texture: maskTex.gpu }, [MW, MH]);
  uploadMask();
  let lastPaint = -1e9, brushAt: Pt | null = null;
  const paintMask = (p: Pt) => {
    const W = Math.max(1, canvas.clientWidth), H = Math.max(1, canvas.clientHeight), from = brushAt ?? p;
    mctx.save(); mctx.scale(MW / W, MH / H);
    mctx.strokeStyle = '#fff'; mctx.shadowColor = '#fff'; mctx.shadowBlur = 6; mctx.lineCap = 'round'; mctx.lineWidth = BRUSH;
    mctx.beginPath(); mctx.moveTo(from.x * W, from.y * H); mctx.lineTo(p.x * W, p.y * H); mctx.stroke(); mctx.restore();
    brushAt = { x: p.x, y: p.y }; lastPaint = performance.now();
  };
  const art = effect(gpu, shader, { set: { params: { time: 0, hover: 0, texel: view.texelSize, ...palette(), reveal: 0, calm: 0, ghost: c.still ? 1 : GHOST, trail: trailUniform(0), place: places({ x: .5, y: .5 }, 0), tint: tints(), kind }, smp: sampler(gpu), ink0: slot(0), ink1: slot(1), ink2: slot(2), ink3: slot(3), mask: maskTex } });
  view.onResize(() => art.set({ params: { texel: view.texelSize } }));
  const time = clock(gpu);
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const aim: Pt = { x: .5, y: .5 }, now: Pt = { x: .5, y: .5 };
  let inside = false, hover = 0;
  const intro = { v: c.still ? 1 : 0 }, chapter = { goal: 0, now: 0 };
  const draw = (ms: number) => {
    const dt = ms / 1000;
    time.advance(c.still ? 0 : dt);
    now.x = ease(now.x, aim.x, 5, dt); now.y = ease(now.y, aim.y, 5, dt);
    hover = ease(hover, hoverGoal({ inside, fine, still: c.still }), 4, dt);
    chapter.now = ease(chapter.now, chapter.goal, 8, dt);
    if (performance.now() - lastPaint < MASK_LIFE) { mctx.fillStyle = 'rgba(0,0,0,.018)'; mctx.fillRect(0, 0, MW, MH); uploadMask(); }
    art.set({ params: { time: time.time, hover, reveal: intro.v, calm: Math.min(1, Math.max(0, (chapter.now - .15) / .15)), trail: trailUniform(hover), place: places(now, chapter.now) } });
    frame(gpu, (f) => f.pass(view, art));
  };

  const show = () => { canvas.dataset.on = 'true'; };
  draw(0); show();
  if (c.still) { draw(0); return; }
  const splash = gsap.to(intro, { v: 1, duration: 2.8, ease: 'power2.inOut', delay: .2 });
  const onMove = (e: PointerEvent) => { const p = pointerUV(e.clientX, e.clientY, hero.getBoundingClientRect()); aim.x = p.x; aim.y = p.y; inside = true; push(p); paintMask(p); };
  const onLeave = () => { inside = false; brushAt = null; };
  hero.addEventListener('pointermove', onMove);
  hero.addEventListener('pointerleave', onLeave);
  let live = true;
  const st = ScrollTrigger.create({ trigger: '.chapter', start: 'top bottom', end: 'bottom top', onToggle: (s) => { live = s.isActive; } });
  const sc = ScrollTrigger.create({ trigger: '.chapter', start: 'top top', end: 'bottom bottom', onUpdate: (s) => { chapter.goal = s.progress; } });
  const tick = (_t: number, ms: number) => { if (live && !motion.paused) draw(ms); };
  gsap.ticker.add(tick);
  return () => { gsap.ticker.remove(tick); splash.kill(); sc.kill(); st.kill(); hero.removeEventListener('pointermove', onMove); hero.removeEventListener('pointerleave', onLeave); gpu.dispose(); };
}
