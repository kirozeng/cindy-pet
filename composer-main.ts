import { parsePerch } from './perch.ts'
import { storage } from './storage.ts'
import { initial, profile, type Profile } from './profile.ts'

declare const cindy: {
  onHostMessage(handler: (message: {type:string, callId:string, tool:string, args?:Record<string,unknown>})=>void):void
  send(reply:object):void
}
// The MCP sandbox cannot fetch /kv. Keep appearance updates separate from validated landings.
function validatedPatch(raw: unknown): Partial<Profile> {
  const clean = profile(raw)
  const patch: Partial<Profile> = {}
  for (const [field,value] of Object.entries(raw as object)) {
    if (!Object.hasOwn(initial,field) || typeof value !== 'string' || clean[field as keyof Profile] !== value) throw Error('Invalid field')
    Object.assign(patch,{[field]:value})
  }
  return patch
}
cindy.onHostMessage(async ({type,callId,tool,args})=>{
  if (type !== 'tool-call') return
  const reply = { type:'tool-result',callId }
  try {
    if (tool !== 'pet_profile' || !args) throw Error('Invalid request')
    const result = (state:object)=>cindy.send({...reply,ok:true,result:{ structuredContent:{state}, content:[] }})
    if (args.operation === 'get') return result(await storage.snapshot())
    if (args.operation === 'update') return result({value:await storage.write(validatedPatch(args.patch))})
    if (args.operation === 'morning') return result({value:await storage.morning()})
    const perch=parsePerch(args)
    if (args.operation !== 'land' || !perch || perch.at>Date.now()+60_000) throw Error('Invalid perch')
    return result({value:await storage.land(perch)})
  } catch { cindy.send({...reply,ok:false,error:'Unable to read or save pet settings'}) }
})
