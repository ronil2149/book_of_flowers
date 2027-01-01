import { Stage,reduceMotion } from './stage.ts'
import type { Flower } from './catalog.ts'
import { sound,whisper } from './studio.ts'
import { gsap } from 'gsap'
import { miniature } from './ornaments.ts'
const get = (id:string)=>document.getElementById(id)!
type Spot={x:number,y:number}
const distance=(a:Spot,b:Spot)=>Math.hypot(a.x-b.x,a.y-b.y)

export function bindViewer(stage:Stage,target:HTMLElement,hooks:{
  locked:()=>boolean, flower:()=>Flower|undefined,
  names:()=>Flower[], swap:(a:number,b:number)=>void
}){
  const fingers=new Map<number,Spot>()
  let multi=false,start:Spot={x:0,y:0},consumedUntil=0,lastRose=0
  let isMoving=false
  const handles=document.createElement('div')
  handles.id='handles'
  document.body.append(handles)
  const move=get('moveFlower')
  let selected=-1
  function refresh(){
    handles.replaceChildren()
    if(!isMoving)return
    const spots=stage.slots(), names=hooks.names()
    for(const p of spots){
      const b=document.createElement('button')
      const name=names[p.i]?.name
      if(!name)continue
      b.textContent=String(p.i+1)
      b.setAttribute('aria-label',name+' stem '+(p.i+1))
      b.style.left=p.x+'px'
      b.style.top=p.y+'px'
      b.classList.toggle('chosen',selected===p.i)
      b.classList.toggle('tiny',names.length>26)
      const choose=(i:number)=>{
        if(hooks.locked())return
        const from=selected
        if(from<0){selected=i;refresh();return}
        selected=-1
        if(i!==from)hooks.swap(from,i)
        else refresh()
      }
      let dragging=false
      b.onpointerdown=e=>{
        if(hooks.locked())return
        b.setPointerCapture(e.pointerId)
        dragging=false
      }
      b.onpointermove=e=>{
        if(!b.hasPointerCapture(e.pointerId))return
        if(!dragging&&distance(p,e)<6)return
        dragging=true
        b.classList.add('carried')
        b.innerHTML=miniature(names[p.i])
        b.style.left=e.clientX+'px';b.style.top=e.clientY+'px'
        const nearest=spots.reduce((a,n)=>distance(n,e)<distance(a,e)?n:a)
        Array.from(handles.children).forEach((dot,i)=>dot.classList.toggle('drop',nearest.i===i))
      }
      b.onpointerup=e=>{
        if(dragging){
          const drop=spots.reduce((a,n)=>distance(n,e)<distance(a,e)?n:a)
          selected=p.i
          if(distance(drop,e)<70)choose(drop.i)
          else{selected=-1;refresh()}
        }
      }
      b.onpointercancel=()=>{selected=-1;refresh()}
      b.onclick=()=>{if(!dragging)choose(p.i)}
      handles.append(b)
    }
  }
  function exit(){
    multi=false;lastRose=0
    fingers.clear()
    isMoving=false
    move.setAttribute('aria-pressed','false')
    document.body.classList.remove('moving')
    selected=-1
    refresh()
  }
  move.onclick=()=>{
    if(hooks.locked()||stage.busy)return
    if(isMoving){exit();return}
    stage.magnify(1)
    isMoving=true
    move.setAttribute('aria-pressed','true')
    document.body.classList.add('moving')
    refresh()
    requestAnimationFrame(()=>{if(isMoving)refresh()})
    whisper('Drag one number onto another, or tap two to swap.')
  }
  window.addEventListener('resize',()=>{if(isMoving)setTimeout(refresh,200)})
  const magnify=(value:number,dx=0,dy=0)=>{
    if(hooks.locked()||isMoving)return
    stage.magnify(value,dx,dy)
  }
  get('near').onclick=()=>magnify(stage.zoom*1.38)
  get('far').onclick=()=>magnify(stage.zoom/1.38)
  get('lifeSize').onclick=()=>magnify(1)
  target.addEventListener('wheel',e=>{
    if(hooks.locked()||e.ctrlKey||stage.busy)return
    e.preventDefault()
    magnify(stage.zoom*Math.exp(-.0017*e.deltaY))
  },{passive:false})
  target.addEventListener('pointerdown',e=>{
    if(hooks.locked()||stage.busy||e.button!==0||isMoving)return
    target.setPointerCapture(e.pointerId)
    if(!fingers.size){multi=false;start={x:e.clientX,y:e.clientY}}
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(fingers.size>1){multi=true;lastRose=0}
  })
  target.addEventListener('pointermove',e=>{
    const prev=fingers.get(e.pointerId)
    if(!prev||hooks.locked())return
    const next={x:e.clientX,y:e.clientY}
    const dx=next.x-prev.x,dy=next.y-prev.y
    const other=Array.from(fingers.entries()).find(([id])=>id!==e.pointerId)?.[1]
    if(other){
      magnify(stage.zoom*distance(other,next)/Math.max(2,distance(other,prev)),dx/2,dy/2)
    }else if(multi||distance(next,start)>5){
      multi=true;lastRose=0
      if(stage.zoom>1&&!e.shiftKey)magnify(stage.zoom,dx,dy)
      else stage.turn(dx,dy)
    }
    fingers.set(e.pointerId,next)
  })
  const finish=(e:PointerEvent)=>{
    if(!fingers.delete(e.pointerId))return
    const f=hooks.flower()
    if(multi||e.type==='pointercancel'||stage.busy||hooks.locked()){
      consumedUntil=performance.now()+300
      return
    }
    if(f?.form==='rose' && stage.zoom===1){
      const now=performance.now()
      consumedUntil=now+420
      if(lastRose>0&&now-lastRose<325){
        sound.play('leaves')
        stage.shed(18)
        lastRose=0
      }else{
        lastRose=now
      }
    }
  }
  target.addEventListener('pointerup',finish)
  target.addEventListener('pointercancel',finish)
  target.addEventListener('lostpointercapture',e=>fingers.delete(e.pointerId))
  window.addEventListener('blur',()=>{fingers.clear();lastRose=0})
  return {exit,refresh,moving:()=>isMoving,consumed:()=>performance.now()<consumedUntil||isMoving}
}

