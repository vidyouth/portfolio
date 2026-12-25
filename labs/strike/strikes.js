// Seven ways for one bolt to change the outfit. Times are in seconds; `T` is the time since the bolt landed.
export const clamp = (x) => Math.min(1, Math.max(0, x)), span = (x, a, b) => clamp((x - a) / (b - a)), smooth = (x) => x * x * (3 - 2 * x), out = (x, n = 4) => 1 - (1 - clamp(x)) ** n;
const TAU = Math.PI * 2;

/** Shared by all: the two pages (picture and words), the bolt and its light. `at` is where it lands. */
export const HEAD = `
varying vec2 vUv;uniform sampler2D a,b,wa,wb,bolt,mask,seam;uniform float asp,T,t,seed,glowA,glowB,dark,flash,clock;uniform vec2 at,shake;uniform vec3 hot;uniform vec4 k,box;
vec3 spill(sampler2D s,vec2 uv){vec3 o=vec3(0.);for(int l=0;l<5;l++){float L=float(l)+2.,p=exp2(L)*.0007;vec3 q=vec3(0.);for(int i=0;i<4;i++){float n=float(i)*1.5708+L*.6;q+=min(textureLod(s,uv+vec2(cos(n)/asp,sin(n))*p,L).rgb,vec3(6.));}q=max(vec3(0.),q-.4);o+=q*.25*(1.-float(l)*.1);}return o*.25;}
vec3 ink(vec3 c,sampler2D w,vec2 u){vec4 i=texture2D(w,u);if(i.a<.003)return c;return pow(mix(pow(max(c,0.),vec3(.4545)),i.rgb/i.a,i.a),vec3(2.2));}
vec3 pageA(vec2 u){vec3 c=textureLod(a,u,0.).rgb;if(glowA>0.)c+=spill(a,u)*glowA;return ink(c,wa,u);}
vec3 pageB(vec2 u){vec3 c=textureLod(b,u,0.).rgb;if(glowB>0.)c+=spill(b,u)*glowB;return ink(c,wb,u);}
float in01(vec2 u){vec2 s=step(vec2(0.),u)*step(u,vec2(1.));return s.x*s.y;}
/** Light from the bolt, wide and soft. */
float boltLight(vec2 u){float s=0.;for(int l=0;l<4;l++){float L=float(l)+3.5,p=exp2(L)*.0009;for(int i=0;i<5;i++){float n=float(i)*1.2566+L;s+=textureLod(bolt,u+vec2(cos(n)/asp,sin(n))*p,L).r*(.35+float(l)*.35);}}return s*.2;}
/** The old page after dark: only the bolt lights it. */
vec3 night(vec3 c,float light){float g=dot(c,vec3(.3,.6,.1));vec3 n=mix(vec3(g),c,.55)*vec3(.045,.055,.085)/(1.+2.6*g);return mix(c,n,dark)+mix(vec3(g),c,.7)*(hot*light*.9+(hot*.4+.6)*flash*1.1)*dark;}
vec3 drawBolt(vec2 u,float light){float s=texture2D(bolt,u).r;return vec3(3.2)*s*s+hot*(light*.42+s*1.2);}
`;
/** `H` when the bolt lands, `end` when it's over (from the start), `wake` when the new look starts to live. */
export const STRIKES = {
  /* ---- the building is dressed floor by floor, then the name, then the room ---- */
  toe: {
    name: 'Head to toe', look: 'tesla', H: 0.55, end: 3.5, wake: 0.1, mask: true, live: true,
    dark: (T) => 1, k: (T) => { const f = span(T, 0.12, 1.12) * 8, n = Math.min(8, Math.floor(f)); return [(n + smooth(span(f - n, 0.15, 0.85))) / 8, span(T, 1.12, 1.62), out(span(T, 1.66, 2.35), 2) * 2.2, span(T, 0.02, 0.14) * (1 - span(T, 1.12, 1.3))]; },
    motion: (T) => ({ spin: smooth(span(T, 0.02, 1.7)) * TAU, tower: out(span(T, 1.75, 2.85)), letters: (i) => out(span(T, 1.72 + i * 0.04, 2.8)) }),
    frag: `vec3 scene(vec2 u){float L=boltLight(u);vec2 m=texture2D(mask,u).rg;vec3 A=night(pageA(u),L);
 // the ring runs round the building: its front edge dips, its back edge rises
 float x=(u.x-box.x)*asp/box.w,arc=sqrt(max(0.,1.-x*x)),top=box.y+box.w*.3,low=box.z-box.w*.3,line=mix(top,low,k.x);
 float jit=(vn(vec2(u.x*70.,clock*22.))-.5)*.016+(vn(vec2(u.x*210.,clock*31.))-.5)*.007;
 float front=u.y-(line-arc*box.w*.30+jit),back=u.y-(line+arc*box.w*.30-jit);
 float worn=m.r*step(0.,front);
 float xl=mix(-.02,1.03,k.y)+(vn(vec2(u.y*40.,clock*20.))-.5)*.02;worn=max(worn,m.g*step(u.x,xl)*step(.001,k.y));
 vec2 q=(u-at)*vec2(asp,1.);float an=atan(q.y,q.x),room=k.z*(1.+.10*tri(an*7.+seed)+.05*tri(an*17.))-length(q);
 float all=step(0.,room)*step(.001,k.z);
 vec3 B=pageB(u),c=mix(mix(A,textureLod(b,u,0.).rgb+(glowB>0.?spill(b,u)*glowB:vec3(0.)),worn),B,all);
 float on=k.w*step(abs(x),1.),ends=smoothstep(1.02,.9,abs(x));
 c+=(hot*.9+.5)*on*ends*(exp(-abs(front)*260.)*2.6+(1.-m.r)*exp(-abs(back)*320.)*1.4)+hot*on*(exp(-abs(front)*34.)*.75)*ends;
 c+=hot*k.w*exp(-abs(u.y-line)*9.)*exp(-x*x*.9)*.22;
 float run=step(.001,k.y)*(1.-step(1.,k.y));c+=run*(hot*exp(-abs(u.x-xl)*asp*26.)*1.1+vec3(2.)*exp(-abs(u.x-xl)*asp*160.))*m.g;c+=run*hot*exp(-length((u-vec2(xl,box.x<0.?0.:.2))*vec2(asp,1.))*5.)*.35;
 float live=step(.001,k.z)*exp(-k.z*.9);c+=live*(hot*exp(-abs(room)*16.)*.9+vec3(1.6)*exp(-abs(room)*120.));
 return c+drawBolt(u,L);}`,
  },
  /* ---- Stardust: the page burns like paper, and sparks write the outfit in the dark behind it ---- */
  sparkler: {
    name: 'Sparkler', look: 'dust', H: 0.5, end: 3.5, wake: -3.2, sparks: true,
    dark: (T) => 0.7, k: (T) => [T, smooth(span(T, 1.55, 2.25)), span(T, 0.9, 1.5), 0],
    motion: (T) => ({ spin: 0, tower: 1, letters: () => 1 }),
    frag: `BURN
 vec3 scene(vec2 u){float L=boltLight(u);if(T<0.)return night(pageA(u),L)+drawBolt(u,L);
 float e=burn(u),near=exp(-max(0.,-e)*9.)*step(.04,T);
 vec2 g=u*vec2(textureSize(b,0))/3.;float s=h21(floor(g));vec3 c=vec3(.004,.006,.014)+vec3(.010,.018,.05)*fbm(u*vec2(asp,1.)*2.2)*.6+step(.9985,s)*.35;
 if(e<0.){// paper: it browns, blackens and lifts just before the edge gets there
  vec2 p=u+vec2(vn(u*31.)-.5,vn(u*27.+9.)-.5)*.012*exp(e*22.);vec3 A=pageA(p);float brown=smoothstep(-.16,-.02,e),char_=smoothstep(-.055,-.006,e);
  c=night(A,L)+A*vec3(1.,.45,.14)*near*.55;c=mix(c,c*vec3(.62,.36,.18),brown);c=mix(c,vec3(.006,.004,.003),char_);
  c+=vec3(1.6,.36,.05)*step(.80,vn(u*vec2(asp,1.)*150.+clock*.6))*smoothstep(-.05,-.004,e)*1.2;}
 float line=exp(-abs(e)*420.),glow=exp(-abs(e)*46.);c+=step(.04,T)*(vec3(3.2,1.7,.7)*line+vec3(1.5,.38,.06)*glow*.75);
 // short flames stand on the edge
 float lick=vn(vec2(u.x*asp*26.,u.y*9.-clock*5.))*.65+vn(vec2(u.x*asp*61.,u.y*20.-clock*9.))*.35;if(e>0.)c+=vec3(1.9,.62,.12)*smoothstep(.42,.95,lick)*exp(-e*34.)*1.3;
 // the finished outfit takes over from the sparks that drew it
 vec3 B=pageB(u);c=mix(c,B,k.y*step(0.,e));
 return c+drawBolt(u,L);}`,
  },
  /* ---- City: the page is a street plan, and the city grows out of it ---- */
  skyline: {
    name: 'Skyline', look: 'city', H: 0.5, end: 3.6, wake: 1.3, streets: true,
    dark: (T) => 0.62, k: (T) => [T, smooth(span(T, 1.36, 1.78)), 0, 0],
    motion: (T) => ({ spin: 0, tower: 1, letters: () => 1 }),
    frag: `vec3 grown(vec2 u,float l){vec3 c=textureLod(mask,u,l).rgb;return c*c*4.;}
 vec3 scene(vec2 u){float L=boltLight(u);if(T<0.)return night(pageA(u),L)+drawBolt(u,L);
 vec3 c=grown(u,0.),halo=vec3(0.);for(int i=0;i<4;i++){float n=float(i)*1.5708+.5;halo+=grown(u+vec2(cos(n)/asp,sin(n))*.012,4.)+grown(u+vec2(cos(n)/asp,sin(n))*.045,6.);}
 c+=max(vec3(0.),halo*.125-.12)*.55*smoothstep(.2,.9,T);
 // we come out of the haze already moving
 if(k.y>0.){vec2 m=(u-.5)*(1.-.10*(1.-k.y))+.5;c=mix(c,pageB(m),k.y);}
 return c+drawBolt(u,L);}`,
  },
  /* ---- Posters: three colours, three passes of the press ---- */
  press: {
    name: 'Hot off the press', look: 'posters', H: 0.5, end: 3.0, wake: 0.0, knocks: [0.54, 1.0, 1.44, 1.62],
    dark: (T) => 0.6, k: (T) => [T, smooth(span(T, 1.52, 1.62)), 0, 0],
    motion: (T) => ({ spin: 0, tower: 1, letters: () => 1 }),
    frag: `vec3 when(int i){return i==0?vec3(.06,.54,1.):i==1?vec3(.58,1.,-1.):vec3(1.04,1.44,1.);}
 float line(int i,float R){vec3 w=when(i);float e=clamp((k.x-w.x)/(w.y-w.x),0.,1.);e=mix(e,e*e*(3.-2.*e),.55);return w.z>0.?mix(1.+R*1.3,-R*1.3,e):mix(-R*1.3,1.+R*1.3,e);}
 vec3 plate(vec2 u){float o=(1.-k.y);return vec3(pageB(u+vec2(.0028,-.0026)*o).r,pageB(u+vec2(-.0032,.002)*o).g,pageB(u+vec2(.0012,.004)*o).b);}
 vec3 dye(int i){return i==0?vec3(1.,.62,.01):i==1?vec3(.95,.035,.03):vec3(.012,.035,.62);}
 vec3 scene(vec2 u){float L=boltLight(u);if(T<0.)return night(pageA(u),L)+drawBolt(u,L);
 float R=asp>1.?.150:.095;vec3 paper=vec3(.90,.84,.70)*(.95+.07*fbm(u*vec2(asp,1.)*90.)),B=plate(u),c;
 int done=0;float fresh=9.,shade=0.;for(int i=0;i<3;i++){float y=line(i,R),d=(u.y-y)*when(i).z;if(k.x>when(i).x&&d>0.){done=i+1;fresh=d;}if(k.x>when(i).x&&k.x<when(i).y)shade=exp(-max(0.,abs(u.y-y+.018)-R)*18.);}
 // yellow stops blue light, red stops green, blue stops red: stacked, they are the whole picture
 float rag=(fbm(u*vec2(asp,1.)*46.)-.45)*.10*(1.-k.y);vec3 wet=clamp(B+rag*step(.02,B),0.,1.);
 if(done==0){float y=line(0,R),near=u.y-(y-R);vec2 p=u;p.y+=.03*exp(near*16.)*step(near,0.);c=night(pageA(p),L*.6);}
 else if(done==1)c=vec3(paper.r,paper.g*mix(.70,1.,smoothstep(0.,.6,wet.b)),min(paper.b,wet.b));else if(done==2)c=vec3(paper.r,min(paper.g,wet.g),min(paper.b,wet.b));else c=mix(min(wet,paper),pageB(u),k.y);
 if(done>0){c+=.10*exp(-fresh*7.)*(.5+.5*vn(vec2(u.x*asp*120.,u.y*9.)))*(1.-k.y);}
 c*=1.-.62*shade;
 for(int i=0;i<3;i++){vec3 w=when(i);if(k.x<w.x||k.x>w.y)continue;float y=line(i,R),d=(u.y-y)/R;
  c+=(hot*.6+.4)*exp(-abs(abs(d)-1.)*R*210.)*.55*step(1.,abs(d));
  if(abs(d)<1.){float a=asin(d),z=sqrt(1.-d*d);vec2 s=vec2(u.x,y-w.z*(3.14159*.5-a*w.z)*R);vec3 P=texture2D(b,abs(fract(s*.5+.5)*2.-1.)).rgb;float ch=i==0?P.b:i==1?P.g:P.r;
   vec3 m=mix(dye(i),dye(i)*.42+vec3(.02),smoothstep(.25,.45,ch));
   float side=min(u.x,1.-u.x)*asp;float steel=1.-step(.030,side);m=mix(m,vec3(.46,.46,.50)*(.75+.25*smoothstep(.0035,.005,abs(side-.024))),steel);
   float lit=.16+.95*max(0.,dot(vec2(d,z),normalize(vec2(.62,.78))));c=m*lit;
   float grit=.75+.5*vn(vec2(u.x*asp*70.,(a*R+y)*30.));c+=vec3(1.,.97,.92)*(.85*exp(-pow((d-.56)*9.,2.))+.20*exp(-pow((d+.42)*8.,2.)))*grit;c+=dye(i)*.5*pow(1.-z,3.);c*=smoothstep(1.,.985,abs(d))*.9+.1;}}
 return c+drawBolt(u,L);}`,
  },
  /* ---- Comic: the page is inked, a drawn bolt stabs it, and the noise bursts it open ---- */
  krakoom: {
    name: 'Krakoom', look: 'comic', H: 0.5, end: 3.3, wake: 0.92, bang: true, knocks: [0.24, 1.08],
    // everything moves in steps, twelve drawings a second
    dark: (T) => 0, k: (T) => { const s = Math.floor(T * 12) / 12, p = span(T, 0.22, 0.38); return [T, 0.36 * out(p, 3) + 0.06 * Math.sin(p * Math.PI) + (p > 0 ? 0.02 * s : 0), 3.2 * span(T, 1.08, 1.5) ** 1.7, T < 0.3 ? 0 : (0.35 + 0.65 * out(span(T, 0.3, 0.44), 3) + 0.22 * Math.sin(span(T, 0.32, 0.54) * Math.PI)) * (1 + 0.05 * span(T, 0.4, 1.05)) * (1 + 5 * span(T, 1.06, 1.36) ** 2)]; },
    motion: (T) => ({ spin: 0, tower: 1, letters: () => 1 }),
    frag: `uniform sampler2D bang;
 float beat(){return floor(max(T,0.)*12.);}
 // big shapes are redrawn only three times a second, so that nothing flickers
 float slow(){return floor(beat()/4.);}
 vec2 cell(float s){return fract(mat2(.7071,.7071,-.7071,.7071)*gl_FragCoord.xy/(float(textureSize(b,0).y)*s))-.5;}
 float dots(float v,float s){return step(length(cell(s)),sqrt(clamp(v,0.,1.))*.74);}
 /** How far inside a spiky star. Every spike has its own length, and they change with each drawing. */
 float star(vec2 q,float R,float n,float salt){float a=atan(q.y,q.x)/6.28318*n+salt,i=floor(a),f=fract(a);float s=h21(vec2(mod(i,n),salt+slow())),t=abs(f-.5)*2.;return R/mix(1./.66,1./(1.12+.62*s),1.-t)-length(q);}
 vec3 inked(vec2 u){vec3 p=pageA(u);float g=dot(p,vec3(.3,.6,.1));vec3 f=mix(p/max(max(p.r,max(p.g,p.b)),.02),vec3(1.),.10);f=mix(vec3(.01,.30,.85),f,smoothstep(.004,.03,g));return mix(f,f*.07,dots(1.-pow(max(g,0.),.45)*1.05,.0125));}
 vec3 scene(vec2 u){float L=boltLight(u);if(T<0.)return pageA(u)+drawBolt(u,L);
 vec2 q=(u-at)*vec2(asp,1.),mid=mix(at,vec2(.5,.52),.72);vec2 m=(u-mid)*vec2(asp,1.);float r=length(q),an=atan(q.y,q.x);vec3 K=vec3(.003),Y=vec3(1.,.745,0.),Rd=vec3(1.,.028,.022);
 vec3 c=inked(u+q/max(r,.01)*.012*sin(beat()*2.3)*exp(-T*3.)/vec2(asp,1.));
 // speed lines close in from the edges
 float n=floor(an/6.28318*150.),w=h21(vec2(n,slow()));c=mix(c,mix(K,vec3(1.),step(.72,fract(w*7.))),step(.42,w)*step(mix(1.25,.34,min(1.,T*3.))+.45*fract(w*13.),r)*step(.12+.3*fract(w*5.),fract(an/6.28318*150.)));
 // the bolt, as you'd draw one
 float s=(u.y-at.y)/(1.12-at.y),zig=s*3.2,f=fract(zig),saw=(f<.72?f/.72:1.-(f-.72)/.28)-.5;float x=(u.x-at.x)*asp-.34*s*s-saw*.16*smoothstep(0.,.25,s),wd=.014+.105*s;float tip=1.12-(1.12-at.y)*clamp(T/.085,0.,1.);
 float gone=step(T,1.08)*step(tip,u.y)*step(0.,s);float slope=1.35;c=mix(c,K,gone*step(abs(x+.02),(wd+.024*slope)));c=mix(c,mix(Y,vec3(1.),step(abs(x+.02),wd*.34)),gone*step(abs(x),wd));
 if(k.y>0.){float R=k.y*(asp>1.?1.:.74);vec2 z=m*vec2(asp>1.?.60:1.05,1.);c=mix(c,K,step(0.,star(z,R*1.34+.022,17.,1.)));c=mix(c,mix(Rd,Rd*.35,dots(smoothstep(.5,1.5,length(z)/R)*.8,.0125)),step(0.,star(z,R*1.34,17.,1.)));
  c=mix(c,K,step(0.,star(z,R+.014,15.,4.)));c=mix(c,mix(Y,vec3(1.,.25,.01),dots((length(z)/R-.45)*.95,.0125)),step(0.,star(z,R,15.,4.)));c=mix(c,vec3(1.),step(0.,star(z,R*.62,13.,7.)));}
 // it opens from the middle, and the new page is behind it
 if(k.z>0.){vec2 z=m*vec2(asp>1.?.8:1.,1.);float e=star(z,k.z,15.,9.);c=mix(c,K,step(-.16*min(1.,k.z*3.),e));c=mix(c,vec3(1.),step(-.135*min(1.,k.z*3.),e));c=mix(c,Y,step(-.085*min(1.,k.z*3.),e));c=mix(c,K,step(-.028,e));if(e>0.)c=pageB(u);}
 if(k.w>0.){vec2 j=(vec2(h21(vec2(beat(),1.)),h21(vec2(beat(),2.)))-.5)*.008;float wide=asp>1.?min(1.28,asp*.80):asp*.82;vec2 z=(m+j)/(wide*k.w)*vec2(1.,asp>1.?1800./760.:1.1);float tilt=.05;z+=vec2(-z.y,z.x)*tilt;z+=.5;if(in01(z)>.5){vec4 i=textureLod(bang,z,0.);float fade=1.-step(1.33,T);if(i.a>.01)c=mix(c,pow(i.rgb/i.a,vec3(2.2)),i.a*fade);}}
 return c+drawBolt(u,L)*step(T,.06);}`,
  },
  /* ---- Orbit: the page curls into a planet, and we fall towards its dawn ---- */
  liftoff: {
    name: 'New planet', look: 'orbit', H: 0.5, end: 3.7, wake: 1.0, mask: true, globe: true,
    dark: (T) => 0.45 * (1 - span(T, 0.1, 0.5)), k: (T) => [T, smooth(span(T, 0.06, 0.82)), smooth(span(T, 0.98, 1.72)), smooth(span(T, 1.5, 1.9))],
    motion: (T) => ({ born: out(span(T, 1.12, 2.3), 4), spin: (1 - out(span(T, 1.1, 2.7), 3)) * -TAU * 0.6, tower: 1, letters: () => 1, stagger: (i) => out(span(T, 1.16 + i * 0.035, 2.2 + i * 0.035), 4) }),
    // box: where the new outfit's own planet stands
    frag: `vec3 scene(vec2 u){float L=boltLight(u);if(T<0.)return night(pageA(u),L)+drawBolt(u,L);
 vec2 p=(u-.5)*vec2(asp,1.);float small=asp>1.?.31:.19,bend=k.y/small,R=1./max(bend,1e-3);vec2 o=vec2(0.,.0);
 // then the camera drops: the planet grows until its edge is the new horizon
 if(k.z>0.){R=small*pow(box.z/small,k.z);o=vec2(box.x*k.z,mix(small,box.y+box.z,k.z)-R);}
 vec2 q=p-o;float r=length(q),h=r-R;vec3 c;
 vec2 g=u*vec2(textureSize(b,0))/2.2;float s=h21(floor(g));c=vec3(.6,.72,1.)*step(.9975,s)*(.25+fract(s*577.)*.8)*smoothstep(0.,.05,h);
 float sun=mix(2.45,2.30,k.z);vec2 S=vec2(cos(sun),sin(sun))*R;float near=length(q-S)*mix(2.2,1.,k.z),day=mix(1.,exp(-near*1.25)*1.6+.10,k.y);
 c+=(vec3(.10,.36,1.)*exp(-max(0.,h)*26.*mix(1.8,1.,k.z))*day*1.05+vec3(.55,.80,1.)*exp(-abs(h)*190.)*day*1.1)*step(0.,h)*smoothstep(.3,.8,k.y);
 if(h<0.){vec3 n=vec3(q/R,sqrt(max(0.,1.-r*r/(R*R))));float turn=smoothstep(.45,1.8,k.x)*1.15,C=cos(turn),D=sin(turn);n.xz=mat2(C,-D,D,C)*n.xz;
  // the page is wrapped round it, mirrored where it runs out
  float th=acos(clamp(n.z,-1.,1.)),far=mix(1.,.50,k.y);vec2 w=(length(n.xy)>1e-4?normalize(n.xy):vec2(0.))*th*R/far;if(k.z>0.)w=(length(n.xy)>1e-4?normalize(n.xy):vec2(0.))*th*small/.50;
  if(k.y<.002)w=q;vec2 v=w/vec2(asp,1.)+.5;v=1.-abs(mod(v,2.)-1.);c=night(pageA(v),L);
  vec3 N=vec3(q/R,sqrt(max(0.,1.-r*r/(R*R))));float lamb=max(0.,dot(N,normalize(vec3(-.62,.60,.42))));vec3 lit=c*(lamb*1.35+.02);lit+=vec3(.05,.20,.62)*pow(1.-N.z,3.)*1.1;
  vec3 dusk=c*.03+vec3(.0015,.004,.012)+vec3(.05,.20,.62)*pow(1.-N.z,3.)*day*.55+vec3(.75,.42,.26)*exp(-near*4.2)*.3;
  c=mix(c,mix(lit,dusk,smoothstep(0.,.55,k.z)),k.y);c+=vec3(.55,.80,1.)*exp(-abs(h)*190.)*day*1.1*smoothstep(.3,.8,k.y);}
 c+=k.z*(vec3(1.,.95,.88)*(exp(-near*30.)*3.+exp(-near*8.)*.4)*smoothstep(-.075,.012,h+.02));
 // the name and the building are thrown up from it
 vec2 m=texture2D(mask,u).rg;vec3 B=pageB(u);c=mix(c,B,max(k.w,max(m.r,m.g)*step(.001,k.z)));
 return c+drawBolt(u,L);}`,
  },
  /* ---- the bolt becomes the ball: wherever it goes, the page flips over ---- */
  ricochet: {
    name: 'Ricochet', look: 'pinball', H: 0.5, end: 3.4, wake: 1.36, ball: true,
    dark: (T) => 0.72 * (1 - span(T, 1.3, 1.5)), k: (T, t, [x, y] = [0, 0]) => [T, span(T, 1.2, 1.56), x, y],
    motion: (T) => ({ spin: smooth(span(T, 0.3, 2.0)) * TAU, tower: out(span(T, 0.3, 2.0), 3), letters: (i) => out(span(T, 0.3 + i * 0.05, 1.9 + i * 0.03)) }),
    // box: columns, rows, size of the ball. seam: when each tile turns. path: where the ball meets a wall, and when
    frag: `uniform vec3 path[12];
 vec3 scene(vec2 u){float L=boltLight(u);vec2 n=box.xy,q=u*vec2(asp,1.),size=vec2(asp,1.)/n,me=floor(u*n);
 vec3 c=vec3(0.);float high=-9.,turned=0.,lamp=0.;vec2 at_=u;bool found=false;
 for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 id=me+vec2(float(i),float(j));if(id.x<0.||id.y<0.||id.x>=n.x||id.y>=n.y)continue;
  float when=texelFetch(seam,ivec2(int(id.x+id.y*n.x),0),0).r,go=clamp((k.x-when)/.40,0.,1.);go=go*go*(3.-2.*go);float an=go*3.14159,S=sin(an),C=cos(an);
  vec2 mid=(id+.5)*size,d=q-mid;float e=.20*S,den=C+d.y*S*1.7;if(abs(den)<1e-3)continue;float Y=d.y*(1.-e)/den,w=1.-e-Y*S*1.7,X=d.x*w;
  if(w<=0.||abs(X)>size.x*.5+1e-5||abs(Y)>size.y*.5+1e-5)continue;float z=e+Y*S*1.7;if(z<=high)continue;
  high=z;found=true;turned=step(C,0.);at_=(mid+vec2(X,turned>.5?-Y:Y))/vec2(asp,1.);lamp=exp(-max(0.,k.x-when-.16)*7.)*step(when+.16,k.x);
  vec2 rim=size*.5-abs(vec2(X,Y));float edge=1.-smoothstep(.0,.006,min(rim.x,rim.y));c=vec3(S,edge,C);}
 float S=c.x,edge=c.y,C=c.z;
 if(found){vec3 page=turned>.5?pageB(clamp(at_,0.,1.)):night(pageA(clamp(at_,0.,1.)),L);float sheen=pow(max(0.,S),3.)*.35;
  page=page*(1.-.45*S)+(hot*.4+.25)*sheen*(.4+.6*smoothstep(0.,1.,at_.y));page+=edge*(S*vec3(1.,.95,.85)*.9+lamp*(hot+.4)*.8);page+=lamp*hot*.14;c=page;}
 else c=hot*.012;
 // the live wire the ball leaves behind it
 if(k.y<1.){float wire=0.,near=9.;for(int i=0;i<11;i++){vec3 s=path[i],f=path[i+1];if(s.z>k.x||f.z<k.x-.34||f.z<=s.z)continue;vec2 v=f.xy-s.xy;float len=length(v);vec2 dir=v/len,r=q-s.xy;
   float from=clamp((k.x-.34-s.z)/(f.z-s.z),0.,1.)*len,to=clamp((k.x-s.z)/(f.z-s.z),0.,1.)*len,al=clamp(dot(r,dir),from,to),off=dot(r,vec2(-dir.y,dir.x)),old=clamp((k.x-(s.z+(f.z-s.z)*al/len))/.34,0.,1.);
   float jag=((vn(vec2(al*22.,floor(clock*24.)*3.7))-.5)*.050+(vn(vec2(al*75.,floor(clock*24.)*5.1))-.5)*.016)*smoothstep(0.,.12,old);
   float past_=max(0.,abs(dot(r,dir)-al));float dd=length(vec2(off-jag*step(past_,.001),past_));wire+=(1.-old)*(1.-old)*(exp(-dd*300.)*2.4+exp(-dd*34.)*.24);near=min(near,dd);}
  c+=wire*(hot*.75+.45)*(1.-k.y);
  // every wall it meets rings
  for(int i=1;i<11;i++){float age=k.x-path[i].z;if(path[i].z<=0.||age<0.||age>.4||path[i+1].z<=path[i].z)continue;float r=length(q-path[i].xy);c+=(hot*.8+.35)*(exp(-abs(r-age*1.1)*60.)*.9+exp(-r*16.)*.8)*(1.-age/.4)*(1.-age/.4);}}
 // the ball: chrome, and at the end big enough to swallow the screen
 if(k.x>.06){float grow=k.y*k.y*k.y,R=box.z*smoothstep(.06,.14,k.x)*(1.+grow*46.);vec2 o=mix(k.zw,vec2(asp*.5,.5),smoothstep(0.,1.,k.y)),d=(q-o)/R;float r=length(d),seen=1.-step(1.,k.y),calm=smoothstep(.72,1.,k.y);
  c*=1.-.55*exp(-max(0.,length((q-o-vec2(.012,-.02))/R)-1.)*2.6)*seen*(1.-k.y);c+=(hot*.9+.2)*exp(-max(0.,r-1.)*R*20.)*.5*seen*(1.-k.y);
  if(r<1.){vec3 N=vec3(d,sqrt(1.-r*r)),V=reflect(vec3(0.,0.,-1.),N);vec2 s=.5+.5*V.xy/(1.+max(V.z,-.6))*vec2(.9,.9);s=abs(fract(s*.5)*2.-1.);s=mix(1.-s,u,calm);
   vec3 env=calm>0.?pageB(s):textureLod(b,s,1.5).rgb*1.05+.02;float up=V.y;env=mix(env,vec3(.02,.018,.02),smoothstep(.10,-.05,up)*smoothstep(-.42,-.08,up)*.75*(1.-smoothstep(.2,.7,k.y)));env+=vec3(1.5)*(1.-smoothstep(.3,.8,k.y))*smoothstep(.62,.72,up)*smoothstep(.93,.84,up)*smoothstep(.75,.55,abs(V.x));env=env*mix(.82+.18*N.z,1.,calm)+.5*pow(1.-N.z,3.)*(1.-calm);
   env+=vec3(3.)*exp(-length(d-vec2(-.34,.42))*13.)*(1.-calm);c=mix(c,env,seen*smoothstep(1.,1.-.012/max(R,.02)*.35,r));}}
 return c+drawBolt(u,L)*step(k.x,.75);}`,
  },
};
/** Coming back to Clear Sky, which is a model on a clean sheet of paper. No lightning: the old page is screwed up into a ball and thrown away, and the model is put together again. */
export const CLEAR = {
  name: 'Fresh sheet', H: 0, end: 3.1, wake: 0, paper: true, dark: () => 0,
  k: (T) => [T, 0, 0, 0],
  motion: (T) => ({ spin: 0, tower: 1, letters: () => 1, rise: (i) => 1 - out(span(T, 0.75 + i * 0.05, 1.55 + i * 0.05), 4), day: smooth(span(T, 0.7, 2.6)) }),
  // box: where the ball is, its size, and how high it is above the paper
  frag: `vec3 scene(vec2 u){vec3 c=pageB(u);vec4 s=textureLod(mask,u,0.);
 // its shadow falls the same way as the model's
 float soft=0.;for(int i=0;i<12;i++){float a=float(i)*2.4,r=sqrt((float(i)+.5)/12.)*(.012+box.w*.05);soft+=textureLod(mask,u+(vec2(-.035,.040)*box.w*2.2+vec2(cos(a),sin(a))*r)/vec2(asp,1.),2.).a;}
 c*=mix(vec3(1.),vec3(.70,.68,.67),soft/12.*(1.-smoothstep(.9,1.6,box.w)));
 if(s.a>.002)c=mix(c,s.rgb*s.rgb/max(s.a*s.a,.0001),s.a);return c;}`,
};
