// Six ways for one bolt to change the outfit. Times are in seconds; `T` is the time since the bolt landed.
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
  /* ---- everything is pulled into one burning point, a breath of nothing, then it all comes out ---- */
  implode: {
    name: 'Implode', look: 'dust', H: 0.5, end: 3.3, wake: 0.45,
    dark: (T) => 0.75, k: (T) => [span(T, 0.04, 0.66) ** 2.6, T < 1.12 ? 0 : 0.02 + 2.7 * out(span(T, 1.12, 1.95), 2.2), span(T, 0.0, 0.6) * (1 - span(T, 1.12, 1.5)), span(T, 1.12, 1.9)],
    motion: (T) => ({ born: out(span(T, 1.1, 2.6), 5), spin: (1 - out(span(T, 1.1, 2.7), 4)) * -TAU, tower: 1, letters: () => 1, stagger: (i) => out(span(T, 1.12 + i * 0.03, 2.45 + i * 0.03), 5) }),
    frag: `vec3 scene(vec2 u){vec2 q=(u-at)*vec2(asp,1.);float r=length(q),L=boltLight(u);vec3 c=vec3(0.);
 if(k.x<1.){float g=k.x*2.6;for(int i=0;i<7;i++){float n=(float(i)+h21(u*999.))/7.,gg=g*(1.+n*.22*k.x),tw=k.x*2.4*exp(-r*1.6),w=r*(1.+gg/(r+.09));vec2 d=q/max(r,1e-4);d=mat2(cos(tw),sin(tw),-sin(tw),cos(tw))*d;vec2 s=at+d*w/vec2(asp,1.);vec3 p=ink(textureLod(a,s,0.).rgb,wa,s)*in01(s);c+=p;}c/=7.;
  float hotIn=exp(-r*(5.-3.*k.x))*k.x;c=night(c,L+k.x*.8*exp(-r*2.5))*(1.+hotIn*3.);c*=1.-smoothstep(.75,1.,k.x);}
 float pulse=1.+.25*sin(clock*70.)+.2*sin(clock*113.);
 float core=k.z*pulse;c+=core*(vec3(2.6)*exp(-r*(k.x<1.?46.:120.))+hot*exp(-r*(k.x<1.?9.:20.))*.9+(hot+.35)*exp(-abs(q.y)*330.)*exp(-abs(q.x)*3.6)*.9);
 if(k.y>0.){float e=k.y-r,n=exp(-abs(e)*11.)*(1.-k.w);vec2 s=u-q/max(r,1e-4)/vec2(asp,1.)*n*.10;
  float seen=smoothstep(0.,.05,e);c=mix(c,pageB(s)*(1.+2.*(1.-k.w)*exp(-r*2.)),seen);
  vec2 way=q/max(r,1e-4);float ray=pow(vn(way*5.+seed*3.),3.)+.6*pow(vn(way*15.+seed),4.);
  c+=(1.-k.w)*(1.-k.w)*(hot*ray*3.*exp(-abs(r-k.y*.6)*2.2)+hot*n*1.3+vec3(1.5)*exp(-abs(e)*70.)+vec3(1.2,1.15,1.1)*exp(-r*5.)*(1.-k.w));}
 return c+drawBolt(u,L);}`,
  },
  /* ---- the old page was glass all along ---- */
  shatter: {
    name: 'Shatter', look: 'glass', H: 0.5, end: 3.1, wake: 0.42, shards: true,
    dark: (T) => 0.8 * (1 - span(T, 0.4, 0.6)), k: (T) => [span(T, 0, 0.13), T, span(T, 0.44, 1.0), span(T, 0.44, 1.5)],
    motion: (T) => ({ spin: 0, tower: out(span(T, 0.45, 2.2)), letters: (i) => out(span(T, 0.45 + i * 0.05, 2.0 + i * 0.05)) }),
    frag: `vec3 scene(vec2 u){vec2 q=(u-at)*vec2(asp,1.);float r=length(q);vec3 c=pageB(u)*mix(.12,1.,smoothstep(0.,1.,k.z*1.7-r*.5));c+=hot*(1.-k.z)*exp(-r*3.)*k.z*3.;return c;}`,
    // each piece carries its bit of the old page with it
    shardVert: `attribute vec3 mid;attribute vec4 dice;attribute float rim;varying float vRim,vLit,vNear,vBack;varying vec2 vU;uniform float asp;uniform vec2 at;uniform vec4 k;
 mat3 rot(vec3 x,float n){float s=sin(n),c=cos(n);vec3 o=(1.-c)*x;return mat3(o.x*x+vec3(c,x.z*s,-x.y*s),o.y*x+vec3(-x.z*s,c,x.x*s),o.z*x+vec3(x.y*s,-x.x*s,c));}
 void main(){vec2 hit=(at*2.-1.)*vec2(asp,1.);vec2 away=mid.xy-hit;float far=length(away);float T=k.y,go=max(0.,T-.44-far*.09);
 // a hard kick, a moment of hanging in the air, then gravity
 float kick=1.-exp(-go*6.),fall=max(0.,go-.32);vec3 axis=normalize(dice.xyz-.5+1e-3);
 float hold=smoothstep(far*.10,far*.10+.06,T);float n=hold*(dice.w-.5)*.10+kick*(1.1+dice.w*2.2)+fall*(1.+dice.x*4.);
 vec3 p=rot(axis,n)*(position-vec3(mid.xy,0.));
 p+=vec3(mid.xy,0.);p.xy+=normalize(away+1e-3)*kick*(.16+.5*dice.y)/(1.+far*.4);p.z+=kick*(.25+dice.z*1.75);p.y-=fall*fall*(3.2+dice.x*2.4);p.z+=fall*dice.w*.8;
 vec3 N=rot(axis,n)*vec3(0.,0.,1.);vBack=N.z;vLit=pow(abs(dot(N,normalize(vec3(.35,.55,.75)))),26.);vNear=exp(-far*2.2);vRim=rim;vU=vec2(position.x/asp,position.y)*.5+.5;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    shardFrag: `varying float vRim,vLit,vNear,vBack;varying vec2 vU;void main(){float L=boltLight(vU);vec3 c=night(pageA(vU),L);
 float w=fwidth(vRim),line=1.-smoothstep(0.,1.6,vRim/w),lip=1.-smoothstep(0.,7.,vRim/w);vec2 q=(vU-at)*vec2(asp,1.);float grown=smoothstep(length(q)-.02,length(q),k.x*2.1);
 vec2 far=gl_FragCoord.xy/(vec2(textureSize(b,0)));vec3 seen=textureLod(b,vec2(1.-far.x,far.y)+vLit*.1,4.).rgb;c=mix(c,seen*.72+c*.12,step(vBack,0.));c+=seen*.10*smoothstep(.44,.6,k.y);
 c+=vLit*(vec3(.9)+hot*.5)*smoothstep(.3,.5,k.y)*.8;
 c+=grown*(line*(vec3(1.)+hot*.6)*(.28+2.6*exp(-k.y*4.)*vNear)+lip*lip*(hot*.12+.10)*(.25+vNear));
 gl_FragColor=vec4(max(finish(c+drawBolt(vU,L)*step(k.y,.5)),0.),smoothstep(0.,.9,vRim/w)*mix(1.,.72,step(vBack,0.)));
 #include <colorspace_fragment>
 }`,
  },
  /* ---- the tear-away dress ---- */
  tear: {
    name: 'Tear away', look: 'show', H: 0.55, end: 2.9, wake: 0.0, seam: true,
    dark: (T) => 0.86 * (1 - span(T, 0.4, 0.75) * 0.75), k: (T) => [T, span(T, 0.03, 0.34), span(T, 0.36, 1.25), Math.max(0, T - 0.36)],
    motion: (T) => ({ spin: smooth(span(T, 0.3, 1.7)) * TAU, tower: out(span(T, 0.4, 1.7), 3), letters: (i) => out(span(T, 0.4 + Math.abs(i - 3) * 0.06, 1.8)) }),
    frag: `float cut(float y){return texture2D(seam,vec2(y,.5)).r;}
 vec3 scene(vec2 u){float L=boltLight(u);
 // it gives way at the top first, and the cloth lags behind the hand that pulls it
 float go=max(0.,k.w-(1.-u.y)*.30),pull=k.y*.004+go*go*2.1;vec3 c=vec3(0.);float shade=1.,cover=0.;
 for(int i=0;i<2;i++){float s=i==0?-1.:1.;float slack=pull*.10;vec2 p=u;p.x-=s*pull;p.y+=pull*.16;float d=s*(p.x-cut(clamp(p.y,0.,1.)));
  float tight=smoothstep(0.,.25,go),fold=sin(d*34.+p.y*5.+seed)*.6+sin(d*71.-p.y*9.)*.4;p.x+=s*(fold*.0065*tight+d*tight*.25*min(1.,go*1.4));
  float fibre=(fbm(vec2(p.y*60.,s*7.))-.5)*.012+(vn(vec2(p.y*900.,s*3.))-.5)*.0035;
  float on=step(0.,d+fibre*tight);
  if(on>0.&&p.x>-.02&&p.x<1.02&&p.y<1.02){vec3 A=night(pageA(clamp(p,0.,1.)),L);float lit=cos(d*34.+p.y*5.+seed);A*=1.+tight*(lit*.5-.12);A+=hot*tight*pow(max(0.,lit),8.)*.05;
   float edge=1.-smoothstep(.0,.007+.006*tight,d+fibre);A=mix(A,vec3(.95,.92,.88)*(.25+.75*tight),edge*tight);c=A;cover=1.;}
  else{float gap=-(d+fibre);shade*=1.-.75*exp(-max(gap,0.)*16.)*tight*step(p.y,1.);}}
 if(cover<.5){float open=smoothstep(0.,.55,go);c=pageB(u)*mix(.35,1.,open)*shade;}
 float x=abs(u.x-cut(u.y))*asp;float hold=k.y*exp(-k.w*16.);c+=hold*(vec3(2.4)*exp(-x*300.)+hot*exp(-x*26.)*.75)*(.8+.35*vn(vec2(u.y*30.,clock*24.)));
 return c+drawBolt(u,L);}`,
  },
  /* ---- too hot to hold its shape ---- */
  melt: {
    name: 'Melt', look: 'mercury', H: 0.5, end: 3.2, wake: 0.35,
    dark: (T) => 0.7 * (1 - span(T, 0.9, 1.6)), k: (T) => [T, span(T, 0, 0.5), span(T, 0.35, 1.5), 1 - span(T, 1.3, 1.9)],
    motion: (T) => ({ spin: smooth(span(T, 0.2, 1.9)) * TAU, tower: out(span(T, 0.35, 2.0), 3), letters: (i) => out(span(T, 0.5 + i * 0.05, 2.1 + i * 0.03)) }),
    frag: `float sag(float x){float d=abs(x-at.x)*asp,n=vn(vec2(x*asp*5.+seed*9.,2.))*.7+vn(vec2(x*asp*13.+seed,5.))*.3;float go=max(0.,k.x-.12-d*.30-n*.34);return go*go*(1.15+n*1.1);}
 vec3 scene(vec2 u){float L=boltLight(u);float s=sag(u.x),e=.004,slope=(sag(u.x+e)-sag(u.x-e))/(2.*e*asp);
 float heat=k.y*k.w*exp(-abs(u.x-at.x)*asp*1.1);
 vec2 p=u;p.y+=s;p.x+=(vn(vec2(u.x*22.,u.y*7.+k.x*3.))-.5)*.05*smoothstep(0.,.3,s)+(vn(vec2(u.x*60.,u.y*40.-clock*6.))-.5)*.006*heat;
 float d=1.-p.y; // how far below the melting edge
 float steep=inversesqrt(1.+slope*slope);d*=steep;
 vec3 c;if(d>0.){float lens=exp(-d*26.);p.y=min(.999,p.y-lens*.05);c=night(pageA(clamp(p,0.,1.)),L);float wet=smoothstep(0.02,.35,s);
  c=mix(c,c*(vec3(.6)+hot*1.4),heat*.55);
  // a thick wet lip with a line of light along it
  float n=d/.034;float lip=step(n,1.)*wet;float bulge=sqrt(max(0.,1.-(1.-n)*(1.-n)));vec2 g=normalize(vec2(-slope,1.)*(1.-n)+1e-4);float spec=pow(max(0.,dot(normalize(vec3(g*(1.-min(n,1.)),bulge+.15)),normalize(vec3(-.35,.75,.55)))),22.);
  c=mix(c,c*(.45+.75*bulge),lip);c+=lip*spec*2.2;c+=wet*(hot*.8)*exp(-d*30.)*k.w*.7;
  float streak=vn(vec2(u.x*asp*42.,p.y*1.5));c*=1.+wet*(streak-.5)*.5;}
 else{c=pageB(u)*(1.-.45*exp(d*18.)*k.w);}
 vec2 q=(u-at)*vec2(asp,1.);c+=(hot*vec3(1.3,.8,.6))*exp(-length(q)*(9.-5.*k.y))*k.y*(1.-k.z)*1.1;
 return c+drawBolt(u,L);}`,
  },
  /* ---- house lights down, a shape in the dark, one spotlight ---- */
  lights: {
    name: 'Lights out', look: 'eclipse', H: 1.05, end: 4.0, wake: 0.75, mask: true, unlit: true,
    dark: (T) => 1, k: (T, t) => [t, T < 0 ? 0 : Math.exp(-T * 4.2) * span(T, 0, 0.03), T < 0.75 ? 0 : 0.86 + 0.14 * span(T, 0.8, 0.95), smooth(span(T, 1.5, 2.4))],
    motion: (T) => ({ spin: (1 - out(span(T, 0.6, 2.8), 3)) * -TAU * 0.5, tower: 1, letters: () => 1 }),
    frag: `vec3 scene(vec2 u){vec2 m=texture2D(mask,u).rg;float body=max(m.r,m.g);vec3 c=vec3(0.);
 if(T<0.){float bank=floor(u.x*3.),off=.10+bank*.17,on=1.-smoothstep(off,off+.05,t);vec3 A=pageA(u);c=A*(on+.10*exp(-max(0.,t-off)*7.)*vec3(1.,.6,.4)*(1.-on));return c+drawBolt(u,0.)*.6;}
 float L=boltLight(u);vec2 q=(u-at)*vec2(asp,1.);
 // the whole sky lights up behind it: all you get is the outline
 float cloud=.55+.75*fbm(u*vec2(asp,1.)*2.6+seed);float far=length(q*vec2(.75,1.));vec3 back=(vec3(1.,.90,.84)*exp(-far*3.2)*3.4+mix(hot,vec3(1.),.25)*exp(-far*1.5)*.75)*cloud*k.y+drawBolt(u,L);
 float halo=max(0.,textureLod(mask,u,4.).r-0.)*(1.-body);c=back*(1.-body*.998)+hot*halo*k.y*.5;
 if(k.z>0.){float y=1.04-u.y,wide=.035+y*.30,x=(u.x-box.x)*asp+0.*y;float beam=smoothstep(wide,wide*.62,abs(x));vec2 f=vec2(x,(u.y-(box.z-.02))*3.1);float pool=smoothstep(.46,.30,length(f));
  float lit=clamp(max(beam*smoothstep(box.z-.12,box.z+.02,u.y),pool),0.,1.);
  vec3 B=pageB(u);float see=mix(lit*k.z,1.,k.w);c=c*(1.-see)+B*see;
  float dust=.75+.5*vn(u*vec2(asp,1.)*vec2(16.,9.)+vec2(clock*.3,-clock*.2));c+=(1.-k.w)*k.z*(vec3(1.,.93,.84)*beam*smoothstep(box.z-.10,box.z+.03,u.y)*dust*(.13+.30*exp(-y*3.4))*(1.-m.r*.6)+vec3(1.,.93,.84)*pool*.10*(1.-m.r));
  c+=(1.-k.w)*k.z*vec3(2.2)*exp(-length((u-vec2(box.x,1.03))*vec2(asp,1.))*16.);
  // the light rakes across the building so its shape is never lost
  c+=(1.-k.w)*k.z*m.r*beam*(.10+.10*smoothstep(box.z,box.y,u.y))*vec3(1.,.9,.8);}
 return c;}`,
  },
};
/** No bolt for good weather: the light just opens again. */
export const CLEAR = {
  name: 'Clear', H: 0, end: 2.1, wake: 0, dark: () => 0, k: (T) => [2.6 * smooth(span(T, 0, 1.1)), span(T, 0, 1.1), 0, 0],
  motion: (T) => ({ spin: 0, tower: out(span(T, 0, 1.8)), letters: (i) => out(span(T, i * 0.04, 1.8)) }),
  frag: `vec3 scene(vec2 u){vec2 q=(u-at)*vec2(asp,1.);float e=k.x-length(q);vec3 c=mix(pageA(u),pageB(u),smoothstep(0.,.35,e));return c+hot*exp(-abs(e-.17)*7.)*(1.-k.y)*.5*step(.001,k.x);}`,
};
