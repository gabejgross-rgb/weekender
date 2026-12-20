const test=require('node:test')
const assert=require('node:assert/strict')
const {collection,expired,nyDay,nextRefresh,validOccurrenceTime}=require('./model')
const {cardTiming}=require('./display')

const saturday='2026-12-19', sunday='2026-12-20'
const session=(id,date,start,end,entry='timed',status='scheduled')=>({
  id,date,start:start&&date+'T'+start+'-05:00',end:end&&date+'T'+end+'-05:00',entry,status
})
const idea=(id,occurrences,extra={})=>({
  id,location:'Astoria',title:'Idea '+id,dates:[...new Set(occurrences.map(o=>o.date))],
  occurrences,...extra
})
const crawl=idea(107,[session('107-a',saturday,'13:00',null,'drop-in')],{time:'1 PM–about 5:15 PM'})
const met=idea(108,[session('108-a',saturday,'17:00','21:00','drop-in')])
const ps1=idea(110,[session('110-a',sunday,'15:00','16:00','unknown')],{pushedAt:'2026-12-19'})
const jam=idea(109,[session('109-a',sunday,'19:00','22:30','unknown')])
const train=idea(204,[session('204-a',saturday,'11:00','15:00','drop-in'),session('204-b',sunday,'11:00','15:00','drop-in')],{location:'Glen Spey'})
const sundayMorning='2026-12-20T14:00Z'
const list=(items,now,extra={})=>collection(items,{
  location:'Astoria',tab:'weekend',sort:'date',when:'weekend',now:new Date(now),...extra
})
const ids=rows=>rows.map(e=>e.id)

test('Glen Spey opens with editorial coverage and zero chat pushes',()=>{
  const items=[ps1,train]
  const filters={location:'Glen Spey'}
  assert.deepEqual(ids(list(items,sundayMorning,filters)),[204])
  assert.deepEqual(ids(list(items,sundayMorning,{...filters,tab:'pushed'})),[])
})

test('Saturday at 10 PM Eastern excludes the tour and Met from Upcoming and preserves Went eligibility',()=>{
  const now='2026-12-20T03:00Z'
  const items=[crawl,met,ps1]
  assert.deepEqual(ids(list(items,now,{when:'upcoming'})),[110])
  const past=list(items,now,{tab:'all',when:'past'})
  assert.deepEqual(ids(past),[107,108])
  for(const e of past) assert.equal(expired(e,nyDay(new Date(now))),false)
})

test('Sunday sorts by the session start, favors chats on a tie, and uses the Sunday train show',()=>{
  const nonChat=idea(90,[session('90-a',sunday,'15:00','16:00')])
  assert.deepEqual(ids(list([jam,nonChat,ps1],sundayMorning)),[110,90,109])
  const results=list([train],sundayMorning,{location:'Glen Spey'})
  assert.deepEqual(ids(results),[204])
  assert.equal(results[0].session.id,'204-b')
  assert.match(cardTiming(results[0]),/Sun, Dec 20, 2026.*11 AM/)
  assert.deepEqual(results[0].dates,[saturday,sunday])
})

