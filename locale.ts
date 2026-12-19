import catalog from './locales.json'

export const GHOST_LOCALES = ['zh-CN','zh-TW','en','ja','ko','es','fr','de','pt-PT','pt-BR','id'] as const
export type LocaleCode = typeof GHOST_LOCALES[number]
export type LocaleCopy = typeof catalog['en']['ui']

const byLanguage: Record<string, LocaleCode> = {
  zh: 'zh-CN', en: 'en', ja: 'ja', ko: 'ko', es: 'es', fr: 'fr', de: 'de', id: 'id',
  pt: 'pt-BR',
}

export function resolveLocale(input: unknown): LocaleCode {
  const raw = typeof input === 'string' ? input.trim().replaceAll('_','-') : ''
  const lower = raw.toLowerCase()
  const exact = GHOST_LOCALES.find(locale => locale.toLowerCase() === lower)
  if (exact) return exact
  if (lower === 'zh-hant-x-lzh' || lower.startsWith('zh-hant-')) return 'zh-TW'
  if (lower === 'zh-hans-x-lzh' || lower.startsWith('zh-hans-')) return 'zh-CN'
  const base = lower.split('-')[0]
  if (base === 'zh') return /-(tw|hk|mo)(-|$)/.test(lower) ? 'zh-TW' : 'zh-CN'
  return byLanguage[base] ?? 'en'
}

export function copyFor(locale: LocaleCode): LocaleCopy {
  return catalog[locale].ui
}

export function manifestLocales() {
  return Object.fromEntries(GHOST_LOCALES.map(locale => [locale, catalog[locale].manifest]))
}

