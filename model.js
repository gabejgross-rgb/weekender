// Keys are persisted in listings, archive snapshots, restaurant imports and local picks.
const regions={
  Astoria:{
    label:'New York City',scene:'city',mapSuffix:', NY',
    weatherTown:'Astoria',coordinates:[40.7644,-73.9235],walking:true
  },
  'Glen Spey':{
    label:'Glen Spey',scene:'hills',mapSuffix:', NY',
    weatherTown:'Glen Spey',coordinates:[41.477,-74.815],walking:false
  },
  'DC/NoVA':{
    label:'DC/NoVA',scene:'dc',mapSuffix:'',
    weatherTown:'Herndon, VA',coordinates:[38.9696,-77.3861],walking:false
  }
}
const regionKeys=Object.keys(regions)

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
function weekendDays(today){
  const saturday=weekendStart(today)
  return [addDays(saturday,-1),saturday,addDays(saturday,1)].filter(day=>day>=today)
}
function dateWindow(when,today,fridayHour,tab){
  if(when==='upcoming')return {from:-Infinity,until:Infinity,first:today,last:'9999-12-31'}
  const saturday=weekendStart(today)
  const friday=addDays(saturday,-1)
  const sunday=addDays(saturday,1)
  const weekend=when==='weekend'
  const first=weekend?friday:when
  const last=weekend?sunday:when
  const hour=first===friday&&(weekend||tab==='weekend')?fridayHour:0
  return {first,last,from:nyBoundary(first,hour),until:nyBoundary(addDays(last,1))}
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
  const window=f.tab!=='archive'&&f.when&&f.when!=='past'?
    dateWindow(f.when,today,f.fridayHour??fridayStartHour,f.tab):null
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
    if(f.tab==='archive'&&f.when)session=rows.find(o=>o.date===f.when)
    else if(window)session=rows.find(o=>usable(o)&&overlaps(o,window,now))
    else if(f.when==='past')session=rows.findLast(o=>
      ['past','finished','started','entry-unknown','end-unknown'].includes(o.availability))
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
// Display labels are independent of the keys used for old and new votes.
function voterNames(state,proposal){
  const clean=value=>typeof value==='string'?value.trim():''
  const current=[0,1].map(i=>clean(state.voterNames?.[i])||clean(state.voteSlots?.[i]))
  const third=clean(state.voterNames?.[2])
  if(third)current.push(third)
  if(proposal===undefined)return current
  const names=proposal.split(',').map(clean)
  // Opening an older two-name setup link must not disable an existing third voter.
  if(names.length===2&&third)names.push(third)
  if(names.length<2||names.length>3||names.some(name=>!name||name.length>24||/[\r\n]/.test(name)))return null
  if(new Set(names.map(name=>name.toLowerCase())).size!==names.length)return null
  // Keep recognized voters in their existing slots even if a link lists them in another order.
  current.forEach((name,i)=>{
    const match=names.findIndex(candidate=>candidate.toLowerCase()===name.toLowerCase())
    if(match!==-1&&match!==i)[names[i],names[match]]=[names[match],names[i]]
  })
  return names
}

function togglePick(ids,id,limit=Infinity) {
  if(ids.includes(id))return ids.filter(n=>n!==id)
  return ids.length<limit?[...ids,id]:ids
}
if(typeof module!=='undefined')module.exports={sessions,usable,addDays,nyBoundary,regions,collection,voterNames,togglePick,nextRefresh,validOccurrenceTime,nyZone,weekendDays}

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

// Use the same checks before publishing a dataset and before replacing the browser's cached copy.
function check(ok,message){
  if(!ok)throw new Error(message)
}
function validateOccurrences(event,usedIds=new Set()){
  if(event.occurrences===undefined)return
  check(Array.isArray(event.occurrences)&&event.occurrences.length,'Invalid occurrences on '+event.id)
  for(const o of event.occurrences){
    check(typeof o.id==='string'&&o.id.trim()&&!usedIds.has(o.id),'Duplicate or invalid occurrence ID on '+event.id)
    usedIds.add(o.id)
    check(event.dates.includes(o.date),'Occurrence date missing from dates on '+o.id)
    check(['timed','drop-in','unknown'].includes(o.entry),'Invalid entry on '+o.id)
    check(['scheduled','cancelled','sold-out'].includes(o.status),'Invalid status on '+o.id)
    if(o.start!=null){
      check(validOccurrenceTime(o.start),'Invalid New York start on '+o.id)
      check(nyDay(new Date(o.start))===o.date,'Start date mismatch on '+o.id)
    }
    if(o.end!=null){
      check(validOccurrenceTime(o.end)&&Date.parse(o.end)>Date.parse(o.start),'Invalid end on '+o.id)
    }
  }
}

function validateInventory(items){
  check(Array.isArray(items),'Expected a list of events')
  const ids=new Set()
  const occurrenceIds=new Set()
  for(const e of items){
    check(Number.isSafeInteger(e.id)&&!ids.has(e.id),'Duplicate or invalid ID '+e.id)
    ids.add(e.id)
    check(regionKeys.includes(e.location),'Invalid location on '+e.id)
    for(const field of ['title','category','place','reason','sourceName','checked']){
      check(typeof e[field]==='string'&&e[field].trim(),field+' missing on '+e.id)
    }
    check(Array.isArray(e.dates),'Invalid dates on '+e.id)
    for(const day of [...e.dates,e.checked]){
      check(typeof day==='string'&&new Date(day).toISOString().slice(0,10)===day,'Invalid date on '+e.id)
    }
    for(const field of ['notes','priceNote','details']){
      const value=e[field]
      check(value==null||typeof value==='string'||Array.isArray(value)&&value.every(line=>typeof line==='string'),
        'Invalid '+field+' on '+e.id)
    }
    if(e.pushedAt)check(Number.isFinite(Date.parse(e.pushedAt)),'Invalid push time on '+e.id)
    check(new URL(e.source).protocol==='https:','Invalid source on '+e.id)
    if(e.itinerary!=null){
      check(Array.isArray(e.itinerary)&&e.itinerary.every(stop=>stop?.title&&stop.place&&
        (!stop.url||new URL(stop.url).protocol==='https:')),'Invalid itinerary on '+e.id)
    }
    if(e.links!=null){
      check(Array.isArray(e.links)&&e.links.every(link=>link?.label&&new URL(link.url).protocol==='https:'),
        'Invalid links on '+e.id)
    }
    validateOccurrences(e,occurrenceIds)
  }
  return occurrenceIds
}

function validInventory(items){
  try{
    validateInventory(items)
    return true
  }catch{
    return false
  }
}
if(typeof module!=='undefined')Object.assign(module.exports,{validateInventory,validInventory,validateOccurrences})
