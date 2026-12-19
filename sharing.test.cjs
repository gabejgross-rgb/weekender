const test=require('node:test'),assert=require('node:assert/strict')
const {page}=require('./netlify/functions/shared.cjs')
const items=require('./sample-data.cjs').map(e=>({...e,title:'Art <walk>',place:'Here',votes:'private data'}))
test('links are public for 30 days after the last date then redirect',()=>{
 const result=page('event-107',items,'2027-01-18')
 assert.equal(result.statusCode,200)
 assert.match(result.body,/Past event/)
 assert.match(result.body,/Art &lt;walk&gt;/)
 assert.match(result.body,/7 stops/)
 assert.doesNotMatch(result.body,/private data/)
 for(const key of ['event-107','event-999','top-107-108','top-foo']){
   const r=page(key,items,'2027-01-19')
   assert.equal(r.statusCode,302)
   assert.equal(r.headers.Location,'/')
 }
 assert.equal(page('top-107-109',items,'2027-01-19').statusCode,200)
})
