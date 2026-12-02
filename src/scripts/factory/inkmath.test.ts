import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layerOffset, ease, pointerUV, hoverGoal, coverScale } from './inkmath.ts';

test('layerOffset: centre is still, far layers are still, nearer layers move more, opposite the pointer', () => {
  assert.deepEqual(layerOffset({ x: .5, y: .5 }, 1, 20), { x: 0, y: 0 });
  assert.equal(layerOffset({ x: 1, y: .5 }, 1, 20).x, -20);
  assert.deepEqual(layerOffset({ x: 1, y: 1 }, 0, 20), { x: 0, y: 0 });
  assert.equal(layerOffset({ x: 1, y: .5 }, .5, 20).x, -10);
});

test('ease: no time no move, long time arrives, splitting time changes nothing', () => {
  assert.equal(ease(0, 1, 6, 0), 0);
  assert.ok(Math.abs(ease(0, 1, 6, 10) - 1) < .001);
  const half = ease(ease(0, 1, 6, .05), 1, 6, .05);
  assert.ok(Math.abs(half - ease(0, 1, 6, .1)) < 1e-9);
});

test('pointerUV clamps to the hero and keeps y down', () => {
  const r = { left: 0, top: 0, width: 1000, height: 500 };
  assert.deepEqual(pointerUV(-50, 900, r), { x: 0, y: 1 });
  assert.deepEqual(pointerUV(500, 250, r), { x: .5, y: .5 });
});

test('hoverGoal is 0 unless the pointer is inside, fine, and motion is allowed', () => {
  assert.equal(hoverGoal({ inside: true, fine: true, still: true }), 0);
  assert.equal(hoverGoal({ inside: true, fine: false, still: false }), 0);
  assert.equal(hoverGoal({ inside: false, fine: true, still: false }), 0);
  assert.equal(hoverGoal({ inside: true, fine: true, still: false }), 1);
});

test('coverScale crops the long side so the image covers the view', () => {
  assert.deepEqual(coverScale(2, 1), { sx: 1, sy: .5 });
  assert.deepEqual(coverScale(.5, 1), { sx: .5, sy: 1 });
  assert.deepEqual(coverScale(1, 1), { sx: 1, sy: 1 });
});
