// Real task slot registration and actual input anchor. No chat data or external RPC.
import { createRoot } from 'react-dom/client'
import { useRef } from 'react'
import { TaskComposerPet, TaskPetInput } from './cindy-brain/ComposerPetSlot'
const root=createRoot(document.querySelector('#mount')!)
function Input(){
  const anchor=useRef(null)
  return <div ref={anchor} id="anchor" style={{margin:'auto',width:'min(610px, 100%)',height:102}}>
    <TaskPetInput anchor={anchor} editor={null}>{active=><span id="ready" data-active={active}/>}</TaskPetInput>
  </div>
}
window.enable=(entry,scope='demo-chat',key=1,activity='idle')=>{
  window.entry=entry
  root.render(<TaskComposerPet scope={scope} activity={activity}><Input key={key}/></TaskComposerPet>)
}
