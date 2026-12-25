import { useLayoutEffect, useRef } from 'react'
export const useComposerPet=()=>window.entry
export const usePluginUiRegions=()=>({composer:true})
export const useTranslation=()=>({t:s=>s})
export const Button='button'
export const DropdownMenu=({children})=><div id="menu">{children}</div>
export const DropdownMenuItem=({children,onSelect})=><button onClick={onSelect}>{children}</button>
export const DropdownMenuContent='div', DropdownMenuLabel='b', DropdownMenuFixedAnchor=()=>null
// Replace only the surrounding MCP card, using the original sandbox transport behind the iframe.
export function PluginUiView({petSurface,onPageReady}) {
  const frame=useRef(null)
  useLayoutEffect(()=>{
    const target=frame.current.contentWindow
    let dispose
    function message({source,data}) {
      if(source!==target) return
      if(data.method==='ui/notifications/initialized' && !dispose) {
        dispose=petSurface.connect(event=>{
          window.tracePet?.('host',event)
          if(event.kind==='drop' && window.omitDrop)return
          target.postMessage({type:'cindy:composer-pet',version:1,event},location.origin)
        })
        onPageReady(true)
      }
      if(data.type==='cindy:pet-position') {
        window.tracePet?.('pet',data)
        petSurface.position(data.left,data.lift,data.settled)
      }
      if(data.type==='cindy:pet-visibility')petSurface.visibility(data.visible)
    }
    window.addEventListener('message',message)
    return ()=>{ window.removeEventListener('message',message); dispose?.(); onPageReady(false) }
  },[petSurface])
  return <iframe ref={frame} src="/sandbox"/>
}
