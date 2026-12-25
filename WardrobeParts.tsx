import { Check, RotateCcw } from 'lucide-react'
import { ColorPicker } from './ColorPicker.tsx'
import type { LocaleCode, LocaleCopy } from './locale.ts'
import type { Wardrobe } from './useWardrobe.ts'

export function Palette({ label, custom, values, current, select, locale, visible, className = '' }: {
  label: string, custom: string, locale: LocaleCode, visible: boolean, values: string[], current: string, select: (s: string) => void, className?: string
}) {
  return <div className={'palette ' + className} role="group" aria-label={label}>
    {values.map(color => <button type="button" key={color} className="swatch" style={{ background: color }}
      aria-label={label + ' ' + color} title={color} aria-pressed={current === color} onClick={() => select(color)}/>)}
    <ColorPicker label={custom + ' · ' + label} locale={locale} visible={visible} value={current}
      active={!values.includes(current)} onPick={select}/>
  </div>
}

export function SaveBar({ wardrobe, copy, visible, preview, detail }: {
  wardrobe: Wardrobe, copy: LocaleCopy, visible: boolean, preview: boolean, detail?: 'local' | 'composer'
}) {
  const { status, dirty, error, retry, undo } = wardrobe
  return <footer>
    <small>{preview ? copy.preview : detail === 'local' ? copy.unsupportedLocal : detail ? copy.unsupportedComposer : ''}</small>
    <span role="status" className={error ? 'error' : ''}>{status === 'ready' ? (dirty ? copy.dirty : '') : copy[status]}</span>
    {status === 'readError' ? <button type="button" onClick={retry}>{copy.retry}</button> : <>
      <button type="button" className="ghost" aria-label={copy.undo} title={copy.undo} disabled={!dirty || status === 'saving'} onClick={undo}><RotateCcw size={14}/>{copy.undo}</button>
      <button form="wardrobe" type="submit" disabled={!dirty || !visible || status === 'saving'}><Check size={15}/>{copy.save}</button>
    </>}
  </footer>
}
