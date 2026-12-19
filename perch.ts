// One resting position per local plugin instance. No conversation identifiers.
export type Perch = { ratio:number, at:number }
export function parsePerch(raw:unknown):Perch | null {
  if (!raw || typeof raw !== 'object') return null
  const {ratio,at}=raw as Perch
  return Number.isFinite(ratio) && ratio>=0 && ratio<=1 && Number.isSafeInteger(at) && at>0
    ? {ratio,at} : null
}

// Host owns geometry. Restore once on mount, after zero width or on a newer
// snapshot. A layout, repeated poll or unsolicited land is never a move request.
export function createPerch(move:(left:number)=>void, save:(value:Perch)=>Promise<void>) {
  let saved:Perch|null=null, max=0, current=0, visible=false, restoreDue=true
  let phase:'idle'|'pressed'|'dragging'|'dropping'|'cancelled'='idle'
  let expected:number|null=null, validWidth=false
  let pending:Perch|null=null, writing=false
  function restore(){
    if(!restoreDue || !visible || phase!=='idle' || !saved || !max)return
    restoreDue=false
    const next=saved.ratio*max
    if(Math.abs(current-next)<.01)return
    current=next
    move(next)
  }
  async function flush(){
    if(writing || !pending || !visible)return
    const value=pending
    writing=true
    try {
      await save(value)
      if(pending===value)pending=null
    } catch { /* Retry on the next profile sync, without a background timer. */ }
    finally {
      writing=false
      if(pending && pending!==value)void flush()
    }
  }
  // v1 sends the last drag, then up and drop with the same coordinates.
  // Either release signal can start this flight. Only the first one may do so.
  function release(){
    if(phase!=='dragging')return false
    phase='dropping';validWidth=max>0;expected=null
    return true
  }
  return {
    visible(next:boolean,suspended=false){
      visible=next
      if(!next){
        if(suspended && phase==='dropping')return
        phase='idle';max=0;expected=null;restoreDue=true
      }
      else {restore();void flush()}
    },
    layout(left:number,maxLeft:number,lift=0){
      current=left;max=Number.isFinite(maxLeft)&&maxLeft>0?maxLeft:0
      // A visible iframe may rejoin an airborne host before the next drag
      // message. Never send an idle restore into that flight, even on sync.
      if(lift!==0 && phase==='idle'){phase='cancelled';restoreDue=false}
      if(!max)restoreDue=true
      restore()
    },
    sync(value:Perch|null){
      if(!visible)return
      if(value && (!saved || value.at>saved.at)){
        pending=null;saved=value;restoreDue=true
      }
      restore();void flush()
    },
    press(left:number){
      // A press can beat the parent's RAF and swallow the very first restore.
      // Retry only for an unconsumed click. A real drag supersedes it.
      if(phase==='idle' && Math.abs(left-current)>.5)restoreDue=true
      phase='pressed';current=left;expected=null
    },
    drag(){phase='dragging';expected=null;restoreDue=false},
    up(){
      if(phase==='pressed'){phase='idle';restore();return false}
      return release()
    },
    drop:release,
    expect(left:number){if(phase==='dropping')expected=left},
    cancel(){phase='cancelled';expected=null;restoreDue=false},
    land(left:number,forced=false){
      if(!visible || !Number.isFinite(left))return false
      // reset() sends cancel → land. Respect the host's temporary clamp,
      // without persisting it or restoring a previous position over it.
      if(phase==='cancelled'){current=left;return true}
      if(phase!=='dropping')return false
      if(max && (left<0 || left>max))return false
      // v1 has no drag id. Match the outstanding settled request after the
      // host's final width clamp, allowing fractional CSS pixel rounding.
      if(!forced && max && expected!==null && Math.abs(left-Math.min(expected,max))>.5)return false
      phase='idle';expected=null;current=left
      if(!validWidth || !max){restoreDue=true;restore();return true}
      restoreDue=false
      const ratio=left/max
      if(saved?.ratio!==ratio){
        saved=pending={ratio,at:Math.max(Date.now(),(saved?.at??0)+1)}
        void flush()
      }
      return true
    },
  }
}
