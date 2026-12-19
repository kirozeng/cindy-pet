// Adapted from Cindy c22bf30f34 StreamFadeSection, popover and runningIndicatorPalette.
// Copyright 2026 XD Inc., Apache-2.0. Keep the controls local to the plugin iframe.
import { useEffect, useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { Pipette } from 'lucide-react'
import { Slider } from './Slider.tsx'
import { ink } from './coat.ts'
import { copyFor, type LocaleCode } from './locale.ts'

type HSL = [number, number, number]
function toHsl(hex: string, fallbackHue = 0): HSL {
  const [r,g,b] = [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
  const max=Math.max(r,g,b), min=Math.min(r,g,b), l=(max+min)/2, d=max-min
  if(!d) return [fallbackHue,0,100*l]
  const h=max===r?(g-b)/d+(g<b?6:0):max===g?(b-r)/d+2:(r-g)/d+4
  return [h*60,100*d/(1-Math.abs(2*l-1)),l*100]
}
function toHex([h,s,l]: HSL) {
  const light=l/100, a=s/100*Math.min(light,1-light)
  return '#'+[0,8,4].map(n=>{
    const k=(n+h/30)%12
    return Math.round(255*(light-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')
  }).join('')
}
type Props = { label:string, value:string, locale:LocaleCode, onPick:(color:string)=>void }
function ColorPickerPanel({ value, locale, onPick }: Props) {
  const [draft,setDraft]=useState(value.toUpperCase())
  const [channels,setChannels]=useState<HSL>(()=>toHsl(value))
  const [h,s,l]=channels
  // Retain the chosen hue when crossing grey, white or black. Recomputing
  // HSL from the rounded hex on every pointer move makes the thumb jump.
  const change=(index:number,next:number)=>{
    const color:HSL=[...channels];color[index]=next
    const hex=toHex(color)
    setChannels(color);setDraft(hex.toUpperCase());onPick(hex)
  }
  const copy=copyFor(locale)
  const names=[copy.hue,copy.saturation,copy.lightness]
  return <>
    {names.map((name,i)=><div className="tone" key={name}>
      <span>{name}</span>
      <Slider className={['running-hue-slider','saturation-slider','lightness-slider'][i]}
        aria-label={name} min={0} max={i?100:359} step={1} value={[Math.min(i?100:359,Math.round(channels[i]))]}
        onValueChange={([n])=>change(i,n)} style={{
          '--tone-low':toHex(i===1?[h,0,l]:[h,s,0]), '--tone-high':toHex(i===1?[h,100,l]:[h,s,100]),
          '--tone-mid':toHex([h,s,50])
        } as React.CSSProperties}/>
    </div>)}
    <div className="hex-row">
      <span className="sample" style={{background:value}}/>
      <input type="text" aria-label={copy.hexColor} value={draft} autoComplete="off" spellCheck={false}
        onFocus={e=>e.target.select()} onBlur={()=>setDraft(value.toUpperCase())}
        onChange={e=>{
          const text=e.currentTarget.value
          setDraft(text)
          const raw=text.trim().replace(/^#/,'').toLowerCase()
          if(/^[0-9a-f]{6}$/.test(raw)){
            setChannels(toHsl('#'+raw,h));onPick('#'+raw)
          }
        }}/>
    </div>
  </>
}
export function ColorPicker(props: Props & {visible:boolean,active:boolean}) {
  const {label,value,active,visible}=props
  const [open,setOpen]=useState(false)
  useEffect(()=>{if(!visible)setOpen(false)},[visible])
  return <Popover.Root open={visible && open} onOpenChange={setOpen}>
    <Popover.Trigger asChild>
      <button type="button" aria-label={label} title={label} className="swatch picker" aria-pressed={active}
        data-color={value} style={active?{background:value,color:ink(value)}:undefined}><Pipette size={13}/></button>
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Content className="color-panel" aria-label={label} align="end" sideOffset={7} collisionPadding={8}
        onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();setOpen(false)}}}>
        <ColorPickerPanel {...props}/>
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>
}