export type PlaygroundCopy = {
  title: string, reset: string, intro: string, frame: string, previous: string, pause: string, slow: string, next: string, start: string,
  zoom: string, original: string, footer: string, ms: string, coats: readonly string[], scenes: readonly (readonly [string,string])[]
}
const sceneLabels = [
  ['浅睡','熟睡','站起来','长伸展','洗脸','提后颈','半程停手','继续摸','连戳脸颊','摸后背','碰尾尖','抓到了','扑空','虚晃','轻放','快落','离开又回来','连打停笔','任务起落','趴睡','扒住慢滑','入睡首键','浅睡首键','熟睡连打','梦中惊醒','上下看','低头舔爪','目送','探头'],
  ['Light nap','Deep sleep','Stand up','Long stretch','Wash face','Lift by scruff','Pause mid-stroke','Continue petting','Cheek taps','Stroke back','Touch tail tip','Caught it','Miss','Feint','Gentle release','Quick drop','Leave and return','Type and pause','Task flow','Curl up','Grip and slide','First key while dozing','First key in light sleep','Type during deep sleep','Wake from a dream','Look up and down','Lick paw','Watch it leave','Peek out'],
  ['浅い眠り','熟睡','立ち上がる','長い伸び','顔を洗う','首筋をつまむ','途中で止める','撫で続ける','頬を連続タップ','背中を撫でる','しっぽの先','つかまえた','空振り','フェイント','そっと離す','急に落とす','離れて戻る','入力と停止','タスクの流れ','丸く眠る','つかんで滑る','寝入りの最初のキー','浅い眠りのキー','熟睡中の連打','夢から目覚める','上下を見る','前足をなめる','見送る','顔を出す'],
  ['얕은 잠','깊은 잠','일어나기','길게 늘이기','세수하기','목덜미 들기','중간에 멈추기','계속 쓰다듬기','볼 연속 누르기','등 쓰다듬기','꼬리 끝 만지기','잡았다','빗나감','페인트','살짝 놓기','빠른 낙하','떠났다가 돌아오기','입력 후 멈춤','작업 흐름','웅크려 자기','잡고 미끄러지기','잠들 때 첫 키','얕은 잠의 키','깊은 잠 연타','꿈에서 깨기','위아래 보기','발 핥기','배웅하기','얼굴 내밀기'],
  ['Siesta ligera','Sueño profundo','Levantarse','Estiramiento largo','Lavarse la cara','Levantar por la nuca','Pausa a mitad','Seguir acariciando','Toques en la mejilla','Acariciar el lomo','Tocar la cola','Lo atrapé','Fallo','Amague','Soltar suavemente','Caída rápida','Irse y volver','Escribir y parar','Flujo de tarea','Dormir acurrucado','Agarrar y deslizar','Primera tecla al dormirse','Tecla en sueño ligero','Teclear profundamente dormido','Despertar del sueño','Mirar arriba y abajo','Lamer la pata','Verlo alejarse','Asomarse'],
  ['Sommeil léger','Sommeil profond','Se lever','Long étirement','Se laver le visage','Soulever par la nuque','Pause au milieu','Continuer à caresser','Tapoter la joue','Caresser le dos','Toucher le bout de la queue','Attrapé','Raté','Feinte','Lâcher doucement','Chute rapide','Partir et revenir','Écrire puis s’arrêter','Flux de tâche','Dormir en boule','S’accrocher et glisser','Première touche à l’endormissement','Touche en sommeil léger','Taper en sommeil profond','Réveil d’un rêve','Regarder haut et bas','Lécher la patte','Regarder partir','Jeter un coup d’œil'],
  ['Leichter Schlaf','Tiefer Schlaf','Aufstehen','Lange Dehnung','Gesicht waschen','Am Nacken heben','Mittendrin anhalten','Weiterstreicheln','Wange antippen','Rücken streicheln','Schwanzspitze berühren','Erwischt','Daneben','Finte','Sanft loslassen','Schneller Fall','Weg und zurück','Tippen und Pause','Aufgabenablauf','Zusammenrollen','Festhalten und rutschen','Erste Taste beim Einschlafen','Taste im leichten Schlaf','Tippen im Tiefschlaf','Aus einem Traum erwachen','Nach oben und unten schauen','Pfote lecken','Nachsehen','Hervorlugen'],
  ['Sone leve','Sono profundo','Levantar','Alongamento longo','Lavar a cara','Levantar pela nuca','Pausa a meio','Continuar a afagar','Toques na bochecha','Acariciar o dorso','Tocar na ponta da cauda','Apanhado','Falhou','Finta','Largar suavemente','Queda rápida','Sair e voltar','Escrever e parar','Fluxo da tarefa','Dormir enroscado','Agarrar e deslizar','Primeira tecla ao adormecer','Tecla durante sono leve','Escrever em sono profundo','Acordar de um sonho','Olhar para cima e para baixo','Lamber a pata','Ver partir','Espiar'],
  ['Cochilo leve','Sono profundo','Levantar','Alongamento longo','Lavar o rosto','Levantar pela nuca','Pausa no meio','Continuar carinho','Toques na bochecha','Carinho nas costas','Tocar a ponta da cauda','Peguei','Errou','Finta','Soltar devagar','Queda rápida','Sair e voltar','Digitar e pausar','Fluxo da tarefa','Dormir encolhido','Agarrar e deslizar','Primeira tecla ao dormir','Tecla no sono leve','Digitar no sono profundo','Acordar de um sonho','Olhar para cima e para baixo','Lamber a pata','Ver ir embora','Espiar'],
  ['Tidur ringan','Tidur nyenyak','Berdiri','Peregangan panjang','Cuci muka','Angkat tengkuk','Berhenti di tengah','Lanjut mengelus','Ketuk pipi','Elus punggung','Sentuh ujung ekor','Tertangkap','Meleset','Tipuan','Lepas perlahan','Jatuh cepat','Pergi lalu kembali','Mengetik lalu berhenti','Alur tugas','Tidur meringkuk','Berpegangan dan meluncur','Tombol pertama saat tertidur','Tombol saat tidur ringan','Mengetik saat tidur nyenyak','Bangun dari mimpi','Lihat atas dan bawah','Jilat kaki','Melihat kepergian','Mengintip'],
] as const
const sceneHint: Record<LocaleCode,string> = {
  'zh-CN':'在本地模拟中查看这个动作。再次点击场景即可重播。', 'zh-TW':'在本機模擬中查看這個動作。再次點擊場景即可重播。',
  en:'Watch this interaction in the local simulation. Click the scene again to replay it.', ja:'ローカルシミュレーションでこの動きを確認できます。もう一度押すと再生します。',
  ko:'로컬 시뮬레이션에서 이 동작을 확인하세요. 장면을 다시 누르면 재생됩니다.', es:'Mira esta interacción en la simulación local. Pulsa la escena de nuevo para repetirla.',
  fr:'Observez cette interaction dans la simulation locale. Cliquez à nouveau pour la rejouer.', de:'Beobachte diese Interaktion in der lokalen Simulation. Klicke erneut, um sie abzuspielen.',
  'pt-PT':'Veja esta interação na simulação local. Clique novamente para a repetir.', 'pt-BR':'Veja esta interação na simulação local. Clique novamente para repetir.',
  id:'Lihat interaksi ini dalam simulasi lokal. Klik adegan lagi untuk memutarnya ulang.',
}
const playgroundSeeds: Record<LocaleCode, Omit<PlaygroundCopy,'scenes'>> = {
  'zh-CN': {title:'Cindy Pet 互动手记',reset:'回到静坐',intro:'选一个片段看动作，或直接在左边和小猫玩。再次点选可重播。',frame:'逐帧查看',previous:'上一帧',pause:'暂停',slow:'慢放',next:'下一帧',start:'回到起点',zoom:'放大查看',original:'看原尺寸',footer:'离线演示 · 睡眠等待已缩短，拖放、输入与任务使用本地模拟事件。装扮仅在本页有效。',ms:'毫秒',coats:['墨黑 · 无项圈','黑猫 · 铃铛','橘猫 · 围巾','白猫 · 领结','奶牛猫','三花猫']},
  'zh-TW': {title:'Cindy Pet 互動手記',reset:'回到靜坐',intro:'選一個片段查看動作，或直接在左側和小貓互動。再次點選可重播。',frame:'逐格查看',previous:'上一格',pause:'暫停',slow:'慢放',next:'下一格',start:'回到起點',zoom:'放大查看',original:'看原尺寸',footer:'離線演示 · 睡眠等待已縮短，拖放、輸入與任務使用本機模擬事件。裝扮僅在本頁有效。',ms:'毫秒',coats:['墨黑 · 不戴項圈','黑貓 · 鈴鐺','橘貓 · 圍巾','白貓 · 蝴蝶結','乳牛貓','三花貓']},
  en: {title:'Cindy Pet · Interaction notes',reset:'Back to rest',intro:'Choose a scene to inspect, or play with the cat on the left. Click again to replay.',frame:'Frame by frame',previous:'Previous frame',pause:'Pause',slow:'Slow play',next:'Next frame',start:'Back to start',zoom:'View enlarged',original:'View at native size',footer:'Offline demo · Sleep waits are shortened. Dragging, typing and tasks use local simulated events. Outfits apply only here.',ms:'ms',coats:['Ink · no collar','Black · bell','Ginger · scarf','White · bow','Tuxedo','Calico']},
  ja: {title:'Cindy Pet · インタラクションノート',reset:'静止に戻す',intro:'シーンを選んで確認するか、左の猫と遊べます。もう一度押すと再生します。',frame:'フレーム表示',previous:'前のフレーム',pause:'一時停止',slow:'ゆっくり再生',next:'次のフレーム',start:'先頭に戻す',zoom:'拡大表示',original:'原寸表示',footer:'オフラインデモ · 待機時間を短縮しています。ドラッグ、入力、タスクはローカルイベントです。',ms:'ms',coats:['墨色 · 首輪なし','黒猫 · 鈴','茶トラ · スカーフ','白猫 · 蝶ネクタイ','ハチワレ','三毛猫']},
  ko: {title:'Cindy Pet · 상호작용 기록',reset:'정지 상태로',intro:'장면을 선택해 확인하거나 왼쪽 고양이와 놀아 보세요. 다시 누르면 재생합니다.',frame:'프레임별 보기',previous:'이전 프레임',pause:'일시정지',slow:'느리게 재생',next:'다음 프레임',start:'처음으로',zoom:'확대 보기',original:'원래 크기로 보기',footer:'오프라인 데모 · 대기 시간을 줄였습니다. 드래그, 입력, 작업은 로컬 이벤트를 사용합니다.',ms:'ms',coats:['먹색 · 목걸이 없음','검은색 · 방울','주황색 · 스카프','흰색 · 리본','턱시도','삼색']},
  es: {title:'Cindy Pet · Notas de interacción',reset:'Volver al reposo',intro:'Elige una escena para verla o juega con el gato de la izquierda. Pulsa otra vez para repetir.',frame:'Ver fotograma a fotograma',previous:'Fotograma anterior',pause:'Pausar',slow:'Reproducción lenta',next:'Siguiente fotograma',start:'Volver al inicio',zoom:'Ver ampliado',original:'Ver tamaño original',footer:'Demostración sin conexión · Las esperas se acortan y los eventos son simulados localmente.',ms:'ms',coats:['Negro · sin collar','Negro · campana','Naranja · bufanda','Blanco · lazo','Bicolor','Tricolor']},
  fr: {title:'Cindy Pet · Notes d’interaction',reset:'Revenir au repos',intro:'Choisissez une scène ou jouez avec le chat à gauche. Cliquez encore pour la rejouer.',frame:'Voir image par image',previous:'Image précédente',pause:'Pause',slow:'Lecture lente',next:'Image suivante',start:'Revenir au début',zoom:'Agrandir',original:'Taille native',footer:'Démo hors ligne · Les attentes sont réduites et les événements sont simulés localement.',ms:'ms',coats:['Noir · sans collier','Noir · clochette','Roux · écharpe','Blanc · nœud','Bicolore','Écaille']},
  de: {title:'Cindy Pet · Interaktionsnotizen',reset:'Zur Ruhe zurück',intro:'Wähle eine Szene oder spiele links mit der Katze. Erneut klicken startet sie nochmals.',frame:'Bild für Bild',previous:'Vorheriges Bild',pause:'Pause',slow:'Langsame Wiedergabe',next:'Nächstes Bild',start:'Zum Anfang',zoom:'Vergrößert ansehen',original:'Originalgröße',footer:'Offline-Demo · Wartezeiten sind verkürzt, Ereignisse werden lokal simuliert.',ms:'ms',coats:['Schwarz · ohne Halsband','Schwarz · Glocke','Orange · Schal','Weiß · Schleife','Kuhflecken','Schildpatt']},
  'pt-PT': {title:'Cindy Pet · Notas de interação',reset:'Voltar ao repouso',intro:'Escolha uma cena ou brinque com o gato à esquerda. Clique novamente para repetir.',frame:'Ver fotograma a fotograma',previous:'Fotograma anterior',pause:'Pausar',slow:'Reprodução lenta',next:'Fotograma seguinte',start:'Voltar ao início',zoom:'Ver ampliado',original:'Ver tamanho original',footer:'Demonstração offline · As esperas são reduzidas e os eventos são simulados localmente.',ms:'ms',coats:['Preto · sem coleira','Preto · sino','Ruivo · cachecol','Branco · laço','Tuxedo','Tricolor']},
  'pt-BR': {title:'Cindy Pet · Notas de interação',reset:'Voltar ao repouso',intro:'Escolha uma cena ou brinque com o gato à esquerda. Clique novamente para repetir.',frame:'Ver quadro a quadro',previous:'Quadro anterior',pause:'Pausar',slow:'Reprodução lenta',next:'Próximo quadro',start:'Voltar ao início',zoom:'Ver ampliado',original:'Ver tamanho original',footer:'Demonstração offline · As esperas são reduzidas e os eventos são simulados localmente.',ms:'ms',coats:['Preto · sem coleira','Preto · sino','Laranja · cachecol','Branco · laço','Tuxedo','Tricolor']},
  id: {title:'Cindy Pet · Catatan interaksi',reset:'Kembali diam',intro:'Pilih adegan untuk melihatnya, atau bermain dengan kucing di kiri. Klik lagi untuk memutar ulang.',frame:'Lihat per bingkai',previous:'Bingkai sebelumnya',pause:'Jeda',slow:'Putar lambat',next:'Bingkai berikutnya',start:'Kembali ke awal',zoom:'Lihat diperbesar',original:'Ukuran asli',footer:'Demo offline · Waktu tunggu dipersingkat dan semua kejadian disimulasikan secara lokal.',ms:'md',coats:['Hitam · tanpa kalung','Hitam · lonceng','Jingga · syal','Putih · pita','Tuxedo','Calico']},
}
export function playgroundFor(locale: LocaleCode): PlaygroundCopy {
  const seed=playgroundSeeds[locale]
  const labelSets: Record<LocaleCode, readonly string[]> = {
    'zh-CN': sceneLabels[0],
    'zh-TW': ['淺睡','熟睡','站起來','長伸展','洗臉','提後頸','中途停手','繼續摸','連戳臉頰','摸後背','碰尾尖','抓到了','撲空','虛晃','輕放','快落','離開又回來','連打停筆','任務起落','趴睡','扒住慢滑','入睡首鍵','淺睡首鍵','熟睡連打','夢中驚醒','上下看','低頭舔爪','目送','探頭'],
    en: sceneLabels[1], ja: sceneLabels[2], ko: sceneLabels[3], es: sceneLabels[4], fr: sceneLabels[5], de: sceneLabels[6],
    'pt-PT': sceneLabels[7], 'pt-BR': sceneLabels[8], id: sceneLabels[9],
  }
  const labels=labelSets[locale]
  const scenes=labels.map(label => [label, sceneHint[locale]] as const)
  return {...seed, scenes}
}
