const test=require('node:test')
const assert=require('node:assert/strict')
const {nyDay,expired}=require('./model')
test('expire two calendar days after the final date, in New York',()=>{
 const e={dates:['2026-12-20','2026-12-19']}
 assert(!expired(e,nyDay(new Date('2026-12-22T04:59Z'))))
 assert(expired(e,nyDay(new Date('2026-12-22T05:00Z'))))
 assert(!expired({dates:[]},'2027-01-01'))
 assert(expired({dates:['2026-03-07']},'2026-03-09'))
})
