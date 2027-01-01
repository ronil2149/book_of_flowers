import { Vector3 } from 'three'
import type { Flower } from './catalog.ts'

// A bloom is positioned by the middle of its open face. The base of a
// trumpet or cup can be quite far from this point.
export const isSpike = (f:Flower) => ['lavender','spike','bell'].includes(f.form)
export type Shape = ReturnType<typeof silhouette>
export function silhouette(flowers:Flower[]){
  const n=flowers.length
  const spires=flowers.filter(isSpike).length / n
  const slim=flowers.filter(f=>f.form==='lavender').length / n
  const breadth=1-.145*spires-.14*slim
  const span=(n===1?1.05:n===2?1.24:n<=5?1.33+.09*(n-3):Math.min(1.82,1.58+.033*(n-6)))*breadth
  const cuff=(n===1?.736:n===2?.828:n<=5?.86+.042*(n-3):.982+.075*(1-Math.exp(-(n-5)/10)))*(1-.12*spires)
  const height=n===1?.88:n===2?.93:n<5?.98:1.04
  const top=n===1?2.53:n===2?2.84:n===3?3.08:n<6?3.22:3.42
  const heart=n===1?1.66:n===2?1.82:n<=5?1.94:2.09
  return {n,span,cuff,height,top,heart,breadth,spires}
}

// x, height, depth, flower radius. Small posies have separate silhouettes.
// The wider back row sits higher. Stems in front nest into the gaps.
const posies:Record<number,number[][]>={
  1:[[0,1.68,.39,.758]],
  2:[[-.52,2.03,.12,.72],[.52,1.63,.77,.69]],
  3:[[.04,2.42,-.04,.72],[-.58,1.46,.89,.69],[.60,1.63,.66,.67]],
  4:[[-.04,1.27,1.04,.69],[.05,2.62,-.15,.67],[-.86,1.97,.48,.63],[.90,1.89,.3,.62]],
  5:[[.01,1.33,1.03,.69],[-.47,2.53,.04,.64],[.93,1.70,.52,.60],[.56,2.48,-.03,.62],[-.96,1.76,.57,.60]],
}
export function place(i:number,s:Shape) {
  const {n,breadth,heart,spires}=s
  const phase=i*2.39996323+.255
  const {sin,cos,PI}=Math
  let x:number,y:number,z:number,r:number
  if(n<=5){
    ;[x,y,z,r]=posies[n][i]
  } else if(n<=10) {
    // Walk the outer ring in jumps to mix consecutive picks of one colour.
    const jump=[2,5,3,3,4][n-6]
    const index=n===7 && i ? [0,2,4,1,3,5][i-1] : (i-1)*jump%(n-1)
    const a=1.31+index*PI*2/(n-1)
    x=i ? (1.013+.059*(n-6))*cos(a):-.04
    y=i ? heart+(.853+.028*(n-6))*sin(a):heart-.02
    z=i ? .40-.61*sin(a):1.23
    r=([.676,.656,.615,.57,.53][n-6])*(i?1:1.077)
  } else {
    // Equal-area spiral packing. Each additional stem gets a smaller share
    // of a continuous dome, without an empty ring at counts such as 11/12.
    const edge=Math.sqrt((i+.5)/n)
    r=1.83/Math.sqrt(n+.6)
    x=(1.91-.84*r)*edge*cos(phase)
    y=heart+(1.55-.77*r)*edge*sin(phase)
    z=1.32-1.03*edge*edge-.54*edge*sin(phase)
  }
  const jitter=n===1?0:r
  const centre=new Vector3((x+.068*jitter*sin(phase))*breadth,
    y+.064*jitter*cos(phase*1.8)+.13*spires,z+.12*jitter*sin(phase*2.8))
  return {centre,phase,radius:r*(1+.059*cos(phase)+.018*sin(phase*3))}
}
