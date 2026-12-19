const $=s=>document.querySelector(s)
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
let events=[], tab='pushed', state={}
try {state=JSON.parse(localStorage.getItem('radar-v1'))||{}}catch{}
state.saved=Array.isArray(state.saved)?state.saved:[]
state.votes ||= {}
state.top ||= {}
const base=()=>$('#location').value
const local=()=>events.filter(e=>e.location===base())
const pickedIds=()=>state.top[base()] ||= []
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date())
const date=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const price=e=>e.price===0?'Free':e.price==null?'See pricing':'$'+e.price
const link=(url,label)=>/^https:\/\//i.test(url)?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`:''
const map=p=>link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p),'Map')
const textBlock=s=>s?`<p class="notes">${esc(Array.isArray(s)?s.join('\n'):s)}</p>`:''
function persist(){
  state.location=base()
  try{localStorage.setItem('radar-v1',JSON.stringify(state))}
  catch{$('#message').textContent='Browser storage is unavailable. Changes last until you reload.'}
}
function controls(e){
  const picked=pickedIds().includes(e.id), saved=state.saved.includes(e.id)
  return `<div class="actions">
    <button data-top="${e.id}" aria-pressed="${picked}">${picked?'★ In Top 5':'☆ Add to Top 5'}</button>
    <button data-save="${e.id}" aria-pressed="${saved}">${saved?'✓ Saved':'Save'}</button>
    ${saved?['Gabe','Hala'].map(p=>`<button data-vote="${e.id+p}" aria-pressed="${!!state.votes[e.id+p]}">${p} ♥</button>`).join(''):''}
  </div>`
}
const timing=e=>[e.dates.map(date).join(' / ')||'Anytime',e.time].filter(Boolean).join(' · ')
function card(e){
  const stopCount=e.itinerary?.length
  return `<article class="idea">
    <div class="art">${poster(e)}</div>
    <div class="info"><div class="kicker">${esc(e.category)} <span>·</span> ${esc(price(e))}${stopCount?' · '+stopCount+' stops':''}</div>
    <h2><button data-open="${e.id}">${esc(e.title)}</button></h2>
    <div class="meta">${esc(timing(e))}</div><div class="venue">${esc(e.place)}</div>
    <div class="line bottom"><button class="more" data-open="${e.id}">${stopCount?'Full itinerary':'View details'} →</button>${controls(e)}</div>
    </div></article>`
}
let active
function detail(e){
  active=e
  $('#detail').innerHTML=`<div class="kicker">${esc(e.category)} · ${esc(price(e))}</div>
  <h2>${esc(e.title)}</h2><strong>${esc(timing(e))}</strong><p>${esc(e.place)} · ${map(e.mapPlace||e.place+', NY')}</p>
  ${controls(e)}${textBlock(e.reason)}${textBlock(e.details)}${textBlock(e.priceNote)}${textBlock(e.notes)}
  <p>${[e.travel!=null?e.travel+' min estimated travel':'',e.indoor==null?'':e.indoor?'Indoors':'Outdoors',e.gf?'GF options · confirm with venue':''].filter(Boolean).map(esc).join(' · ')}</p>
  ${e.itinerary?.length?`<h3>Itinerary · ${e.itinerary.length} stops</h3><ol>${e.itinerary.map(s=>`<li><div class="kicker">${esc(s.time)}</div><strong>${esc(s.title)}</strong><div>${esc(s.place)}</div>${textBlock(s.note)}${link(s.url,'Stop details')} ${map(s.mapPlace||s.place+', NY')}</li>`).join('')}</ol>`:''}
  <p>${link(e.source,e.sourceName)} ${(e.links||[]).map(l=>link(l.url,l.label)).join(' ')}</p>
  <small>Reviewed ${esc(e.checked)}${e.pushedAt?' · From chat '+esc(e.pushedAt.slice(0,10)):''}</small>`
  if(!$('dialog').open){$('dialog').showModal();$('dialog').scrollTop=0}
}
function render(){
  const f={location:base(),tab,today,saved:state.saved,top:pickedIds()}
  for(const key of ['query','kind','when','cost','travel','sort'])f[key]=$('#'+key).value
  for(const key of ['indoor','verified'])f[key]=$('#'+key).checked
  const results=collection(events,f)
  const pushed=local().filter(e=>e.pushedAt).length
  $('#summary').textContent=pushed+' from chats   ·   '+pickedIds().length+' of 5 picked'
  for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===tab)
  const n=[f.cost,f.travel,f.indoor,f.verified].filter(Boolean).length
  $('#filters').textContent='Filters'+(n?' ('+n+')':'')
  $('#count').textContent=results.length+' idea'+(results.length===1?'':'s')+(tab==='top'?' · Selected on this device':'')
  const empty=tab==='top'&&!pickedIds().length?'Choose Add to Top 5 on an idea to put it here.':tab==='pushed'&&!pushed?'No chat pushes here yet. Open All ideas to browse existing listings.':'No matches. Try clearing your filters or choosing another collection.'
  $('#cards').innerHTML=results.map(card).join('')||`<p class="empty">${empty}</p>`
}
function changeBase(){
  const city=base()==='Astoria'
  $('#area').textContent=city?'New York City':'Glen Spey'
  $('#view').innerHTML=landscape(city)
  const options=(items,fmt)=>[...new Set(items)].sort().map(v=>`<option value="${esc(v)}">${esc(fmt(v))}</option>`).join('')
  $('#kind').innerHTML='<option value="">All categories</option>'+options(local().map(e=>e.category),x=>x)
  $('#when').innerHTML='<option value="">All dates</option><option value="upcoming">Upcoming</option><option value="past">Past</option>'+options(local().flatMap(e=>e.dates),date)
  $('#tools').reset()
  $('#food-status').textContent=''
  showFood()
  if($('#weather').open)loadWeather()
  render()
}
$('#tools').oninput=render
$('#tools').onsubmit=e=>e.preventDefault()
$('#location').onchange=()=>{changeBase();persist()}
$('#reset').onclick=()=>{$('#tools').reset();render()}
$('#filters').onclick=()=>{$('#extra').hidden=!$('#extra').hidden;$('#filters').setAttribute('aria-expanded',!$('#extra').hidden)}
$('#close').onclick=()=>$('dialog').close()
document.addEventListener('click',event=>{
  const b=event.target.closest('button')
  if(!b)return
  const d=b.dataset
  if(d.open)return detail(events.find(e=>e.id===+d.open))
  if(d.tab){tab=d.tab;$('#tools').reset();render();return}
  if(d.top){
    const next=togglePick(pickedIds(),+d.top,5)
    if(next===pickedIds())return alert('Your Top 5 is full here. Remove one before adding another.')
    state.top[base()]=next
  }else if(d.save)state.saved=togglePick(state.saved,+d.save)
  else if(d.vote)state.votes[d.vote]=!state.votes[d.vote]
  else return
  persist();render()
  if($('dialog').open)detail(active)
})
async function start(){
  const response=await fetch('events.json',{cache:'no-cache'})
  if(!response.ok)throw Error('Inventory unavailable')
  events=await response.json()
  if(state.location==='Glen Spey')$('#location').value=state.location
  for(const location of ['Astoria','Glen Spey']){
    const ids=state.top[location]
    state.top[location]=Array.isArray(ids)?[...new Set(ids)].filter(id=>events.some(e=>e.id===id&&e.location===location)).slice(0,5):[]
  }
  $('#weekend-date').value=today
  changeBase()
}
window.addEventListener('DOMContentLoaded',()=>start().catch(()=>{$('#message').textContent='Could not load ideas. Please refresh to retry.'}))
