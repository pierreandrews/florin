/* ============================================================================
   FLORIN — Moteur de rendu « pixel art 3D » (WebGL2, sans bibliothèque)
   Scène 3D rendue en basse résolution, ombres portées, contours détectés sur la
   profondeur et les normales, puis agrandie sans lissage.
   ========================================================================== */
(function (root) {
'use strict';
const G = {};
const W = G.W = 64;                       // côté de la carte, en cases

/* ---------- Matériaux ------------------------------------------------------ */
const M = G.M = {
  STATIC: 0, LEAF: 1, WINDOW: 2, LAMP: 3, WALL: 4, ROOF: 5, PETAL: 6, TUFT: 7, FOUNTAIN: 8, PINE: 9,
  CROP: 10, ROTOR: 11, CAR: 12, GRASS: 13, SAND: 14, DIRT: 15, ROCK: 16, ROAD: 17, PAVE: 18, WATER: 19,
  SMOKE: 20, MOTE: 21, SKIN: 22, WHEEL: 23, FLAG: 24, SPARK: 25, HAIR: 26, TOP: 27, BOT: 28, NPC: 29
};

/* ---------- Petites maths --------------------------------------------------- */
const hex = G.hex = h => [(h >> 16 & 255), (h >> 8 & 255), (h & 255)];
const rgb = h => hex(h).map(v => v / 255);
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
function orthoBasis(r, u, f, cx, cy, cz, hw, hh, hd) {  // matrice colonne
  return new Float32Array([
    r[0] / hw, u[0] / hh, f[0] / hd, 0, r[1] / hw, u[1] / hh, f[1] / hd, 0, r[2] / hw, u[2] / hh, f[2] / hd, 0,
    -cx / hw, -cy / hh, -cz / hd, 1]);
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/* ---------- Shaders --------------------------------------------------------- */
const VS = shadow => `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in vec4 aCol; layout(location=3) in vec2 aMat;
layout(location=4) in vec4 iPos; layout(location=5) in vec4 iDat;
uniform mat4 uVP; uniform float uTime; uniform vec3 uFocus; uniform float uGust; uniform vec4 uBox;
${shadow ? '' : `out vec3 vW; out vec3 vN; out vec4 vCol; out vec3 vL; flat out int vMat; flat out vec4 vDat; flat out float vAux;`}
void main(){
  int m=int(aMat.x+.5); vec3 p=aPos, n=aNrm;
  float seed=iDat.x, flag=iDat.w;
  if(m==${M.SKIN}||m>=${M.HAIR}&&m<=${M.NPC}){ // habitants : part = membre, posture = indicateur moins dix
    int part=int(aMat.y+.5), ps=flag>9.5?int(flag-9.5):0; float t=uTime+seed*37., a=0., bob=0.; float s1=part==1||part==4?1.:-1.; vec2 pv=part<3?vec2(.042,0.):vec2(.071,0.); bool limb=part>0&&part<5, arm=part==3||part==4;
    if(ps==1){ a=sin(t*11.5)*s1*(arm?.55:.62); bob=abs(cos(t*11.5))*.0022; }
    else if(ps==2){ a=sin(t*17.)*s1*(arm?1.05:.95); bob=abs(cos(t*17.))*.006; }
    else if(ps==3){ if(arm){ a=-1.25-.10*sin(t*3.); p.x*=1.-.62*(.5+.5*sin(t*19.)); } bob=.0012*sin(t*6.); }
    else if(ps==4){ if(part==4) a=-2.75+.38*sin(t*8.); bob=.0008*sin(t*2.); }
    else if(ps==5){ if(part==1||part==2) a=-1.48; }
    else if(ps==6){ if(part==4) a=-2.9+.22*sin(t*6.5); if(part==1||part==2) a=sin(t*9.)*s1*.35; bob=abs(cos(t*9.))*.003; }
    else if(ps==7){ if(part==4) a=-.75-.45*sin(t*2.6); if(part==3) a=-.28-.25*sin(t*1.9+1.); bob=.0008*sin(t*2.6); }
    else if(ps==8){ if(arm) a=-1.4+1.2*sin(t*5.+s1); if(part==1||part==2) a=sin(t*10.)*s1*.42; bob=abs(sin(t*10.))*.007; }
    else if(ps==9){ if(part==4) a=-2.2; if(part==3) a=.05; bob=.0006*sin(t*1.7); }
    else if(ps==10){ if(arm) a=-1.15; bob=.0009*sin(t*3.); }
    else if(ps==11){ if(arm) a=-.9+.5*sin(t*4.+s1*.6); bob=.001*sin(t*4.); }
    else if(ps==12){ if(arm) a=-2.5+.12*sin(t*5.+s1); if(part==1) a=-.35; }
    else if(ps==13){ if(arm) a=-1.9+s1*.5; if(part==1) a=-.8; }
    else { if(arm) a=.05*sin(t*1.4); bob=.0007*sin(t*1.8); }
    if(limb){ float c=cos(a),s=sin(a); vec2 q=p.yz-pv; p.yz=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+pv; n.yz=vec2(c*n.y-s*n.z,s*n.y+c*n.z); }
    if(part!=1&&part!=2||ps==5) p.y+=bob; if(ps==5) p.y-=.026; else p.y+=(ps==2||ps==8)?bob*.8:0.;
    if(ps==12||ps==13){ float r=ps==12?1.50:.55, c=cos(r), s=sin(r); p.yz=vec2(c*p.y+s*p.z,c*p.z-s*p.y); n.yz=vec2(c*n.y+s*n.z,c*n.z-s*n.y); if(ps==12) p.y+=.014; }
    if(ps==8) { float r=.35*sin(t*5.); p.xz=vec2(p.x*cos(r)+p.z*sin(r),p.z*cos(r)-p.x*sin(r)); }
  }
  if(m==${M.ROTOR}){ float hy=aMat.y*.05, a=uTime*(1.1+.5*uGust)+seed*6.; vec2 q=p.xy-vec2(0.,hy); float c=cos(a),s=sin(a); p.xy=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+vec2(0.,hy); n.xy=vec2(c*n.x-s*n.y,s*n.x+c*n.y); }
  if(m==${M.WHEEL}){ float hy=aMat.y*.05, a=uTime*.12; vec2 q=p.xy-vec2(0.,hy); float c=cos(a),s=sin(a); p.xy=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+vec2(0.,hy); n.xy=vec2(c*n.x-s*n.y,s*n.x+c*n.y); }
  float age=uTime-iDat.y; vec3 sc=vec3(iDat.z);
  if(age<.9){ float t=clamp(age/.9,0.,1.); float e=1.+pow(2.,-9.*t)*sin((t*9.-.75)*2.0944)*step(.001,t)-step(t,.001); sc*=vec3(mix(.55,1.,min(1.,t*2.5)),max(.02,e),mix(.55,1.,min(1.,t*2.5))); }
  p*=sc;
  if(m==${M.FLAG}){ p.z+=sin(uTime*5.+p.x*14.+seed*9.)*.05*clamp(p.x*3.,0.,1.); }
  float c=cos(iPos.w), s=sin(iPos.w);
  vec3 w=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+iPos.xyz;
  vec3 wn=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);
  if(m==${M.LEAF}||m==${M.PINE}||m==${M.TUFT}||m==${M.PETAL}||m==${M.CROP}){
    float h=max(0.,p.y); float a=sin(uTime*1.35+w.x*.8+w.z*.6)+.5*sin(uTime*2.9+w.x*2.1-w.z*1.7);
    float k=(m==${M.LEAF}||m==${M.PINE})?.018:.055; w.xz+=vec2(1.,.6)*a*k*h*(1.+uGust); }
  if(m==${M.FOUNTAIN}){ float f=fract(uTime*.9+aCol.a*7.); w.y+=(f*(1.-f))*1.2*aMat.y*.02; w.xz+=(aNrm.xz)*f*.22; }
  if(m==${M.SMOKE}){ float f=fract(uTime*.11+seed); w=iPos.xyz+(aPos*(.35+1.4*f)*iDat.z)+vec3(.9*f*f+.12*sin(uTime+seed*40.),1.7*f,.35*f*f); if(f>.96) w.y=-9.; }
  if(m==${M.MOTE}){ // pétales, feuilles, flocons, pluie, papillons
    float sp=iDat.z*uBox.w; vec3 b=uBox.xyz; vec3 v=flag>2.5?vec3(1.2,-14.,.4):flag>1.5?vec3(.5,-1.1,.35):vec3(.75,-.42,.45); v*=uBox.w<.9?.45:1.;
    vec3 q=vec3(fract(sin(seed*91.7)*437.5),fract(sin(seed*37.3)*915.1),fract(sin(seed*71.9)*633.3))*b+v*uTime;
    q.xz+=vec2(sin(uTime*1.3+seed*50.),cos(uTime*1.1+seed*80.))*(flag>2.5?0.:.5)*uBox.w;
    q=mod(q-uFocus+b*.5,b)-b*.5+uFocus; q.y=mod(q.y,b.y);
    float a=uTime*2.+seed*30.; vec3 pp=aPos*sp; if(flag>2.5) pp=vec3(aPos.x*.25,aPos.y*5.+aPos.z*3.,0.)*sp; else pp=vec3(pp.x*cos(a),pp.z*sin(a*.7),pp.z); w=q+pp; }
  gl_Position=uVP*vec4(w,1.);
  ${shadow ? `if(m==${M.WATER}||m==${M.MOTE}||m==${M.FOUNTAIN}||flag>2.5&&flag<4.5) gl_Position=vec4(2.,2.,2.,1.);` : `vW=w; vN=wn; vCol=aCol; vL=aPos; vMat=m; vDat=iDat; vAux=aMat.y;`}
}`;

const FS_SHADOW = `#version 300 es
precision mediump float; void main(){}`;

const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 vW; in vec3 vN; in vec4 vCol; in vec3 vL; flat in int vMat; flat in vec4 vDat; flat in float vAux;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
uniform float uTime,uNight,uSnow,uBloom,uOvOn,uShOn,uWet,uCloud; uniform vec3 uSun,uSunC,uAmb;
uniform vec3 uGrass[3]; uniform vec3 uLeaf[3]; uniform vec3 uCrop; uniform vec3 uWall[10]; uniform vec3 uRoof[8]; uniform vec3 uPetal[8]; uniform vec3 uCar[8]; uniform vec3 uSkin[5]; uniform vec3 uHair[8]; uniform vec3 uBot[8];
uniform float uFp,uFogK; uniform vec3 uEye,uFog; uniform vec2 uBias;
uniform mat4 uSM; uniform sampler2DShadow uShadow; uniform sampler2D uMap,uOv,uLM;
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){
  float gk=uFp>.5?4.:1.; float seed=vDat.x, flag=vDat.w; vec3 N=normalize(vN); vec3 col=vCol.rgb; float em=0.; float ol=1.; int m=vMat; float gl=0.;
  if(m!=${M.LEAF}&&m!=${M.PINE}&&!gl_FrontFacing) N=-N;
  ivec2 px=ivec2(gl_FragCoord.xy);
  if(m!=${M.MOTE}&&m!=${M.SMOKE}&&flag>2.5&&flag<4.5&&((px.x+px.y)&1)==0) discard;
  vec2 xz=vW.xz; bool ter=m>=${M.GRASS}&&m<=${M.WATER};
  if(m==${M.WALL}) col=uWall[int(mod(floor(seed*97.)+vAux,10.))]*vCol.r;
  else if(m==${M.ROOF}) col=uRoof[int(mod(floor(seed*61.)+vAux,8.))]*vCol.r;
  else if(m==${M.PETAL}) { col=vCol.a>.99?uPetal[int(mod(floor(seed*53.)+vAux,8.))]:vCol.rgb; if(uBloom<.25){ col=mix(vec3(.55,.5,.3),col,uBloom*2.+.12);} ol=0.; }
  else if(m==${M.CAR}||m==${M.TOP}) col=uCar[int(mod(floor(seed*41.),8.))]*vCol.r;
  else if(m==${M.SKIN}) col=uSkin[int(mod(floor(seed*83.),5.))]*vCol.r;
  else if(m==${M.HAIR}) col=uHair[int(mod(floor(seed*127.),8.))]*vCol.r;
  else if(m==${M.BOT}) col=uBot[int(mod(floor(seed*67.),8.))]*vCol.r;
  else if(m==${M.LEAF}){ float r=fract(seed*7.31+vCol.a*.5); vec3 a=mix(uLeaf[0],uLeaf[1],r); if(vCol.r>.02||vCol.g>.02||vCol.b>.02) a=mix(vCol.rgb,a,1.-smoothstep(.1,.5,uBloom)*.92); col=mix(a,uLeaf[2],step(.72,fract(vCol.a*5.7+seed*3.)));
    if(uSnow>.35&&fract(vCol.a*13.7+seed)<(uSnow-.35)*.9) discard; if(uFp>.5){ vec3 q=floor(vL*78.); float r2=h2(q.xy+q.z*7.31+floor(vCol.a*50.)); if(r2<.30&&abs(vCol.a-.353)>.003&&abs(vCol.a-.157)>.003) discard; col*=.86+.30*r2; } ol=.5; }
  else if(m==${M.PINE}){ col=mix(vec3(.12,.36,.30),vec3(.20,.47,.34),fract(vCol.a*5.3+seed)); if(uFp>.5) col*=.86+.3*h2(floor(vL.xy*90.)+floor(vL.z*90.)*3.7); ol=.5; }
  else if(m==${M.TUFT}){ col=mix(uGrass[1],uGrass[2],vCol.a)*(0.86+.3*vCol.r); ol=0.; }
  else if(m==${M.CROP}){ col=mix(vCol.rgb,uCrop*(.7+.5*vCol.g),vAux*.01); ol=0.; }
  else if(m==${M.GRASS}){ vec2 c=floor(xz*8.*gk)/(8.*gk); float n=vn(c*.22+3.)*.62+vn(c*.9)*.28+h2(c)*.16; col=n<.42?uGrass[0]:n<.66?uGrass[1]:uGrass[2]; if(N.y<.5) col=mix(vec3(.72,.54,.40),vec3(.62,.45,.35),step(.5,h2(floor(vec2(xz.x+xz.y,vW.y)*8.))));
    else { vec2 k=uFp>.5?floor(xz*8.):c; float f=h2(k*1.7+9.1); float d=vn(k*.35+20.); if(f>1.-.075*uBloom*smoothstep(.45,.75,d)){ vec3 pc=uPetal[int(mod(floor(vn(k*.12+40.)*9.+h2(k)*2.4),8.))]; if(uFp>.5){ vec2 q=fract(xz*8.)*2.; vec2 id=floor(q); q=(fract(q)-.5)*(1.2+.7*h2(k+id*7.)); q=floor(q*9.)/9.+.055; float r=length(q)*(1.+.42*cos(atan(q.y,q.x)*5.)); if(h2(k*3.+id)>.18){ if(r<.12) col=vec3(1.,.84,.30); else if(r<.42) col=pc*(.86+.3*r); else if(r<.52) col*=.86; } } else col=pc; } if(uFp>.5) col*=.93+.12*step(.62,h2(floor(xz*96.))); } }
  else if(m==${M.SAND}){ vec2 c=floor(xz*8.*gk); col=mix(vec3(.96,.86,.64),vec3(.91,.78,.55),step(.72,h2(c)))*(N.y<.5?.86:1.); }
  else if(m==${M.ROCK}){ vec2 c=floor(vec2(xz.x+xz.y*.7,vW.y+xz.x*.2)*8.); float n=h2(c)*.5+vn(c*.3)*.5; col=n<.45?vec3(.52,.50,.58):n<.7?vec3(.60,.58,.65):vec3(.68,.66,.70); if(N.y>.5&&vW.y<2.4&&vn(floor(xz*8.)*.13)>.45) col=mix(uGrass[0],uGrass[1],h2(floor(xz*8.))); if(N.y>.5&&vW.y>3.05-uSnow*2.) col=vec3(.94,.96,1.); }
  else if(m==${M.ROAD}){ vec2 c=floor(xz*10.*gk); col=vCol.rgb*(.94+.10*step(.6,h2(c))); if(uWet>0.) col*=1.-.25*uWet; }
  else if(m==${M.PAVE}){ vec2 c=floor(xz*6.*gk); col=vCol.rgb*(.95+.07*mod(c.x+c.y,2.)); if(uFp>.5){ vec2 j=fract(xz*24.); col*=1.-.10*step(.92,max(j.x,j.y))+.04*(h2(c)-.5); } }
  else if(m==${M.WATER}){ N=vec3(0.,1.,0.); ol=0.;
    float wk=uFp>.5?3.:1.; vec2 c=floor(xz*7.*wk)/(7.*wk); float d=texture(uMap,xz/${W}.).r*8.; d+= (vn(c*1.2+uTime*.18)-.5)*.55;
    vec3 s1=vec3(.45,.86,.83),s2=vec3(.25,.70,.82),s3=vec3(.18,.54,.76),s4=vec3(.15,.43,.68);
    col=d<.55?s1:d<1.7?mix(s1,s2,.75):d<3.4?s2:d<5.6?s3:s4;
    float wv=sin(d*7.-uTime*1.3); if(d<1.15&&wv>.62&&h2(c+floor(uTime*.5))>.18) col=vec3(.93,.99,1.); if(d<.22) col=vec3(.95,1.,1.);
    float r=vn(vec2(c.x*.6+uTime*.12,c.y*2.4)); if(r>.80&&d>.9) col=mix(col,vec3(.72,.93,.97),.42);
    float sp=h2(c*3.1+floor(uTime*1.6)); if(sp>.9965) { col=mix(vec3(1.),uSunC,.3); em=.25*(1.-uNight); }
    if(uSnow>.8&&d<.9) col=mix(col,vec3(.86,.94,.98),.7); }
  else if(m==${M.FOUNTAIN}){ col=vec3(.80,.95,1.); ol=0.; }
  else if(m==${M.SMOKE}){ if(((px.x*3+px.y*5)&3)==0) discard; ol=0.; }
  else if(m==${M.MOTE}){ ol=0.; col=flag<.5?uPetal[int(mod(floor(seed*53.),3.))]:flag<1.5?mix(vec3(.85,.42,.18),vec3(.93,.70,.24),fract(seed*9.)):flag<2.5?vec3(1.):vec3(.72,.85,.95); }
  if(m==${M.WINDOW}){ float lit=step(fract(vCol.a*7.77+seed*3.1+floor(uTime/37.+vCol.a*9.)*.137),.62)*(flag==1.||flag==2.?0.:1.);
    vec3 g=mix(vec3(.23,.33,.50),vec3(.62,.82,.94),clamp(.35+.5*N.x+.3*N.z+.25*step(.5,fract((vW.x+vW.y+vW.z)*2.3)),0.,1.)); col=mix(g,vec3(.10,.11,.24),uNight*.8); gl=lit*uNight; }
  if(m==${M.LAMP}) gl=uNight*(flag==1.?0.:1.);
  if(m==${M.SPARK}) { col=uPetal[int(mod(floor(seed*53.),8.))]; ol=0.; }
  if(uFp>.5&&(m==${M.WALL}||m==${M.STATIC}||m==${M.ROOF})){ // de près, les mêmes murs montrent leur grain
    if(abs(N.y)<.5){ vec2 q=vec2(abs(N.x)>.5?vL.z:vL.x,vL.y)*vec2(46.,64.); float rw=floor(q.y); q.x+=mod(rw,2.)*.5; vec2 g=fract(q); float k=h2(floor(q)); col*=.965+.07*k-(m==${M.ROOF}?.10*step(g.y,.22):.05*step(max(1.-g.x,1.-g.y),.10)); }
    else if(m==${M.ROOF}){ vec2 q=vL.xz*vec2(40.,40.); col*=.95+.10*h2(floor(q))-.08*step(fract(q.y),.2); } }
  // Neige
  if(uSnow>.02&&!(m==${M.WATER}||m==${M.WINDOW}||m==${M.LAMP}||m==${M.SMOKE}||m==${M.MOTE}||m==${M.FOUNTAIN})&&N.y>.45){ float k=h2(floor(xz*7.)+floor(vW.y*5.))*.6+vn(xz*1.3)*.4; float a=m==${M.ROAD}?uSnow*.45:uSnow*1.15; if(k<a) col=mix(col,vec3(.93,.96,1.),.93); }
  if(m!=${M.SKIN}&&!(m>=${M.HAIR}&&m<=${M.NPC})&&flag==2.) col=mix(col,vec3(dot(col,vec3(.33)))*vec3(.72,.68,.66),.72);
  if(uOvOn>.5){ vec4 ov=texture(uOv,xz/${W}.); if(ter&&m!=${M.WATER}) col=mix(col,ov.rgb,ov.a); else if(!ter&&uOvOn>1.5){ vec3 g=vec3(dot(col,vec3(.3,.5,.2))); col=mix(mix(g,vec3(.92),.35),ov.rgb,ov.a*.55); gl=0.; } }
  // Lumière
  float ndl=dot(N,uSun); float sh=1.;
  if(uShOn>.5){ vec3 q=(uSM*vec4(vW+N*uBias.x,1.)).xyz*.5+.5; if(all(greaterThan(q,vec3(0.)))&&all(lessThan(q,vec3(1.)))){ sh=texture(uShadow,vec3(q.xy,q.z-uBias.y)); if(uFp>.5){ vec2 z=abs(q.xy*2.-1.); sh=mix(sh,1.,smoothstep(.82,.99,max(z.x,z.y))); } }
    float cl=vn(xz*.075+vec2(uTime*.021,uTime*.013))*.65+vn(xz*.17+vec2(uTime*.03,0.))*.35; sh*=1.-.42*smoothstep(.62-.25*uCloud,.70-.18*uCloud,cl); }
  float l;
  if(m==${M.LEAF}||m==${M.PINE}){ l=clamp(ndl*.55+.45,0.,1.)*mix(.35,1.,sh); l=floor(l*5.+.35)/5.; }
  else if(m==${M.TUFT}||m==${M.PETAL}||m==${M.CROP}){ l=(.55+.45*uSun.y)*mix(.25,1.,sh); }
  else if(m==${M.SMOKE}||m==${M.MOTE}) l=.8;
  else if(m==${M.WATER}) l=.62*mix(.62,1.,sh)+.2;
  else l=clamp(ndl,0.,1.)*sh;
  vec3 lit=uAmb*(.80+.20*N.y+.06*N.x)+uSunC*l;
  vec3 c=col*lit;
  if(uNight>.01){ float lm=texture(uLM,xz/${W}.).r*uNight*exp(-max(0.,vW.y-.1)*.95)*(m==${M.WATER}?.55:1.); c+=(col*.9+.05)*vec3(1.,.66,.34)*lm*1.25; }
  if(gl>0.){ vec3 w=m==${M.LAMP}?vec3(1.,.86,.55):mix(vec3(1.,.80,.42),vec3(1.,.90,.66),fract(vCol.a*3.3)); c=mix(c,w,gl*.94); em=max(em,gl*(m==${M.LAMP}?1.:.62)); }
  if(m==${M.SPARK}){ c=mix(col*1.25,vec3(1.,.97,.85),.25); em=1.; }
  if(uFp>.5&&m!=${M.SPARK}){ float dd=length(vW-uEye); float f=1.-exp(-pow(dd*uFogK,1.5)); f*=1.-.55*gl; c=mix(c,uFog,clamp(f,0.,1.)); em*=1.-.6*f; }
  if(flag==3.) c=mix(c,vec3(.45,1.,.62),.45); else if(flag==4.) c=mix(c,vec3(1.,.32,.36),.6); else if(flag==7.) c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.80,.81,.86),.88); else if(flag==6.) c=mix(c,vec3(1.,.66,.12),.75); else if(flag==5.) c*=1.18+.16*sin(uTime*5.);
  o0=vec4(c,em); o1=vec4(N*.5+.5,ol);
}`;

const VS_Q = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

const FS_BLUR = `#version 300 es
precision mediump float; in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uD; uniform float uEx;
void main(){ vec3 s=vec3(0.); float w=0.; for(int i=-5;i<=5;i++){ float g=exp(-float(i*i)*.09); vec4 t=texture(uT,uv+uD*float(i)); s+=(uEx>.5?t.rgb*t.a:t.rgb)*g; w+=g; } o=vec4(s/w,1.); }`;

const FS_COMP = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uC,uN,uD,uB; uniform vec2 uR; uniform float uRange,uThumb,uNight,uEdge,uVig; uniform vec3 uTint;
uniform vec4 uPj; uniform vec3 uCr,uCu,uCf,uSunD,uSkyA,uSkyB; uniform float uTm,uCl;
float D(ivec2 p){ float r=texelFetch(uD,clamp(p,ivec2(0),ivec2(uR)-1),0).r; if(uPj.x<.5) return r*uRange; return 2.*uPj.y*uPj.z/(uPj.z+uPj.y-(r*2.-1.)*(uPj.z-uPj.y)); }
float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vs(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
vec3 sky(vec2 q){ // dégradé, soleil, étoiles et nuages en blocs
  vec2 s=(q/uR*2.-1.)*vec2(uPj.w*uR.x/uR.y,uPj.w); vec3 r=normalize(uCf+uCr*s.x+uCu*s.y); float h=max(r.y,0.); vec3 c=mix(uSkyA,uSkyB,floor(pow(h,.55)*14.+hs(q)*.7)/14.);
  float sd=dot(r,uSunD); c+=vec3(1.,.72,.42)*pow(max(sd,0.),24.)*.30*(1.-uNight); if(sd>.9982) c=mix(vec3(1.,.97,.82),vec3(.93,.95,1.),uNight);
  if(uNight>.2&&r.y>.02){ vec2 g=floor(vec2(atan(r.z,r.x)*95.,r.y*120.)); float k=hs(g); if(k>.988) c+=vec3(.75,.8,1.)*uNight*(.45+.55*sin(uTm*2.+k*900.))*step(.991,k+.004); }
  if(r.y>.025){ vec2 u=r.xz/(r.y+.10)*2.1+vec2(uTm*.012,uTm*.006); u=floor(u*9.)/9.; float n=vs(u)*.6+vs(u*2.3+7.)*.28+vs(u*5.1)*.12; float t=.60-.24*uCl; float k=step(t,n)*smoothstep(.02,.16,r.y); float lt=step(t+.07,n); c=mix(c,mix(mix(vec3(1.),vec3(.86,.89,.96),lt),vec3(.24,.26,.42),uNight*.86)*mix(vec3(1.),vec3(.72,.74,.80),uCl),k*.86); }
  return c; }
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy); vec4 c=texelFetch(uC,p,0); vec4 n=texelFetch(uN,p,0); float d=D(p); vec3 N=n.xyz*2.-1.;
  float de=0.,ne=0.; ivec2 o4[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));
  for(int i=0;i<4;i++){ ivec2 q=p+o4[i]; float dn=D(q); vec4 nn=texelFetch(uN,clamp(q,ivec2(0),ivec2(uR)-1),0); vec3 M=nn.xyz*2.-1.;
    float k=nn.a*n.a; float df=d-dn; // voisin plus proche : contour porté par l'arrière-plan
    de+=(uPj.x>.5?clamp((dn-d-.010-d*.05)*(60./(1.+d*8.)),0.,1.)*clamp(1.6-d*.07,0.,1.):clamp((dn-d-.16)*7.,0.,1.))*step(.3,n.a);
    float s=smoothstep(-.01,.01,dot(N-M,vec3(1.,1.,1.)));
    ne+=(1.-clamp(dot(N,M),0.,1.))*step(-.03,df*-1.+.03)*s*step(.75,k)*step(abs(df),uPj.x>.5?.03+d*.04:.35); }
  vec3 col=c.rgb; float e=clamp(de,0.,1.); bool sk=uPj.x>.5&&texelFetch(uD,p,0).r>.9999; if(sk){ col=sky(gl_FragCoord.xy); e=0.; ne=0.; }
  col=mix(col,col*vec3(.50,.42,.58),e*.80*uEdge);
  if(e<.1&&!sk) col*=1.+(uPj.x>.5?.13*clamp(1.4-d*.12,0.,1.):.20)*uEdge*step(.12,ne);
  if(uThumb>.5){ if(texelFetch(uD,p,0).r>.9999){ float near=0.; for(int i=0;i<4;i++) near+=step(texelFetch(uD,clamp(p+o4[i],ivec2(0),ivec2(uR)-1),0).r,.9999); o=near>0.?vec4(.17,.13,.25,1.):vec4(0.); return; } o=vec4(col,1.); return; }
  col+=texture(uB,uv).rgb*(1.05*uNight+.15);
  float l=dot(col,vec3(.3,.55,.15)); col=mix(vec3(l),col,1.20); col=col*uTint*.955; col=col/(1.+max(vec3(0.),col-.82)*.6);
  vec2 v=uv-.5; col*=1.-uVig*dot(v,v)*.55;
  o=vec4(col,1.);
}`;
const FS_BLIT = `#version 300 es
precision mediump float; out vec4 o; uniform sampler2D uT; uniform vec2 uOff; uniform float uPs; uniform vec2 uR;
void main(){ ivec2 p=ivec2(floor((gl_FragCoord.xy+uOff)/uPs)); o=vec4(texelFetch(uT,clamp(p,ivec2(0),ivec2(uR)-1),0).rgb,1.); }`;

