// Optional sender utility. Run from a private terminal with Node 24.
// No network request is made unless both --schedule and an explicit confirmation are supplied.
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { createHash } from 'node:crypto'
import { decodeGift } from '../src/letters.ts'

function address(value) {
  const valid=/^[A-Za-z0-9_+.'%-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/
  if(typeof value!=='string'||value.length>254||!valid.test(value)||value.includes('..'))
    throw Error('Use one plain email address for each person.')
  return value
}

export function prepare({link,to,from,time},now=Date.now()) {
  if(typeof link!=='string'||link.length>16384||!/^(https:\/\/)[^\s]+#gift=[\w-]+$/.test(link))
    throw Error('Paste a full HTTPS gift link copied from your hosted book.')
  const u=new URL(link)
  if(u.username||u.password||u.search||!u.hostname.includes('.')||u.hostname.endsWith('.localhost')||/^\d+\./.test(u.hostname)
    || !decodeGift(u.hash.slice(6))) throw Error('Use a working public book address and a complete gift link.')
  const date=/^(\d{4})-(\d{2})-(\d{2})T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?(?:Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/.exec(time)
  const due=Date.parse(time)
  if(!date || !Number.isFinite(due) || +date[3] > new Date(Date.UTC(+date[1],+date[2],0)).getUTCDate())
    throw Error('Use a valid ISO date with a time and timezone such as Z or -05:00.')
  if(due<=now||due-now>30*86400000) throw Error('Choose a time in the next 30 days.')
  return {
    from:address(from), to:[address(to)], subject:'A bouquet for you',
    text:'Someone picked these flowers for you, one by one.\n\nOpen your letter and bouquet\n'+u.href,
    scheduled_at:new Date(due).toISOString(),
  }
}

export async function schedule(fields,{confirm='',live=false,key='',request=fetch,now=Date.now()}={}) {
  const mail=prepare(fields,now)
  if(!live || confirm!=='SCHEDULE') return {queued:false}
  if(!key.trim()) throw Error('Set RESEND_API_KEY in this terminal before scheduling.')
  const body=JSON.stringify(mail)
  const response=await request('https://api.resend.com/emails',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
    headers:{
      'Content-Type':'application/json',
      'Authorization':'Bearer '+key.trim(),
      'Idempotency-Key':'flower-book/'+createHash('sha256').update(body).digest('hex'),
    },body,
  })
  if(!response.ok) throw Error('Resend returned HTTP '+response.status+'. Check the provider dashboard before retrying.')
  const {id}=await response.json()
  if(!id) throw Error('No receipt arrived. Check the provider dashboard before retrying.')
  return {queued:true,id}
}

async function main(){
  const live=process.argv.length===3 && process.argv[2]==='--schedule'
  const ui=createInterface({input:stdin,output:stdout})
  try {
    console.log(live?'Review one scheduled email before confirming.':'Dry run. This command will make no network requests.')
    const read=async label=>(await ui.question(label+'  ')).trim()
    const fields={link:await read('Hosted gift link'),from:await read('Verified sender address'),
      to:await read('Recipient address'),time:await read('Delivery time in ISO format, with timezone')}
    const preview=prepare(fields)
    console.log('From',preview.from,'to',preview.to[0],'\nSend at',preview.scheduled_at,'\nBook',new URL(fields.link).origin)
    if(!live) { console.log('Dry run passed. Nothing was sent.');return }
    console.log('Resend will receive the addresses and complete gift link, including the letter.')
    const confirm=await read('Type SCHEDULE to queue this email or press Enter to cancel')
    const result=await schedule(fields,{live,confirm,key:process.env.RESEND_API_KEY})
    if(result.queued) console.log('Scheduled with Resend. Keep this message ID',result.id)
    else console.log('Cancelled. Nothing was sent.')
  }finally{ui.close()}
}

if(import.meta.main) main().catch(e=>{console.error(e.message);process.exitCode=1})

