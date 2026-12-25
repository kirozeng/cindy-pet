// The real ComposerPetSlot, ComposerPet, input listeners and layout surface run in Chromium.
import { createRoot } from 'react-dom/client'
import { ComposerPetSlot } from './cindy-brain/ComposerPetSlot'
const root=createRoot(document.querySelector('#mount')!)
window.enable = (entry,scope='demo-chat',activity='idle') => {
  window.entry = entry
  root.render(<ComposerPetSlot scope={scope} activity={activity} field={document.querySelector('textarea')}>
    {active=><span id="ready" data-active={active}/>}
  </ComposerPetSlot>)
}
