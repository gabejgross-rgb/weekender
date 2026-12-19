const $=s=>document.querySelector(s)
let events=[], tab='pushed', state={}
try {state=JSON.parse(localStorage.getItem('radar-v1'))||{}}catch{}
state.votes ||= {}
state.top ||= {}
const base=()=>$('#location').value
let inventory=[], archive=[]
const archiveKey='radar-went-v1'
function readArchive(){
  const rows=JSON.parse(localStorage.getItem(archiveKey)||'[]')
  if(!Array.isArray(rows))throw Error('Invalid archive')
  return rows
}
function refreshInventory(){
  today=nyDay(clock)
  try{archive=readArchive()}catch{$('#message').textContent='Archive storage unavailable in this browser.'}
  events=inventory.filter(e=>!expired(e,today)&&!archive.some(a=>a.id===e.id))
  const available=new Set(events.map(e=>e.id))
  for(const location of ['Astoria','Glen Spey']){
    const ids=state.top[location]
    state.top[location]=Array.isArray(ids)?[...new Set(ids)].filter(id=>events.some(e=>e.id===id&&e.location===location)).slice(0,5):[]
  }
  for(const key of Object.keys(state.votes))if(!available.has(parseInt(key,10)))delete state.votes[key]
}
function markWent(id,undo){
  const entry=visible().find(e=>e.id===id)
  if(!entry)return
  if(!undo&&expired(entry,nyDay())){
    $('#message').textContent='The Went window for this idea has closed.'
    return
  }
  const restore=inventory.some(e=>e.id===id&&!expired(e,nyDay()))
  if(undo&&!restore&&!confirm('Delete this archived copy? The original listing is no longer available.'))return
  try{
    const next=readArchive().filter(e=>e.id!==id)
    if(!undo)next.unshift({...entry,archivedAt:new Date().toISOString()})
    localStorage.setItem(archiveKey,JSON.stringify(next))
  }catch{
    $('dialog').close()
    $('#message').textContent='Could not update the archive. Check browser storage and try again.'
    return
  }
  $('dialog').close()
  refreshInventory()
  persist()
  updateFilters()
  render()
  $('#message').textContent=undo?(restore?'Returned to All ideas.':'Removed from Archive.'):'Saved to Archive on this device.'
}
const visible=()=>tab==='archive'?archive:events
const local=()=>visible().filter(e=>e.location===base())
const pickedIds=()=>state.top[base()] ||= []
let clock=new Date(), today=nyDay(clock)
function persist(){
  state.location=base()
  try{localStorage.setItem('radar-v1',JSON.stringify(state))}
  catch{$('#message').textContent='Browser storage is unavailable. Changes last until you reload.'}
}
function controls(e){
  const share=shareExpired(e,nyDay())?'':`<button data-share="${e.id}">Share ↗</button>`
  if(e.archivedAt){
    const current=inventory.some(item=>item.id===e.id&&!expired(item,today))
    return `<div class="actions">${share}<small>Went · Archived ${date(nyDay(new Date(e.archivedAt)))}</small><button data-undo="${e.id}">${current?'Undo Went':'Delete from archive'}</button></div>`
  }
  const picked=pickedIds().includes(e.id)
  return `<div class="actions">
    <button data-top="${e.id}" aria-pressed="${picked}">${picked?'★ In Top 5':'☆ Add to Top 5'}</button>
    ${share}
    <button data-went="${e.id}">Went</button>
    ${picked?`<button data-near="${e.id}">Nearby food (beta)</button>`:''}
    ${picked?['Gabe','Hala'].map(p=>`<button data-vote="${e.id+p}" aria-pressed="${!!state.votes[e.id+p]}">${p} ♥</button>`).join(''):''}
  </div>`
}
function card(e){
  const stopCount=e.itinerary?.length
  return `<article class="idea" data-idea="${e.id}">
    <div class="art">${poster(e)}</div>
    <div class="info"><div class="kicker">${esc(e.category)} <span>·</span> ${esc(price(e))}${stopCount?' · '+stopCount+' stops':''}</div>
    <h2><button data-open="${e.id}">${esc(e.title)}</button></h2>
    <div class="meta">${esc(tab==='archive'?timing(e):cardTiming(e))}</div><div class="venue">${esc(e.place)}</div>
    <div class="line bottom"><button class="more" data-open="${e.id}">${stopCount?'Full itinerary':'View details'} →</button>${controls(e)}</div>
    </div></article>`
}
let active
function detail(e){
  active=e
  $('#detail').innerHTML=eventDetails(e,controls(e))
  if(!$('dialog').open){$('dialog').showModal();$('dialog').scrollTop=0}
}
function render(){
  const f={location:base(),tab,now:clock,top:pickedIds()}
  f.when=$('#when').value; f.sort=$('#sort').value
  const results=collection(visible(),f)
  $('#shareTop').hidden=tab!=='top'||!pickedIds().length
  const pushed=events.filter(e=>e.location===base()&&e.pushedAt).length
  $('#summary').textContent=pushed+' from chats   ·   '+pickedIds().length+' of 5 picked'
  for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===tab)
  $('#count').textContent=results.length+' idea'+(results.length===1?'':'s')+(tab==='top'?' · Selected on this device':'')
  const empty=tab==='archive'&&!local().length?'Mark an idea “Went” to keep its details here on this device.':tab==='top'&&!pickedIds().length?'Choose Add to Top 5 on an idea to put it here.':tab==='pushed'&&!pushed?'No chat pushes here yet. Open All ideas to browse existing listings.':'No matches. Try another date or collection.'
  renderCards(results,empty)
}
function renderCards(results,empty){
  const container=$('#cards')
  const focused=container.contains(document.activeElement)?document.activeElement:null
  const previous=new Map([...container.querySelectorAll('[data-idea]')].map(node=>[node.dataset.idea,node]))
  const focusIndex=[...previous.values()].indexOf(focused?.closest('[data-idea]'))
  const focusLabel=focused&&Object.keys(focused.dataset)[0]
  const focusMatch=focusLabel&&`[data-${focusLabel}="${focused.dataset[focusLabel]}"]`
  const visibleIds=new Set(results.map(e=>String(e.id)))
  for(const [id,node] of previous)if(!visibleIds.has(id))node.remove()
  if(!results.length){
    const placeholder=`<p class="empty">${empty}</p>`
    if(container.innerHTML!==placeholder)container.innerHTML=placeholder
  }else{
    container.querySelector('.empty')?.remove()
    const template=document.createElement('template')
    results.forEach((e,i)=>{
      const html=card(e)
      let node=previous.get(String(e.id))
      if(node?.cardHTML!==html){
        template.innerHTML=html
        const next=template.content.firstElementChild
        next.cardHTML=html
        if(node)node.replaceWith(next)
        node=next
      }
      if(container.children[i]!==node)container.insertBefore(node,container.children[i]||null)
    })
  }
  if(focused&&document.activeElement!==focused){
    const match=focusMatch&&container.querySelector(focusMatch)
    const neighbor=container.children[Math.min(focusIndex,results.length-1)]?.querySelector('[data-open]')
    ;(match||neighbor||$('#when')).focus({preventScroll:true})
  }
}
function changeBase(){
  const city=base()==='Astoria'
  $('#area').textContent=city?'New York City':'Glen Spey'
  $('#view').innerHTML=landscape(city)
  updateFilters()
  $('#food-status').textContent=''
  showFood()
  if($('#weather').open)loadWeather()
  render()
}
function updateFilters(){
  const options=(items,fmt)=>[...new Set(items)].sort().map(v=>`<option value="${esc(v)}">${esc(fmt(v))}</option>`).join('')
  const when=$('#when')
  const selected=when.value
  when.innerHTML='<option value="">All dates</option><option value="weekend">This weekend</option><option value="upcoming">Upcoming</option><option value="past">Past</option>'+options(local().flatMap(e=>e.dates),date)
  if([...when.options].some(o=>o.value===selected))when.value=selected
}
$('#tools').oninput=render
$('#tools').onsubmit=e=>e.preventDefault()
$('#location').onchange=()=>{changeBase();persist()}
$('#close').onclick=()=>$('dialog').close()
document.addEventListener('click',event=>{
  const b=event.target.closest('button')
  if(!b)return
  const d=b.dataset
  if(d.share){
    const e=visible().find(e=>e.id===Number(d.share))
    return sendLink('/.netlify/functions/shared?key=event-'+e.id,e.title)
  }
  if(d.near)return openDining(events.find(e=>e.id===+d.near))
  if(d.went||d.undo)return markWent(Number(d.went||d.undo),!!d.undo)
  if(d.open)return detail(visible().find(e=>e.id===+d.open))
  if(d.tab){tab=d.tab;$('#message').textContent='';updateFilters();render();return}
  if(d.top){
    const next=togglePick(pickedIds(),+d.top,5)
    if(next===pickedIds())return alert('Your Top 5 is full here. Remove one before adding another.')
    state.top[base()]=next
  }
  else if(d.vote)state.votes[d.vote]=!state.votes[d.vote]
  else return
  persist();render()
  if($('dialog').open)detail(active)
})
async function start(){
  try{
    const response=await fetch('events.json',{cache:'no-cache'})
    if(!response.ok)throw Error()
    inventory=await response.json()
    refreshInventory()
    if(state.location==='Glen Spey')$('#location').value=state.location
    persist()
  }catch{
    try{archive=readArchive()}catch{}
    $('#message').textContent='Live listings unavailable. Your local archive is still accessible.'
  }
  if(state.location==='Glen Spey')$('#location').value=state.location
  $('#weekend-date').value=weekendStart(today)
  changeBase()
  syncClock()
}
window.addEventListener('DOMContentLoaded',()=>start().catch(()=>{$('#message').textContent='Could not load ideas. Please refresh to retry.'}))