/* ---------- Initialisation ---------------------------------------------------- */
let gl, cv, P = {}, models = {}, order = [], fb = {}, shTex, shFbo, mapTex, ovTex, lmTex, quadVao;
const SH = 2048;
function prog(vs, fs) {
  const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, nm); }
  return { p, u };
}
function tex(w, h, ifmt, fmt, type, filt, data) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data || null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
}
function target(w, h) {
  const f = { w, h };
  f.c = tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST); f.n = tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST);
  f.d = tex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
  f.f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f.f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.c, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, f.n, 0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, f.d, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  f.o = simple(w, h, gl.NEAREST); const bw = Math.max(2, w >> 1), bh = Math.max(2, h >> 1); f.b1 = simple(bw, bh, gl.LINEAR); f.b2 = simple(bw, bh, gl.LINEAR);
  return f;
}
function simple(w, h, filt) { const t = tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, filt), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
function freeTarget(f) { for (const t of [f.c, f.n, f.d, f.o.t, f.b1.t, f.b2.t]) gl.deleteTexture(t); for (const b of [f.f, f.o.f, f.b1.f, f.b2.f]) gl.deleteFramebuffer(b); }

G.init = function (canvas) {
  cv = canvas; gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return false;
  G.gl = gl;
  P.main = prog(VS(false), FS); P.shadow = prog(VS(true), FS_SHADOW); P.blur = prog(VS_Q, FS_BLUR); P.comp = prog(VS_Q, FS_COMP); P.blit = prog(VS_Q, FS_BLIT);
  quadVao = gl.createVertexArray();
  shTex = tex(SH, SH, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  shFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  mapTex = tex(256, 256, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.LINEAR, new Uint8Array(65536).fill(255));
  ovTex = tex(W, W, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST, new Uint8Array(W * W * 4));
  lmTex = tex(256, 256, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.LINEAR, new Uint8Array(65536));
  return true;
};
const upload = (t, w, ifmt, fmt, d) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, w, fmt, gl.UNSIGNED_BYTE, d); };
G.setMap = d => upload(mapTex, 256, 0, gl.RED, d);
G.setLight = d => upload(lmTex, 256, 0, gl.RED, d);
G.setOverlay = d => upload(ovTex, W, 0, gl.RGBA, d);

