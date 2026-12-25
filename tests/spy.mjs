// The 3D cat has no nodes to look at. Record what it hands to the graphics card instead.
export const spy = `<script>{
  window.draws = 0; window.drawn = {}
  const gl = WebGL2RenderingContext.prototype, names = new WeakMap(), { getUniformLocation, drawElements } = gl
  gl.getUniformLocation = function (program, name) { const at = getUniformLocation.call(this, program, name); if (at) names.set(at, name.replace('[0]', '')); return at }
  for (const kind of ['1fv', '2fv', '3fv', '4fv', '1iv']) {
    const set = gl['uniform'+kind]
    gl['uniform'+kind] = function (at, value) { window.drawn[names.get(at)] = [...value]; return set.call(this, at, value) }
  }
  gl.drawElements = function (...a) { if (!this.isContextLost()) window.draws++; return drawElements.apply(this, a) }
  // Losing the context, with or without a way back.
  const canvas = () => document.querySelector('canvas.cat3d'), get = HTMLCanvasElement.prototype.getContext
  let lost
  window.noWebGL = on => { HTMLCanvasElement.prototype.getContext = on ? function (type, ...rest) { return type === 'webgl2' && !this.isConnected ? null : get.call(this, type, ...rest) } : get }
  window.lose = () => { lost = get.call(canvas(), 'webgl2').getExtension('WEBGL_lose_context'); lost.loseContext() }
  window.restore = () => lost.restoreContext()
}</script>`
/** The first colour is the fur, 0–1. */
export const coat = { solid: 0, tabby: 1, bib: 2, calico: 3 }
