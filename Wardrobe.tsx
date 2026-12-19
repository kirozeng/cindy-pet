import { useEffect, useRef, useState } from 'react'
import { Check, Shuffle, RotateCcw } from 'lucide-react'
import { WinterCatArt } from './WinterCatArt.tsx'
import { useDark } from './useDark.ts'
import { collars, furs, initial, irises, patterns, presets, profile, type Profile } from './profile.ts'
import { canReload, createProfileReader, sameAppearance, type EditStatus } from './profileSync.ts'
import type { Store } from './bridge.ts'
import { ColorPicker } from './ColorPicker.tsx'
import { Scene } from './Scene.tsx'
import { copyFor, type LocaleCode } from './locale.ts'
import './wardrobe.css'

function Options<T extends string>({ value, options, onChange, 'aria-label': label }: {
  value: T, options: {value: T, label: string}[], onChange: (value: T) => void, 'aria-label': string
}) {
  return <div className="options" role="group" aria-label={label}>
    {options.map(item => <button type="button" key={item.value} aria-pressed={item.value === value}
      onClick={() => onChange(item.value)}>{item.label}</button>)}
  </div>
}

function Colors({ label, custom, values, current, select, locale, visible }: {
  label: string, custom: string, locale: LocaleCode, visible: boolean, values: string[], current: string, select: (s: string) => void
}) {
  return <div className="field"><span>{label}</span><div className="palette" role="group" aria-label={label}>
    {values.map(color => <button type="button" key={color} className="swatch" style={{ background: color }}
      aria-label={label + ' ' + color} title={color} aria-pressed={current === color} onClick={() => select(color)}/>)}
    <ColorPicker label={custom + ' · ' + label} locale={locale} visible={visible} value={current}
      active={!values.includes(current)} onPick={select}/>
  </div></div>
}

const pick = <T,>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)]
export function Wardrobe({ store, locale, visible, preview = false, detail }: { store: Store, locale: LocaleCode, visible: boolean, preview?: boolean, detail?: 'local' | 'composer' }) {
  const copy = copyFor(locale)
  const dark = useDark()
  const [cat, set] = useState(initial)
  const [saved, remember] = useState<Profile | null>(null)
  const [status, report] = useState<EditStatus>('loading')
  const [reader] = useState(createProfileReader<Profile>)
  const resume = useRef(false)
  const busy = useRef(false)
  const dirty = !!saved && (cat.nickname !== saved.nickname || !sameAppearance(cat, saved))
  useEffect(() => {
    if (!visible) { resume.current = true; return }
    // Defer a background refresh until the draft is saved or discarded.
    if (status !== 'loading' && !(resume.current && canReload(status, dirty))) return
    resume.current = false
    void reader.refresh(store.read, result => {
      if (saved && saved.nickname === result.nickname && sameAppearance(saved, result)) return
      remember(result); set(result); report('ready')
    }, () => { if (!saved) report('readError') })
    return reader.invalidate
  }, [visible, status, dirty, saved, store, reader])
  function edit(patch: Partial<Profile>) {
    reader.invalidate()
    set(old => ({ ...old, ...patch })); report('ready')
  }
  async function save() {
    if (!visible || !saved || !dirty || busy.current) return
    const next = profile(cat)
    const patch = Object.fromEntries(Object.entries(next).filter(([key, value]) => value !== saved[key as keyof Profile]))
    if (!Object.keys(patch).length) { set(saved); return }
    busy.current = true
    report('saving')
    try {
      const updated = await store.write(patch)
      remember(updated); set(updated); report('saved')
    } catch { report('writeError') } finally { busy.current = false }
  }
  const error = status === 'readError' || status === 'writeError'
  return <main lang={locale}>
    <header>
      <h1>{copy.pageTitle}</h1>
      <button type="button" className="ghost" disabled={!saved || status === 'saving'} onClick={() => edit({ fur: pick(furs), eyes: pick(irises), pattern: pick(patterns), collar: pick(collars) })}>
        <Shuffle size={14}/>{copy.random}
      </button>
    </header>
    <div className="layout">
      <Scene cat={cat} label={copy.cat} visible={visible} dark={dark}/>
      <form id="wardrobe" onSubmit={e => { e.preventDefault(); void save() }}>
        <fieldset disabled={!saved || status === 'saving'}>
          <div className="field"><label htmlFor="nickname">{copy.name}</label>
            <input id="nickname" maxLength={24} autoComplete="off" placeholder={copy.placeholder}
              value={cat.nickname} onChange={e => edit({ nickname: e.target.value })}/>
          </div>
          <div className="field preset-row"><span>{copy.choose}</span>
          <div className="presets">{presets.map((p, index) =>
            <button type="button" key={index} onClick={() => edit(p)} aria-pressed={p.fur === cat.fur && p.eyes === cat.eyes && p.collar === cat.collar && p.pattern === cat.pattern}>
              <span className="winter-mascot miniature" aria-hidden="true"><WinterCatArt cat={p} dark={dark}/></span>
              {copy.presets[index]}
            </button>)}</div></div>
          <Colors locale={locale} visible={visible && status !== 'saving'} label={copy.fur} custom={copy.custom} values={furs} current={cat.fur} select={fur => edit({ fur })}/>
          <div className="field"><span>{copy.pattern}</span>
            <Options value={cat.pattern} aria-label={copy.pattern}
              options={patterns.map((value, i) => ({ value, label: copy.patterns[i] }))} onChange={pattern => edit({ pattern })}/>
          </div>
          <Colors locale={locale} visible={visible && status !== 'saving'} label={copy.eyes} custom={copy.custom} values={irises} current={cat.eyes} select={eyes => edit({ eyes })}/>
          <div className="field"><span>{copy.collar}</span>
            <Options value={cat.collar} aria-label={copy.collar}
              options={collars.map((value, i) => ({ value, label: copy.collars[i] }))} onChange={collar => edit({ collar })}/>
          </div>
        </fieldset>
      </form>
    </div>
    <footer>
          <small>{preview ? copy.preview : detail === 'local'
            ? copy.unsupportedLocal
            : detail ? copy.unsupportedComposer : ''}</small>
          <span role="status" className={error ? 'error' : ''}>{status === 'ready' ? (dirty ? copy.dirty : '') : copy[status]}</span>
          {status === 'readError' ? <button type="button" onClick={() => report('loading')}>{copy.retry}</button> : <>
            <button type="button" className="ghost" aria-label={copy.undo} title={copy.undo} disabled={!dirty || busy.current} onClick={() => saved && edit(saved)}><RotateCcw size={14}/>{copy.undo}</button>
            <button form="wardrobe" type="submit" disabled={!dirty || !visible || status === 'saving'}><Check size={15}/>{copy.save}</button>
          </>}
    </footer>
  </main>
}
