const $=s=>document.querySelector(s)
const archiveKey='radar-went-v1'
const inventoryKey='radar-inventory-v1'
const defaultWhen={weekend:'weekend',pushed:'weekend',all:'',top:'',archive:''}
const base=()=>$('#location').value
const timestamp=new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:nyZone})

let tab='weekend', state={}
try{state=JSON.parse(localStorage.getItem('radar-v1'))||{}}catch{}
if(typeof state!=='object'||Array.isArray(state))state={}
state.votes ||= {}
state.top ||= {}
for(const location of regionKeys){
  const ids=state.top[location]
  state.top[location]=Array.isArray(ids)?[...new Set(ids.filter(Number.isSafeInteger))].slice(0,5):[]
}

// Keep existing vote keys local so legacy votes remain readable after a rollback.
const legacyVoters=Object.keys(state.votes).map(key=>key.match(/^\d+([^\d:].*)$/)?.[1]).filter(Boolean)
const voteSlots=[...new Set([...(Array.isArray(state.voteSlots)?state.voteSlots:[]),...legacyVoters.sort()])].slice(0,2)
if(voteSlots.length)state.voteSlots=voteSlots
function voteKey(id,slot){
  return voteSlots[slot-1]?id+voteSlots[slot-1]:id+':'+slot
}

let inventory=[], events=[], archive=[]
let clock=new Date(), today=nyDay(clock)
let loadedAt, loadStatus='loading', refreshing=false, started=false

function readArchive(){
  const rows=JSON.parse(localStorage.getItem(archiveKey)||'[]')
  if(!Array.isArray(rows))throw Error('Invalid archive')
  return rows
}
function refreshInventory(){
  today=nyDay(clock)
  try{archive=readArchive()}catch{$('#message').textContent='Archive storage unavailable in this browser.'}
  const went=new Set(archive.map(e=>e.id))
  events=inventory.filter(e=>!expired(e,today)&&!went.has(e.id))
  // Even a stale plan can be archived. Only prune missing IDs after a successful fetch.
  if(loadStatus!=='ready'&&!went.size)return
  const available=new Set(events.map(e=>e.id))
  for(const location of regionKeys){
    state.top[location]=state.top[location].filter(id=>loadStatus==='ready'
      ?events.some(e=>e.id===id&&e.location===location):!went.has(id))
  }
  for(const key of Object.keys(state.votes)){
    const id=parseInt(key,10)
    if(went.has(id)||loadStatus==='ready'&&!available.has(id))delete state.votes[key]
  }
}
function markWent(id,undo){
  const entry=visible().find(e=>e.id===id)
  if(!entry)return
  const day=nyDay()
  if(!undo&&expired(entry,day)){
    $('#message').textContent='The Went window for this idea has closed.'
    return
  }
  const restore=inventory.some(e=>e.id===id&&!expired(e,day))
  if(undo&&!restore&&loadStatus!=='ready'){
    $('dialog').close()
    $('#message').textContent='Refresh listings to check whether this idea can be restored.'
    return
  }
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
  clock=new Date()
  refreshInventory()
  persist()
  updateFilters()
  syncClock()
  $('#message').textContent=undo?(restore?'Returned to All ideas.':'Removed from Archive.'):'Saved to Archive on this device.'
}
const visible=()=>tab==='archive'?archive:events
const local=()=>visible().filter(e=>e.location===base())
const pickedIds=()=>state.top[base()]
function persist(){
  state.location=base()
  try{localStorage.setItem('radar-v1',JSON.stringify(state))}
  catch{$('#message').textContent='Browser storage is unavailable. Changes last until you reload.'}
}
function controls(e,onCard=false){
  const share=shareExpired(e,today)?'':`<button data-share="${e.id}">Share ↗</button>`
  if(e.archivedAt){
    const current=inventory.some(item=>item.id===e.id&&!expired(item,today))
    const undoLabel=current?'Undo Went':loadStatus==='ready'?'Delete from archive':'Check listing to undo'
    return `<div class="actions">${share}<small>Went · Archived ${date(nyDay(new Date(e.archivedAt)))}</small><button data-undo="${e.id}">${undoLabel}</button></div>`
  }
  const picked=pickedIds().includes(e.id)
  return `<div class="actions">
    <button data-top="${e.id}" aria-pressed="${picked}">${picked?'★ In Top 5':'☆ Add to Top 5'}</button>
    ${onCard&&calendar.options(e,clock).length?`<button data-calendar="${e.id}">Add to calendar</button>`:''}
    ${share}
    <button data-went="${e.id}">Went</button>
    ${picked?`<button data-near="${e.id}">Nearby food (beta)</button>`:''}
    ${picked?voterNames(state).map((name,i)=>`<button data-vote="${e.id}:${i+1}" aria-pressed="${!!state.votes[voteKey(e.id,i+1)]}">${esc(name||'Voter '+(i+1))} ♥</button>`).join(''):''}
  </div>`
}
function card(e){
  const stopCount=e.itinerary?.length
  return `<article class="idea" data-idea="${e.id}">
    <div class="art">${poster(e)}</div>
    <div class="info"><div class="kicker">${esc(e.category)} <span>·</span> ${esc(price(e))}${stopCount?' · '+stopCount+' stops':''}</div>
    <h2><button data-open="${e.id}">${esc(e.title)}</button></h2>
    <div class="meta">${esc(tab==='archive'?timing(e):cardTiming(e))}</div><div class="venue">${esc(e.place)}</div>
    ${cardCopy(e)}
    <div class="line bottom"><button class="more" data-open="${e.id}">${stopCount?'Full itinerary':'View details'} →</button>${controls(e,true)}</div>
    </div></article>`
}

