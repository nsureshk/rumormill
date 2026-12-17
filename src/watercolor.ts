import * as THREE from 'three';
import type { Cutout } from './art';

const vertexShader = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const noise = /* glsl */ `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }`;

// Turns flat shapes into watercolor, once, on the GPU: hand-wobbled edges, pigment that pools at the rim of
// each wash, backruns where water crept back, and grain where it settled into the paper.
// Everything works in sRGB, like paint on a palette, and is converted on the last line.
const fragmentShader = /* glsl */ `
  uniform sampler2D flat_;
  uniform vec4 rect;
  uniform float detail, bleed, halo, pixels;
  varying vec2 vUv;
  const vec3 PAPER = vec3(0.995, 0.98, 0.945);

  ${noise}
  float fbm(vec2 p) {
    float sum = 0.0, size = 0.5;
    for (int i = 0; i < 4; i++) { sum += size * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; size *= 0.5; }
    return sum / 0.9375;
  }
  vec4 dab(vec2 p, float lod) { return textureLod(flat_, (p - rect.xy) / (rect.zw - rect.xy), lod); }
  vec4 ring(vec2 p, float radius) {
    vec4 sum = vec4(0);
    float lod = max(log2(radius * pixels * 0.5), 0.0);
    for (int i = 0; i < 10; i++) {
      float a = float(i) * 2.399;
      sum += dab(p + vec2(cos(a), sin(a)) * radius * sqrt((float(i) + 0.5) / 10.0), lod);
    }
    return sum / 10.0;
  }
  vec3 color(vec4 c) { return c.a > 0.004 ? c.rgb / c.a : PAPER; }
  float light(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }

  void main() {
    vec2 p = mix(rect.xy, rect.zw, vUv);
    vec2 s = p / detail + 300.0;
    vec2 hand = (vec2(fbm(s * 0.4), fbm(s * 0.4 + 41.0)) - 0.5) * 1.1 + (vec2(fbm(s * 2.1 + 9.0), fbm(s * 2.1 + 70.0)) - 0.5) * 0.45;
    p += hand * detail;

    vec4 crisp = dab(p, 0.0);
    vec4 near = ring(p, 0.42 * detail);
    vec4 wet = ring(p + hand * detail * 1.5, 1.7 * detail);
    float damp = bleed * smoothstep(0.42, 0.68, fbm(s * 0.23 + 120.0));
    vec3 wash = mix(color(crisp), color(wet), damp * step(0.004, wet.a));

    // Pigment is pushed outward as a wash dries, so the darker side of every edge gets a rim.
    float rim = clamp((light(color(near)) - light(color(crisp))) * 3.2, 0.0, 0.8) + clamp(crisp.a - near.a, 0.0, 0.5) * 1.1;
    float broad = fbm(s * 0.16 + 17.0);
    float run = fbm(s * 0.3 + 200.0) * 6.0;
    float backrun = exp(-fract(run) * 7.0) * smoothstep(0.0, 0.04, fract(run)) * smoothstep(0.45, 0.7, fbm(s * 0.21 + 60.0));
    vec2 fiber = mat2(0.8, 0.6, -0.6, 0.8) * p * pixels; // turned, so the grain never lines up with the pixels
    float tooth = noise(fiber * 0.46) * 0.6 + noise(fiber.yx * 0.21 + 50.0) * 0.4;

    float load = 0.4 + 0.8 * broad + 0.3 * (fbm(s * 0.9) - 0.5);
    load += rim * (1.0 - damp) + backrun * 0.28 + (tooth - 0.5) * 0.38;
    vec3 pigment = -log(clamp(wash / PAPER, 0.02, 1.0));
    pigment *= 1.0 + (vec3(fbm(s * 0.27 + 5.0), fbm(s * 0.27 + 95.0), fbm(s * 0.27 + 155.0)) - 0.5) * 0.7; // colors never mix evenly
    vec3 paint = PAPER * exp(-pigment * max(load, 0.12));

    float edge = clamp(crisp.a + (tooth - 0.5) * crisp.a * (1.0 - crisp.a) * 2.4, 0.0, 1.0);
    float bare = halo * smoothstep(0.02, 0.3, near.a); // unpainted paper left around a figure
    float a = max(edge, bare);
    paint = mix(PAPER, paint, a > 0.0 ? edge / a : 0.0);
    gl_FragColor = vec4(mix(paint / 12.92, pow((paint + 0.055) / 1.055, vec3(2.4)), step(0.04045, paint)), a);
  }`;

export function createPainter(renderer: THREE.WebGLRenderer) {
  const material = new THREE.ShaderMaterial({
    uniforms: { flat_: { value: null }, rect: { value: new THREE.Vector4() }, detail: { value: 1 }, bleed: { value: 0 }, halo: { value: 0 }, pixels: { value: 1 } },
    vertexShader,
    fragmentShader,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const camera = new THREE.Camera();
  const finished: { cut: Cutout; target: THREE.WebGLRenderTarget }[] = [];

  function wash({ cut, target }: (typeof finished)[number]) {
    const flat = new THREE.CanvasTexture(cut.canvas);
    flat.premultiplyAlpha = true; // so clear pixels don't tint the edges
    const { uniforms } = material;
    uniforms.flat_.value = flat;
    uniforms.rect.value.set(cut.x0, cut.y0, cut.x1, cut.y1);
    uniforms.pixels.value = cut.canvas.width / (cut.x1 - cut.x0);
    uniforms.detail.value = cut.detail;
    uniforms.bleed.value = cut.bleed;
    uniforms.halo.value = cut.halo;
    renderer.setRenderTarget(target);
    renderer.render(quad, camera);
    renderer.setRenderTarget(null);
    flat.dispose();
  }

  // Phones drop the graphics context in the background, and finished washes only live there.
  renderer.domElement.addEventListener('webglcontextrestored', () => finished.forEach(wash));

  return (cut: Cutout) => {
    const target = new THREE.WebGLRenderTarget(cut.canvas.width, cut.canvas.height, {
      colorSpace: THREE.SRGBColorSpace,
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      anisotropy: 4,
    });
    const entry = { cut, target };
    finished.push(entry);
    wash(entry);
    return target.texture;
  };
}

/** The painting stops short of the sheet, with a loose brushed edge and paper tooth over everything. */
export function createEdges() {
  const edges = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { size: { value: new THREE.Vector2() } },
    vertexShader,
    fragmentShader: /* glsl */ `
      uniform vec2 size;
      varying vec2 vUv;
      ${noise}
      void main() {
        vec2 p = vUv * size;
        vec2 gap = min(p, size - p);
        float ragged = 4.0 + 7.0 * noise(p * 0.035) + 5.0 * noise(p * 0.13 + 9.0) + 3.0 * noise(p * 0.5);
        float inside = min(gap.x, gap.y) - ragged;
        float painted = smoothstep(0.0, 2.5, inside);
        float pooled = 1.0 - 0.16 * smoothstep(7.0, 0.0, inside);
        vec2 fiber = mat2(0.8, 0.6, -0.6, 0.8) * p;
        float tooth = 0.6 * noise(fiber * 0.83) + 0.4 * noise(fiber.yx * 0.39);
        gl_FragColor = vec4(painted * pooled * (1.0 - tooth * vec3(0.05, 0.065, 0.1)), painted);
      }`,
    blending: THREE.CustomBlending, // scales what is already on the canvas
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcColorFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.SrcAlphaFactor,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  }));
  edges.frustumCulled = false;
  edges.renderOrder = 100;
  return edges;
}
