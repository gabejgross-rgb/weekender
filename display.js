const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const date=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const price=e=>e.price===0?'Free':e.price==null?'Price unknown':'$'+e.price
const link=(url,label,suffix=' ↗')=>/^https:\/\//i.test(url)?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label+suffix)}</a>`:''
const map=p=>link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p),'Map')
const textBlock=s=>s?`<p class="notes">${esc(Array.isArray(s)?s.join('\n'):s)}</p>`:''
const timing=e=>[e.dates.map(date).join(' / ')||'Anytime',e.time].filter(Boolean).join(' · ')
const sessionClock=new Intl.DateTimeFormat('en-US',{
  hour:'numeric',minute:'numeric',timeZone:'America/New_York',timeZoneName:'short'
})
function sessionTime(value){
  const parts=sessionClock.formatToParts(value)
  const zone=parts.find(part=>part.type==='timeZoneName').value
  const time=parts.filter(part=>part.type!=='timeZoneName').map(part=>part.value).join('')
    .trim().replace(/\s+/g,' ').replace(':00','')
  return {time,zone}
}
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
const {nyDay:sessionDate,regions:displayRegions}=typeof module!=='undefined'?require('./model'):{nyDay,regions}
function sessionRange(day,start,end,withZone=false){
  if(!Number.isFinite(start))return ''
  const begin=sessionTime(start)
  if(!Number.isFinite(end))return begin.time+(withZone?' '+begin.zone:'')
  const finish=sessionTime(end)
  const endDay=sessionDate(end)
  const showZone=begin.zone!==finish.zone
  return (showZone?begin.time+' '+begin.zone:begin.time)+'–'+
    (day===endDay?'':date(endDay)+' ')+finish.time+(showZone||withZone?' '+finish.zone:'')
}
function cardTiming(e){
  const o=e.session
  if(!o)return timing(e)
  const range=o.legacy?e.time:sessionRange(o.date,o.start,o.end)
  const unknowns=[
    !Number.isFinite(o.end)?'End unknown':'',
    o.entry==='unknown'?'Entry policy unconfirmed':''
  ].filter(Boolean).join(' · ')
  const label=availabilityLabel[o.availability]||
    (o.availability==='time-unknown'?(range?'Time unconfirmed':'Time unknown'):unknowns)
  return [date(o.date),range,label].filter(Boolean).join(' · ')
}
function occurrenceDetails(e){
  if(!e.occurrences?.length)return esc(timing(e))
  const ordered=[...e.occurrences].sort((a,b)=>a.date.localeCompare(b.date)||
    (Date.parse(a.start)||Infinity)-(Date.parse(b.start)||Infinity))
  const lines=ordered.map(o=>{
    const range=sessionRange(o.date,Date.parse(o.start),Date.parse(o.end))
    const status=availabilityLabel[o.status]
    return [date(o.date),range||'Time unknown',status].filter(Boolean).join(' · ')
  })
  for(const day of e.dates){
    if(!ordered.some(o=>o.date===day))lines.push([date(day),e.time].filter(Boolean).join(' · '))
  }
  if(e.time&&!lines.some(line=>line.endsWith(' · '+e.time))&&ordered.some(o=>!o.start||!o.end))lines.push(e.time)
  return lines.map(esc).join('<br>')
}
const sentences=typeof Intl.Segmenter==='function'?new Intl.Segmenter('en',{granularity:'sentence'}):null
function excerpt(value){
  const text=(Array.isArray(value)?value.join(' '):value||'').trim()
  if(!text)return []
  return sentences?[...sentences.segment(text)].map(s=>s.segment.trim()):[text]
}
function cardCopy(e){
  const [reason,...remaining]=excerpt(e.reason)
  const notes=excerpt(e.notes)
  const caution=/\b(?:confirm|check|unconfirmed|availability|reserve|optional)\b/i
  const caveat=[...notes,...remaining].find(s=>caution.test(s))||notes[0]||excerpt(e.priceNote)[0]||remaining[0]
  return `${reason?`<p class="reason">${esc(reason)}</p>`:''}
    ${caveat?`<p class="caveat">${esc(caveat)}</p>`:''}`
}
const calendar=typeof module!=='undefined'?require('./calendar'):calendarDrafts
function calendarMenu(e,now){
  const options=calendar.options(e,now)
  if(!options.length)return ''
  const choices=options.map((o,i)=>{
    const d=calendar.draft(e,o,now)
    const range=sessionRange(o.date,o.start,o.end,true)
    const label=esc([o.date&&date(o.date),range,availabilityLabel[o.availability]].filter(Boolean).join(' · '))
    const links=`
      ${d.note?`<small>${esc(d.note)}</small>`:''}
      <div class="calendar-links">
        ${link(d.google,'Google Calendar','')}
        ${link(d.outlook,'Outlook.com','')}
        ${link(d.office,'Microsoft 365','')}
        ${d.ics?`<a href="${esc(d.ics)}" download="weekend-radar-${e.id}-${o.date}.ics">Apple / .ics ↓</a>`:''}
      </div>`
    if(options.length===1)return `<div class="calendar-choice"><strong>${label}</strong>${links}</div>`
    return `<details class="calendar-choice" name="showtime-${e.id}" ${i===0?'open':''}>
      <summary>${label}</summary>${links}</details>`
  }).join('')
  return `<details class="calendar"><summary>Add to calendar</summary>
    <p>Edit the time and details, then add guests in Google Calendar or Outlook before saving.</p>
    ${choices}</details>`
}
function eventDetails(e,actions="",now=new Date()){
  const mapSuffix=displayRegions[e.location]?.mapSuffix||''
  const venueMap=venue=>map(venue.mapPlace||venue.place+mapSuffix)
  return `<div class="kicker">${esc(e.category)} · ${esc(price(e))}</div>
  <h2>${esc(e.title)}</h2><strong>${occurrenceDetails(e)}</strong><p>${esc(e.place)} · ${venueMap(e)}</p>
  ${actions}${calendarMenu(e,now)}${textBlock(e.reason)}${textBlock(e.details)}${textBlock(e.priceNote)}${textBlock(e.notes)}
  <p>${[e.travel!=null?e.travel+' min estimated travel':'',e.indoor==null?'':e.indoor?'Indoors':'Outdoors',e.gf?'GF options · confirm with venue':''].filter(Boolean).map(esc).join(' · ')}</p>
  ${e.itinerary?.length?`<h3>Itinerary · ${e.itinerary.length} stops</h3><ol>${e.itinerary.map(s=>`<li><div class="kicker">${esc(s.time)}</div><strong>${esc(s.title)}</strong><div>${esc(s.place)}</div>${textBlock(s.note)}${link(s.url,'Stop details')} ${venueMap(s)}</li>`).join('')}</ol>`:''}
  <p>${link(e.source,e.sourceName)} ${(e.links||[]).map(l=>link(l.url,l.label)).join(' ')}</p>
  <small>Reviewed ${esc(e.checked)}</small>`
}
if(typeof module!=="undefined")module.exports={esc,eventDetails,timing,cardTiming,cardCopy}
