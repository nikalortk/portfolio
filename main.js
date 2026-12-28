const root = document.documentElement
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------------------------------------------------------------- languages

const languages = [...document.querySelectorAll('[data-marks]')], codes = document.querySelectorAll('.code'), title = document.querySelector('.name')
let current = null, typing = 0, soon = 0

// Point at a language: the name is written in it, and the dots form its signs.
function speak(button) {
  clearTimeout(soon)
  if (button === current) return
  current = button
  for (const other of languages) other.classList.toggle('on', other === button)
  const box = button?.getBoundingClientRect(), colour = button && getComputedStyle(button).getPropertyValue('--c')
  if (button) title.style.setProperty('--c', colour)
  dots.show(button?.dataset.marks ?? '', colour, box && [box.left + box.width / 2 + scrollX, box.top + box.height / 2 + scrollY])

  const [open, close] = [button?.dataset.open ?? '', button?.dataset.close ?? ''], me = ++typing
  const write = n => { codes[0].textContent = open.slice(0, n); codes[1].textContent = close.slice(0, Math.max(0, n - open.length)) }
  if (calm) return write(99)
  let n = 0; write(0)
  ;(function type() { if (me !== typing || n > open.length + close.length) return; write(++n); setTimeout(type, 16) })()
}

// The mouse has to stay for a moment, so that crossing a language on the way to another does nothing.
const hover = (e, button) => { if (e.pointerType === 'touch') return; clearTimeout(soon); soon = setTimeout(speak, 50, button) }

for (const button of languages) {
  button.addEventListener('pointerenter', e => hover(e, button))
  button.addEventListener('pointerleave', e => hover(e, null))
  button.addEventListener('focus', () => { if (button.matches(':focus-visible')) speak(button) })
  button.addEventListener('blur', () => speak(null))
  button.addEventListener('click', () => speak(button))
}
// A tap anywhere else puts it back. Not 'click', which iPhones only send for buttons and links.
document.addEventListener('pointerup', e => { if (!e.target.closest?.('[data-marks]')) speak(null) })

// Show the trick once by itself, unless the visitor finds it first.
if (!calm) {
  const html = () => languages.find(b => b.dataset.marks === '<>' && b.offsetParent)
  let untouched = true
  for (const type of ['pointerover', 'focusin', 'click']) document.addEventListener(type, e => { if (e.target.closest?.('[data-marks]')) untouched = false })
  const demo = () => {
    setTimeout(() => { if (untouched) speak(html()) }, 1500)
    setTimeout(() => { if (untouched && current === html()) speak(null) }, 4200)
  }
  if (document.hidden) document.addEventListener('visibilitychange', demo, { once: true }); else demo()
}

// ---------------------------------------------------------------- links: the underline is a string

for (const link of document.querySelectorAll('a:not(.pill)')) {
  link.insertAdjacentHTML('beforeend', '<svg class="string" aria-hidden="true"><path/></svg>')
  const path = link.querySelector('.string path'), rest = () => path.setAttribute('d', `M0 14H${link.offsetWidth}`)
  rest(); document.fonts.ready.then(rest); addEventListener('resize', rest); addEventListener('languagechosen', rest)
  if (calm) continue
  let started = null
  link.addEventListener('pointerenter', e => {
    const box = link.getBoundingClientRect(), width = box.width, at = Math.min(.85, Math.max(.15, (e.clientX - box.left) / width)), me = started = performance.now()
    requestAnimationFrame(function ring(now) {
      if (me !== started) return
      const t = Math.max(0, now - me) / 1000; if (t > 1.3) return rest()
      let d = 'M0 14'
      for (let i = 1; i <= 24; i++) {
        let y = 0; for (let m = 1; m < 6; m++) y += Math.sin(m * Math.PI * at) * Math.sin(m * Math.PI * i / 24) * Math.cos(m * t * 34) * Math.exp(-t * (2.6 + m * .9)) / m ** 1.6
        d += `L${(width * i / 24).toFixed(1)} ${(14 + y * 9).toFixed(2)}`
      }
      path.setAttribute('d', d); requestAnimationFrame(ring)
    })
  })
}

// ---------------------------------------------------------------- English and Georgian

const switcher = document.getElementById('language'), english = document.title
function read(language) {
  const georgian = language === 'ka'
  root.lang = language
  document.title = georgian ? 'ნიკოლოზ ლორთქიფანიძე' : english
  // The switch is written in the language it leads to.
  switcher.lang = georgian ? 'en' : 'ka'
  switcher.textContent = georgian ? 'EN' : 'ქარ'
  switcher.setAttribute('aria-label', georgian ? 'Read in English' : 'წაიკითხეთ ქართულად')
  document.getElementById('theme').setAttribute('aria-label', georgian ? 'ღია და მუქი ფონის შეცვლა' : 'Switch between light and dark')
  dispatchEvent(new Event('languagechosen'))   // the links just shown can now measure their underlines
}
switcher.hidden = false
read(root.lang)
switcher.addEventListener('click', () => {
  speak(null)
  read(root.lang === 'ka' ? 'en' : 'ka')
  try { localStorage.language = root.lang } catch {}
})

// ---------------------------------------------------------------- light and dark

const system = matchMedia('(prefers-color-scheme: dark)'), button = document.getElementById('theme')
const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : system.matches
const settle = () => { button.classList.toggle('dark', isDark()); dots.recolour() }
button.hidden = false
settle()
system.addEventListener('change', settle)

button.addEventListener('click', () => {
  const turn = () => {
    // Only a choice that differs from the system is kept, so that the page goes on following it otherwise.
    const dark = !isDark()
    if (dark === system.matches) delete root.dataset.theme; else root.dataset.theme = dark ? 'dark' : 'light'
    try { localStorage.theme = root.dataset.theme ?? '' } catch {}
    settle()
  }
  if (calm || !document.startViewTransition) return turn()
  const box = button.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  document.startViewTransition(turn).ready.then(() => root.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
    { duration: 650, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' }), () => {})
})
