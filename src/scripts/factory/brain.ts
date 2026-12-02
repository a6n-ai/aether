import { gsap } from 'gsap';

// The company brain: a few dozen points sampled inside a brain outline, joined to their neighbours, turning a little
// on the spot. Pulses run along the links and five labels light in turn. It draws only while its panel is on screen.
type P = { x: number; y: number; z: number; c: number; r: number };
type E = [number, number];

const inBrain = (x: number, y: number) => {
  const cerebrum = (x / .96) ** 2 + ((y + .14) / .62) ** 2 < 1 + (x < -.5 ? .05 : 0);
  const temporal = ((x + .12) / .56) ** 2 + ((y - .3) / .2) ** 2 < 1;
  const cerebellum = ((x - .52) / .34) ** 2 + ((y - .46) / .2) ** 2 < 1;
  const stem = y > .45 && y < 1 && Math.abs(x - (.16 + (y - .45) * .2)) < .085;
  return cerebrum || temporal || cerebellum || stem;
};

function build(seed: number) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const pts: P[] = [];
  // the silhouette first, so the shape reads even with few links: cerebrum, cerebellum and stem outlines
  const rim = (cx: number, cy: number, rx: number, ry: number, n: number, keep: (x: number, y: number) => boolean) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a);
      if (keep(x, y)) pts.push({ x, y, z: (rnd() - .5) * .2, c: Math.floor(rnd() * 4), r: 1.2 + rnd() * 1.2 });
    }
  };
  rim(0, -.14, .96, .62, 90, (x, y) => !(((x + .12) / .56) ** 2 + ((y - .3) / .2) ** 2 < .9));
  rim(-.12, .3, .56, .2, 36, (x, y) => !((x / .96) ** 2 + ((y + .14) / .62) ** 2 < .95));
  rim(.52, .46, .34, .2, 26, (x, y) => !((x / .96) ** 2 + ((y + .14) / .62) ** 2 < .95));
  for (let y = .5; y < 1; y += .07) pts.push({ x: .16 + (y - .45) * .2 - .085, y, z: 0, c: 0, r: 1.3 }, { x: .16 + (y - .45) * .2 + .085, y, z: 0, c: 2, r: 1.3 });
  while (pts.length < 300) {
    const x = rnd() * 2 - 1, y = rnd() * 1.8 - .8;
    if (!inBrain(x, y)) continue;
    const depth = Math.sqrt(Math.max(0, 1 - (x / .96) ** 2));
    pts.push({ x, y, z: (rnd() - .5) * 1.1 * depth, c: Math.floor(rnd() * 4), r: rnd() < .16 ? 2.6 + rnd() * 2.4 : .9 + rnd() * 1.2 });
  }
  const edges: E[] = [], seen = new Set<string>();
  pts.forEach((p, i) => {
    pts.map((q, j) => [j, (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2] as const)
      .filter(([j, d]) => j !== i && d < .055).sort((a, b) => a[1] - b[1]).slice(0, 4)
      .forEach(([j]) => { const k = i < j ? `${i}-${j}` : `${j}-${i}`; if (!seen.has(k)) { seen.add(k); edges.push([i, j]); } });
  });
  return { pts, edges };
}

