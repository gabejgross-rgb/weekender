function collection(items, f) {
  const number = (e,key) => e[key] ?? Infinity
  const stamp = e => Date.parse(e.archivedAt || e.pushedAt || e.checked)
  const sort = {
    name:(a,b)=>a.title.localeCompare(b.title),
    price:(a,b)=>number(a,'price')-number(b,'price'),
    travel:(a,b)=>number(a,'travel')-number(b,'travel'),
    recent:(a,b)=>stamp(b)-stamp(a),
    date:(a,b)=>first(a).localeCompare(first(b))
  }
  function matches(d) {
    if (!f.when) return true
    if (f.when==='upcoming') return d>=f.today
    if (f.when==='past') return d<f.today
    return d===f.when
  }
  const first = e=>e.dates.filter(matches).sort()[0]||'9999'
  return items.filter(e=>{
    if(e.location!==f.location) return false
    if(f.tab==='pushed'&&!e.pushedAt) return false
    if(f.tab==='saved'&&!f.saved.includes(e.id)) return false
    if(f.tab==='top'&&!f.top.includes(e.id)) return false
    if(f.when && !e.dates.some(matches)) return false
    if(f.kind && e.category!==f.kind) return false
    if(f.cost!=='' && number(e,'price')>Number(f.cost)) return false
    if(f.travel!=='' && number(e,'travel')>Number(f.travel)) return false
    if(f.indoor&&!e.indoor || f.verified&&!e.gf) return false
    return JSON.stringify([e.title,e.place,e.reason,e.category,e.details,e.itinerary,e.notes,e.tags,e.sourceName]).toLowerCase().includes(f.query.trim().toLowerCase())
  }).sort(sort[f.sort])
}
function togglePick(ids,id,limit=Infinity) {
  if(ids.includes(id))return ids.filter(n=>n!==id)
  return ids.length<limit?[...ids,id]:ids
}
if(typeof module!=='undefined')module.exports={collection,togglePick}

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
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(now)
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
