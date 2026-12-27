/*
  The dots behind the page. At rest a slow weather of sizes drifts through them. They make room for
  the mouse, a click sends a ring through them, and dots.show('<>', colour, from) turns them into two
  large signs: one on each side of the text or, on a narrow screen, both behind it, in the part of the
  page that is on the screen.
*/
const dots = (() => {
  const canvas = document.getElementById('dots'), gl = canvas.getContext('webgl', { alpha: true, antialias: false })
  if (!gl) return { show() {}, recolour() {} }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  const vertex = `
    attribute vec2 place, mark;   // mark: how much of a sign this dot was, and how much it is becoming
    attribute vec3 was;           // the colour it had in the last sign
    attribute float quiet;        // 1 under the text, where dots stay faint
    uniform vec2 size, source;
    uniform vec3 mouse, ring;     // x, y, strength
    uniform float time, since, ratio, birth, gap;
    uniform vec3 tint;
    varying float sign, strength, edge;
    varying vec3 colour;
    void main() {
      vec2 p = place, q = place / 170.;
      float weather = .5 + .5 * sin(q.x * 1.3 + time * .2 + sin(q.y * 1.1 - time * .15) * 1.6) * cos(q.y * 1.2 - time * .12 + sin(q.x * .8 + time * .17) * 1.4);
      float turn = smoothstep(0., .3, since - distance(place, source) / 2600.), old = mark.x * (1. - turn), now = mark.y * turn;
      sign = old + now;
      colour = mix(was, tint, now / max(sign, .001));

      vec2 off = p - mouse.xy;
      float near = mouse.z * exp(-dot(off, off) / 8000.);
      p += off / (length(off) + 6.) * near * 15.;

      vec2 out_ = p - ring.xy;
      float wave = ring.z * exp(-pow((length(out_) - (1. - ring.z) * 900.) / 46., 2.));
      p += out_ / (length(out_) + 6.) * wave * 12.;

      float shown = smoothstep(0., .5, birth - distance(place, size * vec2(.5, .42)) / 1100.);
      strength = shown * (.3 + .6 * weather * weather + near * .8 + wave + sign) * (1. - quiet * .72) + shown * sign * quiet * .08;
      float d = shown * (1.6 + 1.1 * weather + near * 1.6 + wave * 2.6 + sign * gap * .3 * (1. - quiet * .5));
      edge = 1.2 / max(d * ratio, 1.2);
      gl_PointSize = d * ratio + 1.;
      gl_Position = vec4(p / size * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
    }`
  const fragment = `
    precision mediump float;
    uniform vec3 ink;
    varying float sign, strength, edge;
    varying vec3 colour;
    void main() {
      float a = smoothstep(.5, .5 - edge, length(gl_PointCoord - .5)) * min(1., strength);
      gl_FragColor = vec4(mix(ink, colour, min(1., sign * 1.3)) * a, a);
    }`

  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(program)); return { show() {}, recolour() {} } }
  gl.useProgram(program)
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const uniform = name => gl.getUniformLocation(program, name)
  const at = Object.fromEntries(['size', 'source', 'mouse', 'ring', 'time', 'since', 'ratio', 'birth', 'gap', 'ink', 'tint'].map(n => [n, uniform(n)]))
  const buffer = (name, length) => {
    const data = gl.createBuffer(), place = gl.getAttribLocation(program, name)
    return values => { gl.bindBuffer(gl.ARRAY_BUFFER, data); gl.bufferData(gl.ARRAY_BUFFER, values, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(place); gl.vertexAttribPointer(place, length, gl.FLOAT, false, 0, 0) }
  }
  const setPlace = buffer('place', 2), setMark = buffer('mark', 2), setQuiet = buffer('quiet', 1), setWas = buffer('was', 3)

  let W, H, gap, left, top, ratio, cols, rows, count = 0, marks, was, shown = '', time = 0, since = 9, birth = 0, source = [0, 0], tint = [0, 0, 0], last = null
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, z: 0, on: false }, ring = { x: 0, y: 0, z: 0 }
  const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }

  // Where an element is on the page. The offsets ignore the entrance animation, getBoundingClientRect does not.
  function spot(selector) {
    const e = document.querySelector(selector), x = e.offsetLeft, y = e.offsetTop
    return { left: x, top: y, right: x + e.offsetWidth, bottom: y + e.offsetHeight }
  }

  function measure() {
    const main = spot('main'), above = spot('.name').top
    W = canvas.clientWidth; H = canvas.clientHeight; ratio = Math.min(devicePixelRatio || 1, 2)
    gap = main.left < 260 ? 10 : 14   // small signs need closer dots
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); gl.viewport(0, 0, canvas.width, canvas.height)
    cols = Math.ceil(W / gap) + 1; rows = Math.ceil(H / gap) + 1; count = cols * rows
    left = (W - (cols - 1) * gap) / 2; top = (H - (rows - 1) * gap) / 2
    const place = new Float32Array(count * 2), quiet = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const x = place[i * 2] = left + i % cols * gap, y = place[i * 2 + 1] = top + Math.floor(i / cols) * gap
      quiet[i] = 1 - ease(Math.max(main.left - 14 - x, x - main.right - 14, above - y, y - main.bottom - 10) / (main.left > 160 ? 70 : 24))
    }
    marks = new Float32Array(count * 2); was = new Float32Array(count * 3)
    setPlace(place); setQuiet(quiet)
    const now = shown; shown = null; show(now); since = 9
  }

  // Draw the two signs small on a hidden canvas, one pixel per dot, and read back which dots they cover.
  function stencil(signs) {
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), cover = new Float32Array(count)
    if (!signs) return cover
    c.width = cols; c.height = rows
    // Where the signs go, in pixels: into the margins if they are wide enough, otherwise behind the text, in the middle of the screen.
    const main = spot('main'), wide = main.left > 160
    const room = wide ? Math.min(main.left, 620) : Math.min(W / 2 - 12, 280)
    const starts = wide ? [main.left - room, main.right] : [W / 2 - room, W / 2]
    const middle = wide ? (main.top + main.bottom) / 2 : scrollY + innerHeight / 2, tall = wide ? Math.min(H * .6, 620) : innerHeight * .6
    // Both signs share one size and one baseline, so that they read as a pair.
    g.textAlign = 'center'; g.font = '800 100px Archivo'
    const sizes = [...signs].map(sign => g.measureText(sign)), most = f => Math.max(...sizes.map(f))
    const up = most(m => m.actualBoundingBoxAscent), down = most(m => m.actualBoundingBoxDescent), across = most(m => m.actualBoundingBoxLeft + m.actualBoundingBoxRight)
    const k = Math.min(room * (wide ? .74 : .88) / across, tall / (up + down)) / gap
    g.font = `800 ${100 * k}px Archivo`
    ;[...signs].forEach((sign, i) => g.fillText(sign,
      (starts[i] + room / 2 - left) / gap + .5 + (sizes[i].actualBoundingBoxLeft - sizes[i].actualBoundingBoxRight) / 2 * k,
      (middle - top) / gap + .5 + (up - down) / 2 * k))
    const data = g.getImageData(0, 0, cols, rows).data
    for (let i = 0; i < count; i++) cover[i] = data[i * 4 + 3] / 255
    return cover
  }

  function show(signs, colour, from) {
    if (signs === shown) return
    shown = signs
    const last = tint; if (colour) tint = rgb(colour)
    if (!count) return   // the font is still loading, measure() will draw it
    // Every dot starts from the size and colour it has right now, also in the middle of a change.
    const next = stencil(signs)
    for (let i = 0; i < count; i++) {
      const x = left + i % cols * gap, y = top + Math.floor(i / cols) * gap
      const turn = ease((since - Math.hypot(x - source[0], y - source[1]) / 2600) / .3), now = marks[i * 2 + 1] * turn, sum = marks[i * 2] * (1 - turn) + now
      if (sum) for (let c = 0; c < 3; c++) was[i * 3 + c] += (last[c] - was[i * 3 + c]) * now / sum
      marks[i * 2] = sum; marks[i * 2 + 1] = next[i]
    }
    setMark(marks); setWas(was); gl.uniform3fv(at.tint, tint)
    if (from) source = from
    since = calm ? 9 : 0
    if (calm) draw()
  }

  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  function rgb(colour) { probe.fillStyle = colour; probe.fillRect(0, 0, 1, 1); return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255) }
  function recolour() { gl.uniform3fv(at.ink, rgb(getComputedStyle(document.documentElement).getPropertyValue('--dot').trim())); draw() }

  function draw() {
    if (!count) return
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(at.size, W, H); gl.uniform2f(at.source, ...source); gl.uniform1f(at.ratio, ratio); gl.uniform1f(at.gap, gap)
    gl.uniform3f(at.mouse, mouse.x, mouse.y, mouse.z); gl.uniform3f(at.ring, ring.x, ring.y, ring.z)
    gl.uniform1f(at.time, time); gl.uniform1f(at.since, since); gl.uniform1f(at.birth, calm ? 9 : birth)
    gl.drawArrays(gl.POINTS, 0, count)
  }

  function frame(now) {
    requestAnimationFrame(frame)
    const busy = since < 1.2 || birth < 2 || ring.z > .01 || mouse.on || mouse.z > .01
    if (last !== null && now - last < (busy ? 12 : 30)) return
    const dt = last === null ? 0 : Math.min(.05, (now - last) / 1000); last = now
    time += dt; since += dt; birth += dt
    mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 11)); mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 11))
    mouse.z += ((mouse.on ? 1 : 0) - mouse.z) * (1 - Math.exp(-dt * 6)); ring.z = Math.max(0, ring.z - dt / 1.3)
    draw()
  }

  document.fonts.load('800 20px Archivo').finally(() => {
    // The text changes height with the language, also when the page does not.
    const size = new ResizeObserver(() => { measure(); draw() })
    size.observe(canvas); size.observe(document.querySelector('main'))
    if (calm) return
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return
      if (!mouse.on && mouse.z < .02) { mouse.x = e.pageX; mouse.y = e.pageY }
      mouse.tx = e.pageX; mouse.ty = e.pageY; mouse.on = true
    })
    document.documentElement.addEventListener('pointerleave', () => mouse.on = false)
    addEventListener('pointerdown', e => Object.assign(ring, { x: e.pageX, y: e.pageY, z: 1 }))
    requestAnimationFrame(frame)
  })
  return { show, recolour }
})()
