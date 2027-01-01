import theme from 'book-theme?url'
declare const __BOOK_SONG__:string
export const defaultSong=__BOOK_SONG__
import rain from './media/rain.mp3?url'
import birds from './media/woodland.mp3?url'
import paper from './media/foley.mp3?url'
import { save, load } from './secret.ts'

const cues:Record<string,[number,number,number]> = {
  page:[0,1.94,0.43], open:[2,1.86,0.54], pen:[4,3.96,0.42], leaves:[8,2.97,0.39],
  wax:[11,1.9,0.55], close:[13,2.95,0.55]
}

// One local choice per book. Files stay in the browser, outside gift data and HTML.
function songStore(write?:File|null):Promise<File|undefined> {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('floriography.sound',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('songs')
    request.onerror=request.onblocked=()=>reject()
    request.onsuccess=()=>{
      const db=request.result
      try{
        const tx=db.transaction('songs',write===undefined?'readonly':'readwrite')
        const store=tx.objectStore('songs')
        const key=location.pathname
        const op=write===undefined?store.get(key):write?store.put(write,key):store.delete(key)
        tx.oncomplete=()=>resolve(op.result instanceof File?op.result:undefined)
        tx.onabort=tx.onerror=()=>reject()
      }catch(error){reject(error)}
      finally{db.close()}
    }
  })
}

type Player={audio:HTMLAudioElement,source:MediaElementAudioSourceNode,level:GainNode}
function release(p?:Player){
  if(!p)return
  p.audio.onerror=null
  p.audio.pause()
  if(p.audio.src.startsWith('blob:'))URL.revokeObjectURL(p.audio.src)
  p.audio.removeAttribute('src')
  p.audio.load()
  p.source.disconnect()
  p.level.disconnect()
}

