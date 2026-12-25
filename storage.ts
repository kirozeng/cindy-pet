import { profile, type Profile } from './profile.ts'
import { parsePerch, type Perch } from './perch.ts'
import { today } from './day.ts'

// PUT replaces the object. Serialize reads and writes in the plugin worker so
// a rapid remount observes an earlier land, and editing a coat preserves its perch.
let tail=Promise.resolve()
function withKV<T>(use:(data:Record<string,unknown>)=>T|Promise<T>):Promise<T>{
  const task=tail.then(async()=>{
    const response=await fetch('/kv',{cache:'no-store',signal:AbortSignal.timeout(8000)})
    if(!response.ok)throw Error('Read failed')
    const data=await response.json()
    if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid settings')
    return use(data)
  })
  tail=task.then(()=>{},()=>{})
  return task
}
async function put(data:Record<string,unknown>){
  const response=await fetch('/kv',{method:'PUT',body:JSON.stringify(data),signal:AbortSignal.timeout(8000)})
  if(response.status!==204)throw Error('Write failed')
}
export const storage={
  read:()=>withKV(data=>profile(data)),
  write:(patch:Partial<Profile>)=>withKV(async data=>{
    const next={...data,...patch}
    await put(next)
    return profile(next)
  }),
  snapshot:()=>withKV(data=>({value:profile(data),perch:parsePerch(data.petPerch),morning:data.petMorning})),
  // Only the date, so that the cat stretches once a day.
  morning:()=>withKV(async data=>{await put({...data,petMorning:today()});return profile(data)}),
  land:(value:Perch)=>withKV(async data=>{
    const latest=parsePerch(data.petPerch)
    if(!latest || latest.at<value.at)await put({...data,petPerch:value})
    return profile(data)
  }),
}
