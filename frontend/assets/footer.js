// The same links stay in the DOM when switching between desktop and mobile.
const footer = document.querySelector('.site-footer')
if (footer) {
  const phone = matchMedia('(max-width: 760px)')
  const groups = Array.from(footer.querySelectorAll('.footer-group'), group => {
    const title = group.querySelector('h3')
    const list = group.querySelector('.footer-list')
    const toggle = document.createElement('button')
    toggle.type = 'button'
    toggle.textContent = title.textContent
    toggle.setAttribute('aria-controls', list.id)
    function expand(open) {
      list.hidden = !open
      toggle.setAttribute('aria-expanded', String(open))
    }
    toggle.onclick = () => {
      const opening = list.hidden
      groups.forEach(item => item.expand(false))
      expand(opening)
      if (toggle.getBoundingClientRect().top < 0) toggle.scrollIntoView({block: 'nearest'})
    }
    return {title, list, toggle, expand}
  })
  function layoutFooter() {
    for (const {title, list, toggle, expand} of groups) {
      title.replaceChildren(phone.matches ? toggle : toggle.textContent)
      expand(!phone.matches || list.contains(document.activeElement))
    }
  }
  layoutFooter()
  phone.addEventListener('change', layoutFooter)

  const dialog = footer.querySelector('dialog')
  const body = dialog.querySelector('.footer-body')
  for (const button of footer.querySelectorAll('[data-info], [data-social]')) {
    button.setAttribute('aria-haspopup', 'dialog')
    button.onclick = () => {
      const {social, info} = button.dataset
      const template = document.getElementById('info-' + (social ? 'social' : info))
      dialog.querySelector('h2').textContent = social || button.textContent.trim()
      body.replaceChildren(template.content.cloneNode(true))
      dialog.showModal()
      dialog.scrollTop = 0
    }
  }
  dialog.querySelector('button').onclick = () => dialog.close()
  dialog.onclick = event => {
    if (event.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close()
  }
}