/* ---------- Constructeur de maillages -------------------------------------------- */
class Mesh {
  constructor() { this.f = []; this.r = 1; this._m = 0; this._x = 0; this.c = [1, 1, 1]; this.maxY = 0; }
  rnd() { this.r = (this.r * 16807 + 11) % 2147483647; return this.r / 2147483647; }
  v(x, y, z, n, c, a, m, x2) { this.f.push(x, y, z, n[0], n[1], n[2], c[0], c[1], c[2], a, m, x2); if (y > this.maxY) this.maxY = y; }
  tri(a, b, c, col, m, x2, al, nr) { const C = typeof col === 'number' ? hex(col) : col, n = nr || norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])); al = al == null ? 255 : al; for (const p of [a, b, c]) this.v(p[0], p[1], p[2], n, C, al, m || 0, x2 || 0); return this; }
  quad(a, b, c, d, col, m, x2, al, nr) { this.tri(a, b, c, col, m, x2, al, nr); return this.tri(a, c, d, col, m, x2, al, nr); }
  box(x0, y0, z0, x1, y1, z1, col, m, x2, al) {
    const q = (a, b, c, d) => this.quad(a, b, c, d, col, m, x2, al);
    q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); return this;
  }
  cbox(x, y, z, w, h, d, col, m, x2, al) { return this.box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, col, m, x2, al); }
  // toit à deux pans, faîtage selon x (ou z)
  gable(x0, y0, z0, x1, y1, z1, col, m, wall, wm, axis, wx) {
    if (axis === 'z') { const xm = (x0 + x1) / 2; this.quad([x0, y0, z0], [x0, y0, z1], [xm, y1, z1], [xm, y1, z0], col, m); this.quad([x1, y0, z1], [x1, y0, z0], [xm, y1, z0], [xm, y1, z1], col, m); this.tri([x0, y0, z1], [x1, y0, z1], [xm, y1, z1], wall, wm, wx); this.tri([x1, y0, z0], [x0, y0, z0], [xm, y1, z0], wall, wm, wx); }
    else { const zm = (z0 + z1) / 2; this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, zm], [x0, y1, zm], col, m); this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, zm], [x1, y1, zm], col, m); this.tri([x1, y0, z1], [x1, y0, z0], [x1, y1, zm], wall, wm, wx); this.tri([x0, y0, z0], [x0, y0, z1], [x0, y1, zm], wall, wm, wx); }
    return this;
  }
  // toit en croupe / mansarde : tronc de pyramide
  hip(x0, y0, z0, x1, y1, z1, ix, iz, col, m, top) {
    const a = [x0 + ix, y1, z0 + iz], b = [x1 - ix, y1, z0 + iz], c = [x1 - ix, y1, z1 - iz], d = [x0 + ix, y1, z1 - iz];
    this.quad([x0, y0, z1], [x1, y0, z1], c, d, col, m); this.quad([x1, y0, z0], [x0, y0, z0], a, b, col, m); this.quad([x1, y0, z1], [x1, y0, z0], b, c, col, m); this.quad([x0, y0, z0], [x0, y0, z1], d, a, col, m);
    return this.quad(d, c, b, a, top == null ? col : top, top == null ? m : 0);
  }
  cyl(x, z, r, y0, y1, n, col, m, r2, x2, cap) {
    r2 = r2 == null ? r : r2; const C = typeof col === 'number' ? hex(col) : col;
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      const p = [x + ca * r, y0, z + sa * r], q = [x + cb * r, y0, z + sb * r], s = [x + cb * r2, y1, z + sb * r2], t = [x + ca * r2, y1, z + sa * r2];
      if (r2 > .001) this.quad(q, p, t, s, C, m, x2); else this.tri(q, p, [x, y1, z], C, m, x2);
      if (r2 > .001 && cap !== 0) this.tri(t, [x, y1, z], s, C, m, x2); } return this;
  }
  // dôme
  dome(x, y, z, r, n, col, m, ky) { ky = ky || 1; const R = 4; for (let j = 0; j < R; j++) { const a0 = j / R * 1.5708, a1 = (j + 1) / R * 1.5708; for (let i = 0; i < n; i++) { const b0 = i / n * 6.2832, b1 = (i + 1) / n * 6.2832; const pt = (a, b) => [x + Math.cos(a) * Math.cos(b) * r, y + Math.sin(a) * r * ky, z + Math.cos(a) * Math.sin(b) * r]; this.quad(pt(a0, b1), pt(a0, b0), pt(a1, b0), pt(a1, b1), col, m); } } return this; }
  // boule de feuillage : petites facettes orientées comme une sphère
  leaf(x, y, z, r, n, m, sq, tint) {
    sq = sq || 1; const c = tint == null ? [0, 0, 0] : hex(tint);
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, ph = Math.acos(1 - 1.85 * t), th = i * 2.39996 + this.rnd() * .5; const nx = Math.sin(ph) * Math.cos(th), ny = Math.cos(ph), nz = Math.sin(ph) * Math.sin(th);
      const k = r * (.80 + .28 * this.rnd()), px = x + nx * k, py = y + ny * k * sq, pz = z + nz * k; const s = r * (.36 + .22 * this.rnd());
      let u = norm(cross([nx, ny, nz], [this.rnd() - .5, this.rnd() - .3, this.rnd() - .5])); const w = cross([nx, ny, nz], u); const al = this.rnd() * 254 | 0; const N = norm([nx, ny + .15, nz]);
      const pt = (a, b) => [px + (u[0] * a + w[0] * b) * s, py + (u[1] * a + w[1] * b) * s, pz + (u[2] * a + w[2] * b) * s];
      this.quad(pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1), c, m, 0, al, N);
    }
    return this;
  }
  // noyau opaque pour éviter les trous
  core(x, y, z, r, col, m, sq) { sq = sq || 1; const s = r * .62; return this.box(x - s, y - s * sq, z - s, x + s, y + s * sq, z + s, col, m, 0, 90); }
  // rangée de fenêtres sur une façade. f : 'z+','z-','x+','x-'
  win(f, a0, a1, y0, y1, p, nx, ny, wr, hr, col, m) {
    const e = .012, dx = (a1 - a0) / nx, dy = (y1 - y0) / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const cx = a0 + dx * (i + .5), cy = y0 + dy * (j + .5), hw = dx * wr / 2, hh = dy * hr / 2, al = this.rnd() * 254 | 0; const c = col == null ? 0x8fc4e8 : col, mm = m == null ? M.WINDOW : m;
      if (f === 'z+') this.quad([cx - hw, cy - hh, p + e], [cx + hw, cy - hh, p + e], [cx + hw, cy + hh, p + e], [cx - hw, cy + hh, p + e], c, mm, 0, al);
      if (f === 'z-') this.quad([cx + hw, cy - hh, p - e], [cx - hw, cy - hh, p - e], [cx - hw, cy + hh, p - e], [cx + hw, cy + hh, p - e], c, mm, 0, al);
      if (f === 'x+') this.quad([p + e, cy - hh, cx + hw], [p + e, cy - hh, cx - hw], [p + e, cy + hh, cx - hw], [p + e, cy + hh, cx + hw], c, mm, 0, al);
      if (f === 'x-') this.quad([p - e, cy - hh, cx - hw], [p - e, cy - hh, cx + hw], [p - e, cy + hh, cx + hw], [p - e, cy + hh, cx - hw], c, mm, 0, al);
    } return this;
  }
