import type { Flower } from './catalog.ts'
export const goldenRose: Flower = {
  id:'golden-rose', name:'Golden Rose', latin:'Rosa aurea · an imagined cultivar',
  dari:'گل مرسل طلایی',
  verse:'The golden rose honours a love that deepens with time.',
  meaning:'Lasting love', form:'rose', color:'#efac29', shadow:'#963514', light:'#fff8bf',
  center:'#fce19e', petals:10,layers:6,width:1.12
}
export function load<T>(name:string, fallback:T): T {
  try {
    const saved = localStorage.getItem('floriography.' + name)
    if (saved) return JSON.parse(saved) ?? fallback
  } catch {}
  return fallback
}
export function save(name:string, value:unknown) {
  try { localStorage.setItem('floriography.' + name, JSON.stringify(value)) } catch {}
}
export function dayFlower(day:Date,count:number) {
  const n=Math.floor(Date.UTC(day.getFullYear(),day.getMonth(),day.getDate())/86400000)
  return ((n*17 + Math.floor(n/3)*7 + 9)%count + count)%count
}
export function localSeason(date:Date) {
  return ['winter','spring','summer','autumn'][Math.floor(((date.getMonth()+1)%12)/3)]
}