let dining
async function openDining(e){
  active=null
  const stops=e.itinerary?.length?e.itinerary:[e]
  const city=e.location==='Astoria'
  const panel=document.createElement('section')
  $('#detail').replaceChildren(panel)
  panel.innerHTML=`<div class="kicker">Want to go · Google Maps</div>
    <h2>Food near ${esc(e.title)}</h2>
    ${stops.length>1?`<label>Tour stop<select id="stop">${stops.map((s,i)=>`<option value="${i}">${i+1}. ${esc(s.title)}</option>`).join('')}</select></label>`:''}
    <p id="origin"></p>
    <div class="line foodTools"><input type="search" id="dish" aria-label="Search nearby places" placeholder="Name or address">
    <select id="radius" aria-label="Maximum straight-line distance">${(city?[0.25,0.5,1]:[1,3,5]).map(n=>`<option value="${n}">Within ${n} mi</option>`).join('')}</select></div>
    <p class="meta">Straight-line estimates from this stop. Check the route and opening hours before going.</p>
    <div id="matches" aria-live="polite">Finding saved places…</div>
    <small>Dining snapshot · Dec 18, 2026 · No live sync</small>`
  const dialog=$('dialog')
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
  $('#radius').selectedIndex=2
  const output=$('#matches')
  function update(){
    const stop=stops[Number($('#stop')?.value||0)]
    $('#origin').textContent=stop.place
    if(!stop.point){
      output.textContent='No verified location for this stop. Nearby results are unavailable.'
      return
    }
    const matches=nearbyFood(dining,stop.point,Number($('#radius').value),$('#dish').value)
    output.innerHTML=matches.map(p=>{
      const url='https://www.google.com/maps/dir/?api=1&origin='+stop.point.join(',')+'&destination='+p.point.join(',')+'&travelmode='+(city?'walking':'driving')
      return `<article><strong>${esc(p.name)}</strong> · ${p.miles.toFixed(2)} mi
        <div class="venue">${esc(p.address)}</div>
        ${link(url,city?'Walking route':'Driving route')} · ${map(p.name+' '+(p.address||p.point.join(',')))}</article>`
    }).join('')||'<p>No matching saved dining spots within this distance.</p>'
  }
  try{
    if(!dining){
      const r=await fetch('dining.json',{cache:'no-cache'})
      if(!r.ok)throw Error()
      dining=await r.json()
    }
    if(!panel.isConnected)return
    panel.oninput=update
    update()
  }catch{output.textContent='Could not load saved dining spots. Reopen Nearby food (beta) to retry.'}
}

