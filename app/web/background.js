const Background = (() => {
  const HEAD = `precision highp float;
uniform vec2 r; uniform float t,bass,mid,alpha; uniform vec3 c0,c1,c2,c3,g0,g1;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.55;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.45;}return s;}
vec3 pal(float a,float b){vec3 c=mix(c0,c1,smoothstep(.25,.6,a));c=mix(c,c2,smoothstep(.5,.85,b));return mix(c,c3,smoothstep(.55,.9,a*b*1.7));}
vec3 scene(vec2 q){`;
  const TAIL = `}
void main(){vec2 q=(gl_FragCoord.xy-.5*r)/r.y;vec3 o=scene(q);
  o*=1.-.32*dot(q*vec2(.62,.9),q*vec2(.62,.9)); o+=(h(gl_FragCoord.xy+fract(t)*61.)-.5)*.022; gl_FragColor=vec4(o,alpha);}`;
  const SCENERY = {
    mist: `vec2 p=q*vec2(.75,1.25); float a=fb(p+vec2(t*.018,-t*.012)); float b=fb(p*1.2+a*1.1+vec2(-t*.014,t*.01));
    vec3 c=pal(a,b)*(.95+.4*smoothstep(.5,-.5,q.y)+bass*.06); return c;`,
    liquid: `vec2 p=q*1.15; vec2 v=vec2(fb(p+t*.05),fb(p+vec2(5.2,1.3)-t*.045)); vec2 u=vec2(fb(p+2.4*v+vec2(1.7,9.2)+t*.03),fb(p+2.4*v+vec2(8.3,2.8)));
    float f=fb(p+2.2*u); vec3 c=pal(f*1.05,u.x*1.1); c+=c2*smoothstep(.55,.95,u.y)*(.25+mid*.35+bass*.25); return c;`,
    fields: `vec2 p=mat2(.906,-.423,.423,.906)*q; float a=p.x*.9+.35*sin(p.y*2.2+t*.35)+.16*fb(p*1.5+t*.08)-.1;
    float e=.004; vec3 c=mix(c0*1.25,c1*1.2,smoothstep(-e,e,a-.02)); c=mix(c,c2*1.05,smoothstep(-e,e,a-.52-bass*.05)); 
    vec2 g=p*46.; float d=length(fract(g)-.5); float s=(.12+.34*smoothstep(-.75,.35,p.y+.3*sin(t*.2)))*(.62+bass*.55);
    c=mix(c,c*.72,smoothstep(s,s-.09,d)); return c;`,
    brick: `vec2 b=q*vec2(9.,20.); b.x+=.5*mod(floor(b.y),2.); vec2 id=floor(b),f=fract(b);
    float edge=smoothstep(0.,.05,f.x)*smoothstep(1.,.95,f.x)*smoothstep(0.,.1,f.y)*smoothstep(1.,.9,f.y);
    float tone=.55+.45*h(id)+.25*(n(q*60.)-.5); vec3 wall=mix(vec3(.05),vec3(.17)+c0*.25,edge)*tone;
    vec2 k=q*vec2(.8,1.5)-vec2(.0,.06); float l=exp(-dot(k,k)*2.6);
    vec3 c=wall*.55+wall*g0*l*(1.9+bass*1.9)+wall*g1*exp(-dot(q-vec2(.75,-.35),q-vec2(.75,-.35))*3.)*1.6; return c;`,
    sun: `float hz=-.14; vec3 c;
    if(q.y>hz){
      float up=(q.y-hz)/.64; c=mix(mix(c1,g1,.35)*.95,c0*.45,smoothstep(0.,.75,up)); vec2 s=q-vec2(.0,.1); float d=length(s);
      float cut=step(.0,sin((s.y+.02)*88.)+mix(-1.2,1.5,smoothstep(-.24,.14,s.y)));
      float disc=smoothstep(.302,.298,d)*cut; c=mix(c,mix(g1,g0,smoothstep(-.25,.25,s.y))*.84,disc); c+=g0*exp(-max(0.,d-.3)*7.)*(.13+bass*.16);
      c+=step(.9975,h(floor(gl_FragCoord.xy/2.)))*smoothstep(.2,.7,up)*(1.-smoothstep(.302,.298,d))*.6;
    } else {
      float z=.16/(hz-q.y+.004); vec2 p=vec2(q.x*z*5.,z*5.+t*1.1); vec2 a=abs(fract(p)-.5); float px=z*5./r.y*2.;
      float ln=max(smoothstep(.5-.03-px,.5,a.x),smoothstep(.5-.05-px*z*3.,.5,a.y)); float fade=exp(-z*.32);
      c=c0*.32+g1*ln*fade*(.8+bass*.7)+g1*.35*exp(-(hz-q.y)*16.);
    } return c;`,
    // focus lines rushing at the middle, redrawn a few times a second like hand animation
    speed: `float d=length(q*vec2(.75,1.)); vec2 a=normalize(q+1e-4); float k=floor(t*8.);
      float s=n(a*17.+k*3.7)*.6+n(a*41.-k*5.1)*.4; float ln=smoothstep(.56,.72,s)*smoothstep(.3-bass*.07,.85,d);
      vec3 c=mix(c0*.75,c1*.8,smoothstep(.9,.1,d)); c+=g0*exp(-d*d*7.)*(.1+bass*.3); return mix(c,mix(g0,vec3(1),.45),ln*.72);`,
    // manga page: paper, screentone and ink bursts
    ink: `vec3 paper=vec3(.9,.89,.86),ink=vec3(.055,.05,.06); vec2 a=normalize(q-vec2(.12,.02)); float d=length((q-vec2(.12,.02))*vec2(.62,1.)); float k=floor(t*5.);
      float s=n(a*23.+k*2.3)*.55+n(a*61.+k)*.45; float ln=smoothstep(.5,.54,s+smoothstep(.45,1.1,d)*.22-.06)*smoothstep(.36,.42,d+bass*.05);
      vec2 p=mat2(.707,-.707,.707,.707)*q*62.; float dt=length(fract(p)-.5); float sh=.5*smoothstep(-.2,.75,-q.y+.5*q.x+.12*sin(t*.2));
      vec3 c=mix(paper,mix(ink,c1,.35),smoothstep(sh,sh-.1,dt)*.85); return mix(c,ink,ln);`,
    // big summer sky with towering clouds and light shafts
    sky: `float y=q.y+.5; vec3 c=mix(mix(g0,vec3(1.,.93,.85),.45)*.72,c1*1.15,smoothstep(.02,.62,y)); c=mix(c,c0*1.1,smoothstep(.5,1.1,y));
      vec2 s=q-vec2(.42,.2); float d=length(s); c+=mix(g0,vec3(1),.5)*(exp(-d*7.)*.6+exp(-d*2.2)*.2);
      for(int i=0;i<3;i++){float f=float(i); vec2 p=q*vec2(1.5+f*.5,2.6+f*.6)+vec2(t*(.012+.01*f)+f*9.,f*3.); float b=fb(p+fb(p*1.8)*.5); float m=smoothstep(.52,.66,b+(.18-f*.07-q.y)*.42);
        float lit=smoothstep(-.14,.2,b-fb(p+vec2(.1,.2))); c=mix(c,mix(c1*.8+.06,mix(g0,vec3(1.,.96,.92),.7)*.84,.25+.75*lit),m*.82);}
      float ra=n(normalize(s)*9.+t*.05); c+=smoothstep(.45,.9,ra)*exp(-d*1.5)*.16*(1.+bass); return c*.84;`,
    // red-lit smoke for phonk
    smoke: `vec2 p=q*1.5; float a=fb(p+vec2(0,-t*.12)+fb(p*1.7-t*.06)*1.4); float b=fb(p*2.2-vec2(t*.05,t*.2)+a*2.);
      vec3 red=mix(g0,vec3(1.,.08,.06),.55); vec3 c=vec3(.018,.012,.016)+red*pow(a*b*1.55,2.2)*(1.1+bass*1.7); float d=length(q*vec2(.8,1.2)); c+=red*exp(-d*d*5.)*(.05+bass*.2);
      c*=.86+.14*step(.5,fract(gl_FragCoord.y*.25)); return c;`,
    // city grid seen from above, with traffic
    grid: `vec2 p=mat2(.94,.34,-.34,.94)*q*9.; vec3 c=c0*.32; vec2 f=abs(fract(p)-.5); float px=9./r.y*1.5; vec2 e=smoothstep(.5-px*1.6,.5-px*.2,f);
      c+=c1*.4*max(e.x,e.y); vec2 id=floor(p); float b=h(id); c+=mix(g1,g0,step(.5,b))*step(.86,b)*(.07+.16*smoothstep(.0,1.,sin(t*1.4+b*40.)))*(1.+bass);
      float ry=floor(p.y+.5),rx=floor(p.x+.5); float tx=fract(p.x*.08-t*(.1+.16*h(vec2(ry,1.)))+h(vec2(ry,3.))),ty=fract(p.y*.09+t*(.08+.14*h(vec2(rx,2.)))+h(vec2(rx,5.)));
      c+=g0*e.y*pow(tx,14.)*1.5+g1*e.x*pow(ty,14.)*1.5; float sc=fract(q.y*.8+t*.11); c+=g1*smoothstep(.985,1.,sc)*.16; return c;`,
    // melted chrome with an oil-slick sheen
    chrome: `vec2 p=q*1.25+vec2(t*.03,-t*.02); p+=.7*vec2(fb(p*.9+3.),fb(p*.9+11.)); vec2 e=vec2(.02,0); float a=fb(p); vec2 g=vec2(fb(p+e)-a,fb(p+e.yx)-a)/e.x;
      float sh=.5+.5*sin(a*15.+g.x*2.2+g.y*1.4); vec3 ir=.5+.5*cos(6.283*(a*1.5+g.x*.22+vec3(.0,.18,.36))+1.5);
      vec3 c=mix(mix(c1,g1,.45)*.8,mix(g0,g1,.5+.5*sin(a*9.+g.y)),sh); c=mix(c,ir,.16); c+=pow(sh,7.)*(.42+bass*.3); return c*.7;`,
    // an oversized moon behind drifting cloud
    moon: `vec3 c=mix(c1*.72,c0*.42,smoothstep(-.5,.45,q.y)); vec2 s=q-vec2(.3,.06); float d=length(s),R=.33; vec3 m=mix(mix(g0,vec3(1.,.93,.84),.62),g0,.2);
      float cr=fb(s*6.+4.)*.6+fb(s*15.)*.25; float disc=smoothstep(R,R-.006,d); c+=m*exp(-max(d-R,0.)*4.2)*(.3+bass*.14)*(1.-disc); c=mix(c,m*(.62+.38*smoothstep(.62,.3,cr)),disc*.92);
      c+=step(.9982,h(floor(gl_FragCoord.xy/2.)))*(1.-disc)*smoothstep(-.1,.5,q.y)*.6;
      float f=fb(vec2(q.x*1.3+t*.02,q.y*6.5)); float b=smoothstep(.5,.78,f)*smoothstep(.35,-.25,q.y); return mix(c,mix(c1,m,.25)*.62,b*.8);`,
    // hyperspace
    warp: `float d=length(q)+1e-3,a=atan(q.y,q.x)/6.2832; vec3 c=c0*.22+mix(g1,g0,.5)*exp(-d*5.)*(.2+bass*.45);
      for(int i=0;i<4;i++){float f=float(i),N=70.+f*46.; float id=floor(a*N); float w=mod(id,N); float hh=h(vec2(w,f*7.+1.)); float z=fract(hh+t*(.22+.12*hh)); float R0=z*z*1.5+.015,L=.05+z*z*.42*(1.+bass*.6);
        float x=abs(fract(a*N)-.5); float s=smoothstep(.5,.05,x)*smoothstep(R0-L,R0,d)*step(d,R0)*step(.5,h(vec2(w,f+31.))); c+=mix(mix(g0,g1,hh),vec3(1),.35)*s*(.25+z)*1.1;}
      return c;`,
    // city lights through a wet window
    bokeh: `vec2 p=q; float col=floor(q.x*26.); float run=fract(h(vec2(col,1.))+t*(.03+.05*h(vec2(col,2.)))); float dy=q.y+.5-(1.-run)*1.3; float tr=smoothstep(.5,.1,abs(fract(q.x*26.)-.5))*smoothstep(0.,.02,dy)*smoothstep(.5,.0,dy)*step(.55,h(vec2(col,4.)));
      p+=tr*vec2(.05,-.09)*sin(vec2(q.y*40.,q.x*50.)); vec3 c=mix(c1*.5,c0*.3,smoothstep(-.4,.5,p.y));
      for(int i=0;i<26;i++){float f=float(i); vec2 s=vec2((h(vec2(f,1.))-.5)*2.1,-.42+.62*pow(h(vec2(f,2.)),1.6)); float R=.035+.075*h(vec2(f,3.)); float d=length(p-s); float tw=.65+.35*sin(t*(.3+h(vec2(f,5.)))+f);
        vec3 k=mix(mix(g0,g1,h(vec2(f,4.))),vec3(1.,.72,.4),.35*step(.5,h(vec2(f,6.)))); c+=k*tw*(smoothstep(R,R-.012,d)*.42+smoothstep(.01,0.,abs(d-R+.006))*.16+exp(-d*d*60.)*.07);}
      return c*(.92+tr*.35);`,
    // folds of satin
    silk: `vec2 p=mat2(.8,.6,-.6,.8)*q; float a=fb(p*vec2(.9,.5)+vec2(t*.02,-t*.015)); float w=p.x*6.5+a*8.5+sin(p.y*1.7+t*.09)*1.3; float s=.5+.5*sin(w),e=.5+.5*sin(w+.75); float w2=w*2.3+fb(p*2.)*3.; float s2=.5+.5*sin(w2);
      vec3 k=mix(c1,c2,.45); vec3 c=mix(c0*.12,k,pow(s,1.7)); c*=.78+.34*s2; c+=mix(k,g0,.55)*(pow(e,9.)*.42+pow(s2*e,7.)*.25)*(1.+bass*.35); return c*.9;`,
    // energy flames climbing around the middle
    aura: `float f=fb(vec2(q.x*3.,q.y*1.7-t*1.1)+fb(q*4.-vec2(0,t*.8))*.7); float body=exp(-q.x*q.x*4.2); float e=smoothstep(.42,1.12,f+body*.6-q.y*.3-.08);
      vec3 c=mix(c0*.18,c1*.45,body); c+=g0*pow(e,1.4)*(.75+bass*.8); c+=vec3(1.,.95,.85)*smoothstep(.62,1.,e)*.35; float k=floor(t*2.5);
      for(int i=0;i<2;i++){float s=float(i)*2.-1.; float b=abs(q.x-s*(.42+.2*h(vec2(k,s)))-(fb(vec2(q.y*4.5,k*3.+s))-.5)*.5); c+=mix(g1,vec3(1),.6)*(.0022/(b+.0016))*step(.45,h(vec2(k,s+4.)))*.8;} return c*.85;`,
    // ink-wash mountains on washi paper under a red sun
    sumi: `vec3 paper=vec3(.87,.84,.77)+.05*(fb(q*9.)-.5)+.03*(n(q*vec2(40.,160.))-.5),ink=vec3(.07,.07,.085); vec3 c=paper; float d=length(q-vec2(.5,.2)); c=mix(c,mix(vec3(.78,.13,.09),g0,.2),smoothstep(.135,.13,d)*(.84+.2*fb(q*11.)));
      for(int i=0;i<4;i++){float f=float(i); float rg=-.02-f*.115+.3*(fb(vec2(q.x*(1.5+f*.45)+f*13.+t*.006,f*5.))-.42); float in_=rg-q.y; float wash=smoothstep(0.,.006,in_)*exp(-in_*(6.5-f*.7)); c=mix(c,ink,wash*(.3+f*.19)*(.75+.5*n(q*vec2(14.,5.)+f)));}
      float m=fb(q*vec2(1.6,6.)+vec2(t*.03,0)); return mix(c,paper,smoothstep(.5,.8,m)*.55*smoothstep(.2,-.3,q.y));`,
    // the moment after the sword is drawn
    slash: `vec2 p=mat2(.9,.436,-.436,.9)*q; vec3 c=c0*.2+c1*.22*fb(p*vec2(1.,3.)); float s=n(vec2(p.x*1.1-t*3.2,p.y*46.)); c+=mix(g1,g0,.5)*smoothstep(.72,1.,s)*.3*smoothstep(.02,.3,abs(p.y));
      float w=.013*smoothstep(1.05,.0,abs(p.x))*(1.+bass*1.2); float y=abs(p.y+.05*p.x*p.x-.01); c+=g0*exp(-y*13.)*(.3+bass*.4); c+=mix(g0,vec3(1),.8)*smoothstep(w,w*.35,y); float pt=smoothstep(.93,1.,n(p*vec2(30.,60.)-vec2(t*2.,0.)))*exp(-y*7.); return c+g0*pt*1.4;`,
    // a turning sorcery circle
    circle: `vec2 p=q-vec2(.06,.0); float d=length(p); vec3 c=mix(c1*.32,vec3(.008,.006,.014),smoothstep(0.,.9,d))*(.8+.5*fb(q*2.4+t*.04)); float a=atan(p.y,p.x)/6.2832; float L=0.; float px=1.6/r.y;
      for(int i=0;i<5;i++){float R=.17+float(i)*.068+step(3.5,float(i))*.02; L+=smoothstep(px*1.7,0.,abs(d-R));}
      float r1=t*.05; vec2 u=mat2(cos(r1),-sin(r1),sin(r1),cos(r1))*p; float T1=max(abs(u.x)*.866+u.y*.5,-u.y),T2=max(abs(u.x)*.866-u.y*.5,u.y); L+=smoothstep(px*1.8,0.,abs(T1-.153))+smoothstep(px*1.8,0.,abs(T2-.153)); L+=smoothstep(px*1.8,0.,abs(T1-.085));
      float g=fract(a-t*.012)*72.; vec2 id=vec2(floor(g*4.),floor((d-.316)*150.)); L+=step(.316,d)*step(d,.366)*step(.52,h(id+floor(g)*7.))*step(.16,fract(g))*step(fract(g),.84)*.8;
      float g2=fract(a+t*.02)*120.; L+=step(.385,d)*step(d,.41)*step(.55,fract(g2))*.8; float g3=fract(a+t*.03)*12.; L+=smoothstep(px*2.,0.,abs(length(vec2((fract(g3)-.5)*.262,d-.5))-.022))*.9;
      c+=mix(g0,vec3(1),.25)*L*(.42+bass*.55)*smoothstep(.05,.26,d+.12); c+=g0*exp(-abs(d-.33)*9.)*(.09+bass*.22); return c;`,
    // open sea on a bright afternoon
    sea: `float hz=-.05; vec3 sky=mix(mix(g0,vec3(1.,.95,.88),.6)*.86,mix(c1,vec3(.2,.45,.8),.35)*1.25,smoothstep(-.05,.5,q.y)); vec2 s=vec2(.38,.17); vec3 c;
      if(q.y>hz){c=sky; float b=fb(vec2(q.x*2.2+t*.014,q.y*5.+3.)); float m=smoothstep(.5,.68,b+(.12-abs(q.y-.1))*.5); c=mix(c,vec3(1.,.96,.92)*.86,m*.7); c+=mix(g0,vec3(1),.6)*(exp(-length(q-s)*9.)*.8);}
      else{float z=.09/(hz-q.y+.012); vec2 p=vec2((q.x-s.x)*z*7.,z*9.+t*.55); float wv=fb(p*vec2(.7,1.)); c=mix(sky*.62,mix(c1,vec3(.05,.3,.45),.45)*.75,smoothstep(0.,.3,hz-q.y)); c+=.1*(wv-.5);
        float gl=smoothstep(.62,.95,n(p*vec2(6.5,4.6)+vec2(0,t*.6))); c+=mix(g0,vec3(1.,.97,.9),.7)*gl*exp(-abs(q.x-s.x)*(2.2+3.*(hz-q.y)))*(.9+bass*.4);} return c*.86;`,
    // cockpit radar with hazard tape
    radar: `vec2 p=q-vec2(.06,0.); float d=length(p),a=atan(p.y,p.x)/6.2832,px=1.6/r.y; vec3 c=c0*.2; vec2 g=abs(fract(q*11.)-.5); c+=c1*.26*max(smoothstep(.5-px*11.,.5,g.x),smoothstep(.5-px*11.,.5,g.y));
      float L=0.; for(int i=1;i<5;i++)L+=smoothstep(px*1.8,0.,abs(d-float(i)*.105)); L+=(smoothstep(px*1.5,0.,abs(p.x))+smoothstep(px*1.5,0.,abs(p.y)))*step(d,.44); L+=step(.425,d)*step(d,.445)*step(.7,fract(a*90.));
      float sw=pow(fract(a+t*.13),7.)*step(d,.42); c+=g0*(L*.34+sw*(.42+bass*.3)); for(int i=0;i<5;i++){float f=float(i); vec2 b=(vec2(h(vec2(f,1.)),h(vec2(f,2.)))-.5)*.6; float ba=atan(b.y,b.x)/6.2832; c+=g1*smoothstep(.013,.006,length(p-b))*pow(fract(ba+t*.13+.5+.5),2.)*1.3;}
      float e=abs(q.y); float hz=step(.462,e); c=mix(c,mix(vec3(.02),g0*.8,step(.5,fract((q.x+q.y)*7.+t*.12*sign(q.y)))),hz); return c;`,
    // soft-focus dream with light orbs and lace
    dream: `vec3 pk=mix(g0,vec3(1.,.78,.86),.55); vec3 c=mix(pk*.86,mix(g1,vec3(.82,.76,1.),.55)*.8,smoothstep(-.4,.5,q.y+.35*sin(q.x*1.6+t*.12))); c+=.12*(fb(q*2.+t*.05)-.4);
      for(int i=0;i<16;i++){float f=float(i); vec2 s=vec2((h(vec2(f,1.))-.5)*2.,fract(h(vec2(f,2.))+t*.018*(1.+h(vec2(f,4.))))*1.3-.65); float R=.04+.11*h(vec2(f,3.)); float d=length(q-s); c+=vec3(1.,.95,.97)*(smoothstep(R,R-.02,d)*.07+smoothstep(.012,0.,abs(d-R+.01))*.09);}
      vec2 l=vec2(fract(q.x*9.)-.5,(abs(q.y)-.47)*9.); float lace=smoothstep(.46,.44,length(l)); lace*=1.-smoothstep(.13,.1,length(l+vec2(0.,.16))); c=mix(c,vec3(1.,.97,.98)*.93,max(lace,step(.47,abs(q.y)))*.9); return c*(.82+bass*.05);`,
    // mid-episode bumper: hard diagonal colour
    bumper: `vec2 p=mat2(.88,-.475,.475,.88)*q; float x=p.x*1.7-t*.09; float i=floor(x),f=fract(x); float k=mod(i,3.); vec3 A=mix(g0*.85,c1*1.25,step(.5,k)); A=mix(A,g1*.72,step(1.5,k)); vec3 c=A;
      vec2 g=p*30.; float dt=length(fract(g)-.5); c=mix(c,c*.74,smoothstep(.42*f+.03,.42*f-.04,dt)); c=mix(c,vec3(.97),smoothstep(.985,.99,f)); vec2 s=q-vec2(.56,.18); float a=atan(s.y,s.x)+t*.25; float R=.2+bass*.03; float k2=abs(mod(a+.6283,1.2566)-.6283); vec2 sv=vec2(cos(k2),sin(k2))*length(s); float st=-.66*sv.y-.247*(sv.x-R); c=mix(c,vec3(.97),smoothstep(0.,.003,st)); return c*.86;`,
    // walking through a tunnel of shrine gates
    gates: `vec3 fog=mix(c1*.55,g0*.4,.35); vec3 c=mix(fog*1.3,c0*.4,smoothstep(0.,.75,length(q-vec2(0.,-.02)))); float ph=fract(t*.16);
      for(int i=0;i<9;i++){float z=9.6-float(i)-ph; float s=1.12/z; vec2 p=(q-vec2(.05*sin(z*.5+t*.08),-.05+.012*z))/s; float x=abs(p.x);
        float m=step(abs(x-.62-.02*(.4-p.y)),.05)*step(p.y,.42); m=max(m,step(abs(p.y-.29),.03)*step(x,.76)); float cu=.05*p.x*p.x; m=max(m,step(abs(p.y-.44-cu),.04)*step(x,.86)); float cap=step(abs(p.y-.497-cu),.02)*step(x,.92); m=max(m,step(x,.035)*step(abs(p.y-.36),.05));
        float near=smoothstep(9.,1.2,z); vec3 v=mix(vec3(.78,.15,.07),g0*.8,.18)*(.62+.38*smoothstep(-.7,.4,p.y))*(1.-.35*smoothstep(.0,.05,x-.62)); vec3 k=mix(fog*1.2,v,near); c=mix(c,k,m); c=mix(c,mix(fog,vec3(.05,.03,.04),near),cap);}
      float m=fb(vec2(q.x*2.+t*.05,q.y*5.)); c=mix(c,fog*1.4,smoothstep(.45,.9,m)*smoothstep(.0,-.5,q.y)*.7); return c*(.86+bass*.1);`,
    // concert: beams, haze and a crowd of light sticks
    stage: `vec3 c=c0*.22+c1*.35*smoothstep(-.5,.5,q.y)*fb(q*2.+t*.08); for(int i=0;i<7;i++){float f=float(i); vec2 o=vec2(-.9+f*.3,.58); float an=.55*sin(t*.55+f*1.9); vec2 dr=vec2(sin(an),-cos(an)); vec2 v=q-o; float al=dot(v,dr),pr=abs(dot(v,vec2(dr.y,-dr.x))); float w=.012+al*.075; c+=mix(g0,g1,mod(f,2.))*smoothstep(w,0.,pr)*exp(-al*1.5)*step(0.,al)*(.34+bass*.4);}
      for(int j=0;j<4;j++){float f=float(j); float N=20.+(3.-f)*7.; float x=q.x*N+f*.37; float id=floor(x); float hh=h(vec2(id,f)); float y=-.27-f*.062+.018*sin(t*3.2+hh*2.+id*.3)+.02*hh+bass*.012; vec2 p=vec2((fract(x)-.5)/N+.004*sin(t*3.2+hh*2.),q.y-y); float hd=smoothstep(.0155+.004*f,.0145+.004*f,length(vec2(p.x,q.y-y+.05+.006*f)*vec2(1.,.85))); float bd=step(q.y,y-.058-.006*f); c=mix(c,vec3(.012,.01,.02),max(hd,bd*.96));
        float st=length(vec2(p.x,max(abs(p.y)-.014,0.))); vec3 k=mix(g0,g1,step(.5,hh)); c+=k*(smoothstep(.0042,.002,st)*.9+exp(-st*85.)*.3)*step(.25,hh);} return c;`,
    // tower blocks after midnight, with a train going by
    skyline: `vec3 c=mix(mix(c2,g1,.3)*.8,c0*.55,smoothstep(-.25,.5,q.y)); c+=step(.998,h(floor(gl_FragCoord.xy/2.)))*smoothstep(.05,.5,q.y)*.5;
      for(int l=0;l<3;l++){float f=float(l); float N=7.+(2.-f)*4.; float x=q.x*N+f*5.3+t*.012*(f+1.); float id=floor(x),u=fract(x); float H=-.33+(.62-f*.17)*h(vec2(id,f+2.)); float gap=.03+.1*h(vec2(id,f+9.)); float m=step(q.y,H)*step(gap,u)*step(u,1.-gap*.4); vec3 b=mix(mix(c1,g1,.2)*.42,c0*.16,.35+f*.32);
        vec2 w=vec2(u*7.,(q.y+.5)*(34.+f*-6.)); vec2 wi=floor(w); vec2 wf=fract(w); float lit=step(.6+.1*f,h(wi+id*13.+f*31.+floor(t*.05+h(wi)*9.)))*step(.22,wf.x)*step(wf.x,.78)*step(.25,wf.y)*step(wf.y,.72)*step(q.y,H-.02); b+=mix(vec3(1.,.8,.5),mix(g0,vec3(1),.3),h(wi+3.))*lit*(.35+.3*f); c=mix(c,b,m);
        float an=step(abs(u-.55),.012)*step(q.y,H+.05)*step(H,q.y)*step(.7,h(vec2(id,f+20.))); c=mix(c,vec3(.03),an); c+=vec3(1.,.15,.1)*smoothstep(.02,0.,length(vec2((u-.55)/N,q.y-H-.05)))*step(.7,h(vec2(id,f+20.)))*(.4+.4*sin(t*1.3+id));}
      float ty=q.y+.36; c=mix(c,vec3(.02,.02,.03),step(abs(ty+.03),.01)); float tx=q.x-(fract(t*.045)*5.-2.5); float tr=step(abs(tx),.62)*step(abs(ty),.02); c=mix(c,vec3(.06,.06,.08),tr); c+=mix(g0,vec3(1.,.92,.75),.6)*tr*step(abs(ty-.003),.008)*step(.2,fract(tx*17.))*.95; return c;`,
    // snowed-in hills and pines at blue hour
    snowland: `vec3 c=mix(mix(g0,vec3(1.,.86,.8),.4)*.62,mix(c1,vec3(.16,.22,.42),.5)*.75,smoothstep(-.12,.42,q.y)); for(int l=0;l<4;l++){float f=float(l); float H=.05-f*.125+.13*(fb(vec2(q.x*(1.1+f*.35)+f*7.,f*3.))-.4); vec3 sn=mix(mix(c1,vec3(.45,.52,.72),.65)*.8,vec3(.74,.8,.94)*.82,f/3.);
        float N=26.-f*5.; float x=q.x*N+f*3.1,id=floor(x); float hh=h(vec2(id,f+5.)); float hx=.05-f*.125+.13*(fb(vec2((id+.5-f*3.1)/N*(1.1+f*.35)+f*7.,f*3.))-.4); float th=(.05+.075*hh)*(.7+f*.3); float ry=(q.y-hx+.006)/th; float wdt=(1.-ry)*.3*(1.25-.6*fract(ry*4.)); float tree=step(.35,hh)*step(0.,ry)*step(ry,1.)*step(abs(fract(x)-.5),wdt);
        vec3 tc=mix(mix(c0,vec3(.08,.12,.2),.5)*.8,vec3(.8,.86,.98)*.75,smoothstep(.45,.95,fract(ry*4.))*.6); c=mix(c,tc,tree*(.55+.15*f)); c=mix(c,sn*(.82+.18*smoothstep(-.12,0.,q.y-H)),smoothstep(.003,0.,q.y-H));} return c*.88;`,
    // black sun
    eclipse: `vec2 p=q-vec2(.06,.05); float d=length(p),R=.235; float an=atan(p.y,p.x); vec3 red=mix(g0,vec3(.95,.1,.05),.45); vec3 c=red*.22*fb(vec2(q.x*1.2,q.y*5.)+t*.03)+vec3(.012,.004,.008); vec2 v=normalize(p); float fl=n(v*3.+t*.12)*.6+n(v*8.-t*.2)*.4;
      c+=red*exp(-max(d-R,0.)*(9.-fl*5.5))*(.75+bass*.5); c+=mix(red,vec3(1.,.9,.75),.7)*exp(-max(d-R,0.)*70.)*1.1; c*=smoothstep(R-.004,R+.002,d); float H=-.36+.1*(fb(vec2(q.x*4.,2.))-.4)+.05*smoothstep(.6,1.,n(vec2(q.x*24.,1.))); return mix(c,vec3(.008,.003,.006),smoothstep(.003,0.,q.y-H));`,
    // worn-out tape
    tape: `vec2 p=q; float ln=floor(gl_FragCoord.y/3.); float roll=fract(q.y*.6+t*.07); float tr=smoothstep(.93,1.,roll); p.x+=tr*.05*sin(ln*1.7+t*9.); vec3 c=mix(c0*.5,c1*.75,fb(p*1.6+t*.04)); c+=vec3(.5)*tr*step(.55,h(vec2(floor(p.x*90.),ln+floor(t*14.))))*.35; float bt=smoothstep(-.455,-.5,q.y); c+=vec3(.6)*bt*step(.5,h(vec2(floor(q.x*70.+t*40.),ln)))*.5; c*=.84+.16*step(.5,fract(gl_FragCoord.y/4.)); return c+(h(gl_FragCoord.xy+fract(t)*99.)-.5)*.07;`,
    // transformation sequence
    ribbon: `float d=length(q),a=atan(q.y,q.x); float k=6.2832/12.; float f=abs(mod(a+t*.07,k)-k*.5); vec2 p=vec2(cos(f),sin(f))*d; float s=.5+.5*sin(p.x*21.-t*1.3+3.*sin(p.y*15.+t*.5)); float u=.5+.5*sin(p.y*34.+p.x*9.+t*.8); vec3 c=mix(mix(c1,g1,.45)*.75,g0*.85,smoothstep(.3,.7,s)); c=mix(c,mix(g1,vec3(1),.35)*.8,smoothstep(.72,.95,u)*.6); c+=vec3(1.,.95,.9)*pow(max(0.,1.-f*9.*d*1.3),6.)*.35;
      c+=mix(g0,vec3(1),.6)*smoothstep(.012,.0,abs(d-fract(t*.12)*1.2))*.5; return c*mix(.42,.86,smoothstep(.08,.62,d))*(1.+bass*.22);`,
    // sunlight reaching down into deep water
    deep: `vec3 w=mix(c1,vec3(.02,.28,.4),.5),k=mix(c0,vec3(.0,.03,.09),.6); vec3 c=mix(k*.45,w*1.25,smoothstep(-.55,.6,q.y)); float x=q.x*1.7+q.y*.55; float ry=n(vec2(x*3.2+t*.1,t*.12))*.6+n(vec2(x*8.-t*.14,t*.2))*.4; c+=mix(g0,vec3(.7,1.,1.),.65)*smoothstep(.45,.95,ry)*smoothstep(-.45,.6,q.y)*(.42+bass*.25);
      vec2 p=vec2(q.x*7./(1.6-q.y),7./(.72-min(q.y,.5))); float ca=abs(sin(p.x+2.*fb(p*.7+t*.12))*cos(p.y*.9+2.*fb(p*.8-t*.1))); c+=vec3(.7,1.,1.)*pow(1.-ca,7.)*.3*smoothstep(.22,.5,q.y); float fsh=0.; for(int i=0;i<7;i++){float f=float(i); vec2 s=vec2(fract(h(vec2(f,1.))+t*.013*(1.+.3*h(vec2(f,7.))))*2.4-1.2,-.05+.3*(h(vec2(f,2.))-.5)+.01*sin(t+f)); vec2 v=(q-s)*vec2(1.,2.6)*26.; fsh=max(fsh,max(step(length(v),.5),step(abs(v.x+.62),.18)*step(abs(v.y),(.0-(v.x+.44))*1.5)));} return mix(c,k*.55,fsh*.8);`,
    // comets over a still lake
    comet: `float w=-.2; float m=step(q.y,w); vec2 p=q; p.y=mix(p.y,2.*w-p.y,m); p.x+=m*.012*sin(p.y*90.+t*1.4)*smoothstep(0.,.3,p.y-w); vec3 c=mix(mix(g1,c2,.5)*.62,mix(c0,vec3(.03,.04,.14),.5)*.8,smoothstep(-.2,.35,p.y)); c+=g0*.12*smoothstep(.45,.8,fb(mat2(.8,.6,-.6,.8)*p*vec2(1.2,4.)+2.)); vec2 sc=floor(p*260.); c+=step(.9965,h(sc))*(.4+.6*h(sc+4.))*(1.-.6*m);
      for(int i=0;i<4;i++){float f=float(i); vec2 hd=vec2(.44-f*.27,.06+.09*f-.03*f*f)+vec2(-.05,-.028)*sin(t*.05+f); vec2 v=mat2(.86,-.51,.51,.86)*(p-hd); float sz=i==0?1.:.34; float vx=max(v.x,0.); float tl=step(0.,v.x)*exp(-vx*(2.3/sz))*exp(-abs(v.y)*(95./sz)/(1.+vx*5.)); c+=mix(mix(g0,vec3(1),.35),mix(g1,vec3(.5,.8,1.),.5),smoothstep(0.,.5,v.x))*tl*(1.1+bass*.4); c+=vec3(1.)*exp(-length(v)*(150./sz))*1.3;}
      float H=w+.02+.17*fb(vec2(p.x*2.3+3.,1.))*smoothstep(-.1,.9,abs(p.x)+.25); c=mix(c,c0*.16,smoothstep(.003,0.,p.y-H)); c*=1.-.36*m; return c;`,
    // thunderhead; one slow flash every several seconds
    storm: `float c1_=fb(q*vec2(1.3,2.2)+vec2(t*.05,0.)+fb(q*3.-t*.03)*.7),c2_=fb(q*vec2(1.3,2.2)+vec2(t*.05,.12)+fb(q*3.-t*.03)*.7); vec3 c=mix(c0*.28,mix(c1,vec3(.3,.34,.45),.4)*.85,smoothstep(.25,.8,c1_)); c+=.5*max(0.,c1_-c2_)*g1; float k=floor(t/7.),ph=fract(t/7.)*7.; float fl=smoothstep(0.,.12,ph)*exp(-ph*2.4)*1.6; float x0=.55*(h(vec2(k,1.))-.3); float px=q.x-x0-(fb(vec2(q.y*3.6,k*5.))-.5)*.55; float b=abs(px);
      c+=mix(g1,vec3(.85,.9,1.),.6)*(.0032/(b+.002))*fl*smoothstep(-.5,-.1,q.y); float br=abs(q.x-x0-(fb(vec2(q.y*3.6,k*5.))-.5)*.55-(.12-q.y)*.5-(fb(vec2(q.y*7.,k+2.))-.5)*.2); c+=vec3(.8,.88,1.)*(.0014/(br+.002))*fl*step(q.y,.12)*smoothstep(-.24,.0,q.y); c+=mix(g1,vec3(.7,.78,1.),.5)*fl*exp(-b*2.6)*.4*c1_; return c;`,
    black: `vec3 c=vec3(.012); c+=c1*.05*fb(q*2.+t*.05); return c;`
  };
  Object.assign(SCENERY, MORE_SCENES);
  for (const k of Blocks.kinds) SCENERY['mc_' + k] = Blocks.scene(k);
  const USES = { aurora: 'aurora', galaxy: 'galaxy', fireworks: 'fireworks', lanterns: 'lanterns', papercut: 'papercut', kaleido: 'kaleido', train: 'train', koi: 'koi', glass: 'liquid', ledboard: 'black', terminal: 'black', windows: 'flat', receipt: 'studio', typewriter: 'mist',
    carnight: 'highway', cartunnel: 'tunnel', carcoast: 'coast', cartokyo: 'strip', cardawn: 'pass', cargarage: 'showroom', carsmoke: 'burnout', carposter: 'stripes', carblue: 'gridpaper', cartach: 'carbon',
    girlwoods: 'woods', girlbeach: 'beach', girlblossom: 'blossom', girlstreet: 'street',
    girlsky: 'day', girlposter: 'flat', girlnight: 'skyline', girlrain: 'bokeh', girlrose: 'silk', girldream: 'dream', girlcyber: 'grid', girlmeadow: 'meadow', girlmanga: 'ink', girlduo: 'studio', girlmoon: 'moon', girlmag: 'flat', girlecho: 'fields', girlcover: 'studio',
    mcday: 'mc_day', mcnight: 'mc_night', mccherry: 'mc_cherry', mccave: 'mc_cave', mcnether: 'mc_nether', mcend: 'mc_end', mcenchant: 'mc_library', mcsign: 'mc_sunset', mctoast: 'mc_snow', mcsplash: 'mc_desert',
     calm: 'mist', notebook: 'mist', film: 'mist', game: 'mist', glow: 'liquid', chat: 'liquid', vinyl: 'liquid', bold: 'fields', cutout: 'fields', neon: 'brick', retro: 'sun', edit: 'speed', manga: 'ink', opening: 'sky', phonk: 'smoke', cyber: 'grid', y2k: 'chrome', sakura: 'moon', warp: 'warp', lofi: 'bokeh', velvet: 'silk', title: 'black',
    aura: 'aura', sumi: 'sumi', slash: 'slash', circle: 'circle', sea: 'sea', mecha: 'radar', shoujo: 'dream', eyecatch: 'bumper', torii: 'gates', ending: 'mist', idol: 'stage', skyline: 'skyline', snowland: 'snowland', eclipse: 'eclipse', vhs: 'tape', magical: 'ribbon', deep: 'deep', comet: 'comet', karaoke: 'mist', storm: 'storm' };
  const cv = document.getElementById('bg'), fx = document.getElementById('fx'), g = fx.getContext('2d');
  let gl, W, H, dpr = 1, progs = {}, tex = {}, shownBg = 'liquid', prevBg = null, blend = 1;
  const cur = { c: [[.08, .08, .1], [.12, .12, .16], [.16, .16, .2], [.1, .1, .13]], g: [[.9, .7, .5], [.6, .3, .6]] };
  const goal = { c: cur.c, g: cur.g };
  let kind = 'dust', wanted = 'dust', forced, hush = false, parts = [], tint = [255, 230, 200], clock = 0;

  function init() {
    gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return;
    progs = {}; tex = {}; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }
  function program(name) { // built the first time a look is used
    if (progs[name]) return progs[name];
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(name + ': ' + gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram(), u = {};
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, (name.startsWith('mc_') ? HEAD.replace('vec3 scene(', () => Blocks.lib(name.slice(3)) + 'vec3 scene(') : HEAD) + SCENERY[name] + TAIL));
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    for (const k of ['r', 't', 'bass', 'mid', 'alpha', 'c0', 'c1', 'c2', 'c3', 'g0', 'g1', 'wt', 'at']) u[k] = gl.getUniformLocation(p, k);
    return progs[name] = { p, u };
  }
  function texture(name, w, h, make) {
    if (tex[name]) return tex[name];
    const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, make());
    for (const [k, v] of [['MIN_FILTER', 'NEAREST'], ['MAG_FILTER', 'NEAREST'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]);
    return tex[name] = x;
  }
  function draw(name, alpha, bass, mid) {
    const { p, u } = program(name); gl.useProgram(p);
    if (name.startsWith('mc_')) {
      const world = texture(name, 1024, 512, () => Blocks.world(name.slice(3))), tiles = texture('tiles', 256, 256, Blocks.atlas);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tiles); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, world); gl.uniform1i(u.wt, 0); gl.uniform1i(u.at, 1);
    }
    gl.uniform2f(u.r, cv.width, cv.height); gl.uniform1f(u.t, clock % 3600); gl.uniform1f(u.bass, bass); gl.uniform1f(u.mid, mid); gl.uniform1f(u.alpha, alpha);
    cur.c.forEach((c, i) => gl.uniform3fv(u['c' + i], c)); cur.g.forEach((c, i) => gl.uniform3fv(u['g' + i], c)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight;
    fx.width = W * dpr; fx.height = H * dpr;
    fit(); seed();
  }
  let quality = 1, slow = 0; const fixed = /[?&]stay/.test(location.search);
  function pace(dt) { // on a PC that can't keep up, draw the block world smaller instead of stuttering
    if (fixed || blend < 1 || !shownBg.startsWith('mc_')) { slow = 0; return; }
    slow = Math.max(0, slow + (dt > .055 ? 1 : -1.5)); if (slow > 25 && quality > .5) { quality = Math.max(.5, quality * .78); slow = 0; }
  }
  function fit() { // block worlds cost more per pixel, so they are drawn a little smaller
    const s = Math.min(1, (shownBg.startsWith('mc_') ? 1152 * quality : 1440) / Math.max(W, H)), w = Math.round(W * s), h = Math.round(H * s);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; if (gl) gl.viewport(0, 0, w, h); }
  }
  const COUNT = { none: 0, sparkles: 34, dust: 46, stars: 120, rain: 130, snow: 90, flakes: 58, smoke: 46, embers: 60, petals: 26, bubbles: 34 };
  const R = (a, b) => a + Math.random() * (b - a);
  function seed() { parts = Array.from({ length: Math.round(COUNT[kind] * Math.min(1.6, W * H / 2e6 + .3)) }, () => ({ x: R(0, W), y: R(0, H), z: R(.3, 1), p: R(0, 6.28), s: R(.7, 1.3) })); }
  const puff = document.createElement('canvas'); puff.width = puff.height = 128;
  { const x = puff.getContext('2d'); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 5 + i * 1.25, u = 64 + Math.cos(a) * r, v = 64 + Math.sin(a) * r, s = 27 - i * .35, d = x.createRadialGradient(u, v, 0, u, v, s); d.addColorStop(0, 'rgba(226,218,220,.17)'); d.addColorStop(1, 'rgba(226,218,220,0)'); x.fillStyle = d; x.fillRect(0, 0, 128, 128); } }
  function particles(dt, bass, energy) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const k = H / 1080, [r, gg, b] = tint, col = a => `rgba(${r},${gg},${b},${a})`, sp = .6 + energy * .9;
    for (const p of parts) {
      p.p += dt * p.s;
      let vx = 0, vy = 0;
      if (kind === 'rain') {
        vy = 1050 * p.z * k; vx = -90 * p.z * k; const l = 26 * p.z * k;
        g.strokeStyle = col(.1 + .22 * p.z); g.lineWidth = 1.3 * p.z * k; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + l * .086, p.y - l); g.stroke();
      } else if (kind === 'stars') {
        vx = -3 * p.z * k; const a = (.25 + .55 * Math.abs(Math.sin(p.p * .7))) * p.z * (p.y < H * .8 ? 1 : .4);
        dot(p.x, p.y, (.7 + p.z * 1.3 + bass * p.z) * k, col(a));
      } else if (kind === 'snow') {
        vy = 46 * p.z * k; vx = Math.sin(p.p) * 18 * k; dot(p.x, p.y, 3.4 * p.z * k, `rgba(255,255,255,${.5 * p.z})`);
      } else if (kind === 'flakes') { // real six-pointed snowflakes among the soft ones
        vy = 40 * p.z * k; vx = Math.sin(p.p * .8) * 16 * k; const s = (3.5 + 6.5 * p.z * p.s) * k;
        if (p.s < 1.02) dot(p.x, p.y, 2.1 * p.z * k, `rgba(255,255,255,${.6 * p.z})`);
        else { g.strokeStyle = `rgba(255,255,255,${.35 + .45 * p.z})`; g.lineWidth = 1.1 * k; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + p.p * .25, x = Math.cos(a), y = Math.sin(a); g.moveTo(p.x, p.y); g.lineTo(p.x + x * s, p.y + y * s); for (const q of [-.7, .7]) { g.moveTo(p.x + x * s * .58, p.y + y * s * .58); g.lineTo(p.x + x * s * .58 + Math.cos(a + q) * s * .32, p.y + y * s * .58 + Math.sin(a + q) * s * .32); } } g.stroke(); }
      } else if (kind === 'smoke') { // rolls off the back wheel; p.p is its age here
        const flip = document.body.classList.contains('lefty') ? -1 : 1, life = 3.4, a = (p.p * 1.0) % life / life, x = W / 2 + flip * (-W * .19 - a * W * (.16 + .26 * p.z) + Math.sin(p.p * 2 + p.z * 9) * 12 * k), y = H * .83 - Math.pow(a, 1.25) * H * (.12 + .4 * (p.s - .7) / .6), s = (34 + 250 * Math.pow(a, .7) * p.z) * k;
        g.globalAlpha = Math.min(1, a * 9) * Math.pow(1 - a, 1.5) * (.42 + bass * .16); g.drawImage(puff, x - s, y - s, s * 2, s * 2); g.globalAlpha = 1; continue;
      } else if (kind === 'embers') {
        vy = -(50 + 70 * p.z) * sp * k; vx = Math.sin(p.p * 1.7) * 30 * k; const f = Math.max(0, p.y / H);
        dot(p.x, p.y, (1 + 1.9 * p.z + bass * 1.5) * k, `rgba(255,${120 + 90 * p.z | 0},70,${f * (.45 + .4 * Math.abs(Math.sin(p.p * 3)))})`);
      } else if (kind === 'petals') {
        vy = 40 * p.z * k; vx = (22 + Math.sin(p.p) * 26) * k;
        g.save(); g.translate(p.x, p.y); g.rotate(p.p * .6); g.scale(1, .35 + .5 * Math.abs(Math.sin(p.p * .9))); g.fillStyle = col(.2 + .3 * p.z);
        if (shownBg.startsWith('mc_')) { const s = 7 * p.z * k; g.fillStyle = `rgba(252,196,222,${.5 + .4 * p.z})`; g.fillRect(-s, -s, s * 2, s * 2); g.restore(); } else {
        const s = 11 * p.z * p.s * k; g.beginPath(); g.moveTo(0, -s); g.bezierCurveTo(s, -s * .6, s * .7, s * .8, 0, s); g.bezierCurveTo(-s * .7, s * .8, -s, -s * .6, 0, -s); g.fill(); g.restore(); }
      } else if (kind === 'sparkles') {
        vy = -5 * p.z * k; const a = Math.max(0, Math.sin(p.p * 1.6)), s = (6 + 17 * p.z * p.s) * k * a; g.fillStyle = `rgba(255,255,255,${.85 * a})`;
        g.beginPath(); for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4, l = i % 2 ? s * .13 : s * (i % 4 ? .62 : 1); g.lineTo(p.x + Math.sin(q) * l, p.y - Math.cos(q) * l); } g.fill();
      } else if (kind === 'bubbles') {
        vy = -(18 + 40 * p.z) * k; vx = Math.sin(p.p) * 12 * k; g.strokeStyle = col(.14 + .22 * p.z); g.lineWidth = 1.2 * k;
        g.beginPath(); g.arc(p.x, p.y, 9 * p.z * p.s * k, 0, 6.29); g.stroke();
      } else {
        vy = -9 * p.z * k; vx = Math.sin(p.p * .4) * 9 * k; dot(p.x, p.y, 1.7 * p.z * k, col(.3 * p.z * (.6 + .4 * Math.sin(p.p))));
      }
      p.x += vx * dt; p.y += vy * dt; const m = 30 * k;
      if (p.y > H + m) { p.y = -m; p.x = R(0, W * 1.1); } else if (p.y < -m) { p.y = H + m; p.x = R(0, W); }
      if (p.x > W * 1.1 + m) p.x = -m; else if (p.x < -m) p.x = W + m;
    }
  }
  function dot(x, y, r, c) { g.fillStyle = c; if (shownBg.startsWith('mc_')) { g.fillRect(x - r, y - r, r * 2, r * 2); return; } g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); }

  function frame(dt, level, beat, energy) {
    const k = 1 - Math.exp(-dt / .9);
    cur.c = cur.c.map((c, i) => c.map((v, j) => v + (goal.c[i][j] - v) * k));
    cur.g = cur.g.map((c, i) => c.map((v, j) => v + (goal.g[i][j] - v) * k));
    clock += dt * (.7 + energy * .9);
    if (gl) {
      pace(dt); fit(); blend = Math.min(1, blend + dt / .7);
      if (blend < 1 && prevBg) draw(prevBg, 1, beat, level[1] || 0);
      draw(shownBg, prevBg ? blend : 1, beat, level[1] || 0); if (blend === 1) prevBg = null;
    }
    particles(dt, beat, energy);
  }
  cv.addEventListener('webglcontextlost', e => e.preventDefault());
  cv.addEventListener('webglcontextrestored', () => { init(); size(); });
  init(); size(); addEventListener('resize', size);
  return {
    frame,
    palette(p) { goal.c = p.bg; goal.g = p.glow; tint = p.accentRgb; },
    scene(s) {
      const next = USES[s] || 'liquid'; force({ carnight: 'none', cartunnel: 'none', carcoast: 'none', cartokyo: 'rain', cardawn: 'none', cargarage: 'dust', carsmoke: 'smoke', carposter: 'none', carblue: 'none', cartach: 'none', aurora: 'none', galaxy: 'none', fireworks: 'none', lanterns: 'none', papercut: 'none', kaleido: 'none', train: 'none', koi: 'petals', ledboard: 'none', terminal: 'none', windows: 'none', receipt: 'dust', typewriter: 'dust', girlwoods: 'flakes', girlbeach: 'dust', girlblossom: 'petals', girlstreet: 'rain', girlsky: 'petals', girlposter: 'none', girlnight: 'none', girlrain: 'rain', girlrose: 'petals', girldream: 'sparkles', girlcyber: 'none', girlmeadow: 'petals', girlmanga: 'none', girlduo: 'dust', girlmoon: 'petals', girlmag: 'none', girlecho: 'none', girlcover: 'dust', sakura: 'petals', lofi: 'rain', y2k: 'sparkles', phonk: 'embers', manga: 'none', warp: 'none', title: 'none', aura: 'embers', sumi: 'none', slash: 'none', circle: 'dust', sea: 'none', mecha: 'none', shoujo: 'petals', eyecatch: 'none', torii: 'embers', idol: 'none', snowland: 'snow', eclipse: 'embers', vhs: 'none', magical: 'sparkles', deep: 'bubbles', comet: 'none', storm: 'rain', mcday: 'none', mcnight: 'none', mccherry: 'petals', mccave: 'dust', mcnether: 'embers', mcend: 'dust', mcenchant: 'dust', mcsign: 'none', mctoast: 'snow', mcsplash: 'none' }[s]);
      if (next !== shownBg) { prevBg = shownBg; shownBg = next; blend = 0; }
    },
    particles(on) { if (on === hush) { hush = !on; force(forced); } },
    theme(k) { wanted = k; force(forced); }
  };
  function force(k) { forced = k; const v = hush ? 'none' : k || wanted; if (v !== kind) { kind = v; seed(); } }
})();
