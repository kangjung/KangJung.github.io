'use strict'
const allWorks=JSON.parse($('#works-data').textContent)
const catalog=allWorks.filter(item=>item.visible)
const grid=$('.grid'), more=$('#more')
let type='all', limit=6
const routes={work:'all',apps:'app',games:'game',emoticons:'sticker',tools:'tool',stickers:'sticker'}
const words=all('[data-en]').map(node=>[node,node.textContent])
function render(append=false){
  for(const b of all('[data-type]'))b.hidden=b.dataset.type!=='all'&&!catalog.some(item=>item.type===b.dataset.type)
  $('nav a[href=\"#emoticons\"]').hidden=!catalog.some(item=>item.type==='sticker')
  const list=catalog.filter(c=>type==='all'||c.type===type)
  const end=Math.min(list.length,limit)
  if(!append)grid.replaceChildren()
  const first=grid.children.length
  if(!list.length)grid.append(create('p','caption',t('표시할 작품이 없습니다.','No items to show.')))
  for(let i=first;i<end;i++)grid.append(card(list[i],i,type==='sticker'))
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
  if(id==='kiwi'){location.replace('/emoticons/kiwi/'+(lang?'en/':''));return}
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
for(const a of all('nav a,.brand,.sign')) a.addEventListener('click',()=>{
  if(a.hash&&a.hash===location.hash)visit()
})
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
