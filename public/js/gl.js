// What the two effects share: compiling a shader pair, reading a colour token,
// and a frame loop that stops when nobody can see it.

/**
 * @param {WebGLRenderingContext} gl
 * @param {string} vert
 * @param {string} frag
 * @returns {WebGLProgram | null}
 */
export function program(gl, vert, frag) {
  const prog = gl.createProgram();
  for (const [type, source] of /** @type {[number, string][]} */ ([[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]])) {
    const shader = gl.createShader(type);
    if (!shader) { return null; }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(prog, shader);
  }
  gl.linkProgram(prog);
  return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
}

/**
 * Reads a colour token (#rrggbb) from an element as three 0..1 numbers.
 * @param {Element} el
 * @param {string} name
 * @returns {[number, number, number]}
 */
export function token(el, name) {
  const n = parseInt(getComputedStyle(el).getPropertyValue(name).trim().replace('#', ''), 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}

/**
 * Sizes the canvas to its box, capped at two device pixels per CSS pixel.
 * @param {HTMLCanvasElement} canvas
 * @returns {{ w: number, h: number }} the box in CSS pixels
 */
export function fit(canvas) {
  const scale = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  return { w, h };
}

/**
 * Runs frame(seconds) while the canvas is on screen and the tab is visible.
 * Under prefers-reduced-motion it never animates: it calls still() once, and again after a resize.
 * The state is written to canvas.dataset.state: running, paused or still.
 * @param {HTMLCanvasElement} canvas
 * @param {{ frame: (time: number) => void, still: () => void, resize: () => void }} on
 */
export function animate(canvas, on) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let time = 0, last = 0, raf = 0, seen = false;
  /** @param {number} ms */
  function tick(ms) {
    time += Math.min(0.05, Math.max(0, (ms - last) / 1000));
    last = ms;
    on.frame(time);
    raf = requestAnimationFrame(tick);
  }
  function run() {
    cancelAnimationFrame(raf);
    if (calm.matches) { canvas.dataset.state = 'still'; on.still(); return; }
    if (document.hidden || !seen) { canvas.dataset.state = 'paused'; return; }
    canvas.dataset.state = 'running';
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
  new ResizeObserver(() => { on.resize(); if (calm.matches) { on.still(); } }).observe(canvas);
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; run(); }).observe(canvas);
  document.addEventListener('visibilitychange', run);
  calm.addEventListener('change', run);
  on.resize();
  run();
}
