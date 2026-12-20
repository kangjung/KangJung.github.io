'use strict'
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const html=document.documentElement, nav=$('#nav'), menu=$('#menu'), blogs=$('.blogs')
const lang=Number(html.lang!=='ko')
const t=(kr,en,ja=en)=>html.lang==='ja'?ja:lang?en:kr
const labels={app:['앱','App'],game:['게임','Game'],sticker:['이모티콘','Emoticon'],tool:['도구','Tool']}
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
function card(item,index,featured=false){
  const link=create('a','card')
  const localized=lang && (item.type==='app'||item.type==='game') && !['city-heist','spin-harvest'].includes(item.slug)
  const url=new URL(item.slug==='kiwi'?'/emoticons/kiwi/':item.url,location.href)
  if(localized || (lang && item.slug==='kiwi'))url.pathname+='en/'
  const internal=url.hostname==='kangjung.github.io'||url.origin===location.origin
  link.href=internal && item.type!=='tool'?url.pathname+url.search+url.hash:url.href
  if(!internal || item.type==='tool')link.target='_blank'
  link.rel='noopener'
  const info=create('div','info'), row=create('div','row')
  row.append(create('h3','',item.title[lang]),span('tag',labels[item.type][lang]))
  const desc=span('caption',item.desc[lang])
  info.append(row,desc)
  if(featured){
    link.classList.add('featured')
    desc.textContent=t('과일 상자 속에 숨고 싶은 키위새의 하루를 24가지 표정과 몸짓으로 그렸어요.','Twenty-four glimpses of a shy little bird who wants to hide in a box of kiwifruit.')
    info.append(span('solid',t('이모티콘 보기','View emoticons')))
  }
  link.append(artwork(item,index<3),info)
  return link
}
function toggle(open){
  nav.classList.toggle('open',open)
  menu.setAttribute('aria-label',open?t('메뉴 닫기','Close menu','メニューを閉じる'):t('메뉴','Menu','メニュー'))
  menu.setAttribute('aria-expanded',String(open))
  menu.querySelector('use').setAttribute('href',open?'#x':'#burger')
  if(!open)blogs.open=false
}
menu.onclick=()=>toggle(!nav.classList.contains('open'))
for(const a of all('nav a,.brand,.sign')) a.addEventListener('click',()=>{
  toggle(false)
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
    $('#copy').textContent=t('복사했어요','Copied','コピーしました')
  }catch{
    const range=new Range()
    range.selectNodeContents(address)
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    $('#copy').textContent=t('선택한 주소 복사','Copy selection','選択範囲をコピー')
  }
  clearTimeout(copyTimer)
  copyTimer=setTimeout(()=>$('#copy').textContent=t('주소 복사','Copy address','アドレスをコピー'),2000)
}
function setTheme(){
  const dark=html.dataset.theme==='dark'
  $('#theme').setAttribute('aria-label',dark?t('밝은 화면으로 전환','Switch to light mode','ライトモード'):t('어두운 화면으로 전환','Switch to dark mode','ダークモード'))
  $('#theme use').setAttribute('href',dark?'#sun':'#moon')
}
$('#theme').onclick=()=>{
  html.dataset.theme=html.dataset.theme==='dark'?'light':'dark'
  try{localStorage.setItem('color-scheme',html.dataset.theme)}catch{}
  setTheme()
}

setTheme()

// Only the selected card participates in a cross-document transition.
function pairWithBanner(event,other){
  if(!event.viewTransition || !other || matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const target=all('a.card').find(card=>card.href===other.url)
  const node=target?.querySelector('.art')||$('.spotlight')
  if(!node)return
  node.style.viewTransitionName='selected-work'
  event.viewTransition.finished.finally(()=>{node.style.viewTransitionName=''})
}
addEventListener('pageswap',e=>pairWithBanner(e,e.activation?.entry))
addEventListener('pagereveal',e=>pairWithBanner(e,window.navigation?.activation?.from))