/* Une fleur a deux géométries : massive vue du ciel, à petites corolles vue de près. La partie décimale de la matière dit laquelle */
  flower(x, y, z, h, s, idx, col) {
    const c = col == null ? 0xffffff : col, al = col == null ? 255 : 100, TT = M.TUFT + .2, TP = M.PETAL + .2, FT = M.TUFT + .4, FP2 = M.PETAL + .4, y0 = y + h - s * .5, y1 = y + h + s * .55, id = idx || 0;
    this.box(x - .009, y, z - .009, x + .009, y + h, z + .009, 0x4f9a48, TT, 0, 90); this.box(x - s * 1.08, y0, z - s * .5, x + s * 1.08, y1, z + s * .5, c, TP, id, al); this.box(x - s * .5, y0, z - s * 1.08, x + s * .5, y1 - .0006, z + s * 1.08, c, TP, id, al); this.box(x - s * .36, y1, z - s * .36, x + s * .36, y1 + s * .22, z + s * .36, 0xffd54a, TP, 0, 100);
    for (let k = 0; k < 3; k++) { const r0 = Math.abs(Math.sin((x * 71.3 + z * 39.7) * 43.7 + k * 12.9)), a = r0 * 6.28 + k * 2.09, X = x + Math.cos(a) * s * .62, Z = z + Math.sin(a) * s * .62, H = Math.min(.062, h) * (.62 + .36 * (r0 * 7 % 1)), r = s * (.36 + .14 * (r0 * 13 % 1)), Y = y + H, w = .0011;
      this.quad([X - w, y, Z], [X + w, y, Z], [X + w, Y, Z], [X - w, Y, Z], 0x4f9a48, FT, 0, 90, [0, 1, 0]); this.quad([X, y, Z - w], [X, y, Z + w], [X, Y, Z + w], [X, Y, Z - w], 0x4f9a48, FT, 0, 90, [0, 1, 0]); const lx = Math.cos(a + 1) * r, lz = Math.sin(a + 1) * r; this.quad([X, y + H * .25, Z], [X + lx * .6 - lz * .25, y + H * .42, Z + lz * .6 + lx * .25], [X + lx * 1.3, y + H * .5, Z + lz * 1.3], [X + lx * .6 + lz * .25, y + H * .42, Z + lz * .6 - lx * .25], 0x64b355, FT, 0, 120, [0, 1, 0]);
      for (let q = 0; q < 5; q++) { const b = a + q * 1.2566, cb = Math.cos(b), sb = Math.sin(b), u = r * .34; this.quad([X + cb * r * .1, Y, Z + sb * r * .1], [X + cb * r * .62 - sb * u, Y + r * .20, Z + sb * r * .62 + cb * u], [X + cb * r * 1.08, Y + r * .30, Z + sb * r * 1.08], [X + cb * r * .62 + sb * u, Y + r * .20, Z + sb * r * .62 - cb * u], c, FP2, id, al, [cb * .3, .9, sb * .3]); }
      const g = r * .24; this.quad([X - g, Y + r * .16, Z + g], [X + g, Y + r * .16, Z + g], [X + g, Y + r * .16, Z - g], [X - g, Y + r * .16, Z - g], 0xffd54a, FP2, 0, 100, [0, 1, 0]); }
    return this;
  }
  pack() {
    // d'abord ce que l'on ne voit que du ciel, puis le commun, puis ce que l'on ne voit que de près
    const G3 = [[], [], []]; for (let s = 0; s < this.f.length; s += 36) { const q = this.f[s + 10] % 1; G3[q > .1 && q < .3 ? 0 : q > .3 ? 2 : 1].push(s); } if (G3[0].length || G3[2].length) { const g = []; for (const l of G3) for (const s of l) for (let k = 0; k < 36; k++) g.push(this.f[s + k]); this.f = g; } const c0 = G3[0].length * 3, c1 = c0 + G3[1].length * 3;
    const n = this.f.length / 12, b = new ArrayBuffer(n * 24), F = new Float32Array(b), I = new Int8Array(b), U = new Uint8Array(b);
    for (let i = 0; i < n; i++) { const s = i * 12, o = i * 24; F[i * 6] = this.f[s]; F[i * 6 + 1] = this.f[s + 1]; F[i * 6 + 2] = this.f[s + 2]; I[o + 12] = this.f[s + 3] * 127; I[o + 13] = this.f[s + 4] * 127; I[o + 14] = this.f[s + 5] * 127; U[o + 16] = this.f[s + 6]; U[o + 17] = this.f[s + 7]; U[o + 18] = this.f[s + 8]; U[o + 19] = this.f[s + 9]; U[o + 20] = this.f[s + 10]; U[o + 21] = this.f[s + 11]; }
    return { b, n, c0, c1 };
  }
}
G.Mesh = Mesh;

