const assert = require('node:assert/strict')
const {validOccurrenceTime,nyDay}=require('./model')
const ids = new Set()
const occurrenceIds = new Set()
function validateOccurrences(event,usedIds=new Set()){
  if(event.occurrences===undefined)return
  assert(Array.isArray(event.occurrences)&&event.occurrences.length,'Invalid occurrences on '+event.id)
  for(const o of event.occurrences){
    assert(typeof o.id==='string'&&o.id.trim()&&!usedIds.has(o.id),'Duplicate or invalid occurrence ID on '+event.id)
    usedIds.add(o.id)
    assert(event.dates.includes(o.date),'Occurrence date missing from dates on '+o.id)
    assert(['timed','drop-in','unknown'].includes(o.entry),'Invalid entry on '+o.id)
    assert(['scheduled','cancelled','sold-out'].includes(o.status),'Invalid status on '+o.id)
    if(o.start!=null){
      assert(validOccurrenceTime(o.start),'Invalid New York start on '+o.id)
      assert.equal(nyDay(new Date(o.start)),o.date,'Start date mismatch on '+o.id)
    }
    if(o.end!=null){
      assert(validOccurrenceTime(o.end)&&Date.parse(o.end)>Date.parse(o.start),'Invalid end on '+o.id)
    }
  }
}
module.exports={validateOccurrences}
const https = value=>assert.equal(new URL(value).protocol,'https:')
for(const e of require('./events.json')){
  assert(Number.isSafeInteger(e.id)&&!ids.has(e.id),'Duplicate or invalid ID '+e.id)
  ids.add(e.id)
  assert(['Astoria','Glen Spey'].includes(e.location))
  for(const field of ['title','category','place','reason','sourceName','checked'])assert(e[field]?.trim(),field+' missing on '+e.id)
  assert(Array.isArray(e.dates))
  for(const date of [...e.dates,e.checked]) assert.equal(new Date(date).toISOString().slice(0,10),date)
  validateOccurrences(e,occurrenceIds)
  if(e.pushedAt)assert(Number.isFinite(Date.parse(e.pushedAt)))
  https(e.source)
  for(const stop of e.itinerary||[]){
    assert(stop.title&&stop.place)
    if(stop.url)https(stop.url)
  }
  for(const link of e.links||[]){assert(link.label);https(link.url)}
}

for(const event of require('./retained.json'))validateOccurrences(event,occurrenceIds)

function checkPoint(p){
  assert(Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180,'Invalid coordinates')
}
for(const place of require('./dining.json')){
  assert.deepEqual(Object.keys(place).sort(),['address','name','point'])
  checkPoint(place.point)
}
for(const e of require('./events.json')){
  for(const stop of [e,...(e.itinerary||[])])if(stop.point)checkPoint(stop.point)
}