export function makeEnding(stage:Stage,share:()=>void){
  const b=document.body,film=get('keepsake'),volume=get('volume'),exhibit=get('exhibit')
  // Turn the left half of the book around its actual spine. The front board
  // shares the dimensions of the printed page, even on a one-page phone.
  const lid=document.createElement('div'),jacket=document.createElement('div')
  const leaf=document.createElement('div'),cover=get('cover')
  lid.id='closing'
  lid.inert=true
  jacket.className='jacket'
  leaf.className='inside-board'
  lid.append(leaf,jacket)
  let sequence:gsap.core.Timeline|undefined
  const table=get('volume')
  let aspect=1
  const size=()=>{
    aspect=table.clientHeight/(table.clientWidth*.655)
    jacket.style.height=table.clientWidth*.655+'px'
    jacket.style.transform='scaleY('+aspect+')'
  }
  const resize=new ResizeObserver(size)
  const stop=()=>{
    sequence?.kill()
    film.hidden=true
    resize.disconnect()
    volume.append(cover)
    lid.remove()
    leaf.replaceChildren()
    b.classList.remove('epilogue','bound','closing-book')
    document.querySelector('main')!.inert=false
    volume.style.removeProperty('--closed')
    for(const node of [volume,exhibit,film,film.querySelector('p') as HTMLElement]){
      for(const prop of ['translate','scale','rotate','opacity'])node.style.removeProperty(prop)
    }
    document.querySelectorAll('.last-petal').forEach(p=>p.remove())
    get('cinema').focus({preventScroll:true})
  }
  function start(){
    if(stage.busy||!stage.opened)return
    stage.magnify(1)
    b.classList.add('epilogue')
    document.querySelector('main')!.inert=true
    for (const item of volume.querySelectorAll(':scope > .reading-copy,:scope > .table-page')){
      leaf.append(item.cloneNode(true))
    }
    jacket.append(cover)
    volume.append(lid)
    resize.observe(table)
    size()
    film.hidden=false
    const small=innerWidth/innerHeight<.85
    const para=film.querySelector('p')!
    const state={t:0}
    function frame(){
      const t=state.t
      const pull=gsap.utils.clamp(0,1,t/.65)
      const bind=gsap.utils.clamp(0,1,(t-.45)/.39)
      const fold=(1-Math.cos(bind*Math.PI))/2
      b.classList.toggle('closing-book',fold>0)
      b.classList.toggle('bound',fold>.5)
      const a=Math.PI*fold
      lid.style.transform='matrix('+(-Math.cos(a))+','+(-1.22*aspect*Math.sin(a))+',0,1,0,0)'
      volume.style.setProperty('--closed',String(fold))
      volume.style.scale=String(1-(small?.18:.27)*pull)
      volume.style.translate=(small?7:6)*pull+'vw '+(small?-1:0)*pull+'vh'
      volume.style.rotate=8*pull+'deg'
      exhibit.style.translate=(small?-18:-17)*pull+'vw '+(small?-5:0)*pull+'vh'
      exhibit.style.scale=String(1-.19*pull)
      para.style.opacity=String(gsap.utils.clamp(0,1,(t-.32)*2.1))
    }
    if(reduceMotion.matches){state.t=1;frame();get('over').focus();return}
    sound.play('leaves')
    for(let i=0;i<13;i++){
      const p=document.createElement('i')
      p.className='last-petal'
      p.style.left=(17+Math.random()*67)+'%'
      p.style.animationDelay=i*.23+'s'
      p.style.setProperty('--spin',(240+Math.random()*510)+'deg')
      film.append(p)
    }
    sequence=gsap.timeline().to(state,{t:1,ease:'sine.inOut',duration:6,onUpdate:frame})
      .call(()=>{void sound.play('close')},[],4.4)
    get('over').focus()
  }
  get('over').onclick=get('encore').onclick=stop
  get('sendAfter').onclick=()=>{stop();share()}
  return {start,stop}
}
