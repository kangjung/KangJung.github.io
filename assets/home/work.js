'use strict'

// The editor remains the single source of truth for recommendations and visibility.
async function showMoreWorks(){
  let works
  try {
    const response=await fetch('/assets/home/works.json')
    if(!response.ok)throw new Error('Catalog unavailable')
    works=await response.json()
  }catch{
    // Local static previews may not render Liquid.
    try{
      const home=await (await fetch('/')).text()
      works=JSON.parse(home.split('<script id="works-data" type="application/json">')[1].split('</script>')[0])
    }catch{return}
  }
  const visible=works.filter(w=>w.visible)
  $('nav a[href$="#emoticons"]').hidden=!visible.some(w=>w.type==='sticker')
  const others=visible.filter(w=>w.slug!==document.body.dataset.work&&w.type!=='tool')
  const grid=$('.related .grid')
  others.slice(0,3).forEach((item,i)=>grid.append(card(item,i)))
  if(!others.length)grid.closest('section').hidden=true
}
showMoreWorks()

// Keep links to the former help sections usable.
function revealSection(){
  const section=document.getElementById(location.hash.slice(1))
  if(section?.matches('.notes details')){
    section.open=true
    section.scrollIntoView()
  }
}
window.addEventListener('hashchange',revealSection)
revealSection()
const tiles=$('.tiles')
const tones=all('.swatches button')
function selectTone(key){
  tiles.dataset.bg=key
  for(const b of tones)b.setAttribute('aria-pressed',String(b.dataset.value===key))
}
if(tones.length){
  selectTone(html.dataset.theme==='dark'?'dark':'light')
  for(const b of tones)b.onclick=()=>selectTone(b.dataset.value)
}
const shots=all('.shot')
const viewer=$('#viewer'),picture=$('#picture')
let selected=0
function showShot(i){
  selected=(i+shots.length)%shots.length
  const shot=shots[selected],img=new Image()
  img.src=shot.href
  img.alt=shot.querySelector('img').alt
  picture.replaceChildren(img)
  $('#view-caption').textContent=img.alt
}
shots.forEach((shot,index)=>{
  shot.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!viewer.showModal)return
    event.preventDefault()
    if(tones.length){
      picture.className='paper'
      picture.style.backgroundColor=getComputedStyle(tiles).backgroundColor
    }
    showShot(index)
    viewer.showModal()
  })
})
if(shots.length<2){
  $('#prev').hidden=true
  $('#next').hidden=true
}
$('#prev').onclick=()=>showShot(selected-1)
$('#next').onclick=()=>showShot(selected+1)
viewer.onkeydown=e=>{
  if(e.key==='ArrowLeft')showShot(selected-1)
  if(e.key==='ArrowRight')showShot(selected+1)
}
let start
picture.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null}
picture.ontouchend=e=>{
  if(!start||e.touches.length)return
  const end=e.changedTouches[0],dx=end.clientX-start.clientX
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(end.clientY-start.clientY))showShot(selected+(dx>0?-1:1))
  start=null
}
viewer.onclose=()=>picture.replaceChildren()

