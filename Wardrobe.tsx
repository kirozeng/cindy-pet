import { Shuffle } from 'lucide-react'
import { WinterCatArt } from './WinterCatArt.tsx'
import { useDark } from './useDark.ts'
import { collars, furs, irises, patterns, presets } from './profile.ts'
import { sameAppearance } from './profileSync.ts'
import type { Store } from './bridge.ts'
import { Scene } from './Scene.tsx'
import { copyFor, type LocaleCode } from './locale.ts'
import { useWardrobe } from './useWardrobe.ts'
import { Palette, SaveBar } from './WardrobeParts.tsx'
import './wardrobe.css'

function Options<T extends string>({ value, options, onChange, 'aria-label': label }: {
  value: T, options: {value: T, label: string}[], onChange: (value: T) => void, 'aria-label': string
}) {
  return <div className="options" role="group" aria-label={label}>
    {options.map(item => <button type="button" key={item.value} aria-pressed={item.value === value}
      onClick={() => onChange(item.value)}>{item.label}</button>)}
  </div>
}

export type WardrobeProps = { store: Store, locale: LocaleCode, visible: boolean, preview?: boolean, detail?: 'local' | 'composer' }
export function Wardrobe({ store, locale, visible, preview = false, detail }: WardrobeProps) {
  const copy = copyFor(locale)
  const dark = useDark()
  const wardrobe = useWardrobe(store, visible), { cat, edit, locked } = wardrobe
  const colors = { locale, visible: visible && !locked, custom: copy.custom }
  return <main lang={locale}>
    <header>
      <h1>{copy.pageTitle}</h1>
      <button type="button" className="ghost" disabled={locked} onClick={wardrobe.shuffle}>
        <Shuffle size={14}/>{copy.random}
      </button>
    </header>
    <div className="layout">
      <Scene cat={cat} label={copy.cat} visible={visible} dark={dark}/>
      <form id="wardrobe" onSubmit={e => { e.preventDefault(); void wardrobe.save() }}>
        <fieldset disabled={locked}>
          <div className="field"><label htmlFor="nickname">{copy.name}</label>
            <input id="nickname" maxLength={24} autoComplete="off" placeholder={copy.placeholder}
              value={cat.nickname} onChange={e => edit({ nickname: e.target.value })}/>
          </div>
          <div className="field preset-row"><span>{copy.choose}</span>
          <div className="presets">{presets.map((p, index) =>
            <button type="button" key={index} onClick={() => edit(p)} aria-pressed={sameAppearance(p, cat)}>
              <span className="winter-mascot miniature" aria-hidden="true"><WinterCatArt cat={p} dark={dark}/></span>
              {copy.presets[index]}
            </button>)}</div></div>
          <div className="field"><span>{copy.fur}</span><Palette {...colors} label={copy.fur} values={furs} current={cat.fur} select={fur => edit({ fur })}/></div>
          <div className="field"><span>{copy.pattern}</span>
            <Options value={cat.pattern} aria-label={copy.pattern}
              options={patterns.map((value, i) => ({ value, label: copy.patterns[i] }))} onChange={pattern => edit({ pattern })}/>
          </div>
          <div className="field"><span>{copy.eyes}</span><Palette {...colors} label={copy.eyes} values={irises} current={cat.eyes} select={eyes => edit({ eyes })}/></div>
          <div className="field"><span>{copy.collar}</span>
            <Options value={cat.collar} aria-label={copy.collar}
              options={collars.map((value, i) => ({ value, label: copy.collars[i] }))} onChange={collar => edit({ collar })}/>
          </div>
        </fieldset>
      </form>
    </div>
    <SaveBar wardrobe={wardrobe} copy={copy} visible={visible} preview={preview} detail={detail}/>
  </main>
}
