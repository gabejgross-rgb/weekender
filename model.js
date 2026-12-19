function collection(items, f) {
  const number = (e,key) => e[key] ?? Infinity
  const stamp = e => Date.parse(e.pushedAt || e.checked)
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
