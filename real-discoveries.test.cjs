const {test}=require('node:test')
const assert=require('node:assert/strict')
const events=require('./sample-data.cjs')
const {collection,togglePick}=require('./model')
const f={location:'Astoria',tab:'pushed',top:[],saved:[],cost:'',travel:'',query:'',sort:'recent',now:new Date('2026-12-19T14:00Z')}
const list=options=>collection(events,{...f,...options})
test('build checks all records',()=>require('./validate.cjs'))
test('chat collection isolates pushes, localities and stop text',()=>{
  assert.deepEqual(list().map(e=>e.id),[107,108,109])
  assert.deepEqual(list({location:'Glen Spey'}),[])
  const crawl=list({query:'Ai Weiwei'}).find(e=>e.id===107)
  assert.equal(crawl.itinerary.length,7)
  assert(crawl.itinerary.every(s=>s.url&&s.time&&s.note&&s.place))
})
test('pins are explicit, capped and removable independently of saves',()=>{
  assert.deepEqual(list({tab:'top',saved:[107]}),[])
  assert.deepEqual(list({tab:'top',top:[107]}).map(e=>e.id),[107])
  const full=[1,2,3,4,5]
  assert.equal(togglePick(full,6,5),full)
  assert.deepEqual(togglePick(full,4,5),[1,2,3,5])
})
test('combined filters and sorting exclude unknown prices under a cap',()=>{
  assert(list({cost:'0'}).some(e=>e.id===107))
  assert(!list({cost:'0'}).some(e=>e.id===108))
  assert.deepEqual(list({when:'2026-12-20',tab:'all'}).map(e=>e.id),[109])
  const sorted=list({sort:'price'})
  assert.equal(sorted[0].price,0)
})
