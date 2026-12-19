/**
 * Two-pass optical treatment, adapted for Piyush with permission from the
 * public shashankdev03.me reference. Use bottom-left, screen-height units
 * so a stationary glass layer can distort a separately scrolling field.
 */
export const vertex = `#version 300 es
void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(corner, 0., 1.);
}`;

const common = `#version 300 es
precision highp float;
out vec4 pixel;
uniform vec2 view;
uniform float seconds;
uniform float exposure;
const float margin = 0.03;
vec2 extent() { return vec2(view.x / view.y, 1.) + 2. * margin; }
float randomAt(vec2 xy) {
  return fract(43758.5453 * sin(dot(xy, vec2(127.1, 311.7))));
}
`;

// Quarter-size texture. The expensive, smoothly changing light doesn't
// need to run at the pixel frequency of the individual ridges and grain.
export const lights = common + `
uniform vec2 texSize;
uniform float scroll;

float noiseAt(vec2 uv) {
  vec2 cell = floor(uv);
  vec2 k = smoothstep(vec2(0.), vec2(1.), fract(uv));
  float south = mix(randomAt(cell), randomAt(cell + vec2(1., 0.)), k.x);
  float north = mix(randomAt(cell + vec2(0., 1.)), randomAt(cell + vec2(1.)), k.x);
  return mix(south, north, k.y);
}

float turbulence(vec2 p) {
  mat2 spin = mat2(.8, -.6, .6, .8);
  float value = 0.;
  float weight = .5;
  for (int octave = 0; octave < 5; ++octave) {
    value += weight * noiseAt(p);
    p = spin * p * 2.03;
    weight *= .5;
  }
  return value;
}

vec3 spectrum(float v) {
  const vec3 blue = vec3(.10, .16, .85);
  const vec3 purple = vec3(.47, .22, .95);
  const vec3 pink = vec3(.98, .26, .55);
  const vec3 amber = vec3(1., .58, .25);
  if (v < .33) return mix(blue, purple, v / .33);
  if (v < .66) return mix(purple, pink, (v - .33) / .33);
  return mix(pink, amber, (v - .66) / .34);
}

void main() {
  vec2 p = (gl_FragCoord.xy / texSize) * extent() - margin;
  p.y += scroll * .00022;
  float phase = .035 * seconds;
  vec2 warp = vec2(
    turbulence(p * 1.1 + vec2(0., phase)),
    turbulence(p * 1.1 + vec2(5.2, 1.3) - phase)
  );
  float density = turbulence(.9 * p + 2.6 * warp + phase * vec2(.6, -.4));
  float brightness = smoothstep(0., 1., smoothstep(.28, .78, density));
  float wave = 3.2 * density + 2.2 * warp.x + 1.1 * p.y - .35 * p.x + 1.6 * phase;
  vec3 rgb = spectrum(.5 + .5 * sin(wave)) * (.14 + 1.15 * brightness);
  pixel = vec4(exposure * rgb, 1.);
}`;

export const glass = common + `
uniform sampler2D colors;
uniform vec2 pointer;
uniform float scale;
uniform float inset;
uniform float reach;
uniform float fade;
uniform bool day;

vec3 sampleLight(vec2 pos) {
  return texture(colors, (pos + margin) / extent()).rgb / exposure;
}

void main() {
  const vec3 paper = vec3(.965, .969, .976);
  const vec3 ink = vec3(.0118);
  vec2 xy = gl_FragCoord.xy;
  float edge = abs(xy.x - view.x * .5) / scale;
  float blend = smoothstep(inset - 8., inset + 160., edge);
  vec3 ground = day ? paper : ink;
  if (blend == 0. || xy.y < (1. - reach) * view.y - 2.) {
    pixel = vec4(ground, 1.);
    return;
  }

  float period = 12. * scale;
  float x = fract(xy.x / period) - .5;
  float curve = x * (1. - 2.2 * x * x);
  float ray = (floor(xy.x / period) + .5) * period - curve * period * 1.9;
  vec2 center = vec2(ray, xy.y) / view.y;
  vec2 dispersion = vec2(.006 * x, 0.);
  vec3 light = vec3(sampleLight(center + dispersion).r,
                    sampleLight(center).g, sampleLight(center - dispersion).b);
  float ridge = pow(1. - 2. * abs(x), 10.);
  float groove = smoothstep(.35, .5, abs(x));
  light *= .82 + .3 * ridge - .35 * groove;
  light += .035 * ridge * (.6 + light);
  vec2 delta = (xy - pointer) / view.y;
  light += vec3(1., .92, .85) * .07 * exp(-9. * dot(delta, delta)) * (.5 + 2. * light);
  light += .018 * (randomAt(xy + fract(seconds) * 91.) - .5);
  light *= fade * (.65 + .35 * smoothstep(0., .35, xy.y / view.y));

  vec3 result = ink + light;
  if (day) {
    float peak = max(max(light.r, light.g), light.b);
    float value = clamp(peak, 0., 1.2);
    vec3 hue = light / (peak + .0001);
    vec3 ice = mix(vec3(.8, .86, .95), .6 + hue * .4, .22);
    result = paper * mix(vec3(1.), ice, min(.4, value * .55));
    result += (.035 * ridge - .025 * groove) * min(1., value * 1.5);
  }
  pixel = vec4(mix(ground, result, blend), 1.);
}`;
