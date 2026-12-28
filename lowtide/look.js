// Draws Low Tide: a surface drawn once, cards lying on it, water over them, then the cards in play. WebGL 2, no library.
(function (root) {
'use strict';
const COMMON = `#version 300 es
precision highp float;precision highp int;
float h1(vec2 p){uvec2 q=floatBitsToUint(p+1000.)*uvec2(1597334673u,3812015801u);uint n=q.x^q.y;n^=n>>16;n*=0x7feb352du;n^=n>>15;n*=0x846ca68bu;n^=n>>16;return float(n>>8)/16777216.;}
vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n*7.7+3.1));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
vec2 cell(vec2 p,float t){vec2 i=floor(p),f=p-i;float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=.5+.42*sin(t+6.283*h2(i+g));float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return vec2(a,b);}
`;
const FULL = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a*2.-1.,0,1);}`;

// The ground, and the ledge your own cards lie on. uB: left of the columns, column pitch, ledge line.
const GROUND = COMMON + `uniform vec2 uR;uniform float uD;uniform int uL;uniform vec3 uB;out vec4 o;
vec3 A;float gl;
float wood(vec2 p,float s){float w=ns(p*vec2(.012,.05)+s)*2.4;float g=fb(vec2(p.x*.012+s,p.y*.22+w));float l=ns(vec2(p.x*.03+s*3.,p.y*1.5+w*3.));float cr=smoothstep(.62,.72,ns(vec2(p.x*.009+s*5.,p.y*.33+w)));return g*2.2+l*.7-cr*2.6;}
float H(vec2 p){
 bool led=p.y>uB.z+(ns(vec2(p.x*.05,float(uL)))-.5)*(uL==2?.6:3.);float e=led?min((p.y-uB.z)/6.,1.):0.;
 if(uL==0){ if(led)return 9.*sqrt(e)+wood(p,2.37)*.8;
  float q=fb(p*.011);float r=.5+.5*sin(p.y*.17+q*9.+p.x*.03+ns(p*.035)*2.2);float h=pow(r,1.5)*2.5*mix(.45,1.,smoothstep(60.,170.,p.y))+fb(p*.22)*1.5+ns(p*1.4)*.55;
  vec2 c=floor(p/38.);vec2 k=h2(c+4.);if(k.x>.87&&p.y>uB.y*3.2){vec2 m=(c+.3+.4*h2(c+9.))*38.;float rr=2.+5.*k.y;vec2 z=(p-m)*mat2(.8,.6,-.6,.8)*vec2(1.,1.35);float d=length(z);if(d<rr)h+=sqrt(rr*rr-d*d)*1.1;}return h;}
 if(uL==1){ if(led){float v=fb(p*.03);return 9.*sqrt(e)+floor(v*7.)*.9+fb(p*.2)*2.2-smoothstep(.05,.0,abs(fb(p*.018+7.)-.5))*2.5;}
  float q=fb(p*.009+5.);return (.5+.5*sin(p.y*.1+q*12.+p.x*.02))*2.+fb(p*.16)*2.+ns(p*1.5)*.9;}
 if(led){float j=abs(fract((p.x-uB.x)/(uB.y*2.35))-.5)*uB.y*2.35;return 8.*sqrt(e)+fb(p*.12)*1.7+fb(p*.018)*3.-smoothstep(2.5,.5,j)*0.-smoothstep(uB.y*1.175-2.5,uB.y*1.175,j)*5.;}
 float u=(p.x-uB.x)/uB.y,i=floor(u),f=(u-i)*uB.y;float ed=min(f,uB.y-f);float h=wood(p.yx+vec2(h1(vec2(i,3.))*400.,0.),i*1.7)*.75;h+=min(ed,2.6)*1.5-4.;
 float ny=mod(p.y-28.,230.);vec2 n=vec2(min(abs(f-uB.y*.24),abs(f-uB.y*.76)),ny-6.);float nd=length(n);if(nd<2.6)h+=1.6;else if(nd<4.)h-=.8;return h;}
