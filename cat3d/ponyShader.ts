// The pony's surface: a coat with its markings, the soft muzzle, hooves, mane and horn. Light and depth are the cat's, see gl.ts.
import { head, light, output } from './gl.ts'

export const ponyFs = `${head}
// 0 coat, 1 muzzle, 2 inside of the ears, 3 markings, 4 tail, 5-11 collars, 12 hooves, 13 mane, 14 horn, 15 ends of the hair.
uniform vec3 uPal[16];
uniform vec3 uPupil, uLine, uNose; // eyes, closed eyes, nostrils
uniform vec4 uSet, uBlush; // a line around the eyes and the cheeks, and how much there is of either
uniform vec4 uMark; // 1 for each marking a coat has: star, socks, spots, stripes
uniform vec4 uSpot[12];
uniform vec4 uLid[2]; uniform vec4 uIris[2]; uniform float uArc[2]; uniform float uTongue, uWorry;
const vec2 EYE = vec2(12., .6); const vec3 MUZZLE = vec3(0.,-11.2,12.4), FULL = vec3(13.4,10.8,12.4); // as in pony.ts
const vec3 INSIDE = vec3(.36,.12,.15), TONGUE = vec3(.95,.50,.55);
vec3 tint(float t){ return mix(uPal[13], uPal[15], smoothstep(.28,.86,t)); }
// Two long furrows run along a lock and into its end.
vec3 hair(vec3 tube){
  vec3 col = tint(tube.x); float t = tube.x, in_ = smoothstep(.10,.28,t)*(1.-smoothstep(.72,.95,t));
  float a = tube.y-.34+.16*t, b = tube.y+.30+.10*t, away = min(abs(a), abs(b));
  return col*(1.-.13*in_*step(0.,tube.z)*exp(-away*away*200.));
}
// A band every so many units, twice as wide as 'wide'. Where that is nothing there is none, not even a hair.
float band(float off, float wide){ return cover(off-wide)*smoothstep(.1,.6,wide); }
float bands(float at, float every, float wide){ return band(abs(fract(at/every)-.5)*every, wide); }
vec3 face(vec3 p){
  vec3 col = uPal[0], e = abs(p-MUZZLE)/FULL;
  float x = abs(p.x), k = pow(pow(e.x,2.3)+pow(e.y,2.3)+pow(e.z,2.3), 1./2.3), on = cover((k-1.02)*10.);
  // A star on the forehead: four soft points, the one below the longest.
  if(uMark.x>0. && p.z>0.){ vec2 q = (p.xy-vec2(0.,6.4))/vec2(3., p.y<6.4 ? 4.8 : 3.6); col = mix(col, uPal[3], cover((pow(pow(abs(q.x),.72)+pow(abs(q.y),.72),1.39)-1.)*2.2)); }
  if(uMark.z>0.) col = mix(col, uPal[3], cover(min(min(length(p-vec3(17.6,-4.4,7.))-2.1, length(p-vec3(17.,-8.8,6.))-1.5), min(length(p-vec3(-17.6,-5.4,7.))-2., length(p-vec3(-17.,-9.4,5.))-1.4))));
  if(uMark.w>0.){
    // From the back of the head they run out to points: on the cheeks towards the eyes, on the forehead down between them.
    float side = bands(p.y+.10*p.z+4.4, 8.4, 2.1*smoothstep(9.,-8.,p.z));
    float i = clamp(floor(x/5.6+.5),0.,1.), top = band(abs(x-5.6*i), p.z>0. ? 1.6*smoothstep(4.+2.*i,14.,p.y) : 0.);
    col = mix(col, uPal[3], max(side, top));
  }
  if(p.z>0.) col = mix(col, uBlush.rgb, uBlush.w*(1.-smoothstep(.4,1.,length((vec2(x,p.y)-vec2(15.6,-4.6))/vec2(3.,2.2)))));
  // Where the muzzle comes out of the face it is a little darker, and the edge stays soft.
  col *= 1.-.20*exp(-max(0.,k-1.)*13.);
  col = mix(col, uPal[1], on);
  // No way out of here from now on: next to one, cover() would not know how wide a pixel is.
  // Nostrils: two shallow pits, deeper at their upper edge.
  vec2 n = vec2(x-5.9, p.y+8.6); n = vec2(.95*n.x-.31*n.y, .31*n.x+.95*n.y); float pit = length(n/vec2(1.45,1.8));
  col = mix(col, mix(uNose, uPal[1], .55*smoothstep(.9,-1.5,n.y)), on*cover((pit-1.)*1.5));
  // No mouth until it opens.
  vec2 m = p.xy-vec2(0.,-17.2); float shut = 1.-smoothstep(.05,.3,abs(uTongue));
  if(shut<1.){
    float o = min(1.,abs(uTongue)); vec2 q = m-vec2(0.,.8-.5*o);
    float hole = (length(q/vec2(4.2+1.4*o, 2.5*o+.3))-1.)*2.6;
    col = mix(col, mix(INSIDE, TONGUE, cover(length((q+vec2(0.,2.1*o))/vec2(1.5,1.))-2.*o)), (1.-shut)*on*cover(hole));
  }
  return col;
}
vec3 eyes(vec3 col, vec3 p){
  for(int i=0;i<2;i++){
    float side = i==0?-1.:1.;
    vec2 q = p.xy-vec2(side*EYE.x, EYE.y)-uIris[i].xy*.3;
    vec4 lid = uLid[i];
    if(lid.w>.24){
      vec2 r = vec2(lid.x, max(.5,(q.y>0.?lid.y:lid.z)*lid.w));
      float k0 = length(q/r), d = k0*(k0-1.)/max(length(q/(r*r)),1e-3);
      d = max(d, (q.y + .42*q.x*side - mix(12., .74*r.y, uWorry))*.92);
      col = mix(mix(col, uSet.rgb, uSet.w*cover(d-.6)), uPupil, cover(d));
      if(d<-.2) painted = true;
    } else {
      float x = clamp(q.x,-3.5,3.5), u = x/3.5, y = uArc[i]*(2.*u*u-1.1), slope = uArc[i]*4.*u/3.5;
      col = mix(col, uSet.w>0. ? uSet.rgb : uLine, cover(length(vec2(q.x-x, (q.y-y)/sqrt(1.+slope*slope)))-.72));
    }
  }
  return col;
}
// The body unrolled to a cylinder with a round end, in which every spot is a ball.
vec3 body(vec3 tube){
  vec3 col = uPal[0];
  if(uMark.z>0.){
    float over = clamp(-tube.x/17., 0., 1.571); vec3 p = vec3(17.*cos(over)*tube.yz, tube.x>0. ? tube.x : -17.*sin(over));
    for(int i=0;i<12;i++) col = mix(col, uPal[3], cover(length(p-uSpot[i].xyz)-uSpot[i].w));
  }
  // Broad over the back, with their points towards the belly.
  // On the rump they end sooner, before the thighs would cut them off.
  if(uMark.w>0.){ float fore = smoothstep(6.,24.,tube.x); col = mix(col, uPal[3], bands(tube.x+2.4*tube.z+3., 11.5, 3.*smoothstep(mix(.28,-.6,fore), mix(.98,.6,fore), tube.z)*smoothstep(-20.,-13.,tube.x))); }
  return col;
}
void main(){
  vec3 n = normalize(vNor), col;
  int m = vMat;
  if(m==0) col = body(vUv);
  else if(m==1){ col = face(vUv); vec3 front = eyes(col, vUv); if(vUv.z>0.) col = front; else painted = false; }
  else if(m==2){ float in_ = length(vec2(vUv.y*1.75, (vUv.z-.47)*2.25))-.95; col = mix(uPal[0], uPal[2]*(1.-.22*smoothstep(-.34,0.,in_)), step(0.,vDetail)*cover(in_)); }
  else if(m==3){
    // The hoof goes a little way up the leg.
    bool sole = vDetail>.5; float top = vUv.x-(vDetail<0. ? .14 : .115);
    col = sole ? uPal[12] : mix(mix(uPal[0], uPal[3], uMark.y*cover(vUv.x-(vDetail<0. ? .40 : .42))), uPal[12], cover(top));
    if(uMark.w>0. && !sole && top>0.) col = mix(col, uPal[3], bands(vUv.x*27.+1., 7.6, 1.75*smoothstep(-.9,.3,abs(vUv.y))*(1.-smoothstep(.56,.74,vUv.x))));
    // The thighs cover most of the body where it sits, so they have two spots of their own.
    if(uMark.z>0. && vDetail<0.){ vec2 q = vec2(vUv.x*26., atan(vUv.z, abs(vUv.y))*9.); col = mix(col, uPal[3], cover(min(length(q-vec2(19.,1.))-2.5, length(q-vec2(13.6,-3.6))-1.7))); }
  }
  else if(m==4 || m==13) col = hair(vUv);
  else if(m==14) col = uPal[14];
  else { col = uPal[m]; if(m==7 && vDetail>.5) col = mix(col, vec3(.98,.90,.77), cover(abs(abs(vUv.x-.76)-.13)-.045)); }
${light}${output}}`
