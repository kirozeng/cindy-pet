// Adapted from Cindy #19766 (59ac8f8), Copyright 2026 XD Inc., Apache-2.0. Theme provided by the plugin.
import { charcoal, ginger, contrast, ink } from './coat.ts';
import { useId, type CSSProperties } from 'react';
import { initial, type Profile } from './profile.ts';
import { foldedLegs, seatedBack } from './stride.ts';

// Allow extra room for the raised head and the outer sweep of the ears.
const extended = { x: -14, y: -20, width: 134, height: 180 };
function rimImage({ x, y, width, height }: typeof extended, cool: string, middle: string, warm: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}">
    <linearGradient id="rim" gradientUnits="userSpaceOnUse" x1="12" y1="14" x2="80" y2="30">
      <stop stop-color="${cool}"/><stop offset="46%" stop-color="${middle}"/><stop offset="100%" stop-color="${warm}"/>
    </linearGradient>
    <rect x="${x}" y="${y}" width="${width}" height="${height}" fill="url(#rim)"/>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const outlines = [
  { suffix: '', bounds: { x: -10, y: -8, width: 130, height: 168 }, image: { x: 0, y: 0, width: 120, height: 160 } },
  { suffix: '-wide', bounds: extended, image: extended },
].map(({ suffix, bounds, image }) => ({
  suffix, bounds, image,
  lightRim: rimImage(image, '#7891ad', '#5e555e', '#ac7b78'),
  darkRim: rimImage(image, '#91c5e3', '#847888', '#efa397'),
}));

type Coat = Omit<Profile, 'nickname'>;

/** 图案限制在原轮廓内，脸部与头转动时一起移动。 */
function Markings({ pattern, region, fur }: Pick<Coat, 'pattern' | 'fur'> & { region: 'face' | 'back' }) {
  const white = '#fff8ed';
  const stripe = 'color-mix(in srgb, ' + fur + ' 58%, ' + ink(fur) + ')';
  if (region === 'back') {
    if (pattern === 'tabby') return <path fill={stripe} d="M58 49Q63 67 67 52L72 52Q73 69 79 56L83 53V46Z"/>;
    if (pattern === 'bib') return <path fill={white} d="M28 56H46C46 69 49 79 37 79C25 79 28 69 28 56Z"/>;
    return <path fill="#d98c4e" d="M59 49C54 64 78 78 80 58V48Z"/>;
  }
  if (pattern === 'tabby') return <path fill={stripe} d="M26 19Q30 33 32 19M34 19Q37 38 40 19M42 19Q44 33 48 19M10 43Q24 45 10 48M10 49Q24 50 12 54M64 43Q50 45 64 48M64 49Q50 50 62 54"/>;
  // Inside the face clip (depth 1.6), follow the nose at depth 5.8.
  if (pattern === 'bib') return <path data-depth="4.2" fill={white} d="M4 55C26 54 31 51 34 46Q37 41 40 46C43 51 48 54 70 55V68H4Z"/>;
  return <><path fill={ginger} d="M8 17H34C38 29 36 47 23 49Q14 51 8 48Z"/><path fill={charcoal} d="M41 17H66V48Q51 53 44 46C38 40 42 28 41 17"/></>;
}

function Collar({ style }: { style: Coat['collar'] }) {
  if (style === 'none') return null;
  if (style === 'scarf') return <g fill="#218c83">
    <path d="M19 58Q37 65.8 55 58L55 65Q37 73.5 19 65Z"/>
    <g className="scarf-end"><path d="M49 63Q60 61 65 77L58 79Q56 70 49 63"/>
    <path d="M57 74L63 72M58 77L64 75" stroke="#bce4d4" strokeWidth="1.6"/></g>
  </g>;
  if (style === 'bow') return <g fill="#9472be">
    <path d="M20.5 59Q37 66 53.5 59L54 63Q37 70 20 63Z"/>
    <path className="bow-loops" fill="#bb98db" d="M37 66Q24 55 26 66Q24 77 37 67Q50 77 48 66Q50 55 37 66"/>
    <circle cx="37" cy="66" r="3"/>
  </g>;
  return <>
    <path fill="#d83a43" d="M21 59 Q37 66 53 59 L54 64 Q37 71 20 64Z" />
    <g className="bell"><circle cx="37" cy="68.2" r="3.6" fill="#e3e6ec" />
    <circle cx="37" cy="69.2" r=".95" fill="#6b7280" /></g>
  </>;
}

