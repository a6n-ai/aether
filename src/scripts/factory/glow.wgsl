// Hero colour field: five slow pools of brand colour drift on the page paper, the pointer drags a sixth,
// and picking a need pours that need's colour in. Soft on purpose, so the dot headline stays readable.
struct Params {
  time: f32,
  tint: f32,
  texel: vec2f,
  pointer: vec2f,
  bg: vec4f,
  c0: vec4f,
  c1: vec4f,
  c2: vec4f,
  c3: vec4f,
  c4: vec4f,
  pick: vec4f,
}
@group(0) @binding(0) var<uniform> params: Params;

fn hash(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}

fn vnoise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2f(1.0, 0.0)), u.x), mix(hash(i + vec2f(0.0, 1.0)), hash(i + vec2f(1.0, 1.0)), u.x), u.y);
}

fn pool(p: vec2f, centre: vec2f, radius: f32) -> f32 {
  let d = length(p - centre) / radius;
  return exp(-d * d * 2.2);
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let aspect = params.texel.y / params.texel.x;
  let t = params.time * 0.12;
  var p = vec2f(uv.x * aspect, uv.y);
  // warp the space with slow noise so the pools stretch like paint, not circles
  p = p + (vec2f(vnoise(p * 1.7 + t), vnoise(p * 1.7 - t + 7.0)) - 0.5) * 0.35;

  var col = params.bg.rgb;
  col = mix(col, params.c0.rgb, pool(p, vec2f(aspect * (0.18 + 0.10 * sin(t * 1.3)), 0.30 + 0.12 * cos(t * 1.1)), 0.42) * 0.55);
  col = mix(col, params.c1.rgb, pool(p, vec2f(aspect * (0.78 + 0.08 * cos(t * 1.7)), 0.25 + 0.10 * sin(t * 0.9)), 0.38) * 0.50);
  col = mix(col, params.c2.rgb, pool(p, vec2f(aspect * (0.50 + 0.14 * sin(t * 0.8)), 0.78 + 0.08 * cos(t * 1.4)), 0.46) * 0.45);
  col = mix(col, params.c3.rgb, pool(p, vec2f(aspect * (0.90 + 0.05 * sin(t * 1.9)), 0.80 + 0.10 * sin(t * 1.2)), 0.36) * 0.50);
  col = mix(col, params.c4.rgb, pool(p, vec2f(aspect * (0.08 + 0.06 * cos(t * 1.5)), 0.85 + 0.08 * sin(t)), 0.34) * 0.45);

  // the pointer drags a pool of the picked colour (or cobalt before a pick)
  let at = vec2f(params.pointer.x * aspect, params.pointer.y);
  col = mix(col, params.pick.rgb, pool(p, at, 0.30 + 0.35 * params.tint) * (0.30 + 0.55 * params.tint));

  // a little paper grain, so flat colour never bands
  col = col + (hash(uv / params.texel) - 0.5) * 0.018;
  return vec4f(col, 1.0);
}