/* ---------- Modèles instanciés ------------------------------------------------------- */
G.define = function (name, mesh, opt) {
  const { b, n, c0, c1 } = mesh.pack(); let o = models[name];
  if (!o) { o = models[name] = { name, vao: gl.createVertexArray(), vb: gl.createBuffer(), ib: gl.createBuffer(), n: 0, cap: 0, shadow: !(opt && opt.noShadow), layer: opt && opt.layer || 0 }; order.push(o); order.sort((a, b) => a.layer - b.layer); }
  o.count = n; o.c0 = c0; o.c1 = c1; o.h = mesh.maxY;
  gl.bindVertexArray(o.vao); gl.bindBuffer(gl.ARRAY_BUFFER, o.vb); gl.bufferData(gl.ARRAY_BUFFER, b, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 24, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.UNSIGNED_BYTE, false, 24, 20);
  gl.bindBuffer(gl.ARRAY_BUFFER, o.ib); for (const l of [4, 5]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 4) * 16); gl.vertexAttribDivisor(l, 1); }
  gl.bindVertexArray(null); return o;
};
G.has = n => !!models[n];
G.height = n => models[n] ? models[n].h : 0;
G.instances = function (name, arr, n) { // arr : 8 flottants par instance
  const o = models[name]; if (!o) return; if (n == null) n = arr.length / 8; o.n = n; if (!n) return;
  const d = arr instanceof Float32Array ? arr : new Float32Array(arr); gl.bindBuffer(gl.ARRAY_BUFFER, o.ib);
  if (n > o.cap) { o.cap = Math.ceil(n * 1.5) + 8; gl.bufferData(gl.ARRAY_BUFFER, o.cap * 32, gl.DYNAMIC_DRAW); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, n * 8);
};
G.clearInstances = () => { for (const o of order) o.n = 0; };

