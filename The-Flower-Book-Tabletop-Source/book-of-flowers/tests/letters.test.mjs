import test from 'node:test'
import assert from 'node:assert/strict'
import { flowers } from '../src/catalog.ts'
import { goldenRose } from '../src/secret.ts'
import { encodeGift, decodeGift, makeReminder, writeLines, sentiments } from '../src/letters.ts'

const gift = {
  ids:[...Array(7).fill('red-rose'), 'chamomile', 'chamomile', 'golden-rose'],
  design:{vessel:'box',paper:'vellum',ribbon:'#b23145',fabric:'linen',eucalyptus:true,gypsophila:false,greenery:true,card:'Für dich'},
  environment:'midnight', season:'winter', to:'愛 💌', from:'I. P.', message:'</script>\nBlüten & tea 🍵',when:2070000000000,
}

test('all flowers have their own line and the seven-rose letter includes rest', () => {
  for (const f of [...flowers,goldenRose]) assert.equal(writeLines([f.id]),sentiments[f.id],f.id)
  assert.match(writeLines(gift.ids),/Seven roses.*kettle/)
})

test('gift roundtrips preserving stem order, count, Unicode and opening date', () => {
  const encoded=encodeGift(gift)
  assert.match(encoded,/^[a-zA-Z0-9_-]+$/)
  assert.deepEqual(decodeGift(encoded),gift)
  assert.deepEqual(decodeGift(encodeGift({...gift, ids:Array(120).fill('chamomile')}))?.ids.length,120)
})
test('gift links reject malformed data and impossible quantities', () => {
  for (const changes of [{ids:[]},{ids:['unknown']},{ids:['__proto__']},{ids:Array(121).fill('red-rose')},
      {when:-5},{from:'x'.repeat(50)},{design:{...gift.design,card:123}},{environment:'bogus'},{message:'\0'}]) {
    assert.equal(decodeGift(encodeGift({...gift,...changes})),undefined)
  }
  for(const value of ['garbage','<div>', 'YQ==','x'.repeat(13000)]) assert.equal(decodeGift(value), undefined)
})
test('calendar exports a UTC reminder and keeps personal data out',()=>{
  const ics=makeReminder(Date.UTC(2028,1,14,12,5))
  assert.match(ics,/DTSTART:20280214T120500Z\r\nDTEND:20280214T121500Z/)
  assert.match(ics,/BEGIN:VALARM/)
  assert.doesNotMatch(ics,/Blüten/)
})
