import { flowers } from './catalog.ts'
import { capacity } from './stems.ts'
import type { Design } from './arrangement.ts'

export type BookGift = { ids:string[], design:Design, environment:string, season:string }
export type Letter = { to:string, from:string, message:string, when:number }
export type Keepsake = BookGift & Letter

// An original line for every meaning in the book. The author can edit the result.
export const sentiments: Record<string,string> = {
  'red-rose': 'I choose you in a hundred small ways, even on an ordinary Tuesday.',
  peony: 'I want to be the hand that finds yours when the lights go out.',
  sunflower: 'My favourite thing in any room is the sound of your laugh.',
  lavender: 'I hope the noise of the day grows quiet when we sit together.',
  chamomile: 'When you are tired, come as you are. I’ll put the kettle on.',
  tulip: 'I’ll be here when the bulbs we planted finally come up.',
  daisy: 'Give me a slow walk home with you and I have everything I need.',
  iris: 'I feel brave enough to begin when I look across and see you there.',
  poppy: 'I can still hear the song we sang on that long walk home.',
  hydrangea: 'I remember so many little kindnesses you thought nobody saw.',
  magnolia: 'I love how gently you move through other people’s lives.',
  dahlia: 'Even as the years change us, I’ll know how you take your coffee.',
  daffodil: 'Let’s throw the windows wide and begin again.',
  orchid: 'I keep discovering new things to love about you.',
  cosmos: 'I like the way our steps fall quietly into time.',
  lily: 'Whatever you need to tell me, I have all afternoon.',
  foxglove: 'You make me stop to marvel at things I used to walk right past.',
  lotus: 'Beside you, I remember how it feels to breathe slowly.',
  marigold: 'You bring the warmth of a sunlit kitchen to the coldest day.',
  anemone: 'I still look up at every footstep when I’m waiting for you.',
  'sweet-william': 'I love the silly little names you give the things we share.',
  bluebell: 'Whichever road you choose, I’m on your side.',
  zinnia: 'I hope we’re still making each other laugh when our hair turns silver.',
  jasmine: 'I love the voice you save for when it’s just the two of us.',
  hibiscus: 'One kiss from you and I forget what I was going to say.',
  'forget-me-not': 'Take this little piece of our sky with you wherever you go.',
  camellia: 'I love watching you work at something you care about.',
  delphinium: 'I hope you go after that beautiful, improbable dream of yours.',
  'cherry-blossom': 'I’m so glad we were there for those few perfect minutes.',
  'black-eyed-susan': 'When you begin, look for me in the front row.',
  harebell: 'I want to hear the whole story, even the parts that take a while.',
  carnation: 'I still save you the corner piece of the cake.',
  clematis: 'There are so many doors I want to open with you.',
  'water-lily': 'I come back to our quiet afternoons whenever I need a moment to think.',
  'california-poppy': 'I hope you always have room to run barefoot in the grass.',
  lilac: 'That first spring with you still surprises me when the air turns sweet.',
  gardenia: 'I’ll leave the light on for you, however late you come home.',
  lupine: 'I can’t wait to see what worlds we’ll dream up next.',
  aster: 'Take all the time you need. I’ll save you a place in the sun.',
  plumeria: 'There’s a place for you here, right beside me.',
  ranunculus: 'I find myself watching your face when the fireworks start.',
  crocus: 'I believe there are good days coming, even in the deepest winter.',
  cornflower: 'I trust you with the things I haven’t quite found words for.',
  'iceland-poppy': 'I remember the lightest touch of your hand on my cheek.',
  daylily: 'Let’s leave everything else until tomorrow and watch the sky turn pink.',
  hyacinth: 'I hope you’ll always steal my side of the blanket.',
  'evening-primrose': 'Stay for one more dance when everyone else has gone home.',
  strawflower: 'What we’ve made together has weathered so many seasons.',
  'chocolate-cosmos': 'I miss the small rustle of you turning a page beside me.',
  azalea: 'You have a way of making even a rainy afternoon feel like a holiday.',
  moonflower: 'At the end of every day, I still want to tell you all about it.',
  'golden-rose': 'Of all the treasures I could find, the rarest is our time together.',
}