vec3 col(vec2 p){
 bool led=p.y>uB.z+(ns(vec2(p.x*.05,float(uL)))-.5)*(uL==2?.6:3.);gl=.1;
 if(uL==0){ if(led){float g=wood(p,2.37);vec3 c=mix(vec3(.40,.34,.29),vec3(.70,.63,.55),smoothstep(-.6,2.2,g));return c*mix(.92,1.06,ns(p*vec2(.01,.12)));}
  vec3 c=mix(vec3(.80,.62,.43),vec3(.90,.74,.55),fb(p*.02));c*=.93+.14*ns(p*2.);if(h1(floor(p*1.5))>.985)c*=.62;
  vec2 q=floor(p/38.);vec2 k=h2(q+4.);if(k.x>.87&&p.y>uB.y*3.2){vec2 m=(q+.3+.4*h2(q+9.))*38.;float rr=2.+5.*k.y;vec2 z=(p-m)*mat2(.8,.6,-.6,.8)*vec2(1.,1.35);if(length(z)<rr){c=mix(vec3(.42,.40,.42),vec3(.88,.82,.78),h1(q+2.));c*=.85+.3*fb(p*.6);gl=.5;}}return c;}
 if(uL==1){ if(led){float v=fb(p*.03);gl=.35;return mix(vec3(.105,.12,.15),vec3(.20,.22,.26),v)*(.85+.3*fb(p*.25));}
  vec3 c=mix(vec3(.055,.065,.085),vec3(.12,.135,.165),fb(p*.025));c*=.8+.4*ns(p*2.);float s=h1(floor(p*1.3));if(s>.992)c+=vec3(.30,.36,.45)*h1(p);gl=.3;return c;}
 if(led){vec3 c=mix(vec3(.27,.30,.30),vec3(.42,.44,.42),fb(p*.03+2.));c=mix(c,vec3(.30,.20,.13),smoothstep(.56,.75,fb(p*vec2(.03,.012)+9.))*.7);gl=.45;return c*(.85+.3*ns(p*1.2));}
 float u=(p.x-uB.x)/uB.y,i=floor(u),f=(u-i)*uB.y;float g=wood(p.yx+vec2(h1(vec2(i,3.))*400.,0.),i*1.7);float to=h1(vec2(i,8.));
 vec3 c=mix(vec3(.13,.12,.115),vec3(.35,.315,.28),smoothstep(-1.,2.3,g))*(.8+.4*to);
 float pa=smoothstep(.50,.56,fb(p*vec2(.03,.011)+i*3.3)+.10*g*.3-(to<.5?.02:.12));c=mix(c,mix(vec3(.13,.31,.33),vec3(.20,.42,.42),ns(p*.05))*(.75+.18*g),pa*.85);
 float al=smoothstep(uB.z-190.,uB.z,p.y+60.*(fb(p*.03)-.5));c=mix(c,vec3(.13,.20,.10)*(.7+.4*g),al*.65);
 float ny=mod(p.y-28.,230.);vec2 n=vec2(min(abs(f-uB.y*.24),abs(f-uB.y*.76)),ny-6.);float nd=length(n);if(nd<2.6)c=vec3(.36,.24,.17);c=mix(c,vec3(.25,.12,.06),.55*smoothstep(9.,2.,abs(n.x))*smoothstep(60.,0.,n.y)*step(0.,n.y));
 float ed=min(f,uB.y-f);c*=smoothstep(.2,2.6,ed)*.9+.1;gl=.55;return c;}
void main(){vec2 p=vec2(gl_FragCoord.x,uR.y*uD-gl_FragCoord.y)/uD;float e=.6;float h=H(p);vec3 n=normalize(vec3(h-H(p+vec2(e,0)),h-H(p+vec2(0,e)),e*(uL==0?2.1:1.7)));
 vec3 L=normalize(uL==0?vec3(-.75,-.6,.62):uL==1?vec3(.6,-.7,.6):vec3(-.35,-.8,.75));vec3 lc=uL==0?vec3(1.12,1.,.84):uL==1?vec3(.72,.86,1.15):vec3(.86,.93,.98);vec3 am=uL==0?vec3(.36,.42,.55):uL==1?vec3(.26,.33,.5):vec3(.46,.52,.56);
 vec3 c=col(p);float d=max(dot(n,L),0.);vec3 hv=normalize(L+vec3(0,0,1));float s=pow(max(dot(n,hv),0.),uL==0?20.:34.)*gl;c=c*(am+lc*d*1.05)+lc*s*(uL==1?.16:.3);
 vec2 v=(p/uR-.5);c*=1.-.35*dot(v,v)*(uL==0?.8:1.7);o=vec4(pow(max(c,0.),vec3(uL==0?.94:.9)),1);}`;

const WATER = COMMON + `uniform sampler2D uS;uniform vec2 uR;uniform float uD,uT,uLow,uOpen,uTop;uniform int uL;uniform vec3 uB;uniform float uH[7],uW[7];uniform vec4 uRip[8];out vec4 o;
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float box(vec2 p,float cx,float hw,float top,float side){float dx=side==0.?abs(p.x-cx)-hw:side*(p.x-cx)-hw;vec2 q=vec2(dx,top-p.y)+9.;return length(max(q,0.))+min(max(q.x,q.y),0.)-9.;}
float pond(vec2 p,float h[7],float t){float d=uB.z-uLow-p.y;float w=uB.y*.5;for(int i=0;i<7;i++){float cx=uB.x+(float(i)+.5)*uB.y,sd=0.;if(uOpen>.5){if(i==0)sd=1.;if(i==6)sd=-1.;}d=sm(d,box(p,cx,w-.5,uB.z-h[i],sd),9.);if(i<6)d=sm(d,box(p,cx+w,w-1.,uB.z-min(h[i],h[i+1]),0.),4.);}
 return d+(ns(p*.055+vec2(t*.22,t*.1))-.5)*5.+sin(p.x*.045+t*.9)*1.3;}
