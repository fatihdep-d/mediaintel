// Shared by the Laravel portal and the static demo.
document.querySelectorAll('.slides').forEach(root => {
  const slides = [...root.querySelectorAll('.slide')]
  const dots = [...root.querySelectorAll('[data-slide]')]
  if (slides.length < 2) {
    root.querySelector('.dots').hidden = true
    return
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const wrap = i => (i + slides.length) % slides.length
  let index = 0, timer, drag, suppressClick = false
  let hovering = false, visible = true, paused = false
  const interval = 5500
  const pause = root.querySelector('[data-pause]')
  const meter = root.querySelector('.slideClock')?.animate(
    [{transform: 'scaleX(0)'}, {transform: 'scaleX(1)'}],
    {duration: interval, fill: 'both'}
  )
  let remaining = interval, since
  if (pause) {
    root.querySelector('[data-next]').onclick = () => move(1)
    root.querySelector('[data-prev]').onclick = () => move(-1)
    pause.onclick = () => {
      paused = !paused
      pause.textContent = paused ? '▶' : 'Ⅱ'
      pause.setAttribute('aria-label', paused ? 'Putar otomatis' : 'Jeda pergeseran')
      schedule()
    }
  }

  function schedule() {
    clearTimeout(timer)
    if (since != null) remaining = Math.max(0, remaining - (performance.now() - since))
    since = null
    meter?.pause()
    if (pause) pause.hidden = motion.matches
    if (!motion.matches && !paused && !hovering && visible && !document.hidden && !drag &&
        !root.querySelector(':focus-visible') && !document.querySelector('dialog[open]')) {
      since = performance.now()
      meter?.play()
      timer = setTimeout(() => move(1), remaining)
    }
  }

  function settle() {
    const counter = root.querySelector('output')
    if (counter) counter.textContent = [index + 1, slides.length].map(n => String(n).padStart(2, '0')).join(' / ')
    slides.forEach((slide, i) => {
      slide.getAnimations().forEach(a => a.cancel())
      slide.style.removeProperty('transform')
      slide.hidden = slide.inert = i !== index
      dots[i].classList.toggle('on', i === index)
      dots[i].setAttribute('aria-current', String(i === index))
    })
  }

  function move(step, offset = 0) {
    if (drag) return
    remaining = interval
    since = null
    if (meter) meter.currentTime = 0
    const outgoing = slides[index]
    const transferFocus = outgoing === document.activeElement
    index = wrap(index + step)
    settle()
    const incoming = slides[index]
    if (step && !motion.matches) {
      const direction = Math.sign(step) * root.clientWidth
      const frame = x => ({transform: 'translateX(' + x + 'px)'})
      const timing = {duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)'}
      outgoing.hidden = false
      outgoing.animate([frame(offset), frame(-direction)], timing).onfinish = () => {
        if (outgoing.inert) outgoing.hidden = true
      }
      incoming.animate([frame(direction + offset), frame(0)], timing)
    }
    if (transferFocus) incoming.focus({preventScroll:true})
    schedule()
  }

  dots.forEach((dot, i) => dot.onclick = () => move(i - index))
  root.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    move(e.key === 'ArrowLeft' ? -1 : 1)
  })
  root.addEventListener('dragstart', e => e.preventDefault())
  root.addEventListener('pointerdown', e => {
    // The outgoing slide is inert, so a drag mid-transition can start on the root.
    if (!e.isPrimary || e.button !== 0 || e.target.closest('button,.slideControls')) return
    suppressClick = false
    settle()
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, offset:0}
    schedule()
  })
  root.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return
    const dx = e.clientX - drag.x
    if (!suppressClick) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return
      suppressClick = true
      root.setPointerCapture(e.pointerId)
    }
    const width = root.clientWidth
    drag.offset = Math.max(-width, Math.min(width, dx))
    const side = dx < 0 ? 1 : -1
    slides.forEach((slide, i) => {
      slide.hidden = i !== index && i !== wrap(index + side)
      if (!slide.hidden) slide.style.transform = 'translateX(' +
        (drag.offset + (i === index ? 0 : side * width)) + 'px)'
    })
  })
  function release(e) {
    if (drag?.id !== e.pointerId) return
    const dx = drag.offset
    drag = null
    const advance = e.type === 'pointerup' && Math.abs(dx) >= Math.min(55, root.clientWidth * .12)
    move(advance ? -Math.sign(dx) : 0, dx)
  }
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  root.addEventListener('lostpointercapture', e => { if (e.target === root) release(e) })
  root.addEventListener('click', e => {
    if (suppressClick && e.detail && !e.target.closest('button')) e.preventDefault()
    suppressClick = false
  }, true)
  root.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse') { hovering = true; schedule() }
  })
  root.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse') { hovering = false; schedule() }
  })
  root.addEventListener('focusin', schedule)
  root.addEventListener('focusout', () => queueMicrotask(schedule))
  motion.addEventListener('change', schedule)
  document.addEventListener('visibilitychange', schedule)
  document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('toggle', schedule))
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    schedule()
  }).observe(root)
  settle()
  schedule()
})
