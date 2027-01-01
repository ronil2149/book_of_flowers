import './gift.css'
import { defaultSong } from './soundscape.ts'
import { goldenRose } from './secret.ts'
import { flowers } from './catalog.ts'
import { decodeGift, encodeGift, isLetter, makeReminder, writeLines, type BookGift, type Letter, type Keepsake } from './letters.ts'
export type { BookGift } from './letters.ts'

type Options = {
  snapshot:()=>BookGift
  open:(g:BookGift)=>void
  html:string
  onNote:(text:string)=>void
  sound:(cue:string)=>void
}
const paperMark = '<svg class="gb-mark" aria-hidden="true" viewBox="0 0 56 64"><use href="#mark"/></svg>'
const corner = '<svg class="gb-corner" aria-hidden="true" viewBox="0 0 112 112"><use href="#corner"/></svg>'
const close = '<button type="button" class="gb-close" aria-label="Close letter"><svg class="icon"><use href="#x"/></svg></button>'
const button = (id:string,label:string,primary=false)=>`<button type="button" id="gb-${id}" class="${primary?'gb-cta':'gb-sub'}">${label}</button>`
const dateLabel = (when:number)=>new Date(when).toLocaleString(undefined,{dateStyle:'long',timeStyle:'short'})
const reduced = ()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const savedKey = 'floriography.letter.1'

function download(content:string,name:string,type:string){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([content],{type}))
  link.download=name
  link.hidden=true
  document.getElementById('gb-post')!.append(link)
  link.click()
  link.remove()
  window.setTimeout(()=>URL.revokeObjectURL(link.href),45000)
}

function bookNames(stems:string[]){
  const counts=new Map<string,number>()
  for (const id of stems) counts.set(id,(counts.get(id)??0)+1)
  const lines:string[]=[]
  for (const [id,n] of counts) {
    const f=id===goldenRose.id?goldenRose:flowers.find(f=>f.id===id)
    const name=f?.name ?? 'Golden Rose'
    const meaning=f?.meaning ?? 'A rare treasure'
    lines.push(n+' × '+name+'  ·  '+meaning)
  }
  return lines
}

// Reveal one line of continuous handwriting at a time so connected letters keep their natural shape.
function writeInk(body:HTMLElement) {
  if (reduced()) return
  let start=360
  for (const p of body.querySelectorAll('p')){
    const height=parseFloat(getComputedStyle(p).lineHeight)
    const rows=Math.max(1, Math.round(p.offsetHeight / height))
    const frames:Keyframe[]=[]
    for(let k=0;k<rows;k++){
      const top=k*100/rows, bottom=(k+1)*100/rows
      for(const dx of [0,100]){
        const clipPath=`polygon(0 0,100% 0,100% ${top}%,${dx}% ${top}%,${dx}% ${bottom}%,0 ${bottom}%)`
        frames.push({clipPath,offset:(k+(dx===0?0:.995))/rows})
      }
    }
    const duration=Math.min(6400, Math.max(460, p.textContent!.length*18))
    p.animate(frames,{delay:start,duration,fill:'backwards'})
    start+=duration+135
  }
}

