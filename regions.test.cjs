const test=require('node:test')
const assert=require('node:assert/strict')
const {collection,validInventory}=require('./model')
const {page}=require('./netlify/functions/shared.cjs')
const {handler}=require('./netlify/functions/weather.cjs')

const regional={
  id:301,location:'DC/NoVA',title:'Town concert',place:'Town Green, Herndon, VA',
  category:'Music',reason:'A local performance.',sourceName:'Organizer',
  source:'https://example.org/concert',checked:'2026-12-17',dates:['2026-12-20'],
  itinerary:[{title:'Stop',place:'National Mall, Washington, DC'}]
}
const city={...regional,id:302,location:'Astoria'}
const hills={...regional,id:303,location:'Glen Spey'}
const district={...regional,id:304,pushedAt:'2026-12-18T12:00:00-05:00',
  title:'Gallery talk',place:'Gallery',mapPlace:'Gallery, Washington, DC'}
const events=[regional,city,hills,district]

test('DC/NoVA validates and filters independently of both New York bases',()=>{
  assert.equal(validInventory(events),true)
  assert.equal(validInventory([{...regional,location:'constructor'}]),false)
  const filters={location:'DC/NoVA',now:new Date('2026-12-20T02:00Z'),when:'weekend'}
  const ids=tab=>collection(events,{...filters,tab,top:[301,302,303]}).map(e=>e.id)
  assert.deepEqual(ids('weekend'),[304,301])
  assert.deepEqual(ids('pushed'),[304])
  assert.deepEqual(ids('top'),[301])
  const archive=collection(events,{...filters,tab:'archive',when:'2026-12-20'})
  assert.deepEqual(archive.map(e=>e.id),[304,301])
})

test('DC/NoVA shares use the regional image and correct venue and itinerary map searches',()=>{
  const single=page('event-301',events,'2026-12-19')
  assert.equal(single.statusCode,200)
  assert.match(single.body,/DC\/NoVA/)
  assert.match(single.body,/\/dc.png"/)
  assert.match(single.body,/query=Town%20Green%2C%20Herndon%2C%20VA"/)
  assert.match(single.body,/query=National%20Mall%2C%20Washington%2C%20DC"/)
  const top=page('top-304-301',events,'2026-12-19')
  assert.match(top.body,/Top 5 · DC\/NoVA/)
  assert.match(top.body,/query=Gallery%2C%20Washington%2C%20DC"/)
  assert.equal(page('top-301-302',events,'2026-12-19').statusCode,302)
  assert.match(page('event-302',events,'2026-12-19').body,/\/city.png"/)
  assert.match(page('event-303',events,'2026-12-19').body,/\/hills.png"/)
})

test('DC/NoVA forecast and historical weather both use Herndon in Eastern time',async t=>{
  const requests=[]
  t.mock.method(global,'fetch',async url=>{
    requests.push(new URL(url))
    return {ok:true,text:async()=>'{}'}
  })
  for(const kind of ['forecast','history']){
    const result=await handler({queryStringParameters:{base:'DC/NoVA',kind}})
    assert.equal(result.statusCode,200)
  }
  assert.equal(requests.length,2)
  for(const {searchParams} of requests){
    assert.equal(searchParams.get('latitude'),'38.9696')
    assert.equal(searchParams.get('longitude'),'-77.3861')
    assert.equal(searchParams.get('timezone'),'America/New_York')
  }
})