export class Soundscape {
  private context?: AudioContext
  private master?: GainNode
  private sources = new Map<string,Promise<AudioBuffer>>()
  private loopGains:GainNode[]=[]
  private place='golden'
  private file?:File
  private player?:Player
  private sessionOnly=false
  private ready=songStore().then(file=>{this.file=file}).catch(()=>{}).finally(()=>{
    this.busy=false
    this.onchange()
  })
  get name(){return this.file?.name}
  enabled=false
  busy=true
  private notice=''
  get message(){return this.notice||(this.sessionOnly?'This song will stay until you close the page.':'')}
  onchange=()=>{}
  music=Number(load('music',39))
  nature=Number(load('nature',39))
  private init(){
    this.context ??= new AudioContext()
    const ctx=this.context
    if (!this.master){
      this.master=ctx.createGain()
      this.master.connect(ctx.destination)
      this.master.gain.value=0
      void this.buffer(paper)
      ;[birds,rain].forEach((url,i)=>{
        const mix=ctx.createGain()
        mix.gain.value=0
        mix.connect(this.master!)
        this.loopGains[i]=mix
        void this.buffer(url).then(buf=>{
          const source=ctx.createBufferSource()
          source.buffer=buf
          source.loop=true
          source.connect(mix)
          source.start()
        })
      })
    }
  }
  private buffer(url:string){
    // Inline MP3s are local even in a file:// edition.
    if(!this.sources.has(url))this.sources.set(url, fetch(url).then(r=>r.arrayBuffer()).then(bytes=>this.context!.decodeAudioData(bytes)))
    return this.sources.get(url)!
  }
  // Stream long recordings instead of decoding the full track into phone memory.
  private connect(file?:File):Player{
    const ctx=this.context!
    const audio=new Audio()
    audio.loop=true
    const source=ctx.createMediaElementSource(audio)
    const level=ctx.createGain()
    level.gain.value=0
    source.connect(level).connect(this.master!)
    audio.src=file ? URL.createObjectURL(file) : theme
    return {audio,source,level}
  }
  private use(player:Player,file?:File){
    release(this.player)
    this.player=player
    this.file=file
    player.audio.onerror=()=>{
      if(this.player!==player)return
      if(file)void this.reset('This track stopped working. '+defaultSong+' is back.')
      else{
        this.enabled=false
        this.notice='Could not play the soundtrack. Try another song.'
        this.mix()
        this.onchange()
      }
    }
  }
  async choose(file:File){
    if(this.busy)return
    this.busy=true
    this.notice='Opening your song…'
    this.onchange()
    let next:Player|undefined
    try{
      this.init()
      next=this.connect(file)
      // Request both permissions from this gesture. The new player stays silent
      // until it can play, so a broken file leaves the old selection intact.
      const start=this.context!.resume()
      try{
        await Promise.all([start,next.audio.play()])
      }catch(error){
        if(!(error instanceof DOMException&&error.name==='NotAllowedError'))throw error
        this.enabled=false
        this.notice='Tap Listen to start your song.'
      }
      this.use(next,file)
      if(!next.audio.paused){
        this.enabled=true
        this.notice=''
      }
      this.mix()
      this.onchange()
      this.sessionOnly=false
      try{await songStore(file)}
      catch{
        this.sessionOnly=true
        await songStore(null).catch(()=>{})
      }
    }catch{
      release(next)
      this.notice='Couldn’t play this file. Try an MP3 or WAV.'
      this.mix()
    }finally{
      this.busy=false
      this.onchange()
    }
  }
  async reset(message=''){
    this.busy=true
    release(this.player)
    this.player=this.file=undefined
    if(this.master)this.use(this.connect())
    this.sessionOnly=false
    this.notice=message
    this.mix()
    this.onchange()
    try{await songStore(null)}
    catch{this.notice='Couldn’t clear browser storage. The default song will play for this visit.'}
    this.busy=false
    this.onchange()
  }
  async toggle(){
    if(this.enabled){
      this.notice=''
      this.enabled=false
      this.mix()
      this.onchange()
      return
    }
    this.init()
    const start=this.context!.resume()
    await this.ready
    if(this.busy)return
    if(!this.player)this.use(this.connect(this.file),this.file)
    const player=this.player
    this.notice=''
    try{
      await Promise.all([start,player?.audio.play()])
    }catch(error){
      if(!this.file||!player||error instanceof DOMException&&error.name==='NotAllowedError')throw error
      if(this.player===player)await this.reset('The saved song is unavailable. Choose it again.')
    }
    this.enabled=true
    this.mix()
    this.onchange()
  }
  mix(place=this.place){
    this.place=place
    save('music',this.music)
    save('nature',this.nature)
    if (!this.context || !this.master)return
    const ctx=this.context, now=ctx.currentTime
    const on=this.enabled&&!document.hidden
    this.master.gain.setTargetAtTime(on?0.84:0,now,.09)
    const outside=place==='rain' ? [0,0.8] : place==='morning'?[0.76,0]:place==='golden'?[0.29,0]:[0,0]
    const levels=outside.map(x=>x*this.nature/100)
    this.loopGains.forEach((mix,i)=>mix.gain.setTargetAtTime(levels[i],now,.45))
    const audio=this.player?.audio
    this.player?.level.gain.setTargetAtTime(this.music/100,now,.14)
    if(!on)window.setTimeout(()=>{
      if(!this.enabled||document.hidden){
        this.player?.audio.pause()
        void ctx.suspend()
      }
    },540)
    else{
      if(ctx.state==='suspended')void ctx.resume()
      if(audio?.paused)void audio.play().catch(()=>{
        if(audio===this.player?.audio&&this.enabled&&!document.hidden){
          this.enabled=false
          this.notice='Tap Listen to continue your song.'
          this.mix()
          this.onchange()
        }
      })
    }
  }
  play=async(key:string)=>{
    if(!this.enabled||!this.context||!this.master||document.hidden)return
    const [start,length,gain]=cues[key]||cues.page
    const c=this.context, audio=await this.buffer(paper)
    const voice=c.createBufferSource(),amp=c.createGain()
    voice.buffer=audio
    voice.connect(amp).connect(this.master)
    const t=c.currentTime
    const speed=key==='page'?1.45+Math.random()*.2:1
    voice.playbackRate.value=speed
    amp.gain.setValueAtTime(0,t)
    amp.gain.linearRampToValueAtTime(gain*.7,t+.025)
    amp.gain.setValueAtTime(gain*.7,t+length/speed-.18)
    amp.gain.linearRampToValueAtTime(0,t+length/speed)
    voice.start(0,start,length)
  }
}
