// The hero effect: a dot field drawn in one fragment shader. A tap sends a ring
// outward from that point; behind the ring the dots settle into Signal (bigger
// near the decision, smaller with each step out) around a yellow diamond, then fade.
// Decoration only: every word in the hero is HTML and reads without this file.
// Plain WebGL, no library. Colours come from the page's design tokens.

const MAX = 6;
const LIFE = 10; // seconds a ripple lives

const VERT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';
const FRAG = `precision highp float;
uniform vec2 uRes; uniform float uTime, uGap; uniform vec3 uRip[${MAX}];
uniform vec3 uDark, uGlow, uMark;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
  float px = 2.5 / uRes.y;
  vec2 cell = floor(p / uGap + 0.5), c = cell * uGap;
  float big = 0.0, gem = 0.0, origin = 0.0;
  vec2 push = vec2(0.0);
  for (int i = 0; i < ${MAX}; i++) {
    float age = uTime - uRip[i].z;
    if (age < 0.0 || age > ${LIFE}.0) { continue; }
    vec2 o = floor(uRip[i].xy / uGap + 0.5) * uGap, dv = c - o;
    float d = length(dv), reach = age * 0.62;
    float life = smoothstep(${LIFE}.0, 4.5, age), born = smoothstep(0.0, 0.35, age);
    float ring = exp(-pow((d - reach) / 0.085, 2.0)) * life * born;
    float steps = (max(abs(dv.x), abs(dv.y)) + (abs(dv.x) + abs(dv.y)) * 0.5) / uGap;
    float settled = clamp(1.0 - steps / 9.0, 0.0, 1.0) * smoothstep(reach, reach - 0.12, d) * life;
    big = max(big, max(settled, ring * 0.6));
    push += normalize(dv + 1e-5) * ring;
    vec2 q = abs(p - o);
    gem = max(gem, 1.0 - smoothstep(-px, px, q.x + q.y - uGap * 0.66 * life * born));
    origin = max(origin, step(d, uGap * 0.5));
  }
  float rad = uGap * (0.075 + 0.025 * sin(uTime * 0.8 + hash(cell) * 6.283) + 0.37 * big);
  float dotMask = (1.0 - smoothstep(rad - px, rad + px, length(p - c - push * uGap * 0.2))) * (1.0 - origin);
  vec3 col = mix(uDark, mix(uDark, uGlow, mix(0.3, 1.0, smoothstep(0.0, 0.45, big))), dotMask);
  gl_FragColor = vec4(mix(col, uMark, gem), 1.0);
}`;

/**
 * Reads a colour token (#rrggbb) from an element as three 0..1 numbers.
 * @param {Element} el
 * @param {string} name
 * @returns {[number, number, number]}
 */
function token(el, name) {
  const hex = getComputedStyle(el).getPropertyValue(name).trim().replace('#', '');
  const n = parseInt(hex, 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}

/**
 * @param {WebGLRenderingContext} gl
 * @returns {WebGLProgram | null}
 */
function build(gl) {
  const program = gl.createProgram();
  for (const [type, source] of /** @type {[number, string][]} */ ([[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]])) {
    const shader = gl.createShader(type);
    if (!shader) { return null; }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/**
 * @param {HTMLElement} hero
 * @param {HTMLCanvasElement} canvas
 * @param {WebGLRenderingContext} gl
 * @param {WebGLProgram} program
 */
function effect(hero, canvas, gl, program) {
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  /** @param {string} name */
  const loc = (name) => gl.getUniformLocation(program, name);
  gl.uniform3fv(loc('uDark'), token(hero, '--color-page'));
  gl.uniform3fv(loc('uGlow'), token(hero, '--color-text'));
  gl.uniform3fv(loc('uMark'), token(hero, '--color-mark'));
  const uRes = loc('uRes'), uTime = loc('uTime'), uGap = loc('uGap'), uRip = loc('uRip');

  // Each ripple is x, y (y runs -1..1 over the hero's height) and the time it started.
  const rips = new Float32Array(MAX * 3).fill(-100);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let head = 0, time = 0, last = 0, raf = 0, lastRipple = -1e9, seen = true, aspect = 1, small = false;

  /** @param {number} x @param {number} y @param {number} at */
  function ripple(x, y, at) {
    rips.set([x, y, at], head * 3);
    head = (head + 1) % MAX;
    lastRipple = time;
  }
  function fit() {
    const scale = Math.min(devicePixelRatio || 1, 2), w = hero.clientWidth, h = hero.clientHeight;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    aspect = w / h;
    small = w <= 700;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uGap, small ? 0.045 : 0.052);
  }
  function draw() {
    gl.uniform1f(uTime, time);
    gl.uniform3fv(uRip, rips);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // Where a ripple starts when nobody has touched the page: clear of the words.
  /** @returns {[number, number]} */
  const home = () => small ? [0, -0.45] : [aspect * 0.45, 0.02];

  /** @param {number} ms */
  function frame(ms) {
    time += Math.min(0.05, Math.max(0, (ms - last) / 1000));
    last = ms;
    if (time - lastRipple > 6) {
      const [x, y] = home();
      ripple(x + Math.sin(time * 1.7) * aspect * 0.22, y + Math.sin(time * 2.3) * 0.3, time);
    }
    draw();
    raf = requestAnimationFrame(frame);
  }
  function run() {
    cancelAnimationFrame(raf);
    if (still.matches) {
      // One finished frame: a settled Signal, no motion.
      rips.fill(-100);
      rips.set([...home(), time - 3.2], 0);
      canvas.dataset.state = 'still';
      draw();
      return;
    }
    if (document.hidden || !seen) { canvas.dataset.state = 'paused'; return; }
    canvas.dataset.state = 'running';
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  hero.addEventListener('pointerdown', (e) => {
    if (still.matches || (e.target instanceof Element && e.target.closest('a'))) { return; }
    const box = canvas.getBoundingClientRect();
    ripple(((e.clientX - box.left) / box.width * 2 - 1) * aspect, -((e.clientY - box.top) / box.height * 2 - 1), time);
  });
  new ResizeObserver(() => { fit(); if (still.matches) { run(); } }).observe(hero);
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; run(); }).observe(hero);
  document.addEventListener('visibilitychange', run);
  still.addEventListener('change', run);

  fit();
  const [x, y] = home();
  ripple(x, y, 0.2);
  run();
}

const hero = document.getElementById('hero');
const canvas = hero?.querySelector('canvas');
const gl = canvas?.getContext('webgl', { antialias: false, alpha: false });
const program = gl ? build(gl) : null;
// No WebGL: the hero is still the night surface with its words.
if (hero && canvas && gl && program) { effect(hero, canvas, gl, program); }
