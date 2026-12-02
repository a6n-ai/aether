// Home hero drawing: up to four ink maps (white lines on black, from real drawings) stacked on a toned ground.
// Each layer is tinted with a pigment, drifts by its own depth, and along the mouse trail the pigment washes in,
// the lines dissolve into fine dust, and a streak of ordered-dither dots glows. Soft on purpose: the headline
// sits on a calmer clearing. Every colour comes in as a uniform, so one shader serves every palette.
struct Params {
  time: f32,
  hover: f32,
  texel: vec2f,
  reveal: f32,              // 0 to 1: the drawing draws itself in from the middle on load
  calm: f32,                // 0 to 1: the lines dim while the statement is read
  ghost: f32,               // how much of the drawing shows where the mouse has not drawn yet (1 = all of it)
  paper: vec4f,             // the ground
  ink: vec4f,               // line colour
  c1: vec4f,                // wash overhead, and the light of the trail
  c2: vec4f,                // wash through the middle
  c3: vec4f,                // wash low, the glow on the drawing's leading edge, and under the cursor
  ai: vec4f,                // the AI hand
  place: array<vec4f, 4>,   // centre xy and half-size zw of each layer, in hero uv
  tint: array<vec4f, 4>,    // pigment rgb, base wash level in w
  kind: vec4f,              // 0 plain, 1 dissolves along the trail, 2 right half is the AI hand (dots)
  trail: array<vec4f, 12>,  // newest first: pointer xy in hero uv, strength in z
}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var smp: sampler;
@group(0) @binding(2) var ink0: texture_2d<f32>;
@group(0) @binding(3) var ink1: texture_2d<f32>;
@group(0) @binding(4) var ink2: texture_2d<f32>;
@group(0) @binding(5) var ink3: texture_2d<f32>;
@group(0) @binding(6) var mask: texture_2d<f32>;   // where the mouse has drawn, white on black, fading

fn hash21(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453); }