export function createBrain(canvas: HTMLCanvasElement, onLabel: (i: number | null) => void, animate: boolean, labels: string[]) {
  const ctx = canvas.getContext('2d')!;
  const { pts, edges } = build(7);
  const tok = (n: string, f: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || f;
  let cols = ['#2a5bd7', '#d9701f', '#2a9d8f', '#6a4cf0'], line = '#3b4a8a';
  // label anchors: the point nearest each target spot, so the pills sit around the brain
  const spots: [number, number][] = [[-.05, -.52], [.62, -.1], [-.55, -.05], [-.28, .3], [.1, .08]];
  const anchors = spots.map(([x, y]) => { let b = 0, bd = 9; pts.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; b = i; } }); return b; });
  let W = 0, H = 0, dpr = 1, t = 0, active = -1, nextLabel = 0;
  const pulses: { e: number; t0: number; hit: number }[] = [];
  const flash = new Float32Array(pts.length);

  const size = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    
  };
  const ro = new ResizeObserver(() => { size(); draw(0); });
  ro.observe(canvas);

  const draw = (dt: number) => {
    t += dt;
    const k = Math.min(W / 2.1, H / 2.1), cx = W * .5, cy = H * .4, a = Math.sin(t * .35) * .5;
    const ca = Math.cos(a), sa = Math.sin(a);
    const pr = pts.map((p) => { const x = p.x * ca + p.z * sa, z = -p.x * sa + p.z * ca, f = 1 / (1 - z * .32); return { x: cx + x * k * f, y: cy + p.y * k * f, f }; });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = .55; ctx.strokeStyle = line; ctx.globalAlpha = .34; ctx.beginPath();
    edges.forEach(([i, j]) => { ctx.moveTo(pr[i].x, pr[i].y); ctx.lineTo(pr[j].x, pr[j].y); });
    ctx.stroke();
    if (animate) {
      if (Math.random() < dt * 5) pulses.push({ e: Math.floor(Math.random() * edges.length), t0: t, hit: Math.random() < .5 ? 0 : 1 });
      for (let n = pulses.length - 1; n >= 0; n--) {
        const p = pulses[n], u = (t - p.t0) / .9;
        if (u >= 1) { flash[edges[p.e][p.hit ? 0 : 1]] = 1; pulses.splice(n, 1); continue; }
        const [i, j] = p.hit ? [edges[p.e][1], edges[p.e][0]] : edges[p.e], x = pr[i].x + (pr[j].x - pr[i].x) * u, y = pr[i].y + (pr[j].y - pr[i].y) * u;
        ctx.globalAlpha = .9 * (1 - u * .4); ctx.fillStyle = cols[1]; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill();
      }
    }
    pts.forEach((p, i) => {
      flash[i] = Math.max(0, flash[i] - dt * 2.2);
      ctx.globalAlpha = .55 + .4 * Math.min(1, pr[i].f - .6) + flash[i] * .3; ctx.fillStyle = cols[p.c];
      ctx.beginPath(); ctx.arc(pr[i].x, pr[i].y, (p.r * pr[i].f) * (1 + flash[i] * .9), 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.setLineDash([2, 6]); ctx.strokeStyle = line; ctx.globalAlpha = .2; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(cx + k * .1, cy + k * 1.02, k * 1.18, k * .3, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    ctx.font = `500 13px ${getComputedStyle(canvas).fontFamily}`; ctx.textBaseline = 'middle';
    labels.forEach((text, n) => {
      const p = pr[anchors[n]], w = ctx.measureText(text).width + 24, h = 28, x = Math.max(4, Math.min(W - w - 4, p.x - w / 2)), y = p.y - h / 2, on = n === active;
      ctx.shadowColor = 'rgba(20,16,46,.16)'; ctx.shadowBlur = on ? 18 : 10; ctx.shadowOffsetY = 3; ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.shadowColor = 'transparent';
      if (on) { ctx.strokeStyle = cols[0]; ctx.lineWidth = 1.5; ctx.stroke(); }
      ctx.fillStyle = '#14102e'; ctx.fillText(text, x + 12, y + h / 2 + .5);
    });
  };

  let timer = 0, on = false;
  const tick = (_: number, dtms: number) => draw(Math.min(.05, dtms / 1000));
  const cycle = () => { active = nextLabel++ % labels.length; onLabel(active); timer = window.setTimeout(cycle, 1900); };
  size();
  if (!animate) { active = 0; draw(0); }
  return {
    start() { if (on || !animate) return; on = true; gsap.ticker.add(tick); cycle(); },
    stop() { if (!on) return; on = false; gsap.ticker.remove(tick); clearTimeout(timer); onLabel(null); },
    destroy() { this.stop(); ro.disconnect(); },
  };
}
