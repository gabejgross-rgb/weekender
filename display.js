const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const date=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const price=e=>e.price===0?'Free':e.price==null?'See pricing':'$'+e.price
const link=(url,label)=>/^https:\/\//i.test(url)?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`:''
const map=p=>link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p),'Map')
const textBlock=s=>s?`<p class="notes">${esc(Array.isArray(s)?s.join('\n'):s)}</p>`:''
const timing=e=>[e.dates.map(date).join(' / ')||'Anytime',e.time].filter(Boolean).join(' · ')
function eventDetails(e,actions=""){
  return `<div class="kicker">${esc(e.category)} · ${esc(price(e))}</div>
  <h2>${esc(e.title)}</h2><strong>${esc(timing(e))}</strong><p>${esc(e.place)} · ${map(e.mapPlace||e.place+', NY')}</p>
  ${actions}${textBlock(e.reason)}${textBlock(e.details)}${textBlock(e.priceNote)}${textBlock(e.notes)}
  <p>${[e.travel!=null?e.travel+' min estimated travel':'',e.indoor==null?'':e.indoor?'Indoors':'Outdoors',e.gf?'GF options · confirm with venue':''].filter(Boolean).map(esc).join(' · ')}</p>
  ${e.itinerary?.length?`<h3>Itinerary · ${e.itinerary.length} stops</h3><ol>${e.itinerary.map(s=>`<li><div class="kicker">${esc(s.time)}</div><strong>${esc(s.title)}</strong><div>${esc(s.place)}</div>${textBlock(s.note)}${link(s.url,'Stop details')} ${map(s.mapPlace||s.place+', NY')}</li>`).join('')}</ol>`:''}
  <p>${link(e.source,e.sourceName)} ${(e.links||[]).map(l=>link(l.url,l.label)).join(' ')}</p>
  <small>Reviewed ${esc(e.checked)}</small>`
}
if(typeof module!=="undefined")module.exports={esc,eventDetails,timing}