test('clock transitions hide late timed admission, keep ongoing drop-ins, and label unknowns',()=>{
  const items=[
    idea(1,[session('1-a',sunday,'15:00','16:00')]),
    idea(2,[session('2-a',sunday,'15:00','16:00','drop-in')]),
    idea(3,[session('3-a',sunday,null,null,'unknown')]),
    idea(4,[session('4-a',sunday,'17:00','18:00','timed','cancelled')]),
    idea(5,[session('5-a',sunday,'17:00','18:00','timed','sold-out')]),
    idea(6,[session('6-a',sunday,'15:00',null,'drop-in')]),
    {id:7,title:'Undated',location:'Astoria',dates:[]},
    {id:8,title:'Legacy',location:'Astoria',dates:[sunday],time:'about 5:15 PM'}
  ]
  assert.deepEqual(ids(list(items,'2026-12-20T19:59Z')),[1,2,6,3,8])
  const ongoing=list(items,'2026-12-20T20:00Z')
  assert.deepEqual(ids(ongoing),[2,3,8])
  assert.match(cardTiming(ongoing[0]),/Happening now/)
  assert.match(cardTiming(ongoing[1]),/Time unknown/)
  assert.match(cardTiming(ongoing[2]),/Time unconfirmed/)
  assert.deepEqual(ids(list(items,'2026-12-20T21:00Z')),[3,8])
  const all=list(items,'2026-12-20T20:01Z',{tab:'all',when:''})
  assert.match(cardTiming(all.find(e=>e.id===1)),/Started/)
  assert.match(cardTiming(all.find(e=>e.id===6)),/End unknown/)
  assert.match(cardTiming(all.find(e=>e.id===4)),/Cancelled/)
  assert.match(cardTiming(all.find(e=>e.id===5)),/Sold out/)
  assert.equal(all.find(e=>e.id===7).dates.length,0)
  assert.equal(nextRefresh(items,new Date('2026-12-20T19:59Z')),Date.parse('2026-12-20T20:00Z'))
})

test('New York weekend handles Friday overlap, DST gaps and repeated hours, and rolls Monday',()=>{
  const friday='2026-12-18'
  const early=idea(11,[session('11-a',friday,'16:00','18:00','drop-in')])
  const timed=idea(12,[session('12-a',friday,'16:00','18:00')])
  assert.deepEqual(ids(list([early,timed,ps1],'2026-12-18T20:00Z')),[11,110])
  assert.deepEqual(ids(list([early,timed,ps1],'2026-12-18T20:00Z',{fridayHour:16})),[11,12,110])
  const spring=idea(13,[{id:'13-a',date:'2026-03-07',start:'2026-03-07T23:30-05:00',
    end:'2026-03-08T03:30-04:00',entry:'drop-in',status:'scheduled'}])
  assert.deepEqual(ids(list([spring],'2026-03-08T07:00Z',{when:'2026-03-08'})),[13])
  assert.deepEqual(ids(list([spring],'2026-03-08T07:30Z')) ,[])
  const fall=idea(14,[{id:'14-a',date:'2026-11-01',start:'2026-11-01T01:40-04:00',
    end:'2026-11-01T01:20-05:00',entry:'drop-in',status:'scheduled'}])
  const repeatedHour=list([fall],'2026-11-01T06:00Z')
  assert.deepEqual(ids(repeatedHour),[14])
  assert.match(cardTiming(repeatedHour[0]),/1:40 AM EDT–1:20 AM EST/)
  assert.deepEqual(ids(list([fall],'2026-11-01T06:20Z')),[])
  const overnight=idea(15,[{id:'15-a',date:sunday,start:'2026-12-20T23:00-05:00',
    end:'2026-12-21T02:00-05:00',entry:'drop-in',status:'scheduled'}])
  const nextSaturday=idea(16,[session('16-a','2026-12-26','12:00','14:00')])
  assert.deepEqual(ids(list([nextSaturday,overnight],'2026-12-21T04:59Z')),[15])
  assert.deepEqual(ids(list([nextSaturday,overnight],'2026-12-21T05:00Z')),[16])
  assert.deepEqual(ids(list([overnight],'2026-12-21T05:00Z',{when:'upcoming'})),[15])
  assert.equal(nyDay(new Date('2026-12-21T04:59:59Z')),sunday)
  assert.equal(nyDay(new Date('2026-12-21T05:00:00Z')),'2026-12-21')
  assert.equal(validOccurrenceTime('2026-03-08T02:30-05:00'),false)
  assert.equal(validOccurrenceTime('2026-11-01T01:30-04:00'),true)
  assert.equal(validOccurrenceTime('2026-11-01T01:30-05:00'),true)
})

