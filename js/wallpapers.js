// Rebuilt from the landscape studies in art/wallpapers. Each scene
// describes its own moving surfaces, light sources and depth. No image frames
// or displacement textures are streamed to the graphics card.
const stills = [
  '../img/wallpapers/blue-crossing.webp', '../img/wallpapers/venom.webp',
  '../img/wallpapers/neon-layers.webp', '../img/wallpapers/blue-dream.webp',
  '../img/wallpapers/fever-silk.webp', '../img/wallpapers/molten-edge.webp',
  '../img/wallpapers/riptide.webp', '../img/wallpapers/rose-flare.webp',
  '../img/wallpapers/hot-silk.webp', '../img/wallpapers/polar-glass.webp',
  '../img/wallpapers/first-light.webp', '../img/wallpapers/ultra-silk.webp',
  '../img/wallpapers/riot.webp', '../img/wallpapers/soft-space.webp',
  '../img/wallpapers/north-glow.webp', '../img/wallpapers/flashover.webp',
  '../img/wallpapers/pearl.webp', '../img/wallpapers/cold-front.webp',
  '../img/wallpapers/hot-oil.webp', '../img/wallpapers/under-glow.webp'
];
const sceneSeconds = 5;
const sceneMs = sceneSeconds * 1000;
const loopMs = sceneMs * stills.length;