/* ---------- Ambiance : saisons et heures ------------------------------------------------ */
const SEAS = [ // printemps, été, automne, hiver
  { g: [0x6fbf5a, 0x86cf62, 0xa3dc72], l: [0x5bb458, 0x7cc95e, 0xa9dd70], c: 0x9ed36a, bloom: 1, snow: 0 },
  { g: [0x5fae4c, 0x77c053, 0x97cf5e], l: [0x3f9a4e, 0x5bb052, 0x8ac85a], c: 0xf0c64a, bloom: .75, snow: 0 },
  { g: [0x8aa84a, 0xa3b550, 0xbfc25c], l: [0xd9722e, 0xe89a34, 0xf2c14a], c: 0xb98a4a, bloom: .3, snow: 0 },
  { g: [0x7f9f6c, 0x94ad7c, 0xaebf92], l: [0x8a7a5c, 0x9c8b68, 0xb0a07c], c: 0x9a8a66, bloom: .06, snow: .46 }
].map(s => ({ g: s.g.map(rgb), l: s.l.map(rgb), c: rgb(s.c), bloom: s.bloom, snow: s.snow }));
const TOD = [ // heure, soleil, ambiance, nuit, teinte
  [0.00, [.16, .20, .42], [.36, .38, .66], 1, [.94, .96, 1.06]], [0.20, [.20, .22, .42], [.38, .38, .64], 1, [.96, .96, 1.05]], [0.27, [.92, .58, .48], [.52, .46, .62], .45, [1.03, .97, 1.0]],
  [0.34, [1.02, .84, .62], [.52, .54, .66], 0, [1.02, 1, .98]], [0.50, [1.02, .95, .80], [.52, .57, .70], 0, [1, 1, 1]], [0.66, [1.05, .88, .64], [.52, .54, .66], 0, [1.02, 1, .97]],
  [0.74, [1.08, .56, .36], [.52, .42, .58], .35, [1.05, .96, .96]], [0.81, [.40, .28, .46], [.44, .40, .66], .85, [1, .95, 1.04]], [1.00, [.16, .20, .42], [.36, .38, .66], 1, [.94, .96, 1.06]]];