test('validation accepts optional times and rejects duplicate IDs, bad ranges and mismatched local dates',()=>{
  const {validateOccurrences}=require('./validate.cjs')
  const valid=session('example',sunday,'15:00','16:00')
  const validate=(...sessions)=>validateOccurrences({id:1,dates:[sunday],occurrences:sessions})
  assert.doesNotThrow(()=>validate(valid,session('example-2',sunday,null,null,'unknown')))
  assert.doesNotThrow(()=>validateOccurrences({id:2,dates:[]}))
  assert.throws(()=>validate(valid,valid),/Duplicate/)
  assert.throws(()=>validate({...valid,start:'2026-12-20T15:00'}),/Invalid New York start/)
  assert.throws(()=>validate({...valid,start:'2026-12-20T15:00-04:00'}),/Invalid New York start/)
  assert.throws(()=>validate({...valid,start:'2026-12-19T15:00-05:00'}),/Start date mismatch/)
  assert.throws(()=>validate({...valid,end:valid.start}),/Invalid end/)
  assert.throws(()=>validate({...valid,start:null}),/Invalid end/)
  assert.throws(()=>validate({...valid,date:saturday}),/Occurrence date missing/)
  assert.throws(()=>validate({...valid,status:'available'}),/Invalid status/)
})

test('overnight sessions appear only in windows that still overlap',()=>{
  const overnight=idea(31,[{
    id:'31-a',date:saturday,start:'2026-12-19T23:00-05:00',
    end:'2026-12-20T02:00-05:00',entry:'drop-in',status:'scheduled'
  }])
  const now='2026-12-20T05:10Z'
  assert.deepEqual(ids(list([overnight],now,{when:saturday})),[])
  assert.deepEqual(ids(list([overnight],now,{when:sunday})),[31])
  assert.deepEqual(ids(list([overnight],now,{when:'past',tab:'all'})),[])
})

test('a later session on the same date replaces an unavailable one, even in reversed order',()=>{
  const repeat=idea(32,[
    session('late',sunday,'17:00','18:00'),
    session('first',sunday,'10:00','11:00'),
    session('full',sunday,'14:00','15:00','timed','sold-out')
  ])
  const matches=list([repeat],'2026-12-20T16:30Z')
  assert.deepEqual(ids(matches),[32])
  assert.equal(matches[0].session.id,'late')
  assert.match(cardTiming(matches[0]),/5 PM–6 PM/)
})

test('choosing Friday in This weekend keeps the evening gate, while Archive can filter past dates',()=>{
  const friday='2026-12-18'
  const early=idea(21,[session('21-a',friday,'16:00','18:00')])
  const ongoing=idea(22,[session('22-a',friday,'16:00','18:00','drop-in')])
  assert.deepEqual(ids(list([early,ongoing],'2026-12-18T20:00Z',{when:friday})),[22])
  assert.deepEqual(ids(list([early,ongoing],'2026-12-18T20:00Z',{when:friday,tab:'all'})),[21,22])
  assert.deepEqual(ids(list([early,ongoing,met],'2026-12-20T20:00Z',{when:friday,tab:'archive'})),[21,22])
})

test('weekend day choices roll forward at New York midnight, even with a saved Saturday',()=>{
  const {weekendDays}=require('./model')
  assert.deepEqual(weekendDays(saturday),[saturday,sunday])
  assert.deepEqual(weekendDays(sunday),[sunday])
  assert.deepEqual(weekendDays('2026-12-21'),['2026-12-25','2026-12-26','2026-12-27'])
})

test('an invalid refresh cannot replace the saved plan',()=>{
  const {validInventory}=require('./model')
  const valid={...jam,category:'Music',place:'Venue',reason:'A jam.',sourceName:'Venue',
    source:'https://example.com/',checked:saturday}
  assert.equal(validInventory([valid]),true)
  const {occurrences,...legacy}=valid
  assert.equal(validInventory([legacy]),true)
  assert.equal(validInventory([{...legacy,dates:[]}]),true)
  assert.equal(validInventory([valid,valid]),false)
  for(const changes of [
    {location:'Wrong base'},{dates:['2026-02-30']},{title:''},{itinerary:[null]},
    {links:{}},{notes:{}},{reason:42},
    {occurrences:[{...occurrences[0],start:'bad'}]},
    {occurrences:[{...occurrences[0],end:'2026-12-20T17:00-05:00'}]}
  ])assert.equal(validInventory([{...valid,...changes}]),false)
})
