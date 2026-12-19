const nyZone='America/New_York'
const nyLocal=new Intl.DateTimeFormat('sv-SE',{
  timeZone:nyZone,year:'numeric',month:'2-digit',day:'2-digit',
  hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
})
const fridayStartHour=17

// Locale punctuation varies between browsers. Compare the New York wall clock by field.
function localTimestamp(instant){
  const fields={}
  for(const {type,value} of nyLocal.formatToParts(instant)){
    if(type!=='literal')fields[type]=value
  }
  return `${fields.year}-${fields.month}-${fields.day}T${fields.hour}:${fields.minute}:${fields.second}`
}

function addDays(day,days){
  return new Date(Date.parse(day)+days*86400000).toISOString().slice(0,10)
}

// Used for midnight and Friday evening, which are outside the New York DST transition hour.
function nyBoundary(day,hour=0){
  const wallTime=Date.parse(day+'T'+String(hour).padStart(2,'0')+':00Z')
  const sameDayInNY=wallTime+6*3600000
  const offset=Date.parse(localTimestamp(sameDayInNY)+'Z')-sameDayInNY
  return wallTime-offset
}
function validOccurrenceTime(value){
  if(typeof value!=='string')return false
  const match=/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2})(?:\.\d{1,3})?)?[+-]\d{2}:\d{2}$/.exec(value)
  const instant=Date.parse(value)
  return !!match&&Number.isFinite(instant)&&
    localTimestamp(instant)===match[1]+':'+(match[2]||'00')
}
function dateWindow(when,today,fridayHour){
  if(when==='upcoming')return {from:-Infinity,until:Infinity,first:today,last:'9999-12-31'}
  const weekend=when==='weekend'
  const first=weekend?addDays(weekendStart(today),-1):when
  const last=weekend?addDays(first,2):first
  return {first,last,from:nyBoundary(first,weekend?fridayHour:0),until:nyBoundary(addDays(last,1))}
}
function sessions(event,now,today){
  const known=event.occurrences||[]
  const legacy=event.dates.filter(day=>!known.some(o=>o.date===day)).map(date=>({date,legacy:true}))
  return [...known,...legacy].map(o=>{
    const start=Date.parse(o.start)
    const end=Date.parse(o.end)
    let availability=o.status
    if(!availability||availability==='scheduled'){
      if(end<=now)availability='finished'
      else if(start<=now){
        if(!Number.isFinite(end))availability='end-unknown'
        else if(o.entry==='drop-in')availability='ongoing'
        else availability=o.entry==='timed'?'started':'entry-unknown'
      }else if(o.date<today&&!Number.isFinite(start))availability='past'
      else availability=Number.isFinite(start)?'scheduled':'time-unknown'
    }
    return {...o,availability,start,end}
  }).sort(compareSessions)
}
function compareSessions(a,b){
  const byDate=a.date.localeCompare(b.date)
  if(Number.isFinite(a.start)&&Number.isFinite(b.start))return a.start-b.start
  return byDate||Number.isFinite(b.start)-Number.isFinite(a.start)
}
function usable(o){
  return ['scheduled','ongoing','time-unknown'].includes(o.availability)
}
function overlaps(o,window,now){
  if(o.availability==='time-unknown')return o.date>=window.first&&o.date<=window.last
  if(now>=window.until)return false
  const lower=Math.max(window.from,now)
  return o.start<window.until&&(o.start>=lower||o.entry==='drop-in'&&o.end>lower)
}
function collection(items,f) {
  const now=+(f.now??new Date())
  const today=nyDay(new Date(now))
  const window=f.when&&f.when!=='past'?dateWindow(f.when,today,f.fridayHour??fridayStartHour):null
  const number=(e,key)=>e[key]??Infinity
  const stamp=e=>Date.parse(e.archivedAt||e.pushedAt||e.checked)
  const sort={
    name:(a,b)=>a.title.localeCompare(b.title),
    price:(a,b)=>number(a,'price')-number(b,'price'),
    travel:(a,b)=>number(a,'travel')-number(b,'travel'),
    recent:(a,b)=>stamp(b)-stamp(a),
    date:(a,b)=>a.session&&b.session?compareSessions(a.session,b.session):Number(!!b.session)-Number(!!a.session)
  }
  const matches=items.filter(e=>{
    if(e.location!==f.location) return false
    if(f.tab==='pushed'&&!e.pushedAt) return false
    if(f.tab==='top'&&!f.top.includes(e.id)) return false
    if(f.kind && e.category!==f.kind) return false
    if(f.cost!=null && f.cost!=='' && number(e,'price')>Number(f.cost)) return false
    if(f.travel!=null && f.travel!=='' && number(e,'travel')>Number(f.travel)) return false
    if(f.indoor&&!e.indoor || f.verified&&!e.gf) return false
    return !f.query || JSON.stringify([e.title,e.place,e.reason,e.category,e.details,e.itinerary,e.notes,e.tags,e.sourceName]).toLowerCase().includes(f.query.trim().toLowerCase())
  })
  const results=[]
  for(const event of matches){
    const rows=sessions(event,now,today)
    let session
    if(window)session=rows.find(o=>usable(o)&&overlaps(o,window,now))
    else if(f.when==='past')session=rows.findLast(o=>o.availability==='past'||
      ['finished','started','entry-unknown','end-unknown'].includes(o.availability))
    else session=rows.find(usable)||rows.at(-1)
    if(!f.when||session)results.push({...event,session})
  }
  return results.sort((a,b)=> (sort[f.sort||'date'](a,b)||0)||
    Number(!!b.pushedAt)-Number(!!a.pushedAt)||a.id-b.id)
}
function nextRefresh(items,clock){
  const now=+clock
  let next=nyBoundary(addDays(nyDay(new Date(now)),1))
  for(const event of items){
    for(const o of event.occurrences||[]){
      for(const value of [o.start,o.end]){
        const instant=Date.parse(value)
        if(instant>now&&instant<next)next=instant
      }
    }
  }
  return next
}
function togglePick(ids,id,limit=Infinity) {
  if(ids.includes(id))return ids.filter(n=>n!==id)
  return ids.length<limit?[...ids,id]:ids
}
if(typeof module!=='undefined')module.exports={collection,togglePick,nextRefresh,validOccurrenceTime,nyZone}