void main(){vec2 p=vec2(gl_FragCoord.x,uR.y*uD-gl_FragCoord.y)/uD;vec2 uv=gl_FragCoord.xy/(uR*uD);vec3 c=texture(uS,uv).rgb;if(p.y>uB.z+1.||p.y<uB.z-uTop){o=vec4(c,1);return;}
 float d=pond(p,uH,uT);vec2 g=vec2(0);float ring=0.;for(int i=0;i<8;i++){vec4 r=uRip[i];if(r.w<=0.)continue;vec2 v=p-r.xy;float l=length(v)+.01,a=r.z;float q=(l-a*150.)/9.;float k=exp(-q*q)*r.w*exp(-a*2.6);g+=v/l*k*sin(q*2.2+1.)*1.6;ring+=k;}
 float sh=1.-.5*exp(-max(uB.z-p.y,0.)/8.);
 if(d>-.6){float w=smoothstep(5.,-9.,pond(p,uW,0.));float dm=max(w*.9,smoothstep(15.,0.,d)*.8);c*=mix(vec3(1),uL==1?vec3(.55,.62,.72):vec3(.62,.60,.60),dm);if(uL==1)c+=vec3(.02,.45,.5)*exp(-max(d,0.)*.14)*.6;if(d>.6){o=vec4(c*sh,1);return;}}vec3 dry=c;
 float D=max(-d,0.),t=uT;float dep=1.-exp(-D/13.);
 vec2 wp=p+7.*vec2(ns(p*.03+t*.1),ns(p*.03+9.-t*.1));for(int i=0;i<7;i++){float fi=float(i),an=fi*2.4+.6,fr=.05*pow(1.36,fi);vec2 dr=vec2(cos(an),sin(an));g+=dr*cos(dot(dr,wp)*fr+t*(.8+.35*fi)+fi*3.)*(.26-.02*fi);}
 if(uL==2){for(int k=0;k<2;k++){vec2 z=p/31.+float(k)*17.3;vec2 i=floor(z);float ph=t*.75+h1(i+float(k))*9.,f=fract(ph);vec2 m=.3+.4*h2(i+floor(ph)*1.7);vec2 v=(fract(z)-m)*31.;float l=length(v)+.01;float r=(l-f*15.)/1.7;float a=exp(-r*r)*(1.-f)*1.1;g+=v/l*a*sin(r*2.+.7);ring+=a*.12;}}
 vec2 off=g*(.5+1.1*dep);vec3 s=texture(uS,uv+vec2(off.x,-off.y)/uR).rgb;
 vec2 v1=cell(p*.052+g*.25+vec2(0,t*.05),t*.9),v2=uL==2?vec2(0,.35):cell(p*.075-g*.2+vec2(t*.04,0),t*1.15+2.);float ca=exp(-(v1.y-v1.x)*7.)*.7+exp(-(v2.y-v2.x)*8.)*.55;ca*=ca;
 vec3 ab=uL==0?vec3(1.15,.30,.24):uL==1?vec3(1.5,.75,.45):vec3(1.0,.52,.62);vec3 sc=uL==0?vec3(.03,.50,.55):uL==1?vec3(.012,.05,.10):vec3(.07,.155,.135);
 vec3 tr=exp(-ab*dep*(uL==0?.75:uL==1?.55:.72));c=s*tr*(uL==1?.80:.92)+sc*(1.-exp(-dep*(uL==0?.52:uL==1?.8:.45)));
 if(uL==0)c+=vec3(.95,1.,.85)*ca*.20*dep*(1.1-dot(s,vec3(.33))*.75)*(.4+s);else if(uL==1)c+=vec3(.02,.42,.52)*ca*.11*(.4+ring*6.);else c+=vec3(.5,.62,.55)*ca*.05;
 vec3 n=normalize(vec3(g*.62,1.));vec3 L=normalize(uL==0?vec3(-.45,-.5,1.):uL==1?vec3(.4,-.5,1.):vec3(-.2,-.6,1.));float sp=pow(max(dot(n,normalize(L+vec3(0,0,1.))),0.),uL==0?110.:60.);c+=(uL==0?vec3(1.,.96,.85)*.42:uL==1?vec3(.40,.62,1.)*.16:vec3(.7,.78,.78)*.20)*sp;
 vec3 sk=uL==0?vec3(.55,.80,.95):uL==1?vec3(.08,.12,.22):vec3(.42,.48,.48);c=mix(c,sk,clamp(length(n.xy)*.32,0.,.3)*(uL==2?1.:.7));
 vec2 lv=vec2(0,9);if(D<14.)lv=cell(p*.13+ns(p*.05+t*.1)*1.4+vec2(0,t*.12),t*.7);float la=smoothstep(.30,.04,lv.y-lv.x);float br=.75+.25*sin(t*.8+p.x*.02);
 float nz=ns(p*.22+t*.3);float fo=smoothstep(5.6*br,1.6,D+2.4*nz)+la*smoothstep(11.*br,3.,D)*(uL==1?.16:.55)+smoothstep(1.5,0.,abs(D-9.*br-3.*nz))*(uL==1?.12:.22);fo=clamp(fo+ring*.5,0.,1.);
 vec3 fc=uL==0?vec3(1.,.995,.97):uL==1?vec3(.10,.92,.95):vec3(.70,.72,.64);c=mix(c,fc,fo*(uL==0?.94:uL==1?.80:.66));if(uL==1)c+=vec3(.0,.34,.38)*exp(-D*.16)*.8;
 if(uL==1){float st=h1(floor(p*.9)+floor(t*3.));c+=vec3(.1,.9,1.)*(fo*.25+ring*1.1+step(.996,st)*.45*(.3+ring*4.));}
 o=vec4(mix(dry,c,clamp(.5-d*.9,0.,1.))*sh,1);}`;

const COPY = `#version 300 es
precision highp float;uniform sampler2D uS;uniform vec2 uR;out vec4 o;void main(){o=texture(uS,gl_FragCoord.xy/uR);}`;
const VQ = `#version 300 es
in vec2 a;uniform vec2 uR,uC,uZ;uniform float uA,uM;out vec2 l;void main(){vec2 q=(a-.5)*(uZ+uM*2.);l=q;float s=sin(uA),c=cos(uA);vec2 p=uC+vec2(q.x*c-q.y*s,q.x*s+q.y*c);gl_Position=vec4(p.x/uR.x*2.-1.,1.-p.y/uR.y*2.,0,1);}`;
const CARD = COMMON + `uniform sampler2D uS;uniform vec2 uZ,uV;uniform float uUp,uRing,uT,uSh,uBr;uniform int uL;uniform vec3 uAc;in vec2 l;out vec4 o;
float rr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){vec2 b=uZ*.5;float r=min(uZ.y*.095,uZ.x*.5);vec2 ld=uL==1?vec2(-.6,.8):vec2(.55,.8);float bl=2.6+uUp*.85;float s=rr(l-ld*(1.6+uUp*.8),b,r);float al=smoothstep(bl,-bl,s)*(uL==1?.75:.5)*uSh;vec4 c=vec4(uL==0?vec3(.12,.07,.05)*al:vec3(0),al);
 float d=rr(l,b,r);float pu=.72+.28*sin(uT*3.2);if(uRing>0.){float g=smoothstep(1.,0.,abs(d-2.2)-1.1)*uRing;float h=exp(-max(d,0.)*.22)*.45*uRing*pu*step(0.,d);c=c*(1.-h)+vec4(uAc,1)*h;c=c*(1.-g)+vec4(uAc,1)*g;}
 float m=clamp(.5-d*1.6,0.,1.);if(m>0.){vec2 u=l/uZ+.5;vec3 t=texture(uS,(uV+clamp(u,.004,.996))/vec2(8.,7.)).rgb;float e=smoothstep(-2.4,-.2,d);vec2 n=normalize(l/uZ+1e-4);float li=dot(n,-ld);t*=1.+e*(li>0.?.12:-.30);t+=e*max(li,0.)*(uL==1?.16:.10);
  float sw=l.x+l.y*.6+uUp*6.-uZ.x*.2;t+=(uL==0?.10:uL==1?.05:.16)*exp(-pow(sw/(uZ.x*.22),2.))*(.35+min(uUp*.05,.65));t*=uBr;c=c*(1.-m)+vec4(t,1)*m;}o=c;}`;
const BUOY = COMMON + `uniform vec2 uZ;uniform float uT;uniform int uL;in vec2 l;out vec4 o;void main(){float r=uZ.x*.5;vec2 q=l-vec2(3.,4.);float s=smoothstep(r+5.,r-5.,length(q))*.45;vec4 c=vec4(0,0,0,s);float d=length(l);
 if(uL==1){float g=exp(-max(d-r,0.)*.11)*.55*(.8+.2*sin(uT*2.));c=c*(1.-g*.5)+vec4(vec3(1.,.42,.16)*g,g*.3);}
 float m=clamp((r-d)*1.6,0.,1.);if(m>0.){vec3 n=vec3(l/r,sqrt(max(1.-d*d/(r*r),0.)));float a=.5+.10*sin(uT*1.3);vec3 k=vec3(n.x,n.y*cos(a)-n.z*sin(a),n.y*sin(a)+n.z*cos(a));vec3 t=abs(k.y)<.24?vec3(.94,.93,.88):vec3(.88,.20,.07);if(length(k.xy)<.0)t=vec3(.2);t*=.82+.25*fb(k.xy*7.);if(k.y<-.78)t=vec3(.16,.16,.17);
  float f=max(dot(n,normalize(uL==1?vec3(.5,-.6,.7):vec3(-.5,-.6,.7))),0.);t=t*(.32+.85*f)+pow(f,30.)*.4;if(uL==1)t=t*.6+vec3(1.,.40,.12)*(.35+.65*n.z)*.62;c=c*(1.-m)+vec4(t,1)*m;}o=c;}`;
const DROPV = `#version 300 es
in vec4 a;in vec4 b;uniform vec2 uR;uniform float uD;out vec4 c;void main(){c=b;gl_Position=vec4(a.x/uR.x*2.-1.,1.-a.y/uR.y*2.,0,1);gl_PointSize=a.z*uD;}`;
const DROPF = `#version 300 es
precision highp float;in vec4 c;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float a=(1.-d)*abs(c.a);o=vec4(c.rgb*a*(1.+max(-q.x-q.y,0.)*.5),c.a<0.?0.:a);}`;

const CW = 224, CH = 314, RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const PIP = ['M10 1C7 6 1 8 1 13a4.3 4.3 0 0 0 7.500 2.800L7 20h6l-1.500-4.200A4.300 4.300 0 0 0 19 13C19 8 13 6 10 1z', 'M10 19C5 14 1 11 1 6.500A4.700 4.700 0 0 1 10 4.500 4.700 4.700 0 0 1 19 6.500C19 11 15 14 10 19z', 'M10 1a4.300 4.300 0 0 0-3.600 6.700A4.300 4.300 0 1 0 8.600 14.500L7 20h6l-1.600-5.500a4.300 4.300 0 1 0 2.200-6.800A4.300 4.300 0 0 0 10 1z', 'M10 1l7.500 9.500L10 20 2.500 10.500z'].map(d => new Path2D(d));
// Jack, queen and king: anchor, scallop shell, trident.
const COURT = { J: new Path2D('M20 11V35M12 16h16M5 23C6 31 12 35.500 20 35.500S34 31 35 23M5 23l-2.500 6M5 23l5.500 3.500M35 23l2.500 6M35 23l-5.500 3.500M24 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0'), Q: new Path2D('M15 35L6 27C-1 14 9 5 20 5S41 14 34 27L25 35zM20 35V5M17.500 35L11 8M22.500 35L29 8M15.500 35L4 17M24.500 35L36 17M13 38.500h14'), K: new Path2D('M20 38V4M16.500 9L20 3l3.500 6M8 5v10c0 7 5 9.500 12 9.500S32 22 32 15V5M4.500 10L8 4l3.500 6M28.500 10L32 4l3.500 6M14 31h12') };
const LOOKS = {
  beach: { font: '"Gloock"', weight: 400, size: 132, ink: ['#14304d', '#c8321f'], ring: [.0, .42, .47], drops: [.86, .97, .97] },
  night: { font: '"Marcellus"', weight: 400, size: 134, ink: ['#dfeaf2', '#ff8469'], ring: [.25, .95, .95], drops: [.15, .9, .95] },
  harbour: { font: '"Big Shoulders Display"', weight: 800, size: 150, ink: ['#13263c', '#b01e1a'], ring: [1., .80, .16], drops: [.70, .78, .75] } };
const rand = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);

function face(x, look, c, r) {
  const K = LOOKS[look], back = c === 52, G = (x0, y0, x1, y1, ...s) => { const g = x.createLinearGradient(x0, y0, x1, y1); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; };
  x.save(); x.beginPath(); x.rect(0, 0, CW, CH); x.clip();
  if (look === 'beach') { x.fillStyle = back ? G(0, 0, CW, CH, '#0d6d7c', '#0a4a63') : G(0, 0, CW, CH, '#ffffff', '#f1f4f4', '#e3e9ea'); x.fillRect(0, 0, CW, CH); x.globalAlpha = .05; for (let i = 0; i < 26; i++) { x.strokeStyle = '#2b4a5a'; x.lineWidth = .8; x.beginPath(); let a = r() * CW, b = r() * CH; x.moveTo(a, b); for (let k = 0; k < 5; k++) x.lineTo(a += (r() - .5) * 46, b += (r() - .5) * 46); x.stroke(); } }
  if (look === 'night') { x.fillStyle = back ? G(0, 0, CW, CH, '#123a48', '#0b1c2a') : G(0, 0, CW, CH, '#3a4450', '#2b333e', '#222932'); x.fillRect(0, 0, CW, CH); for (let i = 0; i < 90; i++) { x.globalAlpha = .03 + r() * .05; x.fillStyle = r() < .5 ? '#fff' : '#000'; const y = r() * CH, h = 1 + r() * 9; x.beginPath(); x.moveTo(-5, y); for (let k = 0; k <= 8; k++) x.lineTo(k * 30, y + (r() - .5) * 9 - k * 2); for (let k = 8; k >= 0; k--) x.lineTo(k * 30, y + h + (r() - .5) * 9 - k * 2); x.fill(); } }
  if (look === 'harbour') { x.fillStyle = back ? G(0, 0, CW, CH, '#8d1f1b', '#6b1513') : G(0, 0, CW, CH, '#f3f1e8', '#e6e5da', '#d7d8cd'); x.fillRect(0, 0, CW, CH); for (let i = 0; i < 500; i++) { x.globalAlpha = r() * .09; x.fillStyle = '#5b4326'; x.fillRect(r() * CW, r() * CH, 1 + r() * 2, 1 + r() * 3); } }
  x.globalAlpha = 1;
  if (back) {
    x.save(); x.beginPath(); x.roundRect(17, 17, CW - 34, CH - 34, 10); x.clip(); x.lineWidth = 3.4; x.strokeStyle = look === 'beach' ? '#bfe9e6' : look === 'night' ? '#4fd6dc' : '#f0e6cf'; const s = 34; for (let j = -1; j < 12; j++) for (let i = -1; i < 9; i++) { const a = i * s + (j % 2 ? s / 2 : 0), b = CH - j * 28; for (const q of [30, 20, 10]) { x.globalAlpha = .28 + q * .018; x.beginPath(); x.arc(a, b, q, Math.PI * 1.17, Math.PI * 1.83); x.stroke(); } } x.restore();
    x.globalAlpha = .85; x.lineWidth = 3; x.strokeStyle = look === 'beach' ? '#e8f8f6' : look === 'night' ? '#4fd6dc' : '#f0e6cf'; x.beginPath(); x.roundRect(15, 15, CW - 30, CH - 30, 11); x.stroke();
  } else {
    const rank = RANK[c % 13], s = c / 13 | 0, ink = K.ink[s % 2]; const mark = (fn) => { if (look === 'night') { x.save(); x.translate(-1.6, -2); x.fillStyle = x.strokeStyle = '#0a0e14'; fn(); x.restore(); } if (look === 'harbour') { x.save(); x.translate(1.4, 2); x.globalAlpha = .28; x.fillStyle = x.strokeStyle = '#fff'; fn(); x.restore(); } x.fillStyle = x.strokeStyle = ink; fn(); };
    x.textBaseline = 'alphabetic'; x.font = `${K.weight} ${K.size}px ${K.font},"Barlow Semi Condensed",sans-serif`; const w = x.measureText(rank).width, max = rank === '10' ? 118 : 108, k = Math.min(1, max / w);
    mark(() => { x.save(); x.translate(17, look === 'harbour' ? 134 : 128); x.scale(k, 1); x.fillText(rank, 0, 0); x.restore(); });
    const pip = (px, py, q) => mark(() => { x.save(); x.translate(px, py); x.scale(q, q); x.fill(PIP[s]); x.restore(); }); pip(147, 36, 2.9);
    if (COURT[rank]) mark(() => { x.save(); x.translate(54, 174); x.scale(2.95, 2.95); x.lineWidth = 2.5; x.lineCap = x.lineJoin = 'round'; x.stroke(COURT[rank]); x.restore(); }); else pip(57, 178, rank === 'A' ? 5.6 : 5.3);
  }
  if (look === 'harbour') { const n = 5 + r() * 7; for (let i = 0; i < n; i++) { const e = r() * 4 | 0, a = e % 2 ? r() * CH : r() * CW, px = e === 1 ? CW : e === 3 ? 0 : a, py = e === 0 ? 0 : e === 2 ? CH : a, q = 5 + r() * r() * 20, pts = Array.from({ length: 9 }, (_, k) => [Math.cos(k / 9 * 6.283) * q * (.65 + r() * .6), Math.sin(k / 9 * 6.283) * q * (.65 + r() * .6)]); const blob = z => { x.beginPath(); pts.forEach(([u, v], k) => x[k ? 'lineTo' : 'moveTo'](px + u * z, py + v * z)); x.closePath(); x.fill(); }; x.globalAlpha = .30; x.fillStyle = '#a8622c'; blob(1.45); x.globalAlpha = 1; x.fillStyle = '#6e3a1d'; blob(1); x.fillStyle = '#241a16'; blob(.68); } }
  if (look === 'night' && !back) for (let i = 0; i < 5; i++) { x.globalAlpha = .10; x.strokeStyle = '#fff'; x.lineWidth = 1; x.beginPath(); const a = r() * CW, b = r() * CH; x.moveTo(a, b); x.lineTo(a + (r() - .5) * 90, b + (r() - .5) * 50); x.stroke(); }
  x.restore();
}

class Look {
  constructor(cv) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('no WebGL 2'); this.cv = cv; this.name = null; this.dirty = true;
    this.build('harbour');
    this.quad = gl.createVertexArray(); gl.bindVertexArray(this.quad); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.dva = gl.createVertexArray(); gl.bindVertexArray(this.dva); this.db = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.db); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); }
    this.ground = this.target(); this.scene = this.target(); this.atlas = {}; gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  // Compiled for one look only, leaving out what the others need, and all started before any is waited for, so they can be compiled side by side.
  build(name) {
    const gl = this.gl, id = Object.keys(LOOKS).indexOf(name), P = {}; this.id = id;
    for (const [n, v, f] of [['ground', FULL, GROUND], ['copy', FULL, COPY], ['water', FULL, WATER], ['card', VQ, CARD], ['buoy', VQ, BUOY], ['drop', DROPV, DROPF]]) { const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f.replace('uniform int uL;', `const int uL=${id};`)]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'b'); P[n] = { p, sh, u: {} }; }
    for (const n in P) gl.linkProgram(P[n].p);
    for (const { p, sh, u } of Object.values(P)) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(sh.map(h => gl.getShaderInfoLog(h)).join('') || gl.getProgramInfoLog(p)); for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } }
    this.P = P; 
  }
  target() { const gl = this.gl, t = gl.createTexture(), f = gl.createFramebuffer(); return { t, f }; }
  fit(o) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.cv.width, this.cv.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0); }
  // Card pictures for one look, drawn once its lettering has loaded.
  async cards(name) {
    if (this.atlas[name]) return; const K = LOOKS[name]; try { await Promise.race([document.fonts.load(`${K.weight} 60px ${K.font}`, 'AKQJ10'), new Promise(r => setTimeout(r, 2500))]); } catch {}
    if (this.atlas[name]) return; const gl = this.gl, c = document.createElement('canvas'); c.width = CW * 8; c.height = CH * 7; const x = c.getContext('2d'); for (let i = 0; i < 53; i++) { x.save(); x.translate(i % 8 * CW, (i / 8 | 0) * CH); face(x, name, i, rand(i * 77 + 5)); x.restore(); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 2); this.atlas[name] = t; c.width = 0;
  }
  async set(name) { await this.cards(name); if (Object.keys(LOOKS)[this.id] !== name) this.build(name); this.name = name; this.dirty = true; }
  size(w, h, B) { const d = Math.min(root.devicePixelRatio || 1, 2) * (this.q || 1), W = Math.round(w * d), H = Math.round(h * d); this.d = d; this.w = w; this.h = h; this.B = B; if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } this.fit(this.ground); this.fit(this.scene); this.dirty = true; }
  use(n, v) { const gl = this.gl, { p, u } = this.P[n]; gl.useProgram(p); for (const k in v) { const l = u[k]; if (!l) continue; const q = v[k]; if (k === 'uL') gl.uniform1i(l, q); else if (typeof q === 'number') gl.uniform1f(l, q); else if (k === 'uH' || k === 'uW') gl.uniform1fv(l, q); else if (k === 'uRip') gl.uniform4fv(l, q); else gl['uniform' + q.length + 'fv'](l, q); } return u; }
  card(c) { const f = Math.max(.03, Math.abs(Math.cos(c.flip * Math.PI))), i = c.flip > .5 ? 52 : c.id; this.use('card', { uC: [c.x, c.y], uZ: [c.w * f, c.h], uA: c.rot, uM: 14 + c.up * 1.6, uV: [i % 8, i / 8 | 0], uUp: c.up, uRing: c.flip < .5 ? c.ring || 0 : 0, uSh: 1, uBr: 1 }); this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4); }
  // s: t, low cards on the ground, top cards above the water, h and wet per column, ripples, buoy, drops
  frame(s) {
    const gl = this.gl, R = [this.w, this.h], K = LOOKS[this.name]; if (!this.name || !this.B) return; gl.viewport(0, 0, this.cv.width, this.cv.height); gl.bindVertexArray(this.quad); gl.activeTexture(gl.TEXTURE0); const full = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (this.dirty) { gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, this.ground.f); this.use('ground', { uR: R, uD: this.d, uL: this.id, uB: this.B }); full(); this.dirty = false; }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.f); gl.bindTexture(gl.TEXTURE_2D, this.ground.t); this.use('copy', { uR: [this.cv.width, this.cv.height] }); full();
    const deck = { uR: R, uL: this.id, uT: s.t, uAc: K.ring }; gl.enable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, this.atlas[this.name]); this.use('card', deck); for (const c of s.low) this.card(c);
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, this.scene.t); this.use('water', { uR: R, uD: this.d, uT: s.t, uL: this.id, uB: this.B, uLow: s.base, uOpen: this.B[0] < 24 ? 1 : 0, uH: s.h, uW: s.wet, uTop: Math.max(s.base, ...s.h, ...s.wet) + (this.id === 1 ? 60 : 40), uRip: s.rip }); full();
    gl.enable(gl.BLEND); if (s.buoy) { this.use('buoy', { uR: R, uC: s.buoy, uZ: [21, 21], uA: Math.sin(s.t * 1.1) * .25, uM: 26, uT: s.t, uL: this.id }); full(); }
    gl.bindTexture(gl.TEXTURE_2D, this.atlas[this.name]); for (const c of s.top) this.card(c);
    if (s.drops.length) { const a = new Float32Array(s.drops.length * 8); s.drops.forEach((d, i) => { const k = 1 - d.t / d.life; a.set([d.x, d.y, d.s * (.5 + k * .5), 0, ...K.drops, this.id === 1 ? -k : k * .85], i * 8); }); gl.bindVertexArray(this.dva); gl.bindBuffer(gl.ARRAY_BUFFER, this.db); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); this.use('drop', { uR: R, uD: this.d }); gl.drawArrays(gl.POINTS, 0, s.drops.length); }
  }
}
root.Look = Look; root.LOOKS = LOOKS;
})(window);
