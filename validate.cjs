const assert = require('node:assert/strict')
const ids = new Set()
const https = value=>assert.equal(new URL(value).protocol,'https:')
for(const e of require('./events.json')){
  assert(Number.isSafeInteger(e.id)&&!ids.has(e.id),'Duplicate or invalid ID '+e.id)
  ids.add(e.id)
  assert(['Astoria','Glen Spey'].includes(e.location))
  for(const field of ['title','category','place','reason','sourceName','checked'])assert(e[field]?.trim(),field+' missing on '+e.id)
  assert(Array.isArray(e.dates))
  for(const date of [...e.dates,e.checked]) assert.equal(new Date(date).toISOString().slice(0,10),date)
  if(e.pushedAt)assert(Number.isFinite(Date.parse(e.pushedAt)))
  https(e.source)
  for(const stop of e.itinerary||[]){
    assert(stop.title&&stop.place)
    if(stop.url)https(stop.url)
  }
  for(const link of e.links||[]){assert(link.label);https(link.url)}
}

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
