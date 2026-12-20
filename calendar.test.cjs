const test=require('node:test')
const assert=require('node:assert/strict')
const calendar=require('./calendar')
const {page}=require('./netlify/functions/shared.cjs')
const {eventDetails}=require('./display')
const now=new Date('2026-10-31T14:00Z')
const day='2026-11-01'
const show={
  id:'late',date:day,start:day+'T01:15:00-04:00',end:day+'T01:45:00-05:00',
  status:'scheduled',entry:'timed'
}
const event={
  id:71,location:'DC/NoVA',dates:[day],occurrences:[show],title:'Art & music + friends 🎨',
  place:'Gallery',mapPlace:'Main St, Herndon, VA',reason:'A live show.',
  source:'https://example.com/show?a=b&c=d',votes:'secret votes',personal:'secret notes'
}
function draft(e=event){
  return calendar.draft(e,calendar.options(e,now)[0],now)
}
const file=d=>decodeURIComponent(d.ics.split(',')[1])
test('web links open editable drafts with public fields and the correct repeated hour',()=>{
  const d=draft()
  const google=new URL(d.google)
  assert.equal(google.origin+google.pathname,'https://calendar.google.com/calendar/render')
  const p=google.searchParams
  assert.equal(p.get('action'),'TEMPLATE')
  assert.equal(p.get('text'),event.title)
  assert.equal(p.get('dates'),'20261101T051500Z/20261101T064500Z')
  assert.equal(p.get('location'),event.mapPlace)
  assert.ok(p.get('details').includes(event.source))
  assert.ok(p.get('details').includes(event.reason))
  assert.equal(p.has('add'),false)
  for(const [url,host] of [[d.outlook,'outlook.live.com'],[d.office,'outlook.office.com']]){
    const u=new URL(url)
    assert.equal(u.hostname,host)
    assert.equal(u.pathname,'/calendar/0/deeplink/compose')
    assert.equal(u.searchParams.get('subject'),event.title)
    assert.equal(u.searchParams.get('startdt'),'2026-11-01T05:15:00.000Z')
    assert.equal(u.searchParams.get('enddt'),'2026-11-01T06:45:00.000Z')
    assert.equal(u.searchParams.get('body'),p.get('details'))
    assert.equal(u.searchParams.has('to'),false)
  }
  assert.doesNotMatch(JSON.stringify(d),/secret/)
})
test('calendar files escape text and fold UTF-8 lines without injecting guests or invitations',()=>{
  const title='Museum, tour; 🎨'.repeat(10)+'\\\r\nATTENDEE:bad'
  const raw=file(draft({...event,title}))
  assert.ok(raw.endsWith('END:VCALENDAR\r\n'))
  for(const line of raw.split('\r\n'))assert.ok(Buffer.byteLength(line)<=75)
  const unfolded=raw.replaceAll('\r\n ','')
  assert.ok(unfolded.includes('SUMMARY:'+'Museum\\, tour\\; 🎨'.repeat(10)+'\\\\\\nATTENDEE:bad\r\n'))
  assert.match(unfolded,/DTSTART:20261101T051500Z\r\nDTEND:20261101T064500Z/)
  assert.doesNotMatch(unfolded,/\r\n(?:METHOD|ATTENDEE|ORGANIZER):|secret/)
  assert.equal(unfolded.match(/UID:.+/)[0],file(draft()).match(/UID:.+/)[0])
})
test('the selected session comes first and only possible sessions get their own drafts',()=>{
  const early={...show,id:'early',date:'2026-10-31',start:'2026-10-31T09:00-04:00',end:'2026-10-31T11:00-04:00'}
  const e={...event,dates:[early.date,day],session:show,occurrences:[
    early,{...early,id:'open',entry:'drop-in'},show,
    {...show,id:'second',start:day+'T01:15:00-05:00'},
    {...show,id:'cancel',status:'cancelled'},{...show,id:'full',status:'sold-out'}
  ]}
  assert.deepEqual(calendar.options(e,now).map(o=>o.id),['late','second','open'])
  assert.deepEqual(calendar.options(e,new Date('2026-10-31T15:00Z')).map(o=>o.id),['late','second'])
  assert.equal(calendar.options(e,new Date('2026-11-01T06:45Z')).length,0)
  assert.equal((eventDetails(e,'',now).match(/calendar.google.com/g)||[]).length,3)
})
test('unknown times require review, prose is never parsed and undated ideas have no invented dates',()=>{
  const e={...event,time:'About 5:15 PM',occurrences:[{...show,end:undefined}]}
  assert.match(draft(e).note,/end time/i)
  assert.doesNotMatch(file(draft(e)),/DTEND/)
  const legacy={...e,occurrences:undefined}
  const d=draft(legacy)
  assert.match(d.note,/all.day/i)
  assert.equal(new URL(d.google).searchParams.get('dates'),'20261101/20261102')
  assert.match(file(d),/DTSTART;VALUE=DATE:20261101\r\nDTEND;VALUE=DATE:20261102/)
  assert.match(new URL(d.google).searchParams.get('details'),/About 5:15 PM/)
  const empty=draft({...legacy,dates:[]})
  assert.equal(new URL(empty.google).searchParams.has('dates'),false)
  assert.equal(new URL(empty.office).searchParams.has('startdt'),false)
  assert.ok(!empty.ics)
})
test('shared pages work without scripts and keep dates and listings separate',()=>{
  const items=[event,{...event,id:72,title:'Another event',occurrences:[{...show,id:'other'}]}]
  for(const [key,count] of [['event-71',1],['top-71-72',2]]){
    const {body}=page(key,items,'2026-10-31',now)
    assert.equal((body.match(/Add to calendar/g)||[]).length,count)
    assert.equal((body.match(/calendar.google.com/g)||[]).length,count)
    assert.doesNotMatch(body,/<script|secret/)
  }
  assert.doesNotMatch(page('event-71',items,'2026-11-02').body,/Add to calendar/)
})
