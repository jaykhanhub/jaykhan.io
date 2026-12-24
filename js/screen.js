// What the Macintosh shows, drawn on the graphics card: first the paint program with "hello." being written, with the black edge of a real 1984 tube, then the bay at the Golden Gate in purple dots over the whole glass.
// The dots are worked out for the exact size of the screen in front of the visitor, so they are round and even on a phone and on a big monitor. art/gate.mjs prepares the picture.
import { HELLO, DOT, PEN } from './hello.js';
const VERT = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
// The lamps along the bridge, from the north end to the south end, then the two lights on top of the towers. Shares of the picture, printed by art/gate.mjs
const LAMPS = [[0.7116, 0.4389], [0.6649, 0.4475], [0.6234, 0.4551], [0.5862, 0.4607], [0.5528, 0.4648], [0.5224, 0.4689], [0.4949, 0.4729], [0.4697, 0.477], [0.4466, 0.481], [0.4253, 0.485], [0.4056, 0.489], [0.3874, 0.493], [0.3705, 0.497], [0.3548, 0.501], [0.3401, 0.5049], [0.3263, 0.5089], [0.3134, 0.512], [0.3013, 0.5143]], TOPS = [[0.618, 0.196], [0.3277, 0.3561]];
const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 R;uniform vec4 LIT;uniform float T,NIGHT,MIX,DOTS;uniform sampler2D PAINT,GATE;uniform vec2 LAMP[18];uniform vec2 CAR[8];uniform vec3 BIRD[3];
const float HOR=.5858;const vec2 LIGHT=vec2(.9023,.2905),SUN=vec2(.1628,.556),MOON=vec2(.1628,.205);
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n2(p)*.55+n2(p*2.1+3.7)*.29+n2(p*4.3+9.1)*.16;}
// one of the four grey pictures in the file: light and dark, how much bridge, how light the bridge is, and sky / sea / land. u counts in the frame art/gate.mjs traced them in, which has the shape of the lit field. The picture goes on beyond it: a strip left and right, and the sky above
vec2 at(vec2 u,vec2 k,float n){vec2 e=vec2(n)/vec2(textureSize(GATE,0)),t=vec2((u.x-.5)*LIT.z+.5,(u.y-1.)*LIT.w+1.);return clamp(t*.5,e,.5-e)+k*.5;}
float part(vec2 u,vec2 k){return texture(GATE,at(u,k,1.5)).r;}
// is there land or water within some 10 points of the picture?
float shore(vec2 u){return textureLod(GATE,at(u,vec2(1.),12.),3.).r;}
float drop(float d,float r){return exp(-d*d/(r*r));}
/* how light the picture is at a point, from 0 to 1 */
float scene(vec2 u){
  float zone=part(u,vec2(1.)),land=smoothstep(.62,.9,zone),sea=smoothstep(.2,.45,zone)*(1.-land),deep=clamp((u.y-HOR)/(1.-HOR),0.,1.),A=R.x*LIT.z/(R.y*LIT.w);
  // sea: rows of waves that come closer, and the light that breaks on them
  float row=log(deep*7.+.22)*13.,sway=sin(row*2.2-T*1.15+n2(vec2(u.x*5.,row))*5.);
  vec2 s=u+sea*vec2(sway*.0035*(.35+deep*2.4),cos(row*1.7-T*.9+u.x*9.)*.0028*deep);
  // sky: thin clouds that drift
  float sky=1.-max(sea,land);s.x+=sky*.012*sin(T*.07+u.y*7.);if(sky>0.&&shore(s)>.01)s=u; // a drifting cloud never drags the lighthouse or a hill along
  float t=part(s,vec2(0.));
  float way=drop(u.x-SUN.x,.035+deep*.085),spark=n2(vec2(u.x*(46.-deep*26.)+sin(row+T*.4)*.6,row*2.6-T*.75));
  float cloud=fbm(vec2(u.x*2.6-T*.028,u.y*8.+T*.004));
  float day=t+sky*((cloud-.5)*.20*smoothstep(.56,.16,u.y)+.05*drop(length((u-SUN)*vec2(A,1.)),.16)*sin(T*.7));
  day+=sea*(way*(smoothstep(.52,.86,spark)*.55-.10)+(1.-way)*smoothstep(.80,.97,spark)*.20+sway*.030);
  // the same bay at night: stars, a moon where its light meets the water, darker land
  vec2 m=(u-MOON)*vec2(A,1.);float moon=smoothstep(.047,.042,length(m)),veil=smoothstep(.42,.75,fbm(vec2(u.x*3.-T*.03,u.y*9.)));
  vec2 g=vec2(u.x*A,u.y)*21.,c=floor(g),q=fract(g)-.5-(vec2(h1(c),h1(c+7.))-.5)*.6;float star=step(.80,h1(c+3.))*smoothstep(.15,.05,length(q))*(.65+.35*sin(T*(1.+h1(c)*2.)+h1(c+5.)*6.3));
  float dark=.13+.25*drop(HOR-u.y,.30)+.42*drop(length(m),.11)+veil*.07+(1.-veil*.8)*star*.85*smoothstep(.52,.34,u.y);
  dark=max(dark,moon);dark=mix(dark,.10+t*.42+way*(t*.42+smoothstep(.55,.85,spark)*.35)+(1.-way)*smoothstep(.86,.98,spark)*.22+sway*.02,sea);dark=mix(dark,t*.62+.01,land);
  float v=mix(day,dark,NIGHT);
  // fog that rolls in under the bridge
  float bank=smoothstep(.105,.0,abs(u.y-.578)/(1.+.5*sin(u.x*7.+T*.10)))*smoothstep(.95,.62,u.x)*smoothstep(.02,.24,u.x),puff=smoothstep(.40,.78,fbm(vec2(u.x*4.2-T*.055,u.y*13.+T*.012)))*bank;
  v=mix(v,mix(.90,.46,NIGHT),puff*.50*(1.-land*.85));
  // the bridge stands in it
  float cover=part(u,vec2(1.,0.)),steel=part(u,vec2(0.,1.)),lift=smoothstep(.50,.20,u.y);steel=mix(steel*.95,.40+steel*.55+lift*.16,NIGHT);
  v=mix(v,mix(steel,mix(.90,.46,NIGHT),puff*.42),cover);
  // lamps and cars on the bridge, the lights on the towers, the lighthouse
  float lamps=0.;for(int i=0;i<18;i++)lamps=max(lamps,drop(length((u-LAMP[i])*vec2(A,1.)),.0052));for(int i=0;i<8;i++)lamps=max(lamps,.9*drop(length((u-CAR[i])*vec2(A,1.)),.0050));
  float tops=max(drop(length((u-vec2(.618,.196))*vec2(A,1.)),.009),drop(length((u-vec2(.3277,.3561))*vec2(A,1.)),.007))*smoothstep(-.2,.6,sin(T*1.9));
  v+=NIGHT*(lamps*.75+tops);
  vec2 b=(u-LIGHT)*vec2(A,1.);float turn=T*.62,side=cos(turn),front=pow(max(0.,sin(turn)),14.),cone=smoothstep(1.,.25,abs(b.y+abs(b.x)*.02)/(.008+abs(b.x)*.085))*exp(-abs(b.x)*1.5);
  float beam=cone*(b.x<0.?max(0.,side):max(0.,-side))*(1.-land)*(1.-cover*.6);v+=beam*mix(.06,.52,NIGHT)+drop(length(b),.012+.03*front)*(.55+.45*front)*mix(.35,1.,NIGHT);
  // gulls
  for(int i=0;i<3;i++){vec2 w=(u-BIRD[i].xy)*vec2(A,1.)/.021;float x=abs(w.x),wing=abs(w.y+x*BIRD[i].z*(1.-x*.42)*1.15-.1);v=mix(v,mix(.08,.62,NIGHT),smoothstep(.17,.05,wing)*smoothstep(1.,.86,x)*(1.-land)*(1.-cover));}
  return clamp(v,.015,.995);
}
vec3 ink(float t){return t<.34?mix(vec3(.071,.020,.196),vec3(.329,.141,.612),t/.34):mix(vec3(.329,.141,.612),vec3(.471,.259,.784),min(1.,(t-.34)/.5));}
vec3 paper(float t){return mix(vec3(.965,.690,.769),vec3(1.,.941,.906),clamp((t-.25)/.6,0.,1.));}
void main(){
  vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),g=f/R,c=g-.5,a=(g-LIT.xy)/LIT.zw-.5; // c counts from the middle of the glass, a from the middle of the lit field
  // purple dots, over the whole glass. The glass is round, so a picture swells a little
  vec2 b=c*(1.+dot(c,c)*.022)*1.004;float pitch=R.x/DOTS;vec2 k=f/pitch*6.28318;
  float t=scene(vec2(b.x/LIT.z+.5,(b.y-.5)/LIT.w+1.)),spot=.5-.25*(cos(k.x)+cos(k.y)),soft=1.5708/pitch*length(sin(k))*.62+.012,on=smoothstep(-soft,soft,t-spot);
  vec3 gate=mix(ink(t),paper(t),on)*(1.-.32*pow(length(c)*1.2,3.));
  // the paint program, on the lit field only
  vec2 h=.5+a*(1.+dot(a,a)*.022)*1.004,S=R*LIT.zw,e=(abs(h-.5)-.5)*S+S.x*.018;float edge=clamp(.5-(length(max(e,0.))+min(max(e.x,e.y),0.)-S.x*.018),0.,1.);
  vec2 w=texture(PAINT,h).rg;vec3 page=mix(mix(vec3(.780,.900,.985),vec3(.690,.835,.940),h.y+.25*dot(a,a)),vec3(.170,.208,.208),NIGHT),pen=mix(vec3(.040,.062,.110),vec3(.930,.950,.945),NIGHT),desk=mix(vec3(.365,.470,.550),vec3(.090,.112,.112),NIGHT);
  vec3 hello=(page+(pen-page)*w.r+(desk-page)*w.g)*(1.-.32*pow(length(a)*1.2,3.))*edge;
  // from one to the other: the dots grow over the page, from the middle outwards
  vec2 cell=floor(f/pitch+.5);float when=h1(cell+.5)*.34+length((cell*pitch/R-.5)*vec2(1.25,1.))*.92,grow=clamp((MIX*1.5-when)/.42,0.,1.),bloom=smoothstep(-soft,soft,grow*1.08-.04-spot);
  o=vec4(mix(hello,gate,MIX<=0.?0.:MIX>=1.?1.:bloom),1.);
}`;

/** canvas: the whole glass of the tube. paint, gate: the two pictures, already loaded. lit: where the lit field of a real tube sits on the glass (left, top, width, height as shares, from art/macintosh/frame.json). Returns null when the graphics card says no: then the still picture behind the canvas shows. */
export function screen(canvas, paint, gate, lit) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) return null;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let P, U, page; const pen = document.createElement('canvas'), x = pen.getContext('2d', { willReadFrequently: true }), lengths = []; pen.width = 512; pen.height = 342;
  const strokes = HELLO.map((d) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); lengths.push(p.getTotalLength()); return new Path2D(d); }), total = lengths.reduce((a, b) => a + b);
  const texture = (unit, src, smooth) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (smooth) gl.generateMipmap(gl.TEXTURE_2D); return t; };
  /** The page with the pen part of the way: black and white points, no greys, as on the real one. */
  const write = (k) => {
    x.clearRect(0, 0, 512, 342); x.lineWidth = PEN; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#f00'; let left = k * (total + 24);
    strokes.forEach((s, i) => { const l = Math.min(left, lengths[i]); left -= lengths[i]; if (l <= 0) return; x.setLineDash([l, 9999]); x.lineCap = l < lengths[i] ? 'round' : 'butt'; x.stroke(s); }); if (left > 0) { x.beginPath(); x.arc(DOT[0], DOT[1], DOT[2] * Math.min(1, left / 18), 0, 7); x.fill(); }
    const im = x.getImageData(0, 0, 512, 342), a = im.data; for (let i = 0; i < a.length; i += 4) { const on = a[i + 3] > 110; a[i] = 255; a[i + 3] = on ? 255 : 0; } x.putImageData(im, 0, 0); x.globalCompositeOperation = 'destination-over'; x.drawImage(paint, 0, 0); x.globalCompositeOperation = 'source-over';
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, page); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pen); gl.generateMipmap(gl.TEXTURE_2D);
  };
  const setup = () => {
    P = gl.createProgram(); gl.attachShader(P, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(P, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['R', 'LIT', 'T', 'NIGHT', 'MIX', 'DOTS', 'PAINT', 'GATE', 'LAMP', 'CAR', 'BIRD'].map((n) => [n, gl.getUniformLocation(P, n)])); gl.uniform1i(U.PAINT, 0); gl.uniform1i(U.GATE, 1); gl.uniform4fv(U.LIT, lit); gl.uniform2fv(U.LAMP, LAMPS.flat()); page = texture(0, pen, true); texture(1, gate, true); write(ink);
  };
  let ink = 0, night = 0, mix = 0, time = 34; setup();
  const road = (s) => { const n = LAMPS.length - 1, i = Math.min(n - 1, Math.floor(s * n)), f = s * n - i, a = LAMPS[i], b = LAMPS[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 0.004]; }, turn = (v) => v - Math.floor(v);
  const draw = () => {
    if (gl.isContextLost()) return; const w = canvas.width, h = canvas.height; gl.viewport(0, 0, w, h); gl.uniform2f(U.R, w, h); gl.uniform1f(U.T, time); gl.uniform1f(U.NIGHT, night); gl.uniform1f(U.MIX, mix); gl.uniform1f(U.DOTS, dots);
    gl.uniform2fv(U.CAR, Array.from({ length: 8 }, (_, i) => road(i % 2 ? turn(time * 0.021 + i * 0.137) : 1 - turn(time * 0.017 + i * 0.171))).flat());
    gl.uniform3fv(U.BIRD, [0, 1, 2].flatMap((i) => { const s = turn(time * 0.0125 + 0.13 + i * 0.022), flap = Math.sin(time * (3.6 + i * 0.5) + i * 2); return [1.15 - s * 1.5, 0.17 + i * 0.035 + 0.02 * Math.sin(time * 0.23 + i) + (s - 0.4) ** 2 * 0.12, 0.35 + 0.55 * flap * Math.max(0.15, Math.sin(time * 0.31 + i * 0.4))]; }));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  let dots = 84, lost = false; canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => { lost = false; setup(); draw(); });
  return {
    draw, get lost() { return lost; },
    /** Gives the canvas its size in real pixels. scale: how much larger the machine is shown at the moment. */
    size(cssWidth, cssHeight, scale = 1) { const r = Math.min(devicePixelRatio || 1, 3), w = Math.max(2, Math.round(cssWidth * r * scale)), h = Math.max(2, Math.round(cssHeight * r * scale)); dots = Math.round(Math.min(cssWidth / 2.3, (cssWidth * r) / 3.3)); /* a dot is never smaller than 3.3 real pixels, or it would turn into noise. Counted for its size on the main page, so the pattern does not change when the machine arrives there */ if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } },
    set(o) { if ('time' in o) time = o.time; if ('night' in o) night = o.night; if ('mix' in o) mix = o.mix; if ('ink' in o && o.ink !== ink) { ink = o.ink; write(ink); } }, get time() { return time; }, get night() { return night; }, get mix() { return mix; }, get ink() { return ink; },
  };
}
