const test=require('node:test')
const assert=require('node:assert/strict')
const {voterNames}=require('./model')
const {page}=require('./netlify/functions/shared.cjs')

test('use remembered names or local overrides without touching vote keys or assignments',()=>{
  assert.deepEqual(voterNames({}),['',''])
  const state={voteSlots:['Alex','Sam'],votes:{'7Alex':true,'7Sam':false}}
  assert.deepEqual(voterNames(state),['Alex','Sam'])
  state.voterNames=['Jo','Lee']
  assert.deepEqual(voterNames(state),['Jo','Lee'])
  assert.deepEqual(state.voteSlots,['Alex','Sam'])
  assert.deepEqual(state.votes,{'7Alex':true,'7Sam':false})
  assert.deepEqual(voterNames({voterNames:[{},null]}),['',''])
})

test('setup keeps a lone legacy voter in the same slot and rejects malformed links',()=>{
  const state={voteSlots:['Sam'],votes:{'7Sam':true,'7:2':false}}
  assert.deepEqual(voterNames(state),['Sam',''])
  assert.deepEqual(voterNames(state,'Alex,Sam'),['Sam','Alex'])
  assert.deepEqual(voterNames({},'Alex,Sam'),['Alex','Sam'])
  for(const invalid of ['Alex,','Alex','A,B,C','Alex, alex','A,'.padEnd(30,'b')]){
    assert.equal(voterNames(state,invalid),null)
  }
})

test('names stay out of both kinds of public share and their calendar links',()=>{
  const item={id:7,location:'Astoria',title:'Film',dates:['2026-12-19'],place:'Cinema',
    voterNames:['PrivateNameOne','PrivateNameTwo'],voteSlots:['OldName'],votes:{'7OldName':true}}
  for(const key of ['event-7','top-7']){
    const result=page(key,[item],'2026-12-18')
    assert.equal(result.statusCode,200)
    assert.match(result.body,/Add to calendar/)
    assert.doesNotMatch(result.body,/PrivateName|OldName|data-vote|voterNames/)
  }
})