fn bayer4(c: vec2f) -> f32 {
  var m = array<f32, 16>(0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  let x = u32(c.x) % 4u;
  let y = u32(c.y) % 4u;
  return (m[y * 4u + x] + 0.5) / 16.0;
}

fn tap(i: i32, lp: vec2f) -> f32 {
  let c = clamp(lp, vec2f(0.0), vec2f(1.0));
  var s = 0.0;
  switch i {
    case 0: { s = textureSampleLevel(ink0, smp, c, 0.0).r; }
    case 1: { s = textureSampleLevel(ink1, smp, c, 0.0).r; }
    case 2: { s = textureSampleLevel(ink2, smp, c, 0.0).r; }
    default: { s = textureSampleLevel(ink3, smp, c, 0.0).r; }
  }
  return s * step(0.0, lp.x) * step(lp.x, 1.0) * step(0.0, lp.y) * step(lp.y, 1.0);
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let aspect = params.texel.y / params.texel.x;
  let t = params.time;
  let pp = uv * vec2f(aspect, 1.0);

  // the mouse trail: a tapering streak along the last few pointer positions, fading with age
  var streak = 0.0;
  for (var j = 0; j < 11; j = j + 1) {
    let a = params.trail[j];
    let b = params.trail[j + 1];
    let pa = a.xy * vec2f(aspect, 1.0);
    let ab = b.xy * vec2f(aspect, 1.0) - pa;
    let h = clamp(dot(pp - pa, ab) / max(dot(ab, ab), 0.000001), 0.0, 1.0);
    let d = length(pp - (pa + ab * h));
    let w = mix(a.z, b.z, h);
    streak = max(streak, w * (1.0 - smoothstep(0.0, 0.012 + 0.05 * w, d)));
  }
  let reveal = streak;
  let paint = smoothstep(0.12, 0.6, textureSampleLevel(mask, smp, uv, 0.0).r);   // the mouse's own strokes
  let wake = mix(params.ghost, 1.0, paint);   // the drawing wakes up where you have been

  let clearing0 = mix(0.2, 1.0, smoothstep(0.55, 1.0, length((uv - vec2f(0.5, 0.46)) / vec2f(0.34, 0.28)))) * mix(0.08, 1.0, smoothstep(0.07, 0.22, uv.y));   // calm behind the copy, the proof row and the nav
  let band = smoothstep(0.8, 0.88, uv.y);   // the proof row lives here: layers fade, the hands stay visible
  let textBand = 1.0 - smoothstep(0.5, 1.0, length((uv - vec2f(0.5, 0.52)) / vec2f(0.54, 0.31)));   // where the statement sits
  let rr = length((uv - vec2f(0.5, 0.45)) * vec2f(aspect, 1.0));
  let wave = params.reveal * 2.4 - rr * 1.5 + (hash21(floor(uv * 90.0)) - 0.5) * 0.25;   // ink arrives from the middle outward, ragged at the edge
  let drawn = smoothstep(0.0, 0.22, wave);
  let flare = (1.0 - smoothstep(0.22, 0.5, wave)) * smoothstep(0.0, 0.05, wave);   // the leading edge glows
  var col = params.paper.rgb * mix(1.12, 0.86, uv.y);
  for (var i = 0; i < 4; i = i + 1) {
    let pl = params.place[i];
    let k = params.kind[i];
    let clearing = clearing0 * mix(1.0, select(0.2, 0.62, k > 1.5), band);
    var lp = (uv - pl.xy) / (2.0 * pl.zw) + 0.5;
    if (k > 0.5 && k < 1.5) {
      lp = lp + vec2f(sin(lp.y * 7.0 + t * 0.18), cos(lp.x * 7.0 - t * 0.14)) * (0.004 + 0.012 * reveal);   // slow flow, stirred by the mouse
    }
    let a0 = tap(i, lp);
    let o = 0.006;
    let soft = (a0 + tap(i, lp + vec2f(o, 0.0)) + tap(i, lp - vec2f(o, 0.0)) + tap(i, lp + vec2f(0.0, o)) + tap(i, lp - vec2f(0.0, o))) / 5.0;
    let isAi = k > 1.5 && lp.x > 0.47;   // the AI hand starts at the fingertip gap, just right of the middle of the crop
    let o2 = 0.0016;
    let near = (tap(i, lp + vec2f(o2, 0.0)) + tap(i, lp - vec2f(o2, 0.0)) + tap(i, lp + vec2f(0.0, o2)) + tap(i, lp - vec2f(0.0, o2))) * 0.25;
    let crisp = clamp(a0 + 2.2 * (a0 - near), 0.0, 1.0);   // an unsharp mask: the scan is soft, the line should not be
    var line = smoothstep(0.1, 0.32, crisp);   // drops the scan's paper speckle, keeps the drawn line
    if (k > 0.5 && (k < 1.5 || isAi)) {
      // a fine stipple, not a grid: each tiny cell keeps one jittered dot with a chance set by the ink under it, so the line dissolves into dust
      let g = 0.0042;
      let cell = floor(pp / g);
      let q = (cell + 0.5 + (vec2f(hash21(cell + 3.1), hash21(cell + 7.7)) - 0.5) * 0.5) * g;
      let ac = tap(i, (q / vec2f(aspect, 1.0) - pl.xy) / (2.0 * pl.zw) + 0.5);
      let keep = step(hash21(cell), clamp(ac * 2.2, 0.0, 1.0));
      let dots = (1.0 - smoothstep(g * 0.26, g * 0.5, length(pp - q))) * keep;
      line = mix(line, dots, select(reveal, 1.0, isAi));
    }
    let wash = mix(params.tint[i].w, 1.0, max(reveal, paint * 0.8));
    // the storm sheet takes the sunrise: the first wash overhead, the second through the middle, the third low, and the third again under the trail
    let sunrise = mix(mix(params.tint[i].rgb, params.c2.rgb, smoothstep(0.25, 0.6, uv.y)), params.c3.rgb, smoothstep(0.62, 1.0, uv.y));
    let warm = mix(sunrise, params.c3.rgb, reveal * 0.7);
    let pigment = select(select(params.tint[i].rgb, warm, k > 0.5 && k < 1.5), params.ai.rgb, isAi);
    line = line * drawn;
    col = mix(col, pigment, clamp(soft * 1.4, 0.0, 1.0) * 0.7 * wash * clearing * drawn * wake);
    col = col + params.c3.rgb * flare * line * 0.7;
    col = mix(col, mix(params.ink.rgb, pigment, 0.75 * wash), clamp(line * clearing * select(0.62, 0.9, k > 1.5) * select(1.0, 0.5, i == 0) * (1.0 - params.calm * (0.15 + 0.8 * textBand)) * wake, 0.0, 1.0));
  }
  // a soft light behind the headline
  col = col + (vec3f(1.0) - params.paper.rgb) * 0.1 * (1.0 - smoothstep(0.0, 0.85, length((uv - vec2f(0.5, 0.32)) * vec2f(aspect, 1.0))));
  // the trail itself: a streak of fine ordered-dither dots in light, like a brush of halftone
  let dither = step(bayer4(floor(pp / 0.0052)), streak * 0.9) * smoothstep(0.02, 0.1, streak);
  col = mix(col, mix(params.c1.rgb, params.ink.rgb, 0.65), dither * 0.9);
  col = col + (hash21(uv / params.texel) - 0.5) * 0.02;
  return vec4f(col, 1.0);
}
