import test from 'node:test'
import assert from 'node:assert/strict'
import {prepare,schedule} from '../tools/schedule.mjs'
import {encodeGift} from '../src/letters.ts'

const token=encodeGift({ids:['red-rose'],design:{vessel:'wrap',paper:'ivory',ribbon:'#ffffff',fabric:'satin',
  eucalyptus:false,gypsophila:true,greenery:false,card:'Tea?'},environment:'rain',season:'winter',
  to:'Friend',from:'Me',message:'Sharing a smile.',when:0})
const fields={from:'sender@example.com',to:'friend@example.org',time:'2028-02-14T09:00-05:00',link:'https://example.com/book/#gift='+token}
const now=Date.parse('2028-02-12T09:00Z')

test('scheduling is opt-in, confirms once and transmits only to the mocked service',async()=>{
  const calls=[]
  const request=async(url,init)=>{calls.push([url,init]);return {ok:true,json:async()=>({id:'fake-result'})}}
  const options={now,key:'demo-only',request,live:true,confirm:'SCHEDULE'}
  await schedule(fields,{...options,live:false})
  await schedule(fields,{...options,confirm:''})
  assert.equal(calls.length,0)
  const receipt=await schedule(fields,options)
  assert.equal(receipt.id,'fake-result')
  assert.equal(calls.length,1)
  assert.equal(calls[0][0],'https://api.resend.com/emails')
  const body=JSON.parse(calls[0][1].body)
  assert.equal(body.scheduled_at,'2028-02-14T14:00:00.000Z')
  assert.equal(body.text.endsWith(fields.link),true)
  assert.deepEqual(body.to,[fields.to])
})
test('delivery rejects partial links, multiple recipients and impossible or ambiguous dates',()=>{
  for (const obj of [{link:'file:///tmp/a.html#gift='+token},{link:'https://example.com/#gift=x'},
    {to:'a@example.com, b@example.com'},{time:'2028-02-14T09:00'},{time:'2028-02-30T16:00Z'},
    {time:'2028-03-22T16:00Z'},{time:'2028-01-18T16:00Z'}])
    assert.throws(()=>prepare({...fields,...obj},now))
})