function nearbyFood(places,point,radius,query=''){
  if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))return []
  const [lat,lon]=point
  const rad=Math.PI/180
  return places.filter(p=>[p.name,p.address].join(' ').toLowerCase().includes(query.toLowerCase().trim()))
    .map(p=>{
      const [a,b]=p.point
      const h=Math.sin((a-lat)*rad/2)**2+
        Math.cos(lat*rad)*Math.cos(a*rad)*Math.sin((b-lon)*rad/2)**2
      return {...p,miles:7918*Math.asin(Math.sqrt(h))}
    }).filter(p=>p.miles<=radius).sort((a,b)=>a.miles-b.miles)
}
if(typeof module!=='undefined')module.exports.nearbyFood=nearbyFood

// The input is a New York calendar date. Sunday still belongs to this weekend.
function weekendStart(today){
  const day=new Date(today+'T12:00:00Z')
  const weekday=day.getUTCDay()
  day.setUTCDate(day.getUTCDate()+(weekday===0?-1:6-weekday))
  return day.toISOString().slice(0,10)
}
if(typeof module!=='undefined')module.exports.weekendStart=weekendStart

function nyDay(now=new Date()){
  return localTimestamp(now).slice(0,10)
}
function expired(event,day){
  if(!event.dates.length)return false
  const last=[...event.dates].sort().at(-1)
  return Date.parse(day)-Date.parse(last)>=2*86400000
}
if(typeof module!=='undefined')Object.assign(module.exports,{expired,nyDay})

function shareExpired(e,day){
  return e.dates.length>0 && Date.parse(day)-Date.parse([...e.dates].sort().at(-1))>30*86400000
}
if(typeof module!=='undefined')module.exports.shareExpired=shareExpired