// Subtle flecks behind the silhouette. About 1.2–1.5 CSS px at chat size.
function LooseFur({fur,pattern,dark}:Pick<Coat,'fur'|'pattern'> & {dark:boolean}) {
  const base=pattern==='calico'?ginger:fur
  const fill=contrast(base,dark?'#323239':'#f4f3f1')>3.6?base:
    'color-mix(in srgb, '+base+' 35%, '+(dark?'#f7eddc':'#48352f')+')'
  return <g className="loose-fur" pointerEvents="none" aria-hidden="true" fill={fill}>
    {[1.7,1.4,1.52].map((r,i)=><circle key={i} r={r} opacity="0"/>)}
  </g>
}

export function WinterCatArt({ dark, cat = initial }: { dark: boolean, cat?: Coat }) {
  const uid = useId();
  const outline = `${uid}-outline`;
  const { fur, pattern } = cat;
  const piebald = pattern === 'bib';
  const white = '#fbf9f4';
  const pads = (base: string) => contrast(base, '#e8838c') >= 2 ? '#e8838c' : ink(base) === '#fbf9f4' ? '#ffbfc5' : '#8e2849';
  const feet = piebald ? white : fur;
  // The nose sits on the white muzzle of a bib, even on a black cat.
  const nose = piebald || (contrast(fur, '#a75460') >= 3 && ink(fur) === '#19171e') ? '#a75460' : ink(fur);
  const darkIris = contrast(cat.eyes, '#1c1b21') < 2.4;
  const backPath = seatedBack;
  const facePath = 'M11.4 39 C11.5 26 19 20.2 37 20.2 C55 20.2 62.5 26 62.6 39 C64.8 52 52.9 62.4 37 62.4 C21.1 62.4 9.2 52 11.4 39Z';
  const paw = 'M-5.6 -8 C-5.6 -10.4 -3.2 -11.6 0 -11.6 C3.2 -11.6 5.6 -10.4 5.6 -8 L5.6 3.6 C5.6 6.9 3.2 8.6 0 8.6 C-3.2 8.6 -5.6 6.9 -5.6 3.6Z';

  return <svg className="winter-cat-art" data-pattern={pattern} width={38} height={37} viewBox="0 0 86 84" focusable="false">
    <defs>
      {darkIris && <linearGradient id={uid + '-gloss'} x2="0" y2="1">
        <stop stopColor="#fff8e8" stopOpacity=".08"/>
        <stop offset="1" stopColor="#fff8e8" stopOpacity=".70"/>
      </linearGradient>}
      {outlines.map(({ suffix, bounds, image, lightRim, darkRim }) =>
        <filter key={suffix} id={outline + suffix} filterUnits="userSpaceOnUse" {...bounds}>
          <feMorphology in="SourceAlpha" operator="dilate" radius="1.35" result="grown" />
          <feImage href={dark ? darkRim : lightRim} {...image} preserveAspectRatio="none" result="rimGradient" />
          <feComposite in="rimGradient" in2="grown" operator="in" result="rim" />
          <feMerge><feMergeNode in="rim" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>)}
    </defs>

    <LooseFur fur={fur} pattern={pattern} dark={dark}/>
    <g className="grip-streaks" fill="none" stroke={dark ? '#dcddea' : '#625d69'} strokeWidth="1.25" strokeLinecap="round">
      <path className="grip-left" d="M28 1v-9 M31 0v-12 M34 1v-7"/>
      <path className="grip-right" d="M56 1v-8 M59 0v-11 M62 1v-9"/>
    </g>
    <g className="winter-figure" filter={`url(#${outline})`} style={{ '--wide-rim': `url(#${outline}-wide)` } as CSSProperties}>
      <g className="winter-tail-sweep">
        <path className="winter-perch-tail" stroke={fur} strokeWidth="10.5" strokeLinecap="round" fill="none" />
      </g>

      <g className="winter-cat-perched">
        <g className="winter-hind-legs" fill={fur}>
          {(['left', 'right'] as const).map(side => (
            <g key={side} className={`winter-hind hind-${side}`}>
              <g transform={side === 'right' ? 'translate(90 0) scale(-1 1)' : undefined}>
                <path d="M24 72 L36.2 72 L36.2 104 C36.2 107.6 33.6 109.6 30.1 109.6 C26.6 109.6 24 107.6 24 104Z" />
                <g className="winter-hind-pads" fill={pads(fur)}>
                  <ellipse cx="30.1" cy="105.4" rx="3" ry="2.1" />
                  <circle cx="26.6" cy="101.6" r="1.2" /><circle cx="30.1" cy="100.7" r="1.3" /><circle cx="33.6" cy="101.6" r="1.2" />
                </g>
              </g>
            </g>
          ))}
        </g>
        <g className="stride" stroke={fur} fill="none" strokeLinecap="round">
          {foldedLegs.map((d,i)=><path key={i} className={'foot foot-'+i} strokeWidth={i<2?11.2:10.5} d={d}/>)}
        </g>
        <g className="hanging-arms" fill={fur}>
          {[31.5,59.5].map((x,i)=><g key={x} className={i?'grip-right':'grip-left'}>
            <path d={i?'M45 68L54 9C55 1 65 2 65 10Q61 48 57 68Z':'M23 69Q23 44 26 10C26 1 37 1 37 10L35 68Z'}/>
            <g transform={'translate('+x+' 12)'} fill={pads(fur)}>
              <ellipse rx="2.8" ry="2.1"/><circle cx="-2.5" cy="-3.5" r="1"/><circle cy="-4.2" r="1"/><circle cx="2.5" cy="-3.5" r="1"/>
              <path className="claw-tips" d="M-3 -6l-.6 -3 M0 -7v-3 M3 -6l.6 -3" fill="none" stroke={ink(fur)} strokeWidth="1.2" strokeLinecap="round"/>
            </g>
          </g>)}
        </g>
        <g className="winter-cat-flank">
            <path className="spine" fill={fur} d={backPath} />
            {pattern !== 'solid' && <>
              <defs><clipPath id={uid + '-back'}><path className="spine" d={backPath}/></clipPath></defs>
              <g clipPath={'url(#' + uid + '-back' + ')'}><g className="back-print"><Markings region="back" pattern={pattern} fur={fur}/></g></g>
            </>}
        </g>
        <g fill={fur}>
          <path className="winter-foreleg leg-left" d="M22 66 Q14 69 12 81 Q14 87 21 82 Q26 78 29 71Z" />
          <path className="winter-foreleg leg-right" d="M54 65 Q61 68 58 80 Q54 86 49 81 Q49 74 47 69Z" />
        </g>

        <g className="winter-tucked-paws" fill={feet}>
          <path d="M16 76 C19 72 26 73 30 76 C34 79 39 79 39 82 C38 85 32 86 25 85 C18 85 13 83 16 76Z" />
          <path d="M60 76 C56 73 50 74 46 77 C42 79 36 79 35 82 C35 85 41 86 48 85 C56 85 63 83 60 76Z" />
        </g>
        <g className="winter-head">
          <g data-depth="1.1" fill={fur}>
            <path className="winter-cat-ear ear-left" fill={pattern === 'calico' ? ginger : fur} d="M11.5 39 C11.6 29 12.6 16 15.7 7.8 Q16.7 4.7 19.4 7 C24.1 11.4 28 16.1 31 21 Q33 26 32 35Z" />
            <path className="winter-cat-ear ear-right" fill={pattern === 'calico' ? charcoal : fur} d="M62.5 39 C62.4 29 61.4 16 58.3 7.8 Q57.3 4.7 54.6 7 C49.9 11.4 46 16.1 43 21 Q41 26 42 35Z" />
          </g>

          <g data-depth="1.6">
            <path fill={fur} d={facePath} />
            {pattern !== 'solid' && <>
              <defs><clipPath id={uid + '-face'}><path d={facePath}/></clipPath></defs>
              <g clipPath={'url(#' + uid + '-face' + ')'}><Markings region="face" pattern={pattern} fur={fur}/></g>
            </>}
          </g>

          <Collar style={cat.collar}/>

          <path data-depth="5.8" fill={nose} d="M34.7 46.2 Q34.7 45.4 37 45.4 Q39.3 45.4 39.3 46.2 Q39.2 46.8 37.4 48.2 Q37 48.5 36.6 48.2 Q34.8 46.8 34.7 46.2Z"/>

          {([-1, 1] as const).map(side => {
            // A turned calico eye can cross the central blaze.
            const base = pattern === 'calico' ? (side < 0 ? ginger : charcoal) : fur;
            const line = ink(base);
            const edge = pattern === 'calico' && ink(fur) !== line;
            const rim = contrast(base, cat.eyes) < 2.6 || (pattern === 'calico' && contrast(fur, cat.eyes) < 2.6);
            const clip = `${uid}-eye-${side}`;
            return <g key={side} data-depth="5.8" data-side={side}>
              <g transform={side === -1 ? 'translate(25.5 38)' : 'translate(48.5 38)'}>
                <g className="winter-eye-expression" transform="scale(1.12)">
                  <g className="winter-eye-open">
                    {/* Tilt just the apertures. Both pupils follow the same gaze vector. */}
                    <defs><clipPath id={clip}><path className="winter-lid" /></clipPath></defs>
                    {rim && <path className="winter-lid" fill="none" stroke={ink(cat.eyes)} strokeWidth="1.9" strokeOpacity={contrast(base, cat.eyes) < 1.35 ? .84 : .58}/>}
                    <g clipPath={`url(#${clip})`}>
                      <rect x="-9" y="-9" width="18" height="18" fill={cat.eyes} />
                      {darkIris && <rect x="-9" y="-9" width="18" height="18" fill={'url(#' + uid + '-gloss)'}/>}
                      <g className="winter-iris">
                        <ellipse className="winter-pupil" rx="2.02" ry="3.22" fill={darkIris ? '#100e14' : '#1c1b21'} />
                      </g>
                      {darkIris && <circle cx="-3" cy="-3.4" r="1.05" fill="#fffaf0"/>}
                    </g>
                  </g>
                  {edge && <>
                    <path className="winter-eye-rest" stroke={ink(fur)} strokeWidth="3.1" opacity=".8" d="M-5.8 -0.8 Q0 4.1 5.8 -0.8" />
                    <path className="winter-eye-smile" stroke={ink(fur)} strokeWidth="3.1" opacity=".8" d="M-5.7 1.3 Q0 -2.8 5.7 1.3" />
                  </>}
                  <path className="winter-eye-rest" stroke={line} strokeWidth="1.8" d="M-5.8 -0.8 Q0 4.1 5.8 -0.8" />
                  <path className="winter-eye-smile" stroke={line} strokeWidth="1.8" d="M-5.7 1.3 Q0 -2.8 5.7 1.3" />
                </g>
              </g>
            </g>;
          })}

        </g>

        {(['left', 'right'] as const).map(side => (
          <g key={side} className={`winter-cat-paw paw-${side}`}>
            <g transform={side === 'left' ? 'translate(21 82)' : 'translate(53 82)'}>
              <path fill={feet} d={paw} />
              <g className="winter-paw-pads" fill={pads(feet)}>
                <ellipse cy="3.3" rx="2.9" ry="2.1" />
                <circle cx="-3" cy="-.6" r="1.15" /><circle cy="-1.6" r="1.25" /><circle cx="3" cy="-.6" r="1.15" />
              </g>
            </g>
          </g>
        ))}
      </g>
    </g>

    <g className="winter-toy-holder"><g className="winter-toy-feather">
      <path d="M2 18q-2 7 3 15t1.5 10" fill="none" stroke="#b69d83" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M6 41.5c-5 1.7-6.7 6-4.6 11.9 4.2-.9 8.8-6.5 6.8-11.3Z" fill="#d88077" />
      <path d="M7 41.4c1.9 2.4 5.5 3 5.6 8-4 0-7.6-4.1-6.5-7.4Z" fill="#86b2a2" />
      <circle cx="6.7" cy="41.6" r="2.1" fill="#ffdfa5" />
    </g></g>
    <g className="winter-thought" fill="#f6efdf" stroke="#887f82" strokeWidth="1.25">
      <circle cx="10" cy="17" r="1.5" /><circle cx="5.5" cy="11.5" r="2.5" />
      <ellipse cx="-1" cy="1" rx="10" ry="7.6" />
      <g fill="#63575d" stroke="none"><circle cx="-5.2" cy="1" r="1.35" /><circle cx="-1" cy="1" r="1.35" /><circle cx="3.2" cy="1" r="1.35" /></g>
    </g>
  </svg>;
}
