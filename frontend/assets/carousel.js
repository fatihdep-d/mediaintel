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
  let paused = motion.matches, hovering = false, visible = true
  const controls = document.createElement('div')
  controls.className = 'slide-tools'
  root.append(controls)
  function button(label, path, action) {
    const el = document.createElement('button')
    el.type = 'button'
    el.setAttribute('aria-label', label)
    el.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
    el.onclick = action
    controls.append(el)
    return el
  }
  const pause = button('Jeda', '', () => {
    paused = !paused
    schedule()
  })
  button('Berita sebelumnya', 'M15 5l-7 7 7 7', () => move(-1))
  button('Berita berikutnya', 'M9 5l7 7-7 7', () => move(1))

  function schedule() {
    clearTimeout(timer)
    pause.setAttribute('aria-label', paused ? 'Putar otomatis' : 'Jeda putar otomatis')
    pause.querySelector('path').setAttribute('d', paused ? 'M7 4l12 8-12 8z' : 'M8 5v14M16 5v14')
    if (!paused && !hovering && visible && !document.hidden && !drag &&
        !root.querySelector(':focus-visible')) timer = setTimeout(() => move(1), 2500)
  }

  function settle() {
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
    if (!e.isPrimary || e.button !== 0 || e.target.closest('.slide-tools, .dots')) return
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
  motion.addEventListener('change', () => { paused = motion.matches; schedule() })
  document.addEventListener('visibilitychange', schedule)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    schedule()
  }).observe(root)
  settle()
  schedule()
})
