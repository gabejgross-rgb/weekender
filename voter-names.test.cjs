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
  for(const invalid of ['Alex,','Alex','A,B,C,D','A,B,','Alex, alex','A,B, b','A,'.padEnd(30,'b')]){
    assert.equal(voterNames(state,invalid),null)
  }
})

test('a third voter is optional and legacy setup links keep their saved name and votes',()=>{
  const state={voteSlots:['Sam'],votes:{'7Sam':true,'7:2':false,'7:3':true}}
  assert.deepEqual(voterNames(state,'Alex,Sam,Jo'),['Sam','Alex','Jo'])
  state.voterNames=['Sam','Alex','Jo']
  assert.deepEqual(voterNames(state),['Sam','Alex','Jo'])
  assert.deepEqual(voterNames(state,'Alex,Sam'),['Sam','Alex','Jo'])
  assert.deepEqual(voterNames(state,'Jo,Sam,Alex'),['Sam','Alex','Jo'])
  assert.equal(voterNames(state,'Alex,Jo'),null)
  state.voterNames=['Sam','Alex']
  assert.deepEqual(voterNames(state),['Sam','Alex'])
  assert.deepEqual(state.votes,{'7Sam':true,'7:2':false,'7:3':true})
})

test('names stay out of both kinds of public share and their calendar links',()=>{
  const item={id:7,location:'Astoria',title:'Film',dates:['2026-12-19'],place:'Cinema',
    voterNames:['PrivateNameOne','PrivateNameTwo','PrivateNameThree'],voteSlots:['OldName'],votes:{'7OldName':true,'7:3':true}}
  for(const key of ['event-7','top-7']){
    const result=page(key,[item],'2026-12-18')
    assert.equal(result.statusCode,200)
    assert.match(result.body,/Add to calendar/)
    assert.doesNotMatch(result.body,/PrivateName|OldName|data-vote|voterNames/)
  }
})