function buttonReference(root,button){
  if(!root.contains(button))return
  const key=Object.keys(button.dataset)[0]
  if(!key)return
  const selector=`[data-${key}="${CSS.escape(button.dataset[key])}"]`
  return {selector,index:[...root.querySelectorAll(selector)].indexOf(button)}
}
function referencedButton(root,reference){
  if(reference)return root.querySelectorAll(reference.selector)[reference.index]
}
let active, dialogOpener
function presentDialog(){
  const dialog=$('dialog')
  if(dialog.open)return
  dialogOpener=buttonReference($('#cards'),document.activeElement)
  dialog.showModal()
  dialog.scrollTop=0
}
function detail(e,showCalendar=false){
  const content=$('#detail')
  const focused=buttonReference(content,document.activeElement)
  active=e
  const expanded=showCalendar||($('dialog').open&&content.querySelector('.calendar')?.open)
  $('.bar strong').textContent=showCalendar?e.title:'Idea details'
  content.innerHTML=eventDetails(e,controls(e),new Date())
  const menu=content.querySelector('.calendar')
  if(menu&&expanded)menu.open=true
  presentDialog()
  if(menu&&showCalendar){
    menu.querySelector('summary').focus({preventScroll:true})
    menu.scrollIntoView({block:'start'})
  }
  if(focused)(referencedButton(content,focused)||$('#close')).focus({preventScroll:true})
}
$('dialog').addEventListener('close',()=>{
  if(dialogOpener)(referencedButton($('#cards'),dialogOpener)||$('#when')).focus({preventScroll:true})
  active=null
  $('.bar strong').textContent='Idea details'
  dialogOpener=null
})
function notice(id,text){
  const node=$(id)
  if(node.textContent!==text)node.textContent=text
  if(id!=='#count')node.hidden=!text
}
function renderFeed(){
  const failed=loadStatus==='stale'||loadStatus==='error'
  const retry=$('#retry-listings')
  const hadFocus=document.activeElement===retry
  retry.hidden=!failed
  retry.setAttribute('aria-disabled',String(refreshing))
  if(hadFocus&&!failed)$('#count').focus({preventScroll:true})
  const text=refreshing?(loadedAt?'Checking for updated listings…':''):
    loadStatus==='stale'?'Could not refresh. Showing saved listings from '+timestamp.format(new Date(loadedAt))+' ET.':
      loadStatus==='error'?'Could not load listings. Your local Archive and picks are still saved.':''
  notice('#feed-status',text)
}
let displayed=[]
function render(){
  const when=$('#when').value
  const f={location:base(),tab,now:clock,top:pickedIds(),when,sort:$('#sort').value}
  const results=collection(visible(),f)
  displayed=results
  const pending=!loadedAt&&loadStatus==='loading'&&tab!=='archive'
  const unavailable=loadStatus==='error'&&tab!=='archive'
  $('#shareTop').hidden=tab!=='top'||!pickedIds().length
  $('#voters').hidden=tab!=='top'
  if(tab!=='top')$('#voter-notice').hidden=true
  const pushed=events.filter(e=>e.location===base()&&e.pushedAt).length
  notice('#summary',pickedIds().length+' of 5 picked')
  for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===tab)
  const activeFilter=when&&when!==defaultWhen[tab]?$('#when').selectedOptions[0]?.textContent:''
  const count=results.length+' idea'+(results.length===1?'':'s')+(activeFilter?' · '+activeFilter:'')
  notice('#count',pending?'Loading listings…':unavailable?'Listings unavailable':count)
  renderFeed()
  const empty=tab==='archive'&&!local().length?'Mark an idea “Went” to keep its details on this device.':
    tab==='top'&&!pickedIds().length?'Choose Add to Top 5 on an idea to put it here.':
    tab==='pushed'&&!pushed?'No ideas from chats for this location yet.':
    tab==='weekend'&&!local().length?'No listings for '+regions[base()].label+' yet.':
    when==='past'?'No past ideas in the Went window.':
    when?'No eligible ideas for this date selection.':'No ideas in this collection.'
  renderCards(results,pending||unavailable?'':empty)
  const browse=local().length>0&&(tab!=='all'||!!when)
  const thin=!pending&&!unavailable&&['weekend','pushed','all'].includes(tab)&&results.length<3
  const coverage=thin?`<p class="coverage">${browse
    ?'<button data-browse>Browse all ideas</button>'
    :'Ask in chat for fresh ideas around '+regions[base()].weatherTown+'.'}</p>`:''
  const more=$('#coverage')
  if(more.coverageHTML!==coverage){
    more.coverageHTML=coverage
    more.innerHTML=coverage
  }
}
function renderCards(results,empty){
  const container=$('#cards')
  const focused=container.contains(document.activeElement)?document.activeElement:null
  const focusRef=focused&&buttonReference(container,focused)
  const previous=new Map([...container.querySelectorAll('[data-idea]')].map(node=>[node.dataset.idea,node]))
  const focusIndex=[...previous.values()].indexOf(focused?.closest('[data-idea]'))
  const visibleIds=new Set(results.map(e=>String(e.id)))
  for(const [id,node] of previous)if(!visibleIds.has(id))node.remove()
  if(!results.length){
    const placeholder=empty?`<p class="empty">${empty}</p>`:''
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
    const match=referencedButton(container,focusRef)
    const neighbor=container.children[Math.min(focusIndex,results.length-1)]?.querySelector('[data-open]')
    ;(match||neighbor||$('#when')).focus({preventScroll:true})
  }
}
function changeBase(){
  const region=regions[base()]
  $('#area').textContent=region.label
  $('#view').innerHTML=landscape(region.scene)
  updateFilters()
  $('#food-status').textContent=''
  showFood()
  if($('#weather').open)loadWeather()
  syncClock()
}
function updateFilters(){
  const labels={'':'All dates',weekend:'This weekend',upcoming:'Upcoming',past:'Past · mark Went'}
  const options=tab==='weekend'?['weekend']:tab==='archive'?['']:['','weekend','upcoming','past']
  const days=new Set(local().flatMap(e=>tab==='archive'?e.dates:[
    ...e.dates,...(e.occurrences||[]).filter(o=>o.end).map(o=>nyDay(new Date(Date.parse(o.end)-1)))
  ]))
  const weekend=weekendDays(today)
  const dates=[...days].filter(day=>{
    if(tab==='archive')return true
    if(tab==='weekend')return weekend.includes(day)
    return day>=today
  }).sort()
  for(const day of dates)labels[day]=date(day)
  options.push(...dates)
  const when=$('#when')
  const next=options.map(v=>`<option value="${esc(v)}">${esc(labels[v])}</option>`).join('')
  if(when.innerHTML!==next)when.innerHTML=next
  const preferred=state.when
  const compatible=options.includes(preferred)
  const selected=compatible?preferred:defaultWhen[tab]
  when.value=selected
  const saved=(preferred&&labels[preferred])||(/^\d{4}-\d{2}-\d{2}$/.test(preferred)?date(preferred):'')
  notice('#filter-notice',saved&&!compatible&&(loadedAt||tab==='archive')
    ?`${saved} is unavailable in this view. Showing ${labels[selected].toLowerCase()}.`:'')
}
$('#tools').onchange=e=>{
  if(e.target===$('#when')){
    state.when=$('#when').value
    updateFilters()
  }else state.sort=$('#sort').value
  persist()
  syncClock()
}
$('#tools').onsubmit=e=>e.preventDefault()
const nameFields=[$('#voter-first'),$('#voter-second'),$('#voter-third')]
function fillNames(names){
  nameFields.forEach((field,i)=>{
    field.value=names[i]||''
    field.setCustomValidity('')
  })
}
function setupVoters(){
  if(!location.hash.startsWith('#voters='))return
  const proposal=new URLSearchParams(location.hash.slice(1)).get('voters')
  history.replaceState(history.state,'',location.pathname+location.search)
  const names=voterNames(state,proposal)
  if(!names)return
  // A setup link only suggests labels. Save explicitly on this browser.
  document.querySelector('[data-tab="top"]').click()
  fillNames(names)
  $('#voters').open=true
  $('#voter-form button').focus()
}
window.addEventListener('hashchange',setupVoters)
$('#voter-form').onsubmit=event=>{
  event.preventDefault()
  const names=nameFields.map(field=>field.value.trim())
  if(!names[2])names.pop()
  const normalized=names.map(name=>name.toLowerCase())
  const invalid=normalized.findIndex((name,i)=>!name||normalized.indexOf(name)!==i)
  if(invalid!==-1){
    const field=nameFields[invalid]
    field.setCustomValidity('Enter a different name for each voter.')
    field.reportValidity()
    return
  }
  state.voterNames=names
  persist()
  $('#voters').open=false
  $('#voters summary').focus()
  notice('#voter-notice','Voter names updated.')
  render()
}
$('#voter-form').oninput=()=>nameFields.forEach(field=>field.setCustomValidity(''))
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
  if(d.open||d.calendar){
    const e=displayed.find(e=>e.id===Number(d.open||d.calendar))
    if(e)detail(e,!!d.calendar)
    return
  }
  if(d.tab||'browse' in d){
    tab=d.tab||'all'
    if('browse' in d){
      delete state.when
      persist()
      document.querySelector('[data-tab="all"]').focus({preventScroll:true})
    }
    $('#message').textContent=''
    updateFilters()
    syncClock()
    return
  }
  if(d.top){
    const next=togglePick(pickedIds(),+d.top,5)
    if(next===pickedIds())return alert('Your Top 5 is full here. Remove one before adding another.')
    state.top[base()]=next
  }else if(d.vote){
    const [id,slot]=d.vote.split(':')
    const key=voteKey(id,slot)
    state.votes[key]=!state.votes[key]
  }else return
  persist()
  syncClock()
  if($('dialog').open&&active)detail(active)
})
async function loadListings(){
  if(refreshing)return
  refreshing=true
  render()
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),10000)
  try{
    const response=await fetch('events.json',{cache:'no-cache',signal:controller.signal})
    if(!response.ok)throw Error('Listings unavailable')
    const items=await response.json()
    if(!validInventory(items))throw Error('Invalid listings')
    inventory=items
    loadedAt=new Date().toISOString()
    loadStatus='ready'
    try{localStorage.setItem(inventoryKey,JSON.stringify({items,loadedAt}))}catch{}
  }catch{
    loadStatus=loadedAt?'stale':'error'
  }finally{
    clearTimeout(timeout)
    refreshing=false
  }
  clock=new Date()
  refreshInventory()
  if(loadStatus==='ready')persist()
  updateFilters()
  syncClock()
}
$('#retry-listings').onclick=loadListings
function start(){
  const selector=$('#location')
  for(const key of regionKeys)selector.add(new Option(regions[key].label,key))
  if(regionKeys.includes(state.location))selector.value=state.location
  const sort=$('#sort')
  if([...sort.options].some(option=>option.value===state.sort))sort.value=state.sort
  try{
    const snapshot=JSON.parse(localStorage.getItem(inventoryKey)||'null')
    if(validInventory(snapshot?.items)&&Number.isFinite(Date.parse(snapshot.loadedAt))){
      inventory=snapshot.items
      loadedAt=snapshot.loadedAt
    }
  }catch{}
  refreshInventory()
  $('#weekend-date').value=weekendStart(today)
  started=true
  changeBase()
  fillNames(voterNames(state))
  setupVoters()
  loadListings()
}
window.addEventListener('DOMContentLoaded',start)

