const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const date=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const price=e=>e.price===0?'Free':e.price==null?'See pricing':'$'+e.price
const link=(url,label)=>/^https:\/\//i.test(url)?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`:''
const map=p=>link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p),'Map')
const textBlock=s=>s?`<p class="notes">${esc(Array.isArray(s)?s.join('\n'):s)}</p>`:''
const timing=e=>[e.dates.map(date).join(' / ')||'Anytime',e.time].filter(Boolean).join(' · ')
const sessionClock=new Intl.DateTimeFormat('en-US',{
  hour:'numeric',minute:'numeric',timeZone:'America/New_York'
})
const sessionTime=value=>sessionClock.format(value).replace(':00','')
const availabilityLabel={
  ongoing:'Happening now · Drop in',
  started:'Started · Check admission',
  'entry-unknown':'Started · Entry unconfirmed',
  'end-unknown':'Started · End unknown',
  finished:'Finished',
  past:'Past date',
  cancelled:'Cancelled',
  'sold-out':'Sold out'
}
const sessionDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format
function sessionRange(day,start,end){
  if(!Number.isFinite(start))return ''
  if(!Number.isFinite(end))return sessionTime(start)
  const endDay=sessionDate(end)
  return sessionTime(start)+'–'+(day===endDay?'':date(endDay)+' ')+sessionTime(end)
}
function cardTiming(e){
  const o=e.session
  if(!o)return timing(e)
  const range=o.legacy?e.time:sessionRange(o.date,o.start,o.end)
  const label=availabilityLabel[o.availability]||
    (o.availability==='time-unknown'?(range?'Time unconfirmed':'Time unknown'):
      Number.isFinite(o.end)?'':'End unknown')
  return [date(o.date),range,label].filter(Boolean).join(' · ')
}
function occurrenceDetails(e){
  if(!e.occurrences?.length)return ''
  const ordered=[...e.occurrences].sort((a,b)=>a.date.localeCompare(b.date)||
    (Date.parse(a.start)||Infinity)-(Date.parse(b.start)||Infinity))
  return `<p class="notes">${ordered.map(o=>{
    const range=sessionRange(o.date,Date.parse(o.start),Date.parse(o.end))
    return [date(o.date),range||'Time unknown',availabilityLabel[o.status]].filter(Boolean).map(esc).join(' · ')
  }).join('\n')}</p>`
}
function eventDetails(e,actions=""){
  return `<div class="kicker">${esc(e.category)} · ${esc(price(e))}</div>
  <h2>${esc(e.title)}</h2><strong>${esc(timing(e))}</strong>${occurrenceDetails(e)}<p>${esc(e.place)} · ${map(e.mapPlace||e.place+', NY')}</p>
  ${actions}${textBlock(e.reason)}${textBlock(e.details)}${textBlock(e.priceNote)}${textBlock(e.notes)}
  <p>${[e.travel!=null?e.travel+' min estimated travel':'',e.indoor==null?'':e.indoor?'Indoors':'Outdoors',e.gf?'GF options · confirm with venue':''].filter(Boolean).map(esc).join(' · ')}</p>
  ${e.itinerary?.length?`<h3>Itinerary · ${e.itinerary.length} stops</h3><ol>${e.itinerary.map(s=>`<li><div class="kicker">${esc(s.time)}</div><strong>${esc(s.title)}</strong><div>${esc(s.place)}</div>${textBlock(s.note)}${link(s.url,'Stop details')} ${map(s.mapPlace||s.place+', NY')}</li>`).join('')}</ol>`:''}
  <p>${link(e.source,e.sourceName)} ${(e.links||[]).map(l=>link(l.url,l.label)).join(' ')}</p>
  <small>Reviewed ${esc(e.checked)}</small>`
}
if(typeof module!=="undefined")module.exports={esc,eventDetails,timing,cardTiming}