export function writeLines(ids: string[]) {
  const counts = new Map<string,number>()
  for (const id of ids) if (Object.hasOwn(sentiments,id)) counts.set(id,(counts.get(id) ?? 0)+1)
  const ranked = [...counts.keys()].sort((a,b)=>counts.get(b)!-counts.get(a)!)
  if (!ranked.length) return 'I kept a little garden between these pages for you. Take your time. I’d love to know which flower makes you stop and smile.'
  const lines = ranked.slice(0,4).map(id=>sentiments[id])
  if (ranked[0] === 'red-rose' && counts.get('red-rose') === 7)
    lines[0] = 'Seven roses, one for every morning of the week that I get to choose you again.'
  return lines.join(' ')
}

const ids = new Set([...flowers.map(f=>f.id),'golden-rose'])
const validText = (s:unknown,n:number):s is string => typeof s === 'string' && s.length<=n && !/[\x00-\x08\x0B\x0C\x0E-\x1F]/u.test(s)
export function isLetter(value: unknown): value is Letter {
  if (!value || typeof value !== 'object') return false
  const v = value as Letter
  return validText(v.to,48) && validText(v.from,48) && validText(v.message,720)
    && Number.isSafeInteger(v.when) && v.when>=0 && v.when<253402300800000
}

// Slugs stay stable across editions. A dictionary preserves order and quantities.
export function encodeGift(g: Keepsake) {
  const names = [...new Set(g.ids)]
  const arrangement = g.ids.map(name=>names.indexOf(name))
  const data = [1,names,arrangement,g.design,g.environment,g.season,g.to,g.from,g.message,g.when]
  const bytes = new TextEncoder().encode(JSON.stringify(data))
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}

export function decodeGift(token:string): Keepsake | undefined {
  if (token.length>12288 || !/^[\w-]+$/.test(token)) return
  try {
    const raw = atob(token.replaceAll('-','+').replaceAll('_','/'))
    const decoded = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0))))
    if (!Array.isArray(decoded) || decoded.length !== 10) return
    const [version,names,arrangement,d,environment,season,to,from,message,when] = decoded
    if (version!==1 || !isLetter({to,from,message,when}) || !Array.isArray(names)
        || !names.length || names.length>ids.size || !names.every(x=>ids.has(x))
        || !Array.isArray(arrangement) || !arrangement.length || arrangement.length>capacity
        || !arrangement.every(i=>Number.isInteger(i)&&i>=0&&i<names.length)
        || !['golden','rain','midnight','morning'].includes(environment)
        || !['auto','spring','summer','autumn','winter'].includes(season)) return
    if (!d || typeof d !== 'object') return
    const {vessel,paper,ribbon,fabric,eucalyptus,gypsophila,greenery,card} = d
    if (!['wrap','vase','basket','box'].includes(vessel) || !['kraft','ivory','black','vellum'].includes(paper)
      || !['satin','linen','velvet'].includes(fabric) || ![eucalyptus,gypsophila,greenery].every(x=>typeof x==='boolean')
      || typeof ribbon!=='string' || !/^#[0-9a-f]{6}$/i.test(ribbon) || !validText(card,64)) return
    return {ids:arrangement.map(i=>names[i]),design:{vessel,paper,ribbon,fabric,eucalyptus,gypsophila,greenery,card},
      environment,season,to,from,message,when}
  } catch {return}
}

export function makeReminder(when:number) {
  const stamp = (t:number)=>new Date(t).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Floriography//Flower Book//EN','BEGIN:VEVENT',
    'UID:send-'+when+'@floriography.local','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(when),
    'DTEND:'+stamp(when+600000),'SUMMARY:Share the flower book','DESCRIPTION:Send your saved bouquet file or gift link.',
    'BEGIN:VALARM','TRIGGER:-PT5M','ACTION:DISPLAY','DESCRIPTION:Your bouquet is ready to share',
    'END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
}
