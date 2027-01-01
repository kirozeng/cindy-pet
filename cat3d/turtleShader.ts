// The turtle's surface: skin, face, and a hard shell with a few large plates. Its light and the depth it writes are the
// cat's, so they sit together.
import { head, light, output } from './gl.ts'

export const turtleFs = `${head}
// 0 skin, 1 belly, 2 shell, 3 plates, 4 rim, 5-11 collars, 12 mouth, 13 tongue.
uniform vec3 uPal[14];
uniform int uPattern; // 0 plain, 1 plates, 2 petals, 3 rings, 4 waves
uniform vec3 uEye; uniform vec4 uLid[2]; uniform vec4 uIris[2]; uniform float uArc[2];
uniform float uTongue, uWorry, uStern; uniform vec3 uHorn;
// What is drawn on a colour: the same one, much deeper.
vec3 ink(vec3 c){ return c*vec3(.34,.29,.31); }
float smin(float a, float b, float k){ float h = clamp(.5+.5*(b-a)/k, 0., 1.); return mix(b, a, h)-k*h*(1.-h); }
/** A rounded six-sided plate: how far q is outside of one that reaches r. */
float plate(vec2 q, float r){ q = abs(q); return length(vec2(max(q.x*.866+q.y*.5, q.y), .35*min(q.x, q.y)))-r; }
vec3 shellCoat(vec3 p){
  // Seen from above, and unrolled so that a plate at the edge is as tall as one on top.
  float flat_ = length(p.xz), a = atan(p.x, p.z), down = atan(flat_/30., max(p.y+2., 0.)/39.);
  vec2 q = flat_ > .01 ? p.xz/flat_*down : vec2(0.);
  if(uPattern==1){
    // One on top and six around it, as large as the grooves between them allow.
    float turn = (floor(a/1.0472)+.5)*1.0472, far = flat_/29.;
    vec2 s = vec2((abs(a-turn)-.5236)*far+.07, .60-down)+.16;
    float d = min(plate(q.yx, .44), length(max(s, 0.))+min(max(s.x, s.y), 0.)-.16);
    return mix(uPal[2], uPal[3], cover(d));
  }
  if(uPattern==2){
    float b = abs(fract(a/1.0472)-.5)*1.0472;
    return mix(uPal[2], uPal[3], cover(b*sin(min(down,1.5))-.34*sin(clamp((down-.16)/1.42,0.,1.)*3.14159)));
  }
  if(uPattern==3) return mix(uPal[2], uPal[3], cover(min(down-.34, abs(down-.92)-.16)));
  if(uPattern==4){
    // Three swells, one below the other, that rise and fall with the ribs.
    float y = down+.05*cos(a*9.);
    return mix(uPal[2], uPal[3], cover(min(y-.24, min(abs(y-.62)-.12, abs(y-1.1)-.13))));
  }
  return uPal[2];
}
vec3 faceCoat(vec3 p){
  vec3 col = uPal[0], line = ink(uPal[0]);
  if(p.z<-4.) return col;
  float x = abs(p.x);
  // A wide mouth that turns up at its ends, round the front of the head.
  float a = atan(x, p.z+2.), lip = -7.2 + 14.*a*a, shut = length(vec2(max(0., a-.27)*17., p.y-lip))-.66;
  if(abs(uTongue)<.02) col = mix(col, line, .9*cover(shut));
  else {
    float o = min(1., abs(uTongue)), shape = sqrt(max(0., 1.-pow(a/.33, 2.))), low = lip-(uTongue<0. ? 5.6 : 3.8)*o*shape;
    float hole = max(max(p.y-lip, low-p.y), (a-.33)*17.);
    col = mix(col, line, .9*cover(min(shut, hole-.5)));
    col = mix(col, uPal[12], cover(hole));
    col = mix(col, uPal[13], cover(max(length(vec2(a*17., p.y-low-.6*o))-2.9*o, hole)));
  }
  // Rosy below the eyes.
  float round_ = atan(x, p.z);
  col = mix(col, mix(uPal[0], vec3(1.,.48,.46), .55), .75*(1.-smoothstep(.55, 1., length(vec2((round_-.94)*17., p.y+5.)/vec2(3.3,2.3)))));
  for(int i=0;i<2;i++){
    float side = i==0?-1.:1.;
    vec2 at = vec2(side*.5, 1.2); // how far round the head it sits, and how high
    vec3 d = vec3(sin(at.x), 0., cos(at.x));
    if(dot(p, d)<4.) continue;
    vec2 q = vec2(p.x*d.z-p.z*d.x, p.y-at.y)-uIris[i].xy*.24;
    vec4 lid = uLid[i];
    float wide = lid.x, u = q.x/wide;
    if(lid.w>.24){
      vec2 r = vec2(wide, max(.4, (q.y>0.?lid.y:lid.z)*lid.w));
      float k0 = length(q/r), e = k0*(k0-1.)/max(length(q/(r*r)), 1e-3);
      e = max(e, (q.y+.42*q.x*side-mix(9., .62*r.y, uWorry))*.92);
      // A stern one looks out from under a slanted brow.
      e = max(e, (q.y-.20*q.x*side-.66*r.y)*.95*uStern-9.*(1.-uStern));
      col = mix(col, uEye, cover(e));
      if(e<-.2) painted = true;
    } else {
      float s = clamp(q.x, -3.3, 3.3), v = s/3.3, y = uArc[i]*(1.7*v*v-.9), slope = uArc[i]*3.4*v/3.3;
      col = mix(col, uEye, cover(length(vec2(q.x-s, (q.y-y)/sqrt(1.+slope*slope)))-.78));
    }
  }
  return col;
}
void main(){
  vec3 n = normalize(vNor), col;
  int m = vMat;
  if(m==2){ // the shell: 0 its outside, 1 the rim, 2 the plate below, 3 what is seen of its inside
    col = vDetail<.5 ? shellCoat(vUv) : vDetail<1.5 ? uPal[4] : vDetail<2.5 ? uPal[1] : ink(uPal[2]);
    if(vDetail>2.5) painted = true;
  } else {
    // A fin takes on the colour of the head where it grows out of it.
    col = m==13 ? mix(uHorn, uPal[0], vUv.y>1.5 ? 1.-smoothstep(1.02, 1.17, pow(dot(pow(abs(vUv)/vec3(19.,17.,18.), vec3(2.15)), vec3(1.)), 1./2.15)) : 0.) : m==1 ? faceCoat(vUv) : m<5 || m==12 ? uPal[0] : uPal[m]; // no pads on its feet
    if(m==7 && vDetail>.5) col = mix(col, vec3(.98,.90,.77), cover(abs(abs(vUv.x-.76)-.13)-.045));
  }
${light}
  // Deeper the further in under the shell, but a face stays light enough to read.
  if(m<5 && m!=2 || m==13) col *= mix(vec3(1.), pow(max(m==13 ? uHorn : uPal[0],.001), vec3(.55))*(m==1 ? .86 : .66), clamp(vDetail,0.,1.));
${output}}`
