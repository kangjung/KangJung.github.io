'use strict'
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const allWorks=JSON.parse($('#works-data').textContent)
const catalog=allWorks.filter(item=>item.visible)
const html=document.documentElement, nav=$('#nav'), menu=$('#menu'), blogs=$('.blogs'), grid=$('.grid'), more=$('#more')
let lang=Number(html.lang==='en'), type='all', limit=6
const t=(kr,en)=>lang?en:kr
const labels={app:['앱','App'],game:['게임','Game'],sticker:['이모티콘','Emoticon'],tool:['도구','Tool']}
const routes={work:'all',apps:'app',games:'game',emoticons:'sticker',tools:'tool',stickers:'sticker'}
const words=all('[data-en]').map(node=>[node,node.textContent])
function create(tag,cls,text=''){
  const el=document.createElement(tag)
  el.className=cls
  el.textContent=text
  return el
}
const span=(cls,text)=>create('span',cls,text)
const paths={
  devbox:'M9 8 4 12l5 4m6-8 5 4-5 4M14 4 10 20',
  'eml-viewer':'M3 5h18v14H3zM3 6l9 7 9-7',
  'remove-background':'M3 3v18h18M7 3h3m4 0h3m4 0v4m0 4v4M5 18l5-6 4 3 4-5 3 4M9 8h1',
  'kakaowork-backup':'M6 18H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-6l-7 4Zm6-11v7m-3-3 3 3 3-3',
  'disable-csp':'M12 2 3 6v5c0 5 5 10 9 11 5-2 9-6 9-11V6ZM5 19 19 5'
}
function artwork({slug,art,bg,title},eager){
  const box=span('art '+art)
  box.dataset.item=slug
  box.style.setProperty('--tint',bg)
  box.setAttribute('aria-hidden','true')
  function pic(file){
    const img=new Image()
    img.alt=''
    img.loading=eager?'eager':'lazy'
    img.src='/assets/home/'+file
    img.draggable=false
    return img
  }
  const shot=id=>pic('work/'+id+'.webp')
  if(art==='kiwi'){
    for(const n of [5,7,2])box.append(pic('kiwi/'+n+'.png'))
  }else if(art==='phones'){
    for(const n of ['01','02']){
      const phone=span('phone')
      phone.append(shot(slug+'-'+n))
      box.append(phone)
    }
  }else if(art==='pickip'){
    const mark=span('app-mark')
    mark.append(pic('work/pickip.svg'))
    box.append(mark,shot(slug))
  }else if(art==='label'){
    box.textContent=title[lang]
  }else if(art==='tool'){
    const tile=span('browser')
    if(slug==='js-edge-cases')tile.textContent='JS'
    else tile.innerHTML='<svg class="icon" viewBox="0 0 24 24"><path d="'+paths[slug]+'"/></svg>'
    box.append(tile)
  }else box.append(shot(slug))
  return box
}
function card(item,index){
  const link=create('a','card')
  const localized=lang && (item.type==='app'||item.type==='game') && !['city-heist','spin-harvest'].includes(item.slug)
  link.href=localized?new URL('en/',item.url).href:item.url
  link.target='_blank'
  link.rel='noopener'
  const info=create('div','info'), row=create('div','row')
  row.append(create('h3','',item.title[lang]),span('tag',labels[item.type][lang]))
  const desc=span('caption',item.desc[lang])
  info.append(row,desc)
  if(type==='sticker'){
    link.classList.add('featured')
    desc.textContent=t('과일 상자 속에 숨고 싶은 키위새의 하루를 24가지 표정과 몸짓으로 그렸어요.','Twenty-four glimpses of a shy little bird who wants to hide in a box of kiwifruit.')
    info.append(span('solid',t('네이버 OGQ마켓에서 보기','View on OGQ Market')))
  }
  link.append(artwork(item,index<3),info)
  return link
}
function render(append=false){
  for(const b of all('[data-type]'))b.hidden=b.dataset.type!=='all'&&!catalog.some(item=>item.type===b.dataset.type)
  $('nav a[href=\"#emoticons\"]').hidden=!catalog.some(item=>item.type==='sticker')
  const list=catalog.filter(c=>type==='all'||c.type===type)
  const end=Math.min(list.length,limit)
  if(!append)grid.replaceChildren()
  const first=grid.children.length
  if(!list.length)grid.append(create('p','caption',t('표시할 작품이 없습니다.','No items to show.')))
  for(let i=first;i<end;i++)grid.append(card(list[i],i))
  for(const b of all('[data-type]'))b.setAttribute('aria-pressed',String(b.dataset.type===type))
  more.hidden=end===list.length
  $('#count').textContent=t('총 '+list.length+'개 중 '+end+'개 표시','Showing '+end+' of '+list.length)
  if(append)grid.children[first]?.focus({preventScroll:true})
}
function filter(next){
  type=catalog.some(item=>item.type===next)?next:'all'
  limit=next==='all'?6:12
  render()
}
for(const b of all('[data-type]'))b.onclick=()=>{
  filter(b.dataset.type)
  history.replaceState(null,'','#'+Object.keys(routes).find(k=>routes[k]===type))
}
more.onclick=()=>{limit+=6;render(true)}
function visit(){
  const id=location.hash.slice(1)
  if(!id||id==='top'){filter('all');return}
  // Old #slug links still lead to the original detail page.
  const old=allWorks.find(item=>item.slug===id && (item.type==='app'||item.type==='game'))
  if(old){
    const suffix=lang&&!['city-heist','spin-harvest'].includes(old.slug)?'en/':''
    location.replace('/'+old.type+'s/'+old.slug+'/'+suffix)
    return
  }
  if(Object.hasOwn(routes,id)){
    filter(routes[id])
    $('#work').scrollIntoView({behavior:'instant'})
  }
}
window.addEventListener('hashchange',visit)
function toggle(open){
  nav.classList.toggle('open',open)
  menu.setAttribute('aria-label',open?t('메뉴 닫기','Close menu'):t('메뉴','Menu'))
  menu.setAttribute('aria-expanded',String(open))
  menu.querySelector('use').setAttribute('href',open?'#x':'#burger')
  if(!open)blogs.open=false
}
menu.onclick=()=>toggle(!nav.classList.contains('open'))
for(const a of all('nav a,.brand,.sign')) a.addEventListener('click',()=>{
  toggle(false)
  if(a.hash&&a.hash===location.hash)visit()
})
function dismiss(e){
  if(!e.target.closest('.blogs'))blogs.open=false
  if(!e.target.closest('.bar'))toggle(false)
}
document.addEventListener('click',dismiss)
document.addEventListener('focusin',dismiss)
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return
  if(blogs.open){blogs.open=false;$('summary').focus()}
  else if(nav.classList.contains('open')){toggle(false);menu.focus()}
})
for(const b of all('[data-open]'))b.onclick=()=>{
  if(nav.classList.contains('open'))menu.focus()
  toggle(false)
  $('#'+b.dataset.open).showModal()
}
for(const d of all('dialog'))d.addEventListener('click',e=>{
  const r=d.getBoundingClientRect()
  if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()
})
let copyTimer
$('#copy').onclick=async()=>{
  const address=$('#address')
  try{
    await navigator.clipboard.writeText(address.textContent)
    $('#copy').textContent=t('복사했어요','Copied')
  }catch{
    const range=new Range()
    range.selectNodeContents(address)
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    $('#copy').textContent=t('선택한 주소 복사','Copy selection')
  }
  clearTimeout(copyTimer)
  copyTimer=setTimeout(()=>$('#copy').textContent=t('주소 복사','Copy address'),2000)
}
function setTheme(){
  const dark=html.dataset.theme==='dark'
  $('#theme').setAttribute('aria-label',dark?t('밝은 화면으로 전환','Switch to light mode'):t('어두운 화면으로 전환','Switch to dark mode'))
  $('#theme use').setAttribute('href',dark?'#sun':'#moon')
}
$('#theme').onclick=()=>{
  html.dataset.theme=html.dataset.theme==='dark'?'light':'dark'
  try{localStorage.setItem('color-scheme',html.dataset.theme)}catch{}
  setTheme()
}
function translate(){
  html.lang=t('ko','en')
  document.title=t('KangJung · 강정의 홈페이지','KangJung · Games, apps and pixel art')
  for(const [node,kr] of words)node.textContent=t(kr,node.dataset.en)
  $('#lang').textContent=t('EN','KO')
  $('#lang').setAttribute('aria-label',t('English','한국어'))
  nav.setAttribute('aria-label',t('메뉴','Menu'))
  $('.filters').setAttribute('aria-label',t('종류 선택','Filter by type'))
  for(const b of all('dialog form button'))b.setAttribute('aria-label',t('닫기','Close'))
  toggle(false)
  setTheme()
  render()
}
$('#lang').onclick=()=>{location.assign((lang?'/':'/en/')+location.search+location.hash)}
translate()
if(location.hash)visit()

