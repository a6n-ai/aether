export type Pt = { x: number; y: number };

// Parallax: layers drift opposite the pointer; depth 0 (far) is still, 1 (near) moves the full amp (px). "+ 0" turns -0 into 0.
export const layerOffset = (p: Pt, depth: number, amp: number): Pt => ({ x: -(p.x - .5) * 2 * depth * amp + 0, y: -(p.y - .5) * 2 * depth * amp + 0 });

// Frame-rate independent smoothing toward a goal (dt in seconds).
export const ease = (cur: number, goal: number, rate: number, dt: number) => cur + (goal - cur) * (1 - Math.exp(-rate * dt));

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const pointerUV = (cx: number, cy: number, r: { left: number; top: number; width: number; height: number }): Pt => ({ x: clamp01((cx - r.left) / r.width), y: clamp01((cy - r.top) / r.height) });

export const hoverGoal = (o: { inside: boolean; fine: boolean; still: boolean }): 0 | 1 => (o.inside && o.fine && !o.still ? 1 : 0);

// uv scale that crops the long side, like object-fit: cover.
export const coverScale = (viewAspect: number, imgAspect: number) => (viewAspect > imgAspect ? { sx: 1, sy: imgAspect / viewAspect } : { sx: viewAspect / imgAspect, sy: 1 });