export function createGifts(options:Options) {
  const dialog=document.createElement('dialog')
  dialog.id='gb-post'
  document.body.append(dialog)
  const find=<T extends HTMLElement=HTMLButtonElement>(selector:string)=>dialog.querySelector<T>(selector)!
  const get=<T extends HTMLElement=HTMLButtonElement>(id:string)=>find<T>('#gb-'+id)
  const say=(text:string)=>{get('status').textContent=text}
  const status='<p id="gb-status" role="status"></p>'
  let current:Letter={to:'',from:'',message:'',when:0}
  let composed=false
  let timer=0
  let incoming=false
  let visiting=false
  const note=()=>options.snapshot().design.card
  try {
    const draft=JSON.parse(localStorage.getItem(savedKey) ?? 'null')
    if(isLetter(draft)){
      current={to:draft.to,from:draft.from,message:draft.message,when:draft.when}
      composed=true
    }
  } catch { /* Drafts also work without persistent storage. */ }

  function hide(){
    clearTimeout(timer)
    dialog.close()
    dialog.replaceChildren()
    dialog.className=''
  }
  dialog.addEventListener('cancel',e=>{ e.preventDefault(); incoming=false; hide() })
  dialog.addEventListener('keydown',e=>e.stopPropagation())
  dialog.addEventListener('click',e=>{if (e.target===dialog&&!incoming) hide()})
  dialog.onclose=()=>{ if(!dialog.open) clearTimeout(timer) }

  function present(view:string,heading:string,contents:string,canClose=true){
    clearTimeout(timer)
    dialog.className='gb-'+view
    dialog.setAttribute('aria-label',heading)
    dialog.innerHTML=`<div class="gb-sheet">${corner}${corner}${canClose?close:''}${contents}</div>`
    if(canClose) find('.gb-close').onclick=hide
    if(!dialog.open) dialog.showModal()
    dialog.scrollTop=0
    dialog.focus({preventScroll:true})
  }
  function validTime(field:HTMLInputElement){
    const when=field.value ? new Date(field.value).getTime():0
    if(!field.validity.valid || !Number.isSafeInteger(when) || when<0 || when>=253402300800000){
      say('Please check the opening date.')
      field.focus()
      return
    }
    return when
  }
  function persist(){
    if(incoming||visiting) return
    try {localStorage.setItem(savedKey,JSON.stringify(current))} catch {}
  }
  function edit(next:'read'|'share'='read'){
    const data=options.snapshot()
    present('edit','Write a dedication',`
      <div class="gb-kicker">Personal dedication</div>
      <h2>A letter for you</h2>
      <div class="gb-fields">
        <label>To<input id="gb-to" type="text" autocomplete="off" maxlength="48" placeholder="Their name" dir="auto"></label>
        <label>From<input id="gb-from" type="text" autocomplete="off" maxlength="48" placeholder="Your name" dir="auto"></label>
      </div>
      <label class="gb-message-label">Your message
        <textarea id="gb-message" rows="5" maxlength="720" dir="auto" placeholder="What would you like them to know?"></textarea>
      </label>
      <div class="gb-inspire">
        <button id="gb-generate" type="button"><svg class="icon"><use href="#star"/></svg><span>Let the flowers speak</span></button>
        <span id="gb-length"></span>
      </div>
      <label class="gb-tag">Ribbon tag <em>optional</em>
        <input id="gb-tag" type="text" maxlength="32" autocomplete="off" dir="auto" placeholder="A few words for the bouquet">
      </label>
      ${status}
      <div class="gb-actions">${button('discard','Cancel')}${button('save',next==='share'?'Continue to gift':'Save & read',true)}</div>
    `)
    const message=get<HTMLTextAreaElement>('message')
    const to=get<HTMLInputElement>('to'),from=get<HTMLInputElement>('from'),tag=get<HTMLInputElement>('tag')
    to.value=current.to
    from.value=current.from
    tag.value=note()
    message.value=current.message
    const count=()=>{ get('length').textContent=message.value.length+' / 720' }
    count()
    let before:string|undefined
    message.oninput=()=>{count();before=undefined;find('#gb-generate span').textContent='Let the flowers speak'}
    get('generate').onclick=()=>{
      const fresh=before===undefined
      const restore=before
      before=fresh?message.value:undefined
      message.value=fresh?writeLines(data.ids):restore!
      message.scrollTop=0
      count()
      find('#gb-generate span').textContent=fresh?'Undo suggestion':'Let the flowers speak'
      options.sound('pen')
      say(fresh?(data.ids.length?'Inspired by your bouquet. Edit any line.':'A dedication for the book. Choose flowers for a personal verse.'):'')
    }
    get('discard').onclick=hide
    get('save').onclick=()=>{
      current={to:to.value.trim(),from:from.value.trim(),message:message.value.trim()||writeLines(data.ids),when:current.when}
      composed=true
      persist()
      const savedCard=tag.value.trim()
      if(data.design.card!==savedCard) options.onNote(savedCard)
      if(next==='share') share()
      else read()
    }
  }

  function letter(g:Keepsake, mode:'author'|'recipient'|'preview'){
    const receive=mode==='recipient',preview=mode==='preview'
    present('letter','Your letter',`
      ${paperMark}
      <div class="gb-hand">
        <p id="gb-salute" dir="auto"></p>
        <p id="gb-prose" dir="auto"></p>
        <p id="gb-sign" dir="auto"></p>
      </div>
      ${g.ids.length?'<details><summary>The flowers &amp; their meanings</summary><div id="gb-list"></div></details>':''}
      <div class="gb-actions">
        ${receive||preview?button('ink','Read again'):button('revise','Edit letter')}
        ${button('proceed',receive?'See your bouquet':preview?'Back to gift':'Back to book',true)}
      </div>
    `,!receive)
    get('salute').textContent=g.to?'Dear '+g.to+',':'For you,'
    get('prose').textContent=g.message||writeLines(g.ids)
    get('sign').textContent=g.from?'With love,\n'+g.from:'With love'
    if(g.ids.length) get('list').textContent=bookNames(g.ids).join('\n')
    const hand=find<HTMLElement>('.gb-hand')
    const write=()=>{
      hand.getAnimations({subtree:true}).forEach(a=>a.cancel())
      options.sound('pen')
      writeInk(hand)
    }
    write()
    hand.onclick=()=>hand.getAnimations({subtree:true}).forEach(a=>a.finish())
    if(receive||preview) get('ink').onclick=()=>{dialog.scrollTop=0;write()}
    else get('revise').onclick=()=>edit()
    get('proceed').onclick=()=>{
      if(preview){share();return}
      hide()
      if(receive){
        incoming=false
        visiting=true
        current={to:g.to,from:g.from,message:g.message,when:0}
        composed=true
        options.open(g)
      }
    }
  }
  function read(){ letter({...options.snapshot(),...current},'author') }

  function seal(g:Keepsake, preview=false){
    incoming=!preview
    present('sealed','Sealed letter',`
      <div class="gb-kicker">${preview?'Recipient preview':'A gift for you'}</div>
      <h2 id="gb-recipient" dir="auto"></h2>
      <button id="gb-seal" type="button" aria-label="Break the wax seal">
        <span class="gb-env-paper"></span>
        <span class="gb-env-back"></span>
        <span class="gb-env-front"></span>
        <span class="gb-env-flap"></span>
        <span class="gb-wax">${paperMark}</span>
      </button>
      <div id="gb-break" aria-live="polite"></div>
      ${preview?button('return','Back to gift'):button('browse','Browse the book')}
    `,preview)
    get('recipient').textContent=g.to||'With love'
    const sealButton=get('seal')
    const wait=()=>{
      const remaining=preview?0:g.when-Date.now()
      sealButton.disabled=remaining>0
      get('break').textContent=remaining>0?'Opens '+dateLabel(g.when):'Tap the seal to open'
      if(remaining>0) timer=window.setTimeout(wait,Math.min(remaining+30,60000))
    }
    wait()
    if(preview) get('return').onclick=share
    else get('browse').onclick=()=>{incoming=false;hide()}
    sealButton.onclick=()=>{
      if(sealButton.disabled) return
      sealButton.disabled=true
      sealButton.classList.add('gb-breaking')
      get('break').textContent=''
      options.sound('wax')
      timer=window.setTimeout(()=>{options.sound('page');letter(g,preview?'preview':'recipient')},reduced()?0:1130)
    }
  }
  function share(){
    const snapshot=options.snapshot()
    if(!snapshot.ids.length) {
      present('empty','Share your bouquet',`${paperMark}<h2>A gift in bloom</h2>
        <p>Choose at least one flower to send with your letter. Use the plus sign beneath a bloom to add a stem.</p>
        <div class="gb-actions">${button('revise','Write a letter')}${button('return','Back to book',true)}</div>`)
      get('revise').onclick=()=>edit()
      get('return').onclick=hide
      return
    }
    if(!composed){ edit('share');return }
    const online=/^https?:$/.test(location.protocol)
    const standalone=!!options.html&&!document.querySelector('script[type="module"][src]')
    present('share','Prepare your gift',`
      <div class="gb-kicker">The flower post</div>
      <h2>Seal your bouquet</h2>
      <button id="gb-preview"><span class="gb-wax">${paperMark}</span><span>
        <strong id="gb-addressee"></strong>
        <small>${snapshot.ids.length} ${snapshot.ids.length===1?'stem':'stems'} · Preview envelope</small>
      </span></button>
      ${button('revise','Edit dedication')}
      <details id="gb-time">
        <summary>Choose when it opens</summary>
        <label>Opening time on your clock<input type="datetime-local" id="gb-when" max="9999-12-31T23:59"></label>
        <p>Their device shows the same moment in local time. You send the gift yourself. Anyone with the file or link can access its contents before that date.</p>
        <div class="gb-actions">${button('clear','Open anytime')}${button('calendar','Save reminder')}</div>
      </details>
      <div class="gb-actions gb-delivery">
        ${online?button('link','Copy gift link',true):''}
        ${standalone?button('file','Save gift file',!online):''}
      </div>
      ${status}
      <input id="gb-linkfield" hidden aria-label="Gift link" readonly>
      <p class="gb-disclosure">${online?'The link uses this website. Anyone with it can read your letter. ':'Open this book on a public website to copy gift links. ' }${standalone?'The offline gift file includes the built-in soundtrack, '+defaultSong+'. Your local song choice stays on this device.':''}</p>
    `)
    get('addressee').textContent=current.to?'For '+current.to:'For you'
    get('revise').onclick=()=>edit('share')
    const when=get<HTMLInputElement>('when')
    if(current.when) {
      const d=new Date(current.when)
      when.value=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
      get<HTMLDetailsElement>('time').open=true
    }
    const update=()=>{
      get('linkfield').hidden=true
      const n=validTime(when)
      if(n===undefined)return
      current.when=n
      persist()
      get('calendar').disabled=n<=Date.now()
      say(n>Date.now()?'Opens '+dateLabel(n):'')
    }
    update()
    when.onchange=update
    get('clear').onclick=()=>{when.value='';update()}
    get('calendar').onclick=()=>{
      update()
      if(current.when>Date.now())download(makeReminder(current.when),'Send-the-bouquet.ics','text/calendar;charset=utf-8')
    }
    const payload=()=>{
      const date=validTime(when)
      if(date===undefined)return
      current.when=date
      const gift={...options.snapshot(),...current}
      const token=encodeGift(gift)
      if(!decodeGift(token)){say('Please check your flowers, tag and letter.');return}
      return {gift,token}
    }
    get('preview').onclick=()=>{const data=payload();if(data)seal(data.gift,true)}
    if(online) get('link').onclick=async()=>{
      const data=payload()
      if(!data)return
      const url=location.origin+location.pathname+'#gift='+data.token
      try{
        await navigator.clipboard.writeText(url)
        if(dialog.classList.contains('gb-share'))say('Gift link copied. Send it to someone special.')
      }catch{
        if(!dialog.classList.contains('gb-share'))return
        const field=get<HTMLInputElement>('linkfield')
        field.hidden=false
        field.value=url
        field.select()
        say('Copy the selected link.')
      }
    }
    if(standalone) get('file').onclick=()=>{
      const data=payload()
      if(!data)return
      // Use the unmodified startup document. No temporary UI or prior drafts travel with it.
      const pristine=options.html.replace(/<meta name="floriography-gift" content="[\w-]+">/gi,'')
      const body=pristine.replace(/<head\b[^>]*>(?:\s*<meta charset=[^>]*>)?/i,head=>
        head+(/charset/i.test(head)?'':'<meta charset="UTF-8">')+'<meta name="floriography-gift" content="'+data.token+'">')
      if(body===pristine){ say('This copy cannot export a gift file.');return }
      download((/^\s*<!doctype/i.test(body)?'':'<!doctype html>\n')+body,'A-bouquet-for-you.html','text/html;charset=utf-8')
      say('Gift prepared. Send the saved HTML file.')
    }
  }

  function receive(){
    const token=new URLSearchParams(location.hash.slice(1)).get('gift')||
      document.querySelector<HTMLMetaElement>('meta[name="floriography-gift"]')?.content
    if(!token)return false
    const g=decodeGift(token)
    if(!g){
      present('empty','Incomplete gift',`${paperMark}<h2>A missing page</h2><p>This gift is incomplete. Ask the sender for the full link or file.</p><div class="gb-actions">${button('back','Browse the book',true)}</div>`)
      get('back').onclick=hide
      return false
    }
    seal(g)
    return true
  }
  return {write:()=>edit(),share,receive,note,read}
}