const vertex = `#version 300 es
void main(){
  vec2 c=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(c*2.-1.,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float clockTime;
uniform int currentScene,nextScene;
out vec4 outputColor;

float sq(float x){return x*x;}
float bell(float x,float w){return exp(-sq(x/w));}
float hash(vec2 v){
  vec3 a=fract(v.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
  vec2 i=floor(p),s=fract(p);s=s*s*(3.-2.*s);
  return mix(mix(hash(i),hash(i+vec2(1,0)),s.x),mix(hash(i+vec2(0,1)),hash(i+1.),s.x),s.y);
}
float edge(float d){float px=.72/size.y;return smoothstep(-px,px,d);}
vec3 rim(vec3 c,vec3 light,float intensity){return c+(1.-c)*light*intensity;}

// Blue Crossing. Two independent moving light fronts and a field of points
// at three depths. Integrate small lights over a pixel as they travel.
float dust(vec2 p,float density,float t){
  vec2 s=vec2(1.289,1.)*density;
  vec2 q=(p+vec2(.008*t,.0025*t))*s;
  vec2 cell=floor(q);
  float r=hash(cell+4.);
  vec2 d=fract(q)-.22-.56*vec2(hash(cell),hash(cell-3.));
  float rad=max(.045,.43*density/size.y);
  return smoothstep(.68,.96,r)*exp(-dot(d,d)/sq(rad))*(.62+.38*sin(3.*t+73.*r));
}
vec3 crossing(vec2 p,float t){
  float x=p.x,y=p.y;
  float h=.696-.032*pow(x,4.)+.057*sin(t*.9)*cos(x*1.65-.6)+.019*sin(t*.95)*sin(x*5.2-t*1.24);
  float d=y-h;
  vec3 c=mix(#090c24,#082ea7,pow(clamp(1.+d*1.4,0.,1.),1.65));
  c=mix(c,#155fef,exp(min(0.,d)*8.));
  c=mix(c,#86c0ff,exp(min(0.,d)*17.));
  c=mix(c,#edffff,bell(d+.006,.034));
  c=mix(c,#12d493,smoothstep(-.005,.025,d));
  c=mix(c,#080b10,smoothstep(.016,.064,d));
  float slope=1.135-.56*x+.1*x*x+.09*sin(t*.86+1.4*x)-.073*sin(1.4*x);
  float b=y-slope;
  vec3 blue=mix(#032181,#1b61ee,exp(-max(0.,b)*10.));
  blue=mix(blue,mix(#446bc2,#c3caff,x),bell(b-.014,.035));
  float warm=bell(b,.025)*smoothstep(.32,.87,x);
  c=mix(c,#bc655e,.72*warm);
  c=mix(c,blue,smoothstep(-.016,.034,b));
  float s=dust(p,33.,t)+.55*dust(p,61.,t*.57)+.4*dust(p,100.,t*.25);
  float pulse=bell(x-.50-.35*sin(t*.9),.16)*bell(d,.045);
  return rim(c,#defbff,.72*s*(1.-smoothstep(.13,.6,c.b))+.32*pulse);
}

// A circulating lime caustic with a dark central cavity. The two caustics
// have distinct orbits so their contact area grows, shears and separates.
vec3 venom(vec2 p,float t){
  float x=p.x,y=p.y;
  float a=.48+.11*sin(.96*t);
  vec2 q=p-vec2(.04+.115*sin(.89*t),.375+.083*sin(1.16*t+.3));
  q.y+=.062*sin(3.*x-t*.91)-.18*x;
  float v=length(q/vec2(.51+.048*sin(.73*t),.296+.029*cos(t*1.1)))-1.;
  float flow=.70-.55*sq(x-.56)+.066*sin(t+4.*x-1.5);
  float d=y-flow;
  vec3 c=mix(#010807,#046736,.53*bell(v,.69));
  c=mix(c,#30f574,bell(v,.19+.066*x)*(.75+.25*cos(t*.77+3.*x)));
  float glow=bell(d+.078,.135)*smoothstep(.05,.81,x);
  c=mix(c,#d6ff40,min(1.,glow*1.32));
  c=mix(c,#00aa84,bell(d-.079,.096)*.90);
  c=mix(c,#eafdda,bell(d,.055+.035*x)*smoothstep(.05,.5,x));
  float under=y-(.95-.63*sq(x-.68)+.053*sin(.93*t+3.*x));
  c=mix(c,#46dd65,bell(under,.037)*(.64+.28*sin(x*5.+t*.94)));
  return rim(c,#ceff6d,.37*bell(d+.04,.095)*bell(x-a,.16));
}

// Six independently flexing leaves. Color along each lip and depth into
// the space between it and the next leaf determine its reflected light.
vec3 neon(vec2 p,float t){
  float x=p.x,y=p.y;
  float a=.188-.35*x+.069*sin(3.*x+t*.86);
  float b=.381-.58*x+.079*sin(3.3*x-t*.84);
  float pivot=.827+.062*sin(.9*t);
  float c=pivot-1.41*x+.30*x*x+.1*x*sin(t*.9+3.*x-1.3);
  float d=pivot+.018-1.12*x+.36*x*x+.102*x*sin(3.2*x-.94*t-.3);
  float e=pivot+.026-.61*x+.20*x*x+.082*x*sin(t*1.25+4.5*x);
  float f=pivot+.039-.331*x+.20*x*x+.073*x*sin(t*.93+2.4*x);
  float sun=.49+.43*sin(t*.91);
  vec3 s=mix(#5c1511,#ab4626,1.-y*3.);
  vec3 col=mix(#ffac4c,#8a2613,smoothstep(-.1,.21,y-a));
  s=mix(s,rim(col,#ffad5e,.42*bell(x-sun,.21)),edge(y-a));
  col=mix(mix(#fe5250,#c12991,x),mix(#4b022e,#360440,x),1.-exp(-max(0.,y-b)*6.5));
  s=mix(s,rim(col,#ff8889,.58*bell(x-1.+sun,.23)*bell(y-b,.13)),edge(y-b));
  col=mix(mix(#b12785,#5120fc,smoothstep(.05,.55,x)),#16034d,smoothstep(-.04,.35,y-c));
  s=mix(s,rim(col,#bc83fe,.43*bell(x-sun,.26)*bell(y-c,.13)),edge(y-c));
  col=mix(mix(#180692,#0b055c,x),#060034,smoothstep(-.08,.33,y-d));
  s=mix(s,rim(col,#4735ff,.29*bell(x-1.+sun,.3)*bell(y-d,.20)),edge(y-d));
  col=mix(mix(#3817c9,#5421e5,x),#080042,smoothstep(-.04,.23,y-e));
  s=mix(s,rim(col,#6c4cff,.4*bell(x-sun,.25)*bell(y-e,.08)),edge(y-e));
  col=mix(mix(#6029ff,#ee38ad,smoothstep(.3,.94,x+.13*sin(t))),mix(#250891,#5e0c74,x),smoothstep(-.025,.249,y-f));
  return mix(s,rim(col,#ef9cfc,.47*bell(x-1.+sun,.33)*bell(y-f,.08)),edge(y-f));
}

// Blue Dream. The spectral edge catches the specular highlight of a
// second wave underneath the blue bank.
vec3 dream(vec2 p,float t){
  float x=p.x,y=p.y;
  float top=.516-.49*x+.068*sin(5.7*x-.97*t)+.045*sin(2.3*x+t);
  float mid=.80-.42*x+.053*sin(4.*x+.79*t)+.035*sin(2.1*x-.94*t);
  float low=.97-.44*x+.067*sin(x*4.-t*.8-.4);
  float d=y-top, k=y-mid, b=y-low;
  vec3 c=mix(#c6bcfc,#a5e1ff,.55+.45*cos(5.*x-y*4.-t*.7-2.7));
  c=mix(c,#095cee,smoothstep(-.17,.07,d));
  c=mix(c,#0a1e4d,smoothstep(.026,.24,d));
  c=mix(c,#29275b,smoothstep(-.02,.13,k));
  c=rim(c,#5aafff,bell(k,.006)*.32+bell(k-.022,.034)*.14);
  c=mix(c,#71558f,smoothstep(-.075,.14,b));
  float split=.135*smoothstep(.38,1.,x+.13*sin(t*.87));
  c=mix(c,#ff9ad9,.8*bell(b,.083)+.18*bell(b-split,.077));
  c=rim(c,#ffb5ef,.43*bell(b-split,.031)+.55*bell(b,.015));
  return rim(c,#fff4fa,.42*bell(b,.035)*bell(x-.48-.39*sin(1.26*t),.25));
}

// Fever Silk. Surface tangents of a traveling cloth wave give a soft
// directional specular response. The light and the cloth move separately.
vec3 fever(vec2 p,float t){
  float x=p.x,y=p.y;
  float q=x-.53*y+.089*sin(3.2*y+.96*t+2.5*x)+.057*sin(.94*t-3.*x);
  float z=4.4*q-1.12*t;
  vec3 n=normalize(vec3(.78*sin(z)+.38*cos(10.4*q+t),.36*cos(4.7*y-.81*t),1.));
  vec3 h=normalize(vec3(.57*sin(.76*t+.5),-.24,1.));
  float spec=pow(max(0.,dot(n,h)),6.);
  vec3 base=mix(mix(#89143f,#ffb7be,x),mix(#521815,#e9935e,x),smoothstep(.03,1.1,y));
  vec3 c=mix(base,#9a164e,bell(q-.20,.17)*.77);
  c=mix(c,#e9588b,bell(q+.06,.155)*.68);
  c=mix(c,#f6a8b8,bell(q-.65,.15)*.61);
  c=mix(c,#6f1b2a,bell(q+.32,.25)*.52);
  c=mix(c,#f6905a,smoothstep(.53,1.,y)*smoothstep(.31,.91,x)*.94);
  c=mix(c,#63122a,bell(q-.34,.058)*.52*(1.-y));
  c=rim(c,#ffb9ae,bell(q-.427,.047)*.54*(1.-y));
  c=mix(c,#741433,bell(q-.56,.065)*.43*(1.-y));
  c=rim(c,#ffb9b0,bell(q-.619,.041)*.51*(1.-y));
  return rim(c,#ffb6b9,(.30*spec+.13*bell(q-.53,.04))*(1.-.64*y));
}

// Molten Edge. Two lobes with independent radii and incandescent
// boundaries. The ink breaks into flecks in proportion to local heat.
vec3 molten(vec2 p,float t,float grain){
  float x=p.x,y=p.y;
  float left=.53+.047*sin(t*.9+3.*y)+.052*sin(5.1*y)-.42*pow(y,2.96)+.025*sin(8.*y-1.4*t);
  float a=left-x+.008*grain;
  vec2 q=(p-vec2(1.03+.13*sin(.78*t),.23+.09*cos(t*1.11)))/vec2(.51+.057*cos(t),.58);
  float b=(1.-length(q))*.5+.006*grain;
  vec3 shade=mix(#040210,#201178,bell(max(a,b),.061));
  vec3 red=mix(#240543,#bf202f,smoothstep(.08,.82,y-.06*sin(3.*x-t)));
  red=mix(red,#ffa826,bell(b,.041)*smoothstep(.36,.60,y)*(.7+.3*sin(x*4.+t)));
  vec3 c=mix(shade,red,smoothstep(-.036,.019,b));
  vec3 l=mix(#180c82,#441693,smoothstep(.1,.74,y));
  l=mix(l,#da254b,bell(a,.166+.10*y)*.89);
  l=mix(l,#f05718,smoothstep(.77,1.08,y)*.96);
  l=mix(l,#fc6924,bell(a,.062));
  l=mix(l,#ffcf43,bell(a-.006,.024));
  c=mix(c,l,smoothstep(-.049,.0,a));
  return rim(c,#ffd63c,.54*bell(a,.043)*bell(y-.48-.39*sin(t*1.41),.18));
}

// Riptide. Two currents carry bundles of fine filaments downstream.
// Successive scales of the flow travel at different speeds.
vec3 riptide(vec2 p,float t){
  float x=p.x,y=p.y;
  float line=.86-.61*x+.052*sin(6.4*x-1.24*t)+.033*cos(8.3*x+1.23*t);
  float v=y-line;
  float swell=bell(v,.19)*.023*sin(17.*x-2.8*t+v*5.);
  float f=v+swell+.011*sin(32.*x+v*7.-3.1*t);
  float d=y-(.647-.84*x+.065*sin(x*5.+t*1.22));
  float strand=noise(vec2(x*4.-t*1.15,78.*f))*.65+noise(vec2(x*7.-t*2.,f*195.))*.35;
  float minor=noise(vec2(x*4.-t,d*87.));
  vec3 c=mix(#040a12,#0c3997,bell(d,.218));
  c=mix(c,#30b6fc,bell(d,.104)*(.50+.60*minor));
  c=mix(c,#0655bd,bell(v-.018,.203+.036*strand));
  c=mix(c,#29acff,bell(v+.009,.142+.014*sin(3.*x+t)+.04*strand));
  float ice=bell(f,.086+strand*.046)*(.78+.24*strand);
  c=mix(c,#d7fff8,min(1.,ice*1.10));
  float filament=bell(f+.061+.012*sin(13.*x-2.*t),.015);
  c=mix(c,#51b6e5,filament*.35+.14*bell(f,.127)*(1.-strand));
  c=rim(c,#b8faff,bell(f,.132)*.54*bell(x-.5-.5*sin(t*1.16),.19));
  return rim(c,#69cbff,.32*bell(v-.24,.064)*strand);
}

// Rose Flare. A continuous curtain of luminous fibers, leaning together
// above a blue crescent. No discontinuity at the middle of the plume.
vec3 rose(vec2 p,float t){
  float x=p.x,y=p.y;
  float h=.721+.365*sq(x-.6)+.026*sin(4.8*x+.88*t-2.3);
  float d=h-y;
  float root=x-d*(.39+.24*sin(3.*x-.91*t))-.23*d*d;
  float fiber=.52*noise(vec2(41.*root-.73*t,d*2.))+.32*noise(vec2(132.*root-t,d*4.))+.16*noise(vec2(365.*root,d));
  float reach=.23+.19*bell(root-.54-.22*sin(t*.98),.33)+.055*sin(9.*root+.94*t);
  float height=reach*(.81+.42*fiber);
  float u=max(d,0.)/height;
  vec3 paper=#f9f1f2;
  vec3 c=mix(paper,#ff77ad,bell(u,.81)*(.73+.32*fiber));
  c=mix(c,#8841ef,bell(u,.39)*(.58+.50*fiber));
  c=mix(c,#2d24a9,bell(u,.162)*(.69+.31*cos(5.*root-1.18*t)));
  vec3 below=mix(paper,#ff91c0,bell(d,.037));
  below=mix(below,#7044cb,bell(d,.018));
  return mix(below,c,smoothstep(-.014,.019,d));
}

// Hot Silk. Three light ribbons travel over a dark velvet base.
// Their glancing highlights have independent paths and varying widths.
vec3 hot(vec2 p,float t){
  float x=p.x,y=p.y;
  float top=y-.079-.036*sin(4.*x+t*.87);
  float a=y-.279-.117*x-.045*sin(4.5*x-t*1.14)-.027*cos(4.4*x+t*.81);
  float b=y-.415-.104*x-.045*sin(4.1*x-t*1.14+.5)-.03*sin(5.*x+t*1.2);
  float k=y-.675-.111*x-.054*cos(5.*x-t*1.36);
  float spot=.47+.44*cos(t*1.04+.72);
  vec3 c=mix(#3b001c,#130024,smoothstep(.08,.63,y+.10*x));
  c=mix(c,#d52236,smoothstep(.682,1.02,y+.08*cos(x*3.2+t)));
  c=mix(c,#c62032,bell(top,.049));
  c=mix(c,mix(#f27e42,#ffbc60,bell(x-spot,.35)),1.-smoothstep(-.042,.025,top));
  c=mix(c,#ae0a43,bell(a,.099)*.92);
  c=mix(c,#ff4a20,bell(a,.042)*(.74+.26*cos(2.*x+t)));
  c=mix(c,#fbaa51,bell(a,.023+.018*spot)*bell(x-spot,.48));
  c=mix(c,#be0035,bell(b,.062)*.94);
  c=mix(c,#ff8b76,bell(b,.031+.014*x)*(.29+.72*bell(x-1.+spot,.38)));
  return mix(c,#ec4a35,bell(k,.033)*(.38+.25*cos(4.8*x+t)));
}

// Polar Glass. Trace the transmitted ray at the cylindrical face of each
// flute. The two ribbons move behind the glass, the 21 ribs stay fixed.
vec3 polar(vec2 p,float t){
  float u=fract(p.x*21.);
  float local=2.*u-1.;
  vec3 normal=normalize(vec3(.83*local,.05,sqrt(1.-.689*local*local)));
  vec3 ray=refract(vec3(0.,0.,-1.),normal,.665);
  float x=p.x-.158*ray.x;
  float y=p.y+.006*ray.y;
  float a=y-.635+.319*x+.086*sin(t*.91+4.4*x-2.3)+.082*ray.x;
  float b=y-.677+.064*x+.067*sin(3.5*x-t*.98);
  float wave=.81*bell(a,.101)+.78*bell(b,.058);
  vec3 c=mix(#73215a,#b43f8e,smoothstep(-.02,.22,y+.14*x+.046*sin(t+.8)));
  c=mix(c,#6d2db3,smoothstep(-.37,-.175,a));
  c=mix(c,#13b8be,smoothstep(-.282,-.075,a));
  c=mix(c,#009353,smoothstep(-.015,.129,a));
  c=mix(c,#202d62,smoothstep(-.04,.128,b));
  c=mix(c,#015b46,bell(y-.91+.021*cos(t+4.*x),.084));
  c=mix(c,#b0ff62,clamp(wave,0.,1.));
  c*=1.-.4*bell(u,.103)-.17*bell(u-1.,.058);
  return rim(c,#fafff0,(.058+.18*wave)*bell(u-.264,.19)+.065*bell(u-.94,.08));
}

// First Light. A point source follows the tilted limb. Near and far
// starlight drifts past at different rates as the line rotates.
vec3 firstLight(vec2 p,float t){
  float x=p.x,y=p.y;
  float tilt=.329+.12*sin(t*.65);
  float h=.491+.073*sin(t*.88);
  float sx=.55+.292*sin(t*.83);
  float d=y-h+tilt*(x-.55);
  vec2 v=vec2((x-sx)*1.289,y-h+tilt*(sx-.55));
  vec3 c=mix(#131725,#143582,exp(min(0.,d)*5.8));
  c=mix(c,#0952e5,exp(min(0.,d)*6.45));
  c=mix(c,#4896ff,exp(min(0.,d)*16.2));
  c=mix(c,#fff3df,exp(min(0.,d)*35.));
  vec3 shadow=mix(#171b25,#123791,smoothstep(.72,1.06,y+.037*sin(t+3.*x)));
  shadow=mix(shadow,#c76a56,.67*exp(-max(d,0.)*94.));
  c=mix(c,shadow,smoothstep(-.003,.003,d));
  float stars=dust(p,27.,t)+.69*dust(p,52.,t*.46)+.4*dust(p,88.,t*.26);
  c+=stars*mix(#ffe1b8,#c3dfff,noise(17.*p))*.77;
  float r=length(v),power=.8+.19*cos(2.32*t);
  float beam=bell(v.x,.0011+.44/size.y)*bell(v.y,.132)+bell(v.y,.0007+.35/size.y)*bell(v.x,.094);
  float crossLight=bell(abs(v.x)-abs(v.y),.0013)*bell(r,.024);
  return c+power*(#ffbea1*(.34*bell(r,.064)+.18*bell(d,.02))+#fffaed*(.62*beam+1.14*bell(r,.012)+.3*crossLight));
}

// Ultra Silk. Two traveling folds catch the same studio light from
// different angles. The lit lower lip travels ahead of its shadow.
vec3 ultraSilk(vec2 p,float t){
  float x=p.x,y=p.y;
  float slope=.224*x-.029*sin(5.3*x+.89*t)+.044*sin(2.9*x-1.2*t);
  float a=y-.109-slope-.012*sin(t*.91+4.*x);
  float b=y-.33-.163*x+.013*sin(4.46*x-.85*t)-.061*sin(t+1.6*x-.7);
  float d=y-.584-.216*x+.015*sin(4.22*x+1.16*t)-.055*sin(2.4*x-t-1.23);
  float lamp=.73+.32*sin(1.04*t);
  float shine=bell(x-lamp,.39);
  vec3 c=mix(#510763,#22062f,smoothstep(.02,.32,y));
  c=mix(c,#140435,bell(a-.013,.093)*(.45+.4*x));
  c=mix(c,#8747d8,bell(a+.018,.067)*shine);
  c=mix(c,#d6b8ff,bell(a,.012+.014*shine)*(.17+.83*shine));
  c=mix(c,mix(#f182ae,#8548ca,smoothstep(.14,.79,x+.09*sin(t))),smoothstep(-.025,.025,b));
  c=mix(c,#5a165f,bell(b-.063,.035)*.54);
  c=mix(c,#e55cae,bell(b-.158,.097)*(.18+.3*(1.-x)));
  c=mix(c,#c994ff,bell(d+.045,.11)*(.22+.48*shine));
  c=mix(c,#220637,smoothstep(-.036,.083,d));
  c=rim(c,#e1baff,bell(d,.035)*(.23+.7*bell(x-.82+.35*sin(t*.93),.28)));
  float under=y-.819-.33*x+.06*sin(3.8*x+t*.84);
  return mix(c,#fa7c98,smoothstep(-.14,.094,under));
}

// Riot. A blue curl rolls over a red front. The bright pocket of lime
// grows into the gap from the left while the darker eddy recedes.
vec3 riot(vec2 p,float t){
  float x=p.x,y=p.y;
  float u=x-.463-.115*sin(t*.9);
  float ridge=.36-.057*cos(u*7.2)+.018*sin(3.65*u+t*.98)+.058*sin(t*.84);
  float d=y-ridge;
  float arc=y-.543-.036*cos(5.6*x-t*1.16)-.043*sin(t*.85+1.3*x);
  float red=y-.79-.061*cos(4.48*x-1.04*t)-.054*sin(t*.82+3.64*x);
  float foot=y-1.11+.38*x+.049*sin(4.2*x-t);
  vec3 c=mix(#140829,#0525d6,1.-smoothstep(.02,.64,x+.5*y-.03*sin(t)));
  c=mix(c,#00ded0,.86*bell(y-.108+.23*x+.056*sin(2.7*x+.89*t),.081)*bell(x-.07-.18*sin(.88*t),.31));
  c=mix(c,#172cf3,bell(d+.09,.079)*(.9-.67*x));
  c=mix(c,#fb4089,smoothstep(-.042,.061,d));
  c=mix(c,#f7a0dd,bell(d,.022)*smoothstep(.09,.49,x)*.65);
  c=mix(c,#ff1e06,bell(d-.104,.077));
  c=mix(c,#fa81c7,bell(arc,.113)*(1.-smoothstep(.28,.82,x)*.7));
  float pocket=smoothstep(.312,.48,x-.085*sin(t))*smoothstep(-.018,.039,d)*(1.-smoothstep(.074,.136,d));
  c=mix(c,#100825,pocket);
  c=mix(c,#ff2205,bell(d-.139,.049)*smoothstep(.32,.83,x)*.84);
  float wedge=x+.98*sqrt(sq(arc*3.2)+.006)-.477-.105*sin(.82*t);
  c=mix(c,#fff061,(1.-smoothstep(-.08,.165,wedge))*.98);
  c=mix(c,#00d4a7,1.-smoothstep(-.33,-.011,wedge));
  c=mix(c,#ff2605,bell(red,.123));
  c=mix(c,#fe92c8,bell(foot+.05,.091)*.8);
  c=mix(c,#2622ae,smoothstep(-.046,.081,foot));
  return mix(c,#13082f,smoothstep(.014,.164,foot));
}

// Soft Space. Two quietly turning translucent planes overlap. Their
// intersection is lit by a diffuse, moving source beyond the frame.
vec3 softSpace(vec2 p,float t){
  float x=p.x,y=p.y;
  float height=.621+.115*sin(.86*t+2.5*x-.83);
  vec2 v=(p-vec2(.72+.17*sin(t),.246+.132*sin(.84*t)))/vec2(.43,.488);
  float d=length(v)-1.;
  float l=y-.267+.543*x-.283*x*x+.105*sin(2.7*x-.98*t);
  vec3 c=mix(#b4c8ff,#fbf9fd,smoothstep(-.2,.62,y+.16*cos(4.25*x+t)));
  c=mix(c,#ffc1af,smoothstep(height-.18,height+.48,y));
  vec3 veil=mix(#bcc2ff,#d6efff,smoothstep(.15,.76,y+.07*sin(.88*t)));
  c=mix(c,veil,(1.-smoothstep(-.42,.15,d))*(.64+.18*cos(2.*x+t*.84)));
  c=rim(c,#fffaff,.26*bell(d,.113)*bell(x-.277-.14*sin(t),.26));
  return rim(c,#fffaff,(.35*bell(l,.005)+.19*bell(l,.071))*bell(x-.17-.19*sin(t),.22));
}

// North Glow. Two banks of charged particles pass in opposing directions,
// a finer blue-green thread skimming along the cooler lower front.
vec3 northGlow(vec2 p,float t){
  float x=p.x,y=p.y;
  float a=y-.194+.162*cos(3.28*x+.31+.64*sin(.98*t))+.024*sin(6.3*x-t*1.05);
  float b=y-.93+.235*x-.015*cos(5.2*x+t*.93)+.079*sin(t*.86+1.9*x-.97);
  float k=b+.109+.061*x-.026*cos(4.11*x-t*1.35)+.015*sin(4.1*x+t*.95);
  float spark=dust(p,38.,t)+.65*dust(p,83.,t*.5);
  float light=bell(x-.435-.286*sin(.85*t),.441);
  float lower=bell(x-.677+.25*sin(.92*t),.444);
  vec3 c=mix(#0e1511,#184323,.52*bell(b+.096,.304));
  c=mix(c,#379721,bell(a+.031,.138)*(.26+.61*light));
  c=mix(c,#8def42,bell(a,.047+.037*(1.-x))*(.17+.65*light));
  c=mix(c,#3b8822,bell(b,.151)*.86);
  c=mix(c,#36a999,bell(k+.024,.086)*lower*.58);
  c=mix(c,#a1f3e1,bell(k,.011+.016*x)*lower*.80);
  c=mix(c,#94ea36,bell(b,.069)*(.34+.61*lower));
  return c+spark*#fff8db*.67;
}

// Flashover. The brightest point slides round a convex rim. The thin
// spectral bands follow its local normal as the curve tilts.
vec3 flashover(vec2 p,float t){
  float x=p.x,y=p.y;
  float u=x-.423-.159*sin(.85*t);
  float curve=.785+.075*sin(t*.93)-.865*u*u+.021*sin(6.1*u-1.08*t);
  float d=(y-curve)*inversesqrt(1.+sq(1.31*u));
  float flare=bell(u-.296*sin(1.32*t),.203);
  vec3 c=mix(#07051b,#1519bb,bell(d,.094));
  c=mix(c,#882bfb,bell(d,.048));
  c=mix(c,#fa4526,bell(d-.021,.014));
  vec3 sky=mix(#16089e,#8232fb,smoothstep(-.24,.317,y+.101*sin(4.43*x-t)));
  sky=mix(sky,#ff2417,(1.-smoothstep(.096,.823,x-.29*y+.091*sin(5.*y+.91*t)))*smoothstep(-.132,.23,y+.078*cos(5.*x-.89*t)));
  sky=mix(sky,#ff3921,smoothstep(-.327,-.112,d));
  sky=mix(sky,#ff9516,smoothstep(-.23,-.036,d));
  sky=mix(sky,#ffebc8,exp(min(d,0.)*32.));
  c=mix(c,sky,1.-smoothstep(.001,.026,d));
  c=mix(c,#fff9d9,.92*bell(d,.014));
  c=mix(c,#8efbd0,bell(d,.009+.002*flare));
  return rim(c,#ffedc2,flare*.26*bell(d+.062,.093));
}

// Pearl. Light scattering through a milky shell, with a grazing
// iridescent sheen and warm light returning from the back surface.
vec3 pearl(vec2 p,float t){
  float x=p.x,y=p.y;
  float v=y-.214-.327*x-.026*sin(4.65*x+t*.89-1.18)-.084*sin(.96*t-1.1*x+.52);
  float b=y-.862-.293*x+.031*sin(.97*t+3.4*x-.77)+.078*sin(t*.74);
  float sheen=.51+.47*cos(4.86*x-1.2*t-1.);
  vec3 c=mix(#af99da,#c5b1e8,.52+.41*sin(2.8*x+t*.91));
  c=mix(c,#dfafd1,smoothstep(.018,.217,v));
  c=mix(c,#f1e5f5,bell(v,.102)*(.41+.56*sheen));
  c=mix(c,#eac8ec,bell(v-.114,.076)*(.49+.35*(1.-sheen)));
  c=mix(c,#f7f2f0,smoothstep(-.308,-.045,b));
  c=mix(c,#eba99f,.63*bell(b-.02,.044));
  c=mix(c,#985f86,smoothstep(-.009,.091,b));
  return rim(c,#f9e3ed,.36*bell(b+.091,.16)*bell(x-.53-.36*sin(t),.31));
}

// Cold Front. The crest leads two layers of fluid. Advect the narrow
// striations with the upper layer, and darken them in the troughs.
vec3 coldFront(vec2 p,float t){
  float x=p.x,y=p.y;
  float crest=.648-.209*x+.029*sin(5.1*x+.72*t)+.055*sin(t*1.07-2.94*x+.67);
  float d=y-crest;
  float front=y-.822+.061*sin(8.7*x-.84*t-.43)+.061*sin(3.4*x+1.11*t);
  float f=d+.04*sin(7.3*x+d*8.-2.*t)+.018*sin(14.7*x+8.6*d-2.37*t)+.009*sin(27.*x+11.*d-3.1*t);
  float q=front+.018*sin(11.*x+7.*front-1.92*t)+.009*sin(21.*x+5.*front-2.51*t);
  float a=.56*noise(vec2(2.41*x-.51*t,33.*f))+.29*noise(vec2(4.32*x-.98*t,91.*f))+.15*noise(vec2(7.1*x-1.42*t,184.*f));
  float b=.63*noise(vec2(x*3.-t*.71,54.*q))+.37*noise(vec2(x*4.8-t*1.18,135.*q));
  float light=.55+.25*sin(.83*t);
  vec3 sky=mix(#061122,#0c60ac,bell(d,.059)*.53);
  vec3 c=mix(#0f5b99,#7cd9fb,clamp(.74+.68*(a-.48)-1.67*f+.34*bell(x-light,.293),0.,1.));
  c=mix(c,#225583,.43*bell(f-.211,.047)*(.53+.47*cos(x*8.-t)));
  c=rim(c,#ace6ff,.52*bell(d-.014,.017)*bell(x-light,.354));
  vec3 deep=mix(#051837,#2d8bca,clamp(.63-2.89*q+.46*(b-.53),0.,1.));
  deep=rim(deep,#3cadff,.24*b*bell(q-.084,.068));
  c=mix(c,deep,smoothstep(-.025,.054,front+.019*(.5-b)));
  return mix(sky,c,smoothstep(-.013,.016,d));
}

// Hot Oil. A violet meniscus follows a column of cool pigment.
// The warm flow crossing underneath stretches into a second blue lobe.
vec3 hotOil(vec2 p,float t){
  float x=p.x,y=p.y;
  float neck=.436-.054*sin(14.4*y-.91*t-.76)-.435*smoothstep(.28,.7,y)+.049*sin(5.2*y-1.21*t);
  float u=x-neck;
  float k=y-.419-.957*sq(1.08-x)+.04*sin(3.64*x+t)-.058*sin(3.*y-.85*t);
  vec3 cool=mix(#1425fb,#07dfcf,bell(u+.177,.151)*bell(y,.315));
  cool=mix(cool,#5615da,bell(u+.044,.082));
  vec3 c=mix(cool,#0b0515,smoothstep(-.086,.039,u));
  float gleam=y-.127-.084*sin(4.76*x+t*.91);
  c=mix(c,#ff2367,smoothstep(.025,.241,u)*bell(gleam,.196));
  c=mix(c,#fc195c,smoothstep(-.46,-.197,k));
  c=mix(c,#ff942a,smoothstep(-.287,-.056,k));
  c=mix(c,#ffef52,bell(k+.033,.091));
  c=mix(c,#03d3b5,smoothstep(-.028,.065,k));
  float stream=x-.485-.721*sq(1.-y)+.102*sin(t*.94-3.*y+.95);
  c=mix(c,#007de1,.89*bell(stream,.091)*smoothstep(.029,.135,k));
  return mix(c,#0733ea,smoothstep(.16,.615,k));
}

// Under Glow. Light spreads from the vanishing point through two layers
// of haze. The reflected glow has a slower, shorter falloff.
vec3 underGlow(vec2 p,float t){
  float x=p.x,y=p.y;
  float h=.722+.063*sin(.86*t)+.007*sin(3.2*x+.89*t);
  float d=y-h;
  float spot=x-.452-.267*sin(t*.95);
  float power=.195+.805*bell(spot,.42+.077*sin(1.41*t));
  float halo=exp(min(0.,d)*6.42)*power;
  vec3 sky=mix(#09091a,#2d286a,bell(d+.094,.338)*(.5+.39*power));
  sky=mix(sky,#c582bd,min(1.,1.06*halo));
  sky=mix(sky,#ffc6ea,bell(d,.062)*power);
  vec3 base=mix(#130e21,#753d59,exp(-max(d,0.)*6.65)*power);
  base=mix(base,#f1a798,exp(-max(d,0.)*21.)*power);
  vec3 c=mix(sky,base,smoothstep(-.011,.006,d));
  return rim(c,#ffd0ba,bell(d,.024)*(.19+.34*power));
}

vec3 scene(int id,vec2 p,float t,float g){
  if(id==0)return crossing(p,t);
  if(id==1)return venom(p,t);
  if(id==2)return neon(p,t);
  if(id==3)return dream(p,t);
  if(id==4)return fever(p,t);
  if(id==5)return molten(p,t,g);
  if(id==6)return riptide(p,t);
  if(id==7)return rose(p,t);
  if(id==8)return hot(p,t);
  if(id==9)return polar(p,t);
  if(id==10)return firstLight(p,t);
  if(id==11)return ultraSilk(p,t);
  if(id==12)return riot(p,t);
  if(id==13)return softSpace(p,t);
  if(id==14)return northGlow(p,t);
  if(id==15)return flashover(p,t);
  if(id==16)return pearl(p,t);
  if(id==17)return coldFront(p,t);
  if(id==18)return hotOil(p,t);
  return underGlow(p,t);
}
float grainAmount(int id){
  if(id==5||id==14||id==19)return .118;
  if(id==10||id==12||id==15||id==18)return .065;
  return .036;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x/size.x,1.-gl_FragCoord.y/size.y);
  // Grain stays registered to the screen, avoiding flicker in dark tones.
  float g=hash(gl_FragCoord.xy)+hash(gl_FragCoord.yx+7.)-1.;
  int id=currentScene;
  float time=mod(clockTime,${sceneSeconds}.);
  vec3 c=scene(id,p,time-1.9,g);
  float strength=grainAmount(id);
  if(time>3.65){
    // Both scenes keep moving throughout the handoff. The incoming one
    // reaches exactly the same phase on the next tick, including the wrap.
    int next=nextScene;
    float sweep=.48+.30*sin(p.x*2.9+p.y*1.7+float(id)*1.41)+.15*(p.y-.5);
    float a=smoothstep(0.,1.,(time-3.65-.67*sweep)/.68);
    vec3 b=scene(next,p,time-6.9,g);
    c=sqrt(mix(c*c,b*b,a));
    strength=mix(strength,grainAmount(next),a);
  }
  outputColor=vec4(c+g*strength*min(1.,.33+2.*max(c.r,max(c.g,c.b))),1.);
}`.replace(/#[a-f0-9]{6}/gi,hex=>'vec3('+hex.slice(1).match(/../g).map(v=>(parseInt(v,16)/255).toFixed(5)).join(',')+')');

// The review player can isolate one collection. The site plays all of them.
export function createWallpaperRenderer(canvas, first = 0, count = stills.length-first) {
  const period = count * sceneSeconds;
  const gl = canvas.getContext('webgl2', {alpha:false, depth:false, antialias:false, powerPreference:'low-power'});
  if (!gl) throw new Error('WebGL 2 unavailable');
  const program = gl.createProgram();
  for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    const logs = gl.getAttachedShaders(program).map(s=>gl.getShaderInfoLog(s));
    throw new Error(logs.join(' ') || gl.getProgramInfoLog(program));
  }
  gl.useProgram(program);
  const current = gl.getUniformLocation(program,'currentScene'), next = gl.getUniformLocation(program,'nextScene');
  const clock = gl.getUniformLocation(program,'clockTime'), size = gl.getUniformLocation(program,'size');
  let lastScene = -1;
  return seconds => {
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(size,canvas.width,canvas.height);
    // Select the pair once at each boundary. A single clock drives both
    // renders during the transition, without per-pixel index arithmetic.
    const phase = Math.fround(seconds % period) % period;
    const index = Math.floor(phase / sceneSeconds);
    if (index !== lastScene) {
      gl.uniform1i(current, first + index);
      gl.uniform1i(next, first + (index+1) % count);
      lastScene = index;
    }
    gl.uniform1f(clock,phase);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

// The only bitmaps are used by the low-motion and non-WebGL path.
// Decode just the current image and its successor, and only on request.
export function wallpaperPlayer(tube, ready, fail) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let canvas, render, active = false, inView = false, position = 0, last = null, frame = 0, timer = 0;
  let useStills = false, lostCanvas = null, pending = null, cached = null, currentImage = null;
  const running = () => active && inView && !document.hidden;
  const index = () => Math.floor(position/sceneMs);
  const stop = () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    frame = timer = 0;
    last = null;
  };
  function resize() {
    if (!canvas || !tube.clientWidth) return;
    const scale = Math.min(3, devicePixelRatio || 1);
    const width = Math.round(tube.clientWidth * scale), height = Math.round(tube.clientHeight * scale);
    if (width === canvas.width && height === canvas.height) return;
    canvas.width = width;
    canvas.height = height;
    if (render) render(position / 1000);
    else if (currentImage) canvas.getContext('2d').drawImage(currentImage, 0, 0, width, height);
  }
  function setup(recovered) {
    stop();
    if (!active) {
      canvas?.remove();
      canvas = render = currentImage = pending = cached = null;
      return;
    }
    const next = recovered || document.createElement('canvas');
    next.className = 'wallpaper';
    next.setAttribute('aria-hidden','true');
    render = null;
    if (!motion.matches && !useStills && !lostCanvas) {
      try {
        render = createWallpaperRenderer(next);
        next.addEventListener('webglcontextlost', e => {
          e.preventDefault();
          if (next !== canvas) return;
          // Keep this canvas alive while a still covers the interruption.
          // A restored context needs a new program and new uniform locations.
          lostCanvas = next;
          next.addEventListener('webglcontextrestored', () => {
            lostCanvas = null;
            if (!motion.matches) setup(next);
          }, {once:true});
          setup();
        }, {once:true});
      } catch {
        useStills = true;
        return setup();
      }
    }
    canvas?.remove();
    canvas = next;
    tube.insertBefore(canvas,tube.querySelector('.glass'));
    currentImage = pending = cached = null;
    resize();
    watch();
  }
  const load = i => {
    const picture = new Image();
    picture.src = new URL(stills[i], import.meta.url).href;
    return { i, decoded:picture.decode().then(() => picture, () => null) };
  };
  function paint(i) {
    if (canvas.dataset.scene !== String(i)) canvas.dataset.scene = i;
    if (!canvas.classList.contains('showing')) {
      canvas.classList.add('showing');
      ready();
    }
  }
  function tick(now) {
    frame = timer = 0;
    if (!running()) return stop();
    if (last !== null) position = (position + Math.max(0, now - last)) % loopMs;
    last = now;
    const i = index();
    if (render) {
      render(position/1000);
      paint(i);
      frame = requestAnimationFrame(tick);
      return;
    }
    if (pending) return;
    if (!currentImage || canvas.dataset.scene !== String(i)) {
      const task = pending = cached?.i === i ? cached : load(i);
      task.decoded.then(image => {
        if (pending !== task) return;
        pending = null;
        if (!running()) return;
        if (!image && !currentImage) return fail();
        if (image) {
          currentImage = image;
          canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
          paint(i);
        }
        cached = load((i+1)%stills.length);
        last = performance.now();
        timer = setTimeout(() => { timer = 0; watch(); },sceneMs-position%sceneMs);
      });
    } else {
      paint(i);
      timer = setTimeout(() => { timer = 0; watch(); },sceneMs-position%sceneMs);
    }
  }
  function watch() {
    if (!running()) return stop();
    if (!frame && !timer && !pending) frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(resize).observe(tube);
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; watch(); }).observe(tube);
  document.addEventListener('visibilitychange',watch);
  motion.addEventListener('change',() => setup());
  return enabled => {
    active = enabled;
    if (!enabled) {
      stop();
      pending = null;
      canvas?.classList.remove('showing');
      return;
    }
    if (!canvas) setup();
    else { resize(); watch(); }
  };
}