let clockTimer
function syncClock(){
  clock=new Date()
  clearTimeout(clockTimer)
  clockTimer=setTimeout(syncClock,nextRefresh(inventory,clock)-clock)
  if(today!==nyDay(clock)){
    refreshInventory()
    updateFilters()
  }
  render()
}
window.addEventListener('pageshow',syncClock)
window.addEventListener('focus',syncClock)
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)syncClock()
})
window.addEventListener('storage',e=>{
  if(e.key===archiveKey){refreshInventory();updateFilters();render()}
})

async function sendLink(path,title){
  const url=new URL(path,location.origin).href
  if(navigator.share){
    try{await navigator.share({title,url});return}
    catch(err){if(err.name==='AbortError')return}
  }
  try{
    await navigator.clipboard.writeText(url)
    const notice=document.createElement('div')
    notice.className='copied'
    notice.setAttribute('role','status')
    notice.textContent='Link copied'
    ;(document.querySelector('dialog[open]')||document.body).append(notice)
    setTimeout(()=>notice.remove(),2400)
  }catch{window.prompt('Copy this link',url)}
}
$('#shareSite').onclick=()=>sendLink('/','Weekend Radar')
$('#shareTop').onclick=()=>sendLink('/.netlify/functions/shared?key=top-'+pickedIds().join('-'),'My Top 5 · Weekend Radar')
