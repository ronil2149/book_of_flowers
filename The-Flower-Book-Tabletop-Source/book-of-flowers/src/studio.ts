import { type Design, defaults } from './arrangement.ts'
import { localSeason, save, load, dayFlower } from './secret.ts'
import { flowers } from './catalog.ts'
import { icon, miniature } from './ornaments.ts'
import type { Stage } from './stage.ts'
import { Soundscape, defaultSong } from './soundscape.ts'
import './music.css'
import { reduceMotion } from './stage.ts'
const el=(id:string)=>document.getElementById(id)!
const title={golden:'Golden hour',rain:'Rainy afternoon',midnight:'Midnight',morning:'Spring morning'}
const seasons=['auto','spring','summer','autumn','winter']
const swatches:Record<string,string>={'#941d3e':'Garnet','#d9a35c':'Honey','#efe1c5':'Pearl','#bd7287':'Dusty rose','#3c6658':'Juniper','#444272':'Iris'}
export const sound=new Soundscape()
let timer=0
export function whisper(text:string){
  const toast=el('whisper')
  toast.textContent=text
  toast.classList.add('show')
  clearTimeout(timer)
  timer=window.setTimeout(()=>toast.classList.remove('show'),3200)
}
function escapeClose(d:HTMLDialogElement){
  d.onclick=e=>{if(e.target===d)d.close()}
  d.querySelector<HTMLElement>('.close')!.onclick=()=>d.close()
}
function syncAudio(){
  const button=el('sound')
  button.setAttribute('aria-pressed',String(sound.enabled))
  button.setAttribute('aria-label',sound.enabled?'Mute sound':'Turn on sound')
  button.querySelector('span')!.textContent=sound.enabled?'Sound on':'Sound off'
  const compact=el('mute3D')
  if(compact){
    compact.setAttribute('aria-pressed',String(sound.enabled))
    compact.setAttribute('aria-label',sound.enabled?'Mute sound':'Turn on sound')
    compact.title=compact.getAttribute('aria-label')!
  }
  const listen=el('music')
  if(!listen){
    if(sound.message&&!sound.busy)whisper(sound.message)
    return
  }
  listen.querySelector('span')!.textContent=sound.enabled?'Mute':'Listen'
  listen.setAttribute('aria-pressed',String(sound.enabled))
  const track=el('songName')
  track.textContent=sound.name?.replace(/\.[^.]+$/,'')||defaultSong
  track.title=sound.name||defaultSong
  el('songStatus').textContent=sound.message||(sound.name?'Loops on this device only.':defaultSong==='Apocalypse'?'Cigarettes After Sex · Loop':'Loops in the background.')
  el('chooseSong').textContent=sound.name?'Change song':'Choose song'
  el('resetSong').hidden=!sound.name
  for(const control of [listen,el('resetSong'),el('chooseSong')])control.toggleAttribute('disabled',sound.busy)
}
const toTitle=(str:string)=>str[0].toUpperCase()+str.slice(1)
const heading=(name:string)=>'<h2>'+name+'</h2><button class="close" aria-label="Close">'+icon('x')+'</button>'
const clay=(key:string,values:string[])=>'<div class="buttons">'+values.map(value=>'<button data-key="'+key+'" data-value="'+value+'">'+toTitle(value)+'</button>').join('')+'</div>'

