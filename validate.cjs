const assert=require('node:assert/strict')
const {validateInventory,validateOccurrences}=require('./model')
const occurrenceIds=validateInventory(require('./events.json'))
module.exports={validateOccurrences}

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