// Replay the artist's four original loops (3 × 100 ms each) after a quiet pause.
const typist=$('.typist'), typing=typist.querySelector('img')
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let replayTimer, studioVisible=false
function scheduleTyping(){
  clearInterval(replayTimer)
  if(!studioVisible||document.hidden||reducedMotion.matches||typist.hidden)return
  const replay=()=>{typing.src=typing.getAttribute('src')}
  if(typing.complete)replay()
  replayTimer=setInterval(replay,1200+2500)
}
new IntersectionObserver(([entry])=>{
  studioVisible=entry.isIntersecting
  scheduleTyping()
}).observe(typist)
document.addEventListener('visibilitychange',scheduleTyping)
reducedMotion.addEventListener('change',scheduleTyping)

// Local-only PNG preview for the artist. No file is sent to the server.
if(new URLSearchParams(location.search).has('art')){
  const panel=create('aside','preview')
  const poster=$('.landscape')
  const button=create('label','solid','내 PNG로 보기')
  const input=create('input','')
  input.type='file'
  input.accept='image/png'
  button.append(input)
  const status=span('notice','권장 크기 2048 × 682 px · 내 기기에서만 미리 봅니다.')
  status.setAttribute('role','status')
  const reset=create('a','','시안으로 돌아가기')
  reset.href='./'
  panel.append(button,status,reset)
  document.body.prepend(panel)
  let current
  input.onchange=async()=>{
    const file=input.files[0]
    if(!file)return
    if(file.type!=='image/png'){status.textContent='PNG 파일을 선택해 주세요.';return}
    const next=URL.createObjectURL(file), check=new Image()
    check.src=next
    try{
      await check.decode()
      if(current) URL.revokeObjectURL(current)
      current=next
      poster.src=next
      typist.hidden=true
      scheduleTyping()
      const w=check.naturalWidth,h=check.naturalHeight
      status.textContent=w+' × '+h+' px · '+(Math.abs(w/h-3)<.01?'이 화면에서만 적용됩니다.':'3:1 비율을 권장합니다.')
    }catch{
      URL.revokeObjectURL(next)
      status.textContent='PNG 파일을 읽을 수 없어요.'
    }
  }
}