G.env = { tod: .45, season: .5, weather: 0, cloud: 0, ov: 0, edge: 1 };
function ambience(e) {
  const s = ((e.season % 4) + 4) % 4, i = Math.floor(s), f = s - i, k = f < .72 ? 0 : (f - .72) / .28; const A = SEAS[i], B = SEAS[(i + 1) % 4], r = {};
  r.grass = A.g.map((c, j) => mix3(c, B.g[j], k)); r.leaf = A.l.map((c, j) => mix3(c, B.l[j], k)); r.crop = mix3(A.c, B.c, k); r.bloom = mix(A.bloom, B.bloom, k); r.snow = mix(A.snow, B.snow, k);
  let j = 0; while (j < TOD.length - 2 && e.tod >= TOD[j + 1][0]) j++; const a = TOD[j], b = TOD[j + 1], t = (e.tod - a[0]) / (b[0] - a[0]);
  r.sunC = mix3(a[1], b[1], t); r.amb = mix3(a[2], b[2], t); r.night = mix(a[3], b[3], t); r.tint = mix3(a[4], b[4], t);
  if (e.weather > 0) { r.sunC = mix3(r.sunC, [.42, .46, .56], e.weather * .7); r.amb = mix3(r.amb, [.56, .60, .72], e.weather * .6); }
  { const k = r.night, dk = clamp01((r.sunC[0] - r.sunC[2]) * 1.6 - .35) * (1 - k * .6), w = e.weather; r.fog = mix3(mix3([.80, .90, .97], [1, .74, .60], dk), [.17, .19, .38], k); r.sky = mix3(mix3([.36, .66, .95], [.52, .52, .82], dk), [.05, .06, .20], k); if (w > 0) { r.fog = mix3(r.fog, mix3([.70, .74, .80], [.14, .15, .28], k), w * .85); r.sky = mix3(r.sky, mix3([.55, .60, .68], [.07, .08, .18], k), w * .9); } r.fogK = .024 + .022 * w + .008 * k; }
  const day = clamp01((e.tod - .22) / .56), az = r.night > .8 ? 2.2 : -.35 + day * 1.9, el = r.night > .8 ? .95 : .62 + .38 * Math.sin(day * Math.PI);
  r.sun = norm([Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)]); return r;
}
const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
const PAL = {
  wall: [0xfaf0dc, 0xf7d9b8, 0xf6c1b2, 0xf3e0a0, 0xcfe3d4, 0xc4dcec, 0xe6d3ea, 0xf9e6e0, 0xeab99a, 0xffffff],
  roof: [0xd9634c, 0xc84f58, 0xe08a4c, 0x7a6aa8, 0x4f8fa8, 0xb5495b, 0x5a7d8f, 0xcf7a5a],
  petal: [0xff7fb0, 0xffd54a, 0xf4476b, 0xffffff, 0xb67af0, 0xff9a4d, 0x6f8dff, 0xffb8d2],
  car: [0xe8485c, 0x4c7be0, 0xf4b73f, 0xffffff, 0x3fa66b, 0x8a6ad0, 0x56c0c8, 0x4a4560],
  skin: [0xf6d2b4, 0xeab98f, 0xc98d62, 0x9a6443, 0x6f4530], hair: [0x2b2140, 0x5a3a2a, 0x8a4b2c, 0xc98a3c, 0xe8c878, 0xb9aecb, 0xb2433c, 0x3c4a6b], bot: [0x4a4560, 0x3a5a9a, 0x6a5442, 0x2f3a5c, 0x8a7f96, 0x5f6e50, 0xb09a7c, 0x7a3f55]
};
const flat = a => new Float32Array(a.flatMap(h => rgb(h)));

