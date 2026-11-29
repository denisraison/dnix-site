// The idea, live: a stream of loose particles (output) is pulled through one point,
// the yellow diamond, and leaves as evenly spaced rows (outcome). Move the pointer
// over it and the diamond follows.
// Decoration: the still picture under the canvas says the same thing, and is what shows
// with JavaScript off, without WebGL, and under prefers-reduced-motion.
// Every particle's position is worked out in the vertex shader from four fixed random
// numbers and the clock, so a frame is one draw call and nothing is simulated on the CPU.
import { program, token, fit, animate } from './gl.js';

const LANES = 9;
const HALF = (LANES - 1) / 2;

const VERT = `attribute vec4 aSeed;
uniform vec2 uGate; uniform float uTime, uPx, uAspect, uSpread;
varying float vA;
void main() {
  float A = uAspect + 0.15, speed = 0.045, steps = 26.0;
  // Loose phase on the way in, snapped to even steps on the way out.
  float loose = fract(aSeed.x + uTime * speed);
  float even = fract((floor(aSeed.x * steps) + 0.5) / steps + uTime * speed);
  float xl = mix(-A, A, loose), xe = mix(-A, A, even);
  float x = mix(xl, xe, smoothstep(0.0, 0.42 * (A - uGate.x), xl - uGate.x));
  float lane = floor(aSeed.z * ${LANES}.0) - ${HALF}.0;
  float y, size;
  if (x < uGate.x) {
    float k = (uGate.x - x) / (uGate.x + A);
    float far = (aSeed.z * 2.0 - 1.0) * 1.05 + 0.22 * sin(uTime * 0.4 + aSeed.w * 30.0);
    y = mix(uGate.y, far, pow(k, 0.75));
    y += k * 0.16 * sin(x * 5.0 + aSeed.w * 50.0 + uTime * (0.6 + aSeed.y));
    x += k * 0.05 * cos(uTime * 0.7 + aSeed.y * 40.0);
    size = 0.008 + 0.024 * aSeed.y * aSeed.y;
    vA = (0.12 + 0.4 * aSeed.w) * smoothstep(0.0, 0.06, k);
  } else {
    float k = (x - uGate.x) / (A - uGate.x);
    float fan = smoothstep(0.0, 0.42, k);
    y = uGate.y + (lane * uSpread / ${HALF}.0 - uGate.y * 0.6) * fan;
    size = (0.048 - abs(lane) * 0.006) * (1.0 - 0.45 * k) * mix(0.25, 1.0, fan);
    vA = 0.92 * smoothstep(0.03, 0.2, k);
  }
  gl_Position = vec4(x / uAspect, y, 0.0, 1.0);
  gl_PointSize = max(1.5, size * uPx);
}`;
const FRAG = `precision mediump float;
uniform vec3 uGlow; varying float vA;
void main() { gl_FragColor = vec4(uGlow, smoothstep(0.5, 0.38, length(gl_PointCoord - 0.5)) * vA); }`;

/**
 * @param {HTMLElement} stage
 * @param {HTMLCanvasElement} canvas
 * @param {HTMLElement} gem the yellow diamond, an HTML element moved over the canvas
 * @param {WebGLRenderingContext} gl
 * @param {WebGLProgram} prog
 */
function effect(stage, canvas, gem, gl, prog) {
  const count = innerWidth <= 700 ? 7000 : 16000;
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i++) { seeds[i] = Math.random(); }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, 'aSeed');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(...token(stage, '--color-page'), 1);
  /** @param {string} name */
  const loc = (name) => gl.getUniformLocation(prog, name);
  gl.uniform3fv(loc('uGlow'), token(stage, '--color-text'));
  const uGate = loc('uGate'), uTime = loc('uTime'), uPx = loc('uPx'), uAspect = loc('uAspect'), uSpread = loc('uSpread');

  // Scene units: y runs -1..1 over the stage's height, x runs -aspect..aspect.
  let aspect = 1, gx = 0, gy = 0, px = 0, py = 0, touched = -1e9, now = 0;
  stage.addEventListener('pointermove', (e) => {
    const box = canvas.getBoundingClientRect();
    px = ((e.clientX - box.left) / box.width * 2 - 1) * aspect;
    py = -((e.clientY - box.top) / box.height * 2 - 1);
    touched = now;
  });

  animate(canvas, {
    resize() {
      const { w, h } = fit(canvas);
      aspect = w / h;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(uPx, canvas.height / 2);
      gl.uniform1f(uAspect, aspect);
      gl.uniform1f(uSpread, 0.62);
    },
    frame(time) {
      now = time;
      // Left alone for a few seconds, the diamond drifts back to the middle.
      const idle = time - touched > 4;
      const tx = idle ? 0 : Math.max(-aspect * 0.5, Math.min(aspect * 0.5, px));
      const ty = idle ? Math.sin(time * 0.5) * 0.12 : Math.max(-0.6, Math.min(0.6, py));
      gx += (tx - gx) * 0.08;
      gy += (ty - gy) * 0.08;
      gl.uniform2f(uGate, gx, gy);
      gl.uniform1f(uTime, time);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, count);
      gem.style.left = `${(gx / aspect + 1) * 50}%`;
      gem.style.top = `${(1 - gy) * 50}%`;
    },
    // No motion wanted: leave the still picture showing.
    still() {},
  });
}

const stage = document.getElementById('flow');
const canvas = stage?.querySelector('canvas');
const gem = stage?.querySelector('i');
const gl = canvas?.getContext('webgl', { antialias: false, alpha: false });
const prog = gl ? program(gl, VERT, FRAG) : null;
if (stage && canvas && gem instanceof HTMLElement && gl && prog) { effect(stage, canvas, gem, gl, prog); }
