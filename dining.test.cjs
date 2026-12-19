const test=require('node:test')
const assert=require('node:assert/strict')
const {nearbyFood}=require('./model')
const places=require('./dining.json')
const events=require('./sample-data.cjs')
test('strict distance boundary and unknown locations',()=>{
 const rows=[{name:'far',point:[40.015,-74]},{name:'close',point:[40.01,-74]}]
 assert.deepEqual(nearbyFood(rows,[40,-74],1).map(p=>p.name),['close'])
 assert.deepEqual(nearbyFood(rows,null,5),[])
 assert.deepEqual(nearbyFood(rows,[40,-74],0.5),[])
})
test('tour stops have individual distance rankings and no fallback beyond radius',()=>{
 const stops=events.find(e=>e.id===107).itinerary
 for(const stop of stops){
  const list=nearbyFood(places,stop.point,1)
  assert(list.length)
  assert(list.every((p,i)=>p.miles<=1&&(!i||p.miles>=list[i-1].miles)))
  assert.equal(nearbyFood(places,stop.point,1,'Bethel').length,0)
 }
 assert.notEqual(nearbyFood(places,stops[0].point,1)[0].miles,nearbyFood(places,stops[1].point,1)[0].miles)
})