/* ---------- Caméra ------------------------------------------------------------------------- */
const cam = G.cam = { x: 32, z: 32, yaw: Math.PI / 4, pitch: .64, view: 22, ps: 3 };
const HD = 90;
function basis(c) { const sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), sp = Math.sin(c.pitch), cp = Math.cos(c.pitch); const f = [-sy * cp, -sp, -cy * cp], r = [cy, 0, -sy]; return { r, f, u: cross(r, f) }; }
let last = null;
/* Caméra à hauteur d'yeux : même scène, projection perspective */
const FP = G.fp = { on: false, x: 32, y: .12, z: 32, yaw: 0, pitch: 0, fov: 66, near: .012, far: 95, R: 8.5 };
function fpBasis() { const b = basis({ yaw: FP.yaw, pitch: -FP.pitch }); return b; }
function fpMatrix(w, h) { const b = fpBasis(), t = Math.tan(FP.fov * Math.PI / 360), sx = 1 / (t * w / h), sy = 1 / t, n = FP.near, F = FP.far, a = (F + n) / (F - n), q = -2 * F * n / (F - n), e = [FP.x, FP.y, FP.z], r = b.r, u = b.u, f = b.f, er = dot(e, r), eu = dot(e, u), ef = dot(e, f); return { b, t, m: new Float32Array([r[0] * sx, u[0] * sy, f[0] * a, f[0], r[1] * sx, u[1] * sy, f[1] * a, f[1], r[2] * sx, u[2] * sy, f[2] * a, f[2], -er * sx, -eu * sy, -ef * a + q, -ef]), ox: 0, oy: 0 }; }
G.dir = () => { const b = fpBasis(); return b; };
function camMatrix(c, w, h, snap) {
  const b = basis(c), wpp = c.view / h, t = [c.x, c.y || 0, c.z]; let cx = dot(t, b.r), cy = dot(t, b.u), ox = 0, oy = 0;
  if (snap) { const sx = Math.floor(cx / wpp) * wpp, sy = Math.floor(cy / wpp) * wpp; ox = (cx - sx) / wpp; oy = (cy - sy) / wpp; cx = sx; cy = sy; }
  return { m: orthoBasis(b.r, b.u, b.f, cx, cy, dot(t, b.f), wpp * w / 2, wpp * h / 2, HD), b, cx, cy, wpp, ox, oy };
}
G.resize = function (dpr) {
  const w = Math.max(2, Math.round(cv.clientWidth * dpr)), h = Math.max(2, Math.round(cv.clientHeight * dpr)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const ps = Math.max(1, Math.round(cam.ps)), rw = Math.ceil(w / ps) + 2, rh = Math.ceil(h / ps) + 2;
  if (!fb.main || fb.main.w !== rw || fb.main.h !== rh) { if (fb.main) freeTarget(fb.main); fb.main = target(rw, rh); }
};
/* Écran → sol (y donné) */
G.pick = function (mx, my, y) {
  if (FP.on) return { x: FP.x, z: FP.z };
  const w = cv.clientWidth, h = cv.clientHeight, b = basis(cam), vh = cam.view * (cv.height / Math.max(1, Math.round(cam.ps))) / fb.main.h, wpp = vh / h; y = y || 0;
  const t = [cam.x, 0, cam.z], a = dot(t, b.r) + (mx - w / 2) * wpp, c = dot(t, b.u) - (my - h / 2) * wpp, d0 = dot(t, b.f);
  const p = [0, 1, 2].map(i => b.r[i] * a + b.u[i] * c + b.f[i] * d0), k = (y - p[1]) / b.f[1]; return { x: p[0] + b.f[0] * k, z: p[2] + b.f[2] * k };
};
G.project = function (x, y, z) {
  if (FP.on) { const w = cv.clientWidth, h = cv.clientHeight, b = fpBasis(), t = Math.tan(FP.fov * Math.PI / 360), p = [x - FP.x, y - FP.y, z - FP.z], d = dot(p, b.f), q = Math.max(.001, d); return { x: w / 2 + dot(p, b.r) / q / (t * w / h) * w / 2, y: h / 2 - dot(p, b.u) / q / t * h / 2, d, k: h / 2 / t / q }; }
  const w = cv.clientWidth, h = cv.clientHeight, b = basis(cam), wpp = cam.view * (cv.height / Math.max(1, Math.round(cam.ps))) / fb.main.h / h, t = [cam.x, 0, cam.z], p = [x, y, z];
  return { x: w / 2 + (dot(p, b.r) - dot(t, b.r)) / wpp, y: h / 2 - (dot(p, b.u) - dot(t, b.u)) / wpp, k: 1 / wpp };
};

/* ---------- Rendu --------------------------------------------------------------------------- */
function setMain(u, a, time, vp) {
  gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform1f(u.uTime, time); gl.uniform3f(u.uFocus, FP.on ? FP.x : cam.x, 0, FP.on ? FP.z : cam.z); gl.uniform1f(u.uGust, G.env.weather); if (FP.on) gl.uniform4f(u.uBox, 8, 3, 8, .26); else gl.uniform4f(u.uBox, 26, 9, 26, 1);
  gl.uniform1f(u.uFp, FP.on ? 1 : 0); gl.uniform1f(u.uFogK, a.fogK || .02); gl.uniform3f(u.uEye, FP.x, FP.y, FP.z); gl.uniform3fv(u.uFog, a.fog); gl.uniform2f(u.uBias, FP.on ? .010 : .035, FP.on ? .00035 : .0009);
  gl.uniform1f(u.uNight, a.night); gl.uniform1f(u.uSnow, a.snow); gl.uniform1f(u.uBloom, a.bloom); gl.uniform1f(u.uWet, G.env.weather * (a.snow > .3 ? 0 : 1)); gl.uniform1f(u.uCloud, G.env.weather);
  gl.uniform3fv(u.uSun, a.sun); gl.uniform3fv(u.uSunC, a.sunC); gl.uniform3fv(u.uAmb, a.amb); gl.uniform3fv(u.uGrass, new Float32Array(a.grass.flat())); gl.uniform3fv(u.uLeaf, new Float32Array(a.leaf.flat())); gl.uniform3fv(u.uCrop, a.crop);
  gl.uniform3fv(u.uWall, G._pw || (G._pw = flat(PAL.wall))); gl.uniform3fv(u.uRoof, G._pr || (G._pr = flat(PAL.roof))); gl.uniform3fv(u.uPetal, G._pp || (G._pp = flat(PAL.petal))); gl.uniform3fv(u.uCar, G._pc || (G._pc = flat(PAL.car)));
  gl.uniform3fv(u.uSkin, G._ps || (G._ps = flat(PAL.skin))); gl.uniform3fv(u.uHair, G._ph || (G._ph = flat(PAL.hair))); gl.uniform3fv(u.uBot, G._pb || (G._pb = flat(PAL.bot)));
}
function drawAll(shadow) { for (const o of order) if (o.n && (!shadow || o.shadow)) { gl.bindVertexArray(o.vao); gl.drawArraysInstanced(gl.TRIANGLES, FP.on ? o.c0 : 0, FP.on ? o.count - o.c0 : o.c1, o.n); } }
const bindT = (u, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); };
function quad() { gl.bindVertexArray(quadVao); gl.drawArrays(gl.TRIANGLES, 0, 3); }
function post(f, a, thumb) {
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  if (!thumb) { gl.useProgram(P.blur.p); gl.viewport(0, 0, f.b1.w, f.b1.h); gl.bindFramebuffer(gl.FRAMEBUFFER, f.b1.f); bindT(P.blur.u.uT, 0, f.c); gl.uniform2f(P.blur.u.uD, 1 / f.b1.w, 0); gl.uniform1f(P.blur.u.uEx, 1); quad(); gl.bindFramebuffer(gl.FRAMEBUFFER, f.b2.f); bindT(P.blur.u.uT, 0, f.b1.t); gl.uniform2f(P.blur.u.uD, 0, 1 / f.b1.h); gl.uniform1f(P.blur.u.uEx, 0); quad(); }
  const u = P.comp.u; gl.useProgram(P.comp.p); gl.bindFramebuffer(gl.FRAMEBUFFER, f.o.f); gl.viewport(0, 0, f.w, f.h); bindT(u.uC, 0, f.c); bindT(u.uN, 1, f.n); bindT(u.uD, 2, f.d); bindT(u.uB, 3, f.b2.t);
  if (FP.on && !thumb) { const q = last; gl.uniform4f(u.uPj, 1, FP.near, FP.far, q.t); gl.uniform3fv(u.uCr, q.b.r); gl.uniform3fv(u.uCu, q.b.u); gl.uniform3fv(u.uCf, q.b.f); gl.uniform3fv(u.uSunD, a.sun); gl.uniform3fv(u.uSkyA, a.fog); gl.uniform3fv(u.uSkyB, a.sky); gl.uniform1f(u.uTm, G.time || 0); gl.uniform1f(u.uCl, G.env.weather); } else gl.uniform4f(u.uPj, 0, 0, 0, 0);
  gl.uniform2f(u.uR, f.w, f.h); gl.uniform1f(u.uRange, 2 * HD); gl.uniform1f(u.uThumb, thumb ? 1 : 0); gl.uniform1f(u.uNight, a.night); gl.uniform1f(u.uEdge, G.env.edge); gl.uniform1f(u.uVig, thumb ? 0 : 1); gl.uniform3fv(u.uTint, a.tint); quad();
}
G.render = function (time) {
  const f = fb.main, a = ambience(G.env); G.amb = a; G.time = time; const c = FP.on ? fpMatrix(f.w, f.h) : camMatrix(cam, f.w, f.h, true); last = c;
  // Ombres : la carte d'ombre suit la zone visible
  const fd = FP.on ? c.b.f : null, vh = cam.view / Math.sin(cam.pitch), vw = cam.view * f.w / f.h, R = FP.on ? FP.R : Math.min(48, Math.hypot(vh, vw) / 2 + 3), lf = a.sun.map(v => -v), lr = norm(cross(lf, [0, 1, 0])), lu = cross(lr, lf), st = 2 * R / SH, SD = FP.on ? 26 : HD, t = FP.on ? [FP.x + fd[0] * R * .72, 0, FP.z + fd[2] * R * .72] : [cam.x, 0, cam.z];
  const lx = Math.floor(dot(t, lr) / st) * st, ly = Math.floor(dot(t, lu) / st) * st, sm = orthoBasis(lr, lu, lf, lx, ly, dot(t, lf), R, R, SD);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P.shadow.p);
  gl.uniformMatrix4fv(P.shadow.u.uVP, false, sm); gl.uniform1f(P.shadow.u.uTime, time); gl.uniform3f(P.shadow.u.uFocus, cam.x, 0, cam.z); gl.uniform4f(P.shadow.u.uBox, 26, 9, 26, 1); gl.uniform1f(P.shadow.u.uGust, G.env.weather); drawAll(true);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, f.w, f.h); if (FP.on) gl.clearColor(a.fog[0], a.fog[1], a.fog[2], 0); else gl.clearColor(.15, .43, .68, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const u = P.main.u; gl.useProgram(P.main.p); setMain(u, a, time, c.m); gl.uniformMatrix4fv(u.uSM, false, sm); gl.uniform1f(u.uShOn, 1); gl.uniform1f(u.uOvOn, G.env.ov);
  bindT(u.uShadow, 0, shTex); bindT(u.uMap, 1, mapTex); bindT(u.uOv, 2, ovTex); bindT(u.uLM, 3, lmTex); drawAll(false);
  post(f, a, false);
  const ps = Math.max(1, Math.round(cam.ps)), b = P.blit.u; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(P.blit.p); bindT(b.uT, 0, f.o.t);
  gl.uniform2f(b.uOff, Math.round((f.w * ps - cv.width) / 2 + c.ox * ps), Math.round((f.h * ps - cv.height) / 2 + c.oy * ps)); gl.uniform1f(b.uPs, ps); gl.uniform2f(b.uR, f.w, f.h); quad();
};
/* Vignette d'un modèle (boutons de construction) */
G.thumb = function (name, size, span, opt) {
  opt = opt || {}; const o = models[name]; if (!o) return ''; const key = 't' + size, f = fb[key] || (fb[key] = target(size, size)), save = o.n, saveE = G.env.edge;
  const wasFp = FP.on; FP.on = false; const a = ambience({ tod: .42, season: opt.season == null ? .4 : opt.season, weather: 0 }); a.sun = norm([.75, .95, .35]);
  const c = camMatrix({ x: 0, y: opt.y == null ? Math.min(o.h, span) * .42 : opt.y, z: 0, yaw: Math.PI / 4, pitch: .60, view: span * 1.5 }, size, size, false);
  const inst = new Float32Array([0, 0, 0, opt.rot || 0, opt.seed == null ? .31 : opt.seed, -99, 1, 0]); const vb = gl.createBuffer(); gl.bindVertexArray(o.vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, inst, gl.STATIC_DRAW);
  for (const l of [4, 5]) gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 4) * 16);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, size, size); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const u = P.main.u; gl.useProgram(P.main.p); setMain(u, a, 1.3, c.m); gl.uniform1f(u.uShOn, 0); gl.uniform1f(u.uOvOn, 0); bindT(u.uShadow, 0, shTex); bindT(u.uMap, 1, mapTex); bindT(u.uOv, 2, ovTex); bindT(u.uLM, 3, lmTex);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, o.c1, 1); gl.bindBuffer(gl.ARRAY_BUFFER, o.ib); for (const l of [4, 5]) gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 4) * 16); gl.deleteBuffer(vb); gl.bindVertexArray(null);
  G.env.edge = 1; post(f, a, true); G.env.edge = saveE; o.n = save; FP.on = wasFp;
  const d = new Uint8Array(size * size * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, f.o.f); gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const k = document.createElement('canvas'); k.width = k.height = size; const x = k.getContext('2d'), im = x.createImageData(size, size); for (let y = 0; y < size; y++) im.data.set(d.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4); x.putImageData(im, 0, 0); return k.toDataURL();
};
G.PAL = PAL; G.stats = () => { let t = 0, d = 0; for (const o of order) if (o.n) { t += o.count / 3 * o.n; d++; } return { tris: t | 0, draws: d }; };
root.Gfx = G;
})(window);
