// The lizard's surface: skin, belly, markings, eyes and mouth. Ported from Loopyla's Little Lizard
// (kirozeng/cindy-pet#1). The light step and the depth it writes are the cat's, see gl.ts, so the three sit together.
// Where the eyes sit in head space. lizard.ts puts the eyeballs there, the face is painted across them.
export const EYE_X = 12.6, EYE_Y = 7.4, EYE_Z = 6.6, EYE_R = 10.3, BALL = 12.9

/** The whole scene shader of the lizard, in place of the cat's. */
export const lizardFs = `#version 300 es
precision highp float; precision highp int;
in vec3 vNor; in vec3 vUv; flat in int vMat; in float vDetail; in float vDepth;
layout(location=0) out vec4 oColor; layout(location=1) out vec4 oData;
// 0 skin, 1 belly, 2 markings, 3 spike, 4 eyelids, 5-11 collars, 12 mouth, 13 tongue.
uniform vec3 uPal[14];
uniform int uPattern; // 0 plain, 1 spots, 2 stripes
uniform vec3 uEye, uPupil; uniform float uShade, uSheen, uTongue, uWorry, uFacing;
uniform vec4 uLid[2]; uniform vec4 uIris[2]; uniform float uArc[2];
float cover(float d){ return clamp(.5 - d/max(fwidth(d),1e-4), 0., 1.); }
const vec3 EYE = vec3(${EYE_X.toFixed(2)}, ${EYE_Y.toFixed(2)}, ${EYE_Z.toFixed(2)});
const float EYE_R = ${EYE_R.toFixed(2)}, BALL = ${BALL.toFixed(2)};
vec3 ink(vec3 c){ return c*vec3(.30,.27,.30); }
// Cells with one blob each: the scaly spots of the body.
float blobs(vec3 q, float r){
  float d = 9.;
  for(int i=0;i<8;i++){
    vec3 c = floor(q-.5) + vec3(i&1, (i>>1)&1, i>>2);
    vec3 h = fract(sin(vec3(dot(c,vec3(12.9,78.2,37.7)), dot(c,vec3(39.3,11.1,83.1)), dot(c,vec3(73.1,52.2,9.1))))*4375.5);
    d = min(d, length(q-c-.28-.44*h) - r*(.55+.6*h.x));
  }
  return d;
}
// Two small arcs meeting under the nose.
float lipAt(float x){ float a = min(abs(x)/8., 1.2); return -8.7 - 2.*sin(3.14159*pow(a,.8)*.86) + 1.7*a*a; }
vec3 face(vec3 p){
  float x = abs(p.x), front = step(0., p.z);
  vec3 col = uPal[0];
  if(uPattern==1){
    // Placed by hand in front, scattered behind.
    float d = p.z>2. ? 9. : blobs(p/8.6, .30)*8.6;
    const vec4 S[4] = vec4[4](vec4(0.,1.6,1.5,1.9), vec4(15.2,-9.4,1.9,1.4), vec4(11.4,-12.,1.2,1.), vec4(18.4,-6.6,1.1,.9));
    if(p.z>2.) for(int i=0;i<4;i++) d = min(d, (length((vec2(x,p.y)-S[i].xy)/S[i].zw)-1.)*min(S[i].z,S[i].w));
    col = mix(col, uPal[2], cover(d));
  } else if(uPattern==2)
    col = mix(col, uPal[2], cover(abs(fract(p.z/9.+.2)-.5)*9.-1.7)*step(p.z,2.));
  col = mix(col, uPal[1], cover(p.y + 11.4 - .012*x*x));
  col = mix(col, ink(uPal[0]), .95*cover(max(abs(p.y-lipAt(p.x))-.82, x-8.2))*front);
  // Nostrils: two short strokes.
  vec2 n = vec2(x-1.9, p.y+3.9); float h = clamp(dot(n, vec2(.42,.91)), -.9, .9);
  return mix(col, ink(uPal[0]), .85*front*cover(length(n-h*vec2(.42,.91))-.55));
}
vec3 mouth(vec3 col, vec3 p){
  vec3 inside = uPal[12], tongue = uPal[13];
  bool yawn = uTongue<-.02;
  if(!yawn && uTongue<.02) return col;
  float o = min(1., abs(uTongue)), wide = yawn ? 6.4 : 6.8, deep = (yawn ? 6.6 : 5.6)*o;
  float in_ = p.x/wide, y = p.y-(yawn ? -8.6+1.2*o : lipAt(p.x));
  float hole = max(max(y-(yawn ? 1.4*o*sqrt(max(0.,1.-in_*in_)) : 0.), -y-deep*sqrt(max(0.,1.-in_*in_))), abs(p.x)-wide);
  col = mix(col, ink(uPal[0]), .95*cover(hole-.8));
  col = mix(col, inside, cover(hole));
  float t = length((p.xy-vec2(.4, -8.4-deep*.98))/vec2(1.25,1.))-3.3*o;
  return mix(col, tongue, cover(max(t, hole)));
}
// Each eye is a whole ball. The lids are a colour of their own and slide over it from above and below.
vec3 eyes(vec3 col, vec3 p){
  vec3 line = ink(uPal[0]);
  for(int i=0;i<2;i++){
    float side = i==0?-1.:1.;
    // The opening slides round the ball towards the viewer when the head turns, as a lizard's does.
    vec3 b = p - vec3(side*EYE.x, EYE.yz);
    vec2 q = vec2(b.x*cos(uFacing) + b.z*sin(uFacing), b.y);
    float rim = length(q)-EYE_R, u = q.x/EYE_R;
    if(rim>3. || abs(length(b)-BALL)>.8 || b.z*cos(uFacing)<b.x*sin(uFacing)) continue;
    vec4 lid = uLid[i], k = uIris[i];
    vec3 eye = uPal[4];
    if(lid.w>.24){
      float top = mix(-1.5, lid.y, lid.w) - 1.5*u*u - mix(.03,.36,uWorry)*q.x*side, low = mix(-1.5, -lid.z, lid.w) + 1.5*u*u;
      float shut = max(q.y-top, low-q.y);
      // The pupil opens from a slit to a disc and stays on the ball.
      vec2 at = k.xy*1.55; at *= min(1., (EYE_R-.6-min(k.z,k.w))/max(length(at),.01));
      vec2 r = k.zw, pq = (q-at)/r;
      float full = smoothstep(3.2, 6.4, r.x);
      vec3 ball = mix(uEye, uPupil, cover((length(pq)-1.)*min(r.x,r.y)));
      ball = mix(ball, uEye, cover(length(q-at-r*vec2(-.30,.36))-.30*r.x*full)*step(.01,full));
      ball = mix(ball, uEye, cover(length(q-at-r*vec2(.38,-.40))-.13*r.x*full)*step(.01,full));
      eye = mix(eye, ball, cover(shut));
      eye = mix(eye, line, cover(abs(shut)-.72));
    } else {
      float y = uArc[i]*(5.2*u*u-2.6)-1., slope = uArc[i]*10.4*u/EYE_R;
      eye = mix(eye, line, cover(abs(q.y-y)/sqrt(1.+slope*slope)-.9));
    }
    col = mix(col, line, cover(rim-1.05));
    col = mix(col, eye, cover(rim));
  }
  return col;
}
// Along a tube: x runs from its start to its end, the angle is 0 on the back and 1 under the belly.
vec3 scales(vec3 tube, float len, float around, float belly, float grow){
  float a = abs(atan(tube.y,tube.z)/3.14159);
  vec3 col = uPal[0];
  if(uPattern==1) col = mix(col, uPal[2], cover(blobs(vec3(tube.x*len, tube.yz*around)+vec3(1.3,2.7,.4), .33) + grow));
  if(uPattern==2) col = mix(col, uPal[2], cover(abs(fract(tube.x*len*.62+.2)-.5)-.17*(1.-smoothstep(.4,.7,a))));
  return belly>0. ? mix(col, uPal[1], cover(1.-belly-a)) : col;
}
void main(){
  vec3 n = normalize(vNor), col;
  int m = vMat;
  if(m==0) col = scales(vUv, 4.4, 1.2, .46, 0.);
  else if(m==1){ col = face(vUv); col = eyes(vUv.z>0. ? mouth(col, vUv) : col, vUv); }
  else if(m==2) col = uPal[3];
  else if(m==3) col = vDetail>.5 ? uPal[0] : scales(vUv, 2.7, 1., 0., 0.); // legs, detail 1 marks hands and toes
  else if(m==4) col = scales(vUv, 12., 1.05, .36*(1.-smoothstep(.30,.52,vUv.x)), .5*smoothstep(.36,.6,vUv.x)); // plain where it coils
  else { col = uPal[m]; if(m==7 && vDetail>.5) col = mix(col, vec3(.98,.90,.77), cover(abs(abs(vUv.x-.76)-.13)-.045)); }
  // Cartoon light: one soft-edged shadow step and a faint top plane.
  float l = dot(n, normalize(vec3(-.42,.78,.52)));
  float lit = smoothstep(-.20,-.08,l);
  bool front = m==1 && vUv.z>4.;
  col *= mix(front ? mix(1.,uShade,.35) : uShade, 1., lit);
  if(m<5 && !front) col += uSheen*smoothstep(.70,.86,l);
  float d = clamp(vDepth/240.+.5, 0., 1.)*255.;
  oColor = vec4(col, 1.);
  oData = vec4(floor(d)/255., fract(d), m==1?1.:0., 1.);
}`