export function createStudio(stage:Stage,hooks:{
  apply:()=>void,
  jump:(i:number)=>void,
  visited:Set<string>,
  read:()=>void
}){
  const panel=document.createElement('dialog')
  panel.id='studio'
  document.body.append(panel)
  const saved=load<Design>('design',defaults)
  const design={...defaults,...saved}
  let environment:keyof typeof title='golden',season='auto'
  function atmosphere(env:string,seasonKey:string,remember=true) {
    environment=Object.hasOwn(title,env)?env as keyof typeof title:'golden'
    season=seasons.includes(seasonKey)?seasonKey:'auto'
    const now=new Date()
    const actual=season==='auto'?localSeason(now):season
    const body=document.body
    body.dataset.light=environment
    if(el('name').textContent==='Moonflower')body.classList.toggle('moon-page', environment==='midnight'||now.getHours()===0)
    body.dataset.season=actual
    el('place').querySelector('span')!.textContent=title[environment]
    const particles=el('dust')
    const count=environment==='rain'?43:actual==='winter'?38:19
    particles.replaceChildren()
    if(!reduceMotion.matches) for(let i=0;i<count;i++){
      const part=document.createElement('i')
      const rain=environment==='rain'
      part.className=rain?'raindrop':i%4===0?'mote':actual
      const speed=rain?1.75+Math.random()*1.51:10+12*Math.random()
      const pos=(i%2?.85:0)+.15*Math.random()
      part.style.cssText='left:'+((Math.random()>.23?pos:Math.random())*100)+'%;animation-duration:'+speed+'s;animation-delay:-'+Math.random()*speed+'s;--size:'+(Math.random()*.8+.45)+';--sway:'+(Math.random()*7-3.5)+'vw'
      particles.append(part)
    }
    if(remember)save('room',[environment,season])
    sound.mix(environment)
    stage.illuminate(environment,actual)
  }
  const last=load<string[]>('room',[])
  atmosphere(last[0],last[1])
  document.addEventListener('visibilitychange',()=>sound.mix())
  reduceMotion.addEventListener('change',()=>atmosphere(environment,season,false))
  sound.onchange=syncAudio
  el('place').setAttribute('aria-label','Light, seasons, music and discoveries')
  async function toggle(){
    try{await sound.toggle()}
    catch{whisper('Audio could not start. Tap the sound control again.')}
  }
  el('sound').onclick=toggle
  // Start on a trusted gesture. A later mute must survive all subsequent
  // page turns, scene changes and openings of the designer.
  const first=new AbortController()
  function firstGesture(event:Event){
    if(!event.isTrusted || (event instanceof KeyboardEvent &&
      !['Enter',' ','ArrowLeft','ArrowRight'].includes(event.key)))return
    first.abort()
    const target=event.target as Element|null
    if(target?.closest?.('#sound,#mute3D,#music,#chooseSong,#songFile,#resetSong')||sound.enabled)return
    void toggle()
  }
  for(const event of ['click','touchend','keydown']){
    document.addEventListener(event,firstGesture,{capture:true,passive:true,signal:first.signal})
  }
  const mobileMute=document.createElement('button')
  mobileMute.id='mute3D'
  mobileMute.innerHTML=icon('i-sound')
  mobileMute.onclick=toggle
  document.querySelector('header nav')!.prepend(mobileMute)
  syncAudio()
  function highlight(data:Record<string,unknown>){
    panel.querySelectorAll<HTMLButtonElement>('button[data-key]').forEach(btn=>{
      const key=btn.dataset.key!,v=data[key]
      btn.setAttribute('aria-pressed',String(typeof v==='boolean'?v:v===btn.dataset.value))
    })
  }
  function room(){
    const today=dayFlower(new Date(),flowers.length)
    const f=flowers[today]
    panel.setAttribute('aria-label','Light, seasons and music')
    panel.innerHTML='<div class="station">'+heading('At the window')+
      '<div class="scenes">'+Object.entries(title).map(([key,name])=>'<button data-key="environment" data-value="'+key+'"><i class="t-'+key+'"></i>'+name+'</button>').join('')+'</div>'+
      '<h3>Season</h3>'+clay('season',seasons)+
      '<div class="levels"><button id="music">'+icon('i-sound')+'<span></span></button><label>Music<input aria-label="Music volume" type="range" min="0" max="100" value="'+sound.music+'"></label><label>Garden<input aria-label="Nature volume" type="range" min="0" max="100" value="'+sound.nature+'"></label></div>'+
      '<div class="song"><div><strong id="songName" dir="auto"></strong><span id="songStatus" role="status"></span></div>'+
      '<button id="chooseSong"></button><button id="resetSong" title="Restore '+defaultSong+'" aria-label="Restore '+defaultSong+'" hidden>'+icon('x')+'</button>'+
      '<input hidden id="songFile" type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac"></div>'+
      '<div class="today"><button id="day">'+miniature(f)+'<span>Flower of the day<b>'+f.name+'</b></span></button><button id="readNote">'+icon('i-letter')+'Read letter</button></div>'+
      '<p class="discovery">'+(hooks.visited.size>=flowers.length?'Your Golden Rose is waiting in the index.':hooks.visited.size+' of '+flowers.length+' discovered · Find them all for a golden rose')+'</p>'+
      '<button id="resume" class="action">Back to the book</button></div>'
    const activate=()=>{
      highlight({environment,season})
      syncAudio()
    }
    panel.querySelectorAll<HTMLButtonElement>('button[data-key]').forEach(btn=>btn.onclick=()=>{
      const {key,value}=btn.dataset
      if(key==='environment')atmosphere(value!,season)
      else atmosphere(environment,value!)
      activate()
    })
    panel.querySelectorAll<HTMLInputElement>('.levels input').forEach((input,i)=>input.oninput=()=>{
      if(i===0)sound.music=Number(input.value)
      else sound.nature=Number(input.value)
      sound.mix()
    })
    el('music').onclick=toggle
    const file=el('songFile') as HTMLInputElement
    el('chooseSong').onclick=()=>file.click()
    file.onchange=()=>{
      const selection=file.files?.[0]
      file.value=''
      if(selection)void sound.choose(selection)
    }
    el('resetSong').onclick=()=>void sound.reset()
    el('readNote').onclick=()=>{panel.close();hooks.read()}
    el('day').onclick=()=>{panel.close();hooks.jump(today)}
    el('resume').onclick=()=>panel.close()
    activate()
    escapeClose(panel)
    panel.showModal()
  }
  function tailor(){
    const trial={...design}
    panel.setAttribute('aria-label','Bouquet design')
    panel.innerHTML='<div class="station">'+heading('The flower shop')+
      '<h3>Arrangement</h3>'+clay('vessel',['wrap','vase','basket','box'])+
      '<section id="paperChoice"><h3>Paper</h3>'+clay('paper',['ivory','kraft','black','vellum'])+'</section>'+
      '<h3>Ribbon</h3><div class="swatches">'+Object.entries(swatches).map(([hex,name])=>'<button title="'+name+'" aria-label="'+name+' ribbon" style="background:'+hex+'" data-key="ribbon" data-value="'+hex+'"></button>').join('')+'</div>'+clay('fabric',['satin','linen','velvet'])+
      '<h3>Foliage</h3><div class="buttons"><button data-key="gypsophila">Baby’s breath</button><button data-key="eucalyptus">Eucalyptus</button><button data-key="greenery">Greenery</button></div>'+
      '<label class="tag">Gift tag<input maxlength="32" placeholder="A few words for the ribbon…" id="tag"></label>'+
      '<div class="tailor-end"><button id="resetDesign">Reset</button><button class="action" id="useDesign">Dress the bouquet</button></div></div>'
    const refresh=()=>{
      highlight(trial)
      el('paperChoice').hidden=trial.vessel!=='wrap'
    }
    const tag=panel.querySelector<HTMLInputElement>('#tag')!
    tag.value=trial.card
    panel.querySelectorAll<HTMLButtonElement>('button[data-key]').forEach(btn=>btn.onclick=()=>{
      const key=btn.dataset.key! as keyof Design
      Object.assign(trial,{[key]:typeof trial[key]==='boolean'?!trial[key]:btn.dataset.value})
      refresh()
    })
    refresh()
    el('resetDesign').onclick=()=>{Object.assign(trial,defaults);tag.value='';refresh()}
    el('useDesign').onclick=()=>{
      trial.card=tag.value.trim()
      Object.assign(design,trial)
      save('design',design)
      panel.close()
      hooks.apply()
      sound.play('leaves')
    }
    escapeClose(panel)
    panel.showModal()
  }
  function extra(id:string){
    const tea=id==='chamomile'
    panel.innerHTML='<div class="station extra">'+heading(tea?'Stay for tea':'One last thing')+
      (tea?'<svg viewBox="0 0 210 142" aria-hidden="true"><ellipse cx="103" cy="123" rx="90" ry="12" fill="#b9955a45"/><g stroke="#916135" stroke-width="2" fill="none"><path d="M152 68C206 40 196 109 148 105"/><path d="M37 62Q40 125 100 125T163 62" fill="#fffaec"/><ellipse cx="100" cy="61" rx="63" ry="13" fill="#db9d42"/><path d="M49 91Q98 112 152 91" stroke="#bb914c"/></g><g class="steam" fill="none" stroke="#a57138" stroke-linecap="round"><path d="M78 49Q91 39 78 30T78 9M99 42Q113 34 99 22T101 5M120 49Q135 41 120 31T120 12"/></g><g transform="translate(101 61) scale(.7 .45)" fill="white">'+Array.from({length:12},(_,i)=>'<ellipse rx="4" ry="12" cy="10" transform="rotate('+i*30+')"/>').join('')+'<circle r="8" fill="#efab24"/></g></svg>':icon('heart'))+
      '<p>'+(tea?'I saved you the quietest seat in the house. There’s no need to talk.':'In the language of flowers, I still haven’t found a word for the way you make an ordinary day feel.')+'</p><button id="closeExtra" class="action">Back to the book</button></div>'
    el('closeExtra').onclick=()=>panel.close()
    escapeClose(panel)
    panel.showModal()
  }
  return {room,tailor,extra,design,atmosphere,get environment(){return environment},get season(){return season}}
}
