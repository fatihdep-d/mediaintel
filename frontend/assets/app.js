const one=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const read=(k,d='')=>{try{return localStorage.getItem('mi.'+k)??d}catch{return d}}
function write(k,val){try{localStorage.setItem('mi.'+k,val)}catch{alert('Penyimpanan browser tidak tersedia.')}}
function theme(mode){
 document.documentElement.classList.toggle('dark',mode==='dark')
 one('[data-theme]')?.setAttribute('aria-pressed',String(mode==='dark'))
}
if(one('[data-theme]'))theme(read('mode'))
one('[data-theme]')?.addEventListener('click',()=>{
 const mode=document.documentElement.classList.contains('dark')?'light':'dark'
 write('mode',mode);theme(mode)
})
// Use scroll-content coordinates so the highlight tracks the same link on narrow screens.
const channels = one('header .links, .dock .links')
if (channels) {
 const highlight = link => {
  if (!link) {
   channels.classList.remove('highlight')
   return
  }
  channels.style.setProperty('--highlight-x', link.offsetLeft + 'px')
  channels.style.setProperty('--highlight-width', link.offsetWidth + 'px')
  channels.classList.add('highlight')
 }
 const active = channels.querySelector('.active')
 if (active && active.offsetLeft + active.offsetWidth > channels.clientWidth) {
  channels.scrollLeft = active.offsetLeft
 }
 const focused = () => channels.querySelector('a:focus-visible')
 channels.addEventListener('pointerover', e => {
  if (e.pointerType === 'mouse' && e.target.matches('a')) highlight(e.target)
 })
 channels.addEventListener('pointerleave', () => highlight(focused()))
 channels.addEventListener('focusin', e => highlight(e.target))
 channels.addEventListener('focusout', () => highlight(channels.querySelector('a:hover')))
 new ResizeObserver(() => highlight(focused() || channels.querySelector('a:hover'))).observe(channels)
}
all('[data-toggle]').forEach(el=>el.onclick=()=>{
 const box=document.getElementById(el.dataset.toggle)
 box.hidden=!box.hidden
 el.setAttribute('aria-expanded',String(!box.hidden))
 if(!box.hidden)box.querySelector('input')?.focus()
})
one('[data-again]')?.addEventListener('click',()=>{
 one('#cari').hidden=false
 const input=one('#cari input');input.value='';input.focus()
})
const saves=()=>read('saved').split(',').filter(n=>/^\d+$/.test(n))
function refresh(){
 const ids=saves()
 all('[data-saved]').forEach(a=>a.href='/?simpan='+ids.join(','))
 all('[data-save]').forEach(b=>{
 const on=ids.includes(b.dataset.save)
 b.classList.toggle('bookmarked',on)
 b.setAttribute('aria-pressed',String(on))
 b.title=on?'Hapus dari simpanan':'Simpan berita'
 })
}
all('[data-save]').forEach(b=>b.onclick=()=>{
 const id=b.dataset.save,ids=saves()
 write('saved',(ids.includes(id)?ids.filter(x=>x!==id):[id,...ids].slice(0,100)).join(','))
 refresh()
 if(new URLSearchParams(location.search).has('simpan'))location.replace(one('[data-saved]').href)
})
refresh();window.addEventListener('pageshow',refresh)
let size=Math.max(16,Math.min(30,Number(read('textSize'))||20))
if(one('#reading')){
 one('.copy').style.fontSize=size+'px'
 one('#reading output').textContent=size+'px'
 if(read('serif')==='yes'){one('.copy').classList.add('serif');one('[data-font]').textContent='Sans'}
}
all('[data-size]').forEach(b=>b.onclick=()=>{
 size=Math.max(16,Math.min(30,size+2*Number(b.dataset.size)))
 one('.copy').style.fontSize=size+'px'
 write('textSize',size)
})
const font=one('[data-font]'),focusBtn=one('[data-focus]'),share=one('[data-share]')
if(font)font.onclick=()=>{
 const on=one('.copy').classList.toggle('serif')
 font.textContent=on?'Sans':'Serif'
 write('serif',on?'yes':'no')
}
if(focusBtn)focusBtn.onclick=()=>{focusBtn.querySelector('span').textContent=document.body.classList.toggle('focus')?'Keluar fokus':'Fokus';window.scrollTo(0,0)}
if(share)share.onclick=async()=>{
 try{await navigator.clipboard.writeText(location.href);share.textContent='Tautan disalin'}catch{prompt('Salin tautan berita',location.href)}
}
const schedule=one('input[name="when"][type="datetime-local"]')
if(schedule){
 const editor=schedule.form
 // Validate after identifying the submit button, even with a half-entered date.
 editor.noValidate=true
 schedule.addEventListener('input',()=>schedule.setCustomValidity(''))
 editor.addEventListener('submit',e=>{
  const scheduling=e.submitter?.value==='Terjadwal'
  schedule.disabled=!scheduling
  schedule.setCustomValidity('')
  if(scheduling){
   if(!schedule.value)schedule.setCustomValidity('Lengkapi tanggal, jam, dan menit untuk menjadwalkan berita.')
   else if(Date.parse(schedule.value+'+08:00')<=Date.now())schedule.setCustomValidity('Pilih waktu yang akan datang dalam WITA.')
  }
  try {
   if(!editor.reportValidity())e.preventDefault()
  } finally {
   schedule.disabled=false
  }
 })
}
one('[data-pass]')?.addEventListener('change',e=>one('[name=password]').type=e.target.checked?'text':'password')
all('form').forEach(f=>f.addEventListener('submit',e=>{
 if(e.defaultPrevented)return
 const question=e.submitter?.dataset.confirm
 if(question && !confirm(question)){e.preventDefault();return}
 f.setAttribute('aria-busy','true')
 if(e.submitter)e.submitter.style.pointerEvents='none'
}))
window.addEventListener('pageshow',()=>all('form[aria-busy]').forEach(f=>{f.removeAttribute('aria-busy');f.querySelectorAll('button').forEach(b=>b.style.pointerEvents='')}))