let dining
async function openDining(e){
  active=null
  const stops=e.itinerary?.length?e.itinerary:[e]
  const {walking}=regions[e.location]
  const panel=document.createElement('section')
  $('#detail').replaceChildren(panel)
  panel.innerHTML=`<div class="kicker">Nearby food</div>
    <h2>Food near ${esc(e.title)}</h2>
    ${stops.length>1?`<label>Tour stop<select id="stop">${stops.map((s,i)=>`<option value="${i}">${i+1}. ${esc(s.title)}</option>`).join('')}</select></label>`:''}
    <p id="origin"></p>
    <div class="line foodTools"><input type="search" id="dish" aria-label="Search nearby places" placeholder="Name or address">
    <select id="radius" aria-label="Maximum straight-line distance">${(walking?[0.25,0.5,1]:[1,3,5]).map(n=>`<option value="${n}">Within ${n} mi</option>`).join('')}</select></div>
    <p class="meta">Straight-line estimates from this stop. Check the route and opening hours before going.</p>
    <div id="matches" aria-live="polite">Finding saved places…</div>
    <small>Dining snapshot · Dec 18, 2026 · No live sync</small>`
  presentDialog()
  $('dialog').scrollTop=0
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
      const url='https://www.google.com/maps/dir/?api=1&origin='+stop.point.join(',')+'&destination='+p.point.join(',')+'&travelmode='+(walking?'walking':'driving')
      return `<article><strong>${esc(p.name)}</strong> · ${p.miles.toFixed(2)} mi
        <div class="venue">${esc(p.address)}</div>
        ${link(url,walking?'Walking route':'Driving route')} · ${map(p.name+' '+(p.address||p.point.join(',')))}</article>`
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
  if(!started)return
  const previous=clock
  clock=new Date()
  clearTimeout(clockTimer)
  clockTimer=setTimeout(syncClock,nextRefresh(inventory,clock)-clock)
  if(today!==nyDay(clock)){
    refreshInventory()
    if(loadStatus==='ready')persist()
    updateFilters()
  }
  render()
  if(active&&$('dialog').open&&nextRefresh([active],previous)<=clock)detail(active)
}
window.addEventListener('pageshow',syncClock)
window.addEventListener('focus',syncClock)
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)syncClock()
})
window.addEventListener('storage',e=>{
  if(e.key===archiveKey){
    refreshInventory()
    if(loadStatus==='ready')persist()
    updateFilters()
    syncClock()
  }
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
