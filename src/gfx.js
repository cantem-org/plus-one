// WebGL2, no library. Every dot is drawn; its place is computed from its number alone.
// A level is up to a million dots. A full level is captured as a picture and becomes one dot of the next.
export const SHAPES = { flat: 0, sphere: 1, shadow: 2, six: 3, knot: 4, galaxy: 5, web: 6 };
const M = 1e6, KW = 1024;

const COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
#define TAU 6.28318530718
float h1(uint n){ n=(n<<13U)^n; n=n*(n*n*15731U+789221U)+1376312589U; return float(n&0x7fffffffU)/2147483647.; }
`;
const DOTS_VS = COMMON + `
uniform vec2 uRes,uC; uniform float uN,uR,uSp,uHole,uDot,uTime,uMorph,uSort,uNow,uReplay,uAmp,uSpin,uMinPx,uSpawn,uOnly,uPad; uniform int uShape,uKinds,uStep; uniform vec4 uPulse[6]; uniform vec2 uTilt;
uniform sampler2D uKind,uBirth;
out vec3 vCol; out vec2 vP; out float vPx; flat out float vPad;
vec2 rot(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }
vec2 cpow(vec2 z,float e){ float r=length(z),a=atan(z.y,z.x); return pow(r,e)*vec2(cos(a*e),sin(a*e)); }
vec2 cmul(vec2 a,vec2 b){ return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x); }
vec2 hexa(int id){ // spiral of hexagon rings, spacing 1
  if(id==0) return vec2(0); int k=int(ceil((sqrt(12.*float(id)+9.)-3.)/6.)); if(1+3*k*(k-1)>id) k--; if(1+3*k*(k+1)<=id) k++;
  int j=id-(1+3*k*(k-1)),sd=j/k,t=j-sd*k; float a=float(sd)*TAU/6.,b=float(sd+2)*TAU/6.;
  return float(k)*vec2(cos(a),sin(a))+float(t)*vec2(cos(b),sin(b)); }
vec3 zeld(vec3 q,float D){ vec3 d=vec3(0); for(int i=0;i<16;i++){ float f=float(i); vec3 k=normalize(vec3(sin(f*12.9898),sin(f*78.233+1.),sin(f*37.719+2.)))*(5.5+f*.62); d+=normalize(k)*cos(dot(k,q)+f*2.4)/length(k); } return q+D*d*.62; }
vec3 shape(int id,float th,float u,float e){
  uint n=uint(id);
  if(uShape==1){ float z=1.-2.*u,r=sqrt(max(0.,1.-z*z)); vec3 p=vec3(cos(th)*r,sin(th)*r,z); float b=1.+.05*sin(p.x*5.+uTime*.5)*sin(p.y*4.-uTime*.4)*sin(p.z*5.); return p*b*.94; }
  if(uShape==2){ // circles of a 3-sphere, turned in four dimensions, seen as a shadow
    int F=192,f=id%F; float t=(float(id/F)+h1(uint(f)))/(uN/float(F)); int lat=f%6; float eta=(float(lat)+.6)/6.3*TAU*.25; float ph=float(f/6)/32.*TAU+float(lat)*.13,x=t*TAU;
    vec4 q=vec4(cos(eta)*vec2(cos(x),sin(x)),sin(eta)*vec2(cos(x+ph),sin(x+ph)));
    q.xw=rot(q.xw,uTime*.21+.6); q.yz=rot(q.yz,uTime*.13); vec3 p=q.xyz/(1.06-q.w); float l=length(p); return p*(1.12/(1.+.98*l))*1.0; }
  if(uShape==3){ // a slice of z1^5 + z2^5 = 1
    int k1=id%5,k2=(id/5)%5; float g=float(id/25); vec2 r=fract(vec2(.7548776662*g-floor(.7548776662*g),.5698402910*g-floor(.5698402910*g))+.5);
    if((id/25)%3!=0){ if((id/25)%2==0) r.x=floor(r.x*9.+.5)/9.; else r.y=floor(r.y*10.+.5)/10.; }
    float x=r.x*TAU*.25,y=(r.y*2.-1.)*1.05; vec2 c=vec2(cos(x)*cosh(y),-sin(x)*sinh(y)),s=vec2(sin(x)*cosh(y),cos(x)*sinh(y));
    vec2 z1=cmul(vec2(cos(TAU*float(k1)/5.),sin(TAU*float(k1)/5.)),cpow(c,.4)),z2=cmul(vec2(cos(TAU*float(k2)/5.),sin(TAU*float(k2)/5.)),cpow(s,.4)); float a=uTime*.23+.7;
    return vec3(z1.x,z2.x,cos(a)*z1.y+sin(a)*z2.y)*.66; }
  if(uShape==4){ float t=(u+h1(n)*.0004)*TAU,p=3.,q=7.; int str=id%48; float w=float(str)/48.*TAU+t*9.; t=(floor(float(id)/48.)+h1(n)*.5)/(uN/48.)*TAU;
    w=float(str)/48.*TAU+t*6.+uTime*.6; vec3 c=vec3((2.+cos(q*t))*cos(p*t),(2.+cos(q*t))*sin(p*t),sin(q*t)*1.25); float d=.002; float t2=t+d; vec3 c2=vec3((2.+cos(q*t2))*cos(p*t2),(2.+cos(q*t2))*sin(p*t2),sin(q*t2)*1.25);
    vec3 T=normalize(c2-c),B=normalize(cross(T,vec3(.1,.2,1.))),N=cross(B,T); return (c+(B*cos(w)+N*sin(w))*.3)*.325; }
  if(uShape==5){ float a=h1(n),b=h1(n+77777U),c=h1(n*3U+13U),r=pow(a,.62); float arm=float(id%3)*TAU/3.,wob=(b-.5)*(b-.5)*sign(b-.5)*4.2*(.35+.65*(1.-r)); float an=arm+log(r+.06)*3.1+wob+uTime*(.10+.05/(r+.2)); float th2=(c-.5)*(.05+.32*exp(-r*7.)); return vec3(cos(an)*r,sin(an)*r,th2)*1.12; }
  vec3 q=vec3(h1(n),h1(n+99991U),h1(n*5U+7U))*2.-1.; q=normalize(q+1e-4)*pow(h1(n*7U+3U),1./3.); return .93*zeld(q,e*(1.+.08*sin(uTime*.4)));
}
void main(){
  int id=ID*uStep; float fi=float(id); uint n=uint(id); float hh=h1(n*2654435U+11U);
  float th=TAU*float(n*1640531527U)/4294967296.; // the golden angle, exact at any number
  vec2 g=vec2(cos(th),sin(th))*sqrt(fi+(uKinds>0?.6:0.))*uSp;
  if(uSort>0.){ vec2 x=hexa(id)*uSp*1.9046; float m=smoothstep(0.,1.,clamp(uSort*1.8-hh*.8,0.,1.)); g=mix(g,x,m); }
  float r0=length(g); vec2 dir=r0>0.?g/r0:vec2(0.); float r=sqrt(uHole+r0*r0); if(uKinds==0&&id==0) r=0.;
  vec3 p=vec3(dir*r,0.); float sz=uDot*sqrt(float(uStep)); float glow=0.;
  if(uMorph>0.){ float u=(fi+.5)/uN,m=clamp(uMorph*1.7-.7*u,0.,1.); m=m*m*(3.-2.*m); vec3 s=shape(id,th,u,uMorph); 
    float ax=uTime*.17+uTilt.x*.5,ay=.5+.25*sin(uTime*.11)+uTilt.y*.4; if(uShape==5) ay+=.55; s.xz=rot(s.xz,uShape==5?uTilt.x*.4:ax*uSpin); s.yz=rot(s.yz,ay); p=mix(p,s*uR,m); }
  float rr=length(p);
  for(int i=0;i<6;i++){ float w=(rr-uPulse[i].x)/uPulse[i].z; float k=uPulse[i].y*exp(-w*w); glow+=k; p*=1.+k*.035*uPulse[i].z/max(rr,1.); }
  vec3 white=vec3(1.),slate=vec3(.150,.170,.200),it=vec3(.085,.40,1.);
  if(uKinds>0){
    int kd=int(texelFetch(uKind,ivec2(id&1023,id>>10),0).r*255.+.5); vCol=kd==0?white*1.25:kd==1?slate*(.75+.5*hh):it*(.8+.45*hh)*(.72+.42*sin(sqrt(fi)*.021+1.4*sin(sqrt(fi)*.0083)));
    if(uN-fi<4096.){ float a=uNow-texelFetch(uBirth,ivec2(id&63,(id>>6)&63),0).r; float d=kd==0?.55:.42; float k=clamp(a/d,0.,1.),e=1.-pow(1.-k,3.);
      float from=min(1.,uSpawn/max(r,1.)); p.xy*=mix(from,1.,e); p.xy=rot(p.xy,(1.-e)*-.9); sz*=k<1.?.55+.45*e+.35*sin(k*3.14159):1.; glow+=(1.-smoothstep(0.,d*2.4,a))*(kd==0?1.6:.7); if(a<0.) sz=0.; }
    if(kd>0){ vCol*=1.-uOnly; }
    if(uReplay>=0.){ float a=uReplay-fi; vCol*=a>=0.?.55+2.2*exp(-a*.55):.07; sz*=a>=0.?1.+.5*exp(-a*.7):.8; }
  } else {
    float v=pow(hh,6.),q=sqrt(fi),g1=.5+.5*sin(q*.031+1.7*sin(q*.0113+.8)),g2=.5+.5*sin(q*.0071+2.); // rings, like a tree
    vCol=mix(it*(.45+.45*h1(n+5U)),vec3(.80,.93,1.1),v*.8+.03)*(.42+.75*g1*(.45+.55*g2)+.28*g2); if(uMorph>0.) vCol*=mix(1.,.72+.5*smoothstep(-1.,1.,p.z/uR),uMorph);
    sz*=clamp(uN-fi,0.,1.); if(id==0) sz=0.; // dot 0 is the button
  }
  float f=3.4*uR,w=f/max(f-p.z,.2*f); vec2 c=uC+p.xy*w; sz*=w;
  vCol*=(1.+glow*1.5)*uAmp; float px=max(sz,uMinPx); vCol*=(sz/px)*(sz/px); vPx=px; vPad=px>4.?uPad:1.;
#ifdef QUAD
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vP=q; c+=q*(px*vPad+1.);
#else
  vP=vec2(0); gl_PointSize=2.*px*vPad+1.5;
#endif
  if(sz<=0.) c=vec2(-9e4);
  gl_Position=vec4((c/uRes*2.-1.)*vec2(1,-1),0,1);
}`;
const DOTS_FS = COMMON + `
in vec3 vCol; in vec2 vP; in float vPx; flat in float vPad; uniform sampler2D uTex; uniform float uTexOn; out vec4 o;
void main(){
#ifdef QUAD
  vec2 p=vP*(vPx*vPad+1.)/vPx;
#else
  vec2 p=(gl_PointCoord*2.-1.)*(2.*vPx*vPad+1.5)/(2.*vPx);
#endif
  float d=length(p),a=clamp((1.-d)*vPx+.5,0.,1.); vec3 c=vCol*a;
  float k=uTexOn*smoothstep(5.,13.,vPx); if(k>0.){ vec3 t=texture(uTex,vec2(p.x,-p.y)*.42+.5).rgb*step(max(abs(p.x),abs(p.y)),1.18); c=mix(c,t*1.5,k); }
  o=vec4(c,1.);
}`;
const QUAD_VS = COMMON + `out vec2 uv; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1); uv=p; gl_Position=vec4(p*2.-1.,0,1); }`;
const BG_VS = COMMON + `uniform vec2 uRes,uC; uniform float uZ,uA,uMin,uMax,uStreak,uClear; out float vA; out vec2 vD; out float vL;
void main(){ uint n=uint(gl_InstanceID); float a=h1(n*31U+1U)*TAU,d=.35+.65*h1(n*17U+5U),f=fract(h1(n*7U+9U)-uZ*d*.55); float r=uMin*pow(uMax/uMin,f); float b=smoothstep(0.,.25,f)*smoothstep(1.,.86,f)*smoothstep(uClear*.75,uClear*1.5,r);
  vec2 dir=vec2(cos(a),sin(a)); vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; float s=.7+1.1*d*h1(n+3U),len=s+min(uStreak*r*d,r*.5); vA=uA*b*d*(.35+.65*h1(n*3U))*sqrt(s/len); vD=q; vL=len/s;
  vec2 c=uC+dir*r+dir*q.x*(len+1.)+vec2(-dir.y,dir.x)*q.y*(s+1.); gl_Position=vec4((c/uRes*2.-1.)*vec2(1,-1),0,1); }`;
const BG_FS = COMMON + `in float vA; in vec2 vD; in float vL; out vec4 o; void main(){ float a=max(0.,1.-length(vD)); o=vec4(vec3(.42,.62,.95)*vA*a*1.4,1.); }`;
const BTN_FS = COMMON + `in vec2 uv; uniform vec2 uRes,uC; uniform float uRb,uFill,uHover,uTime,uRing,uHeld; uniform sampler2D uTex; out vec4 o;
void main(){ vec2 p=(vec2(uv.x,1.-uv.y)*uRes-uC); float d=length(p); float a=clamp(uRb-d+.5,0.,1.); vec3 c=vec3(.93,.96,1.)*a*mix(1.,.0,uFill);
  if(uFill>0.){ vec2 q=vec2(p.x,-p.y)/uRb*.42+.5; vec3 t=textureLod(uTex,q,2.5).rgb; c+=(t*1.9+vec3(.02,.04,.07))*a*uFill; float r=clamp(1.8-abs(d-uRb+1.),0.,1.); c+=vec3(.95,.98,1.)*r*uRing; }
  c*=1.+uHover*.25; float g=max(0.,d-uRb); c+=vec3(.5,.75,1.)*exp(-g/ (uRb*.55))*(1.-a)*(.10+.16*uHover)*(1.-.5*uFill);
  if(uHeld>0.){ float r=clamp(1.6-abs(d-uRb-9.),0.,1.); c+=vec3(1.)*r*uHeld; }
  o=vec4(c,a*.96); }`;
const DOWN_FS = COMMON + `in vec2 uv; uniform sampler2D uTex; uniform vec2 uPx; uniform float uFirst; out vec4 o; void main(){ vec3 s=vec3(0); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ float w=float((2-abs(x))*(2-abs(y)))/16.; vec3 t=texture(uTex,uv+vec2(x,y)*uPx).rgb; if(uFirst>0.) t=min(t,vec3(6.)); s+=w*t; } o=vec4(s,1.); }`;
const UP_FS = COMMON + `in vec2 uv; uniform sampler2D uTex; uniform vec2 uPx; uniform float uK; out vec4 o; void main(){ vec3 s=vec3(0); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=float((2-abs(x))*(2-abs(y)))/16.*texture(uTex,uv+vec2(x,y)*uPx).rgb; o=vec4(s*uK,1.); }`;
const OUT_FS = COMMON + `in vec2 uv; uniform sampler2D uTex,uBloom; uniform vec2 uRes,uC; uniform float uTime,uGlow,uGlowR,uDim,uBloomK; out vec4 o;
void main(){ vec3 c=texture(uTex,uv).rgb*uDim+texture(uBloom,uv).rgb*uBloomK*uDim; vec2 p=vec2(uv.x,1.-uv.y)*uRes-uC; float d=length(p)/uGlowR; c+=mix(vec3(.10,.42,.95),vec3(.9,.97,1.),exp(-d*2.2))*uGlow*exp(-d*1.5);
  float m=max(max(c.r,c.g),max(c.b,1e-5)); vec3 h=mix(c/m,vec3(1.),.85*smoothstep(1.1,5.5,m)); c=h*(1.-exp(-m*1.6)); c=pow(c,vec3(1./2.2)); vec3 bg=vec3(.036,.041,.050); c=bg+c*(1.-bg); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); o=vec4(c+(n-.5)/255.,1.); }`;

export function createGfx(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return null;
  const half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const IF = half ? gl.RGBA16F : gl.RGBA8, TY = half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
  const prog = (vs, fs, def = '') => {
    const p = gl.createProgram(); const ins = s => s.replace('#version 300 es', '#version 300 es\n' + def);
    for (const [t, s] of [[gl.VERTEX_SHADER, ins(vs)], [gl.FRAGMENT_SHADER, ins(fs)]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); } return { p, u };
  };
  const P = { pt: prog(DOTS_VS, DOTS_FS, '#define ID gl_VertexID'), qd: prog(DOTS_VS, DOTS_FS, '#define QUAD\n#define ID gl_InstanceID'), bg: prog(BG_VS, BG_FS), btn: prog(QUAD_VS, BTN_FS), down: prog(QUAD_VS, DOWN_FS), up: prog(QUAD_VS, UP_FS), out: prog(QUAD_VS, OUT_FS) };
  gl.bindVertexArray(gl.createVertexArray());
  const tex = (w, h, i, f, t, filt, mip) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); if (mip) gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, i, w, h); else gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; };
  const target = (w, h, mip) => { const t = tex(w, h, IF, gl.RGBA, TY, gl.LINEAR, mip), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  const kinds = new Uint8Array(KW * KW), kindT = tex(KW, KW, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.NEAREST); let lo = 0, hi = 0;
  const births = new Float32Array(4096).fill(-99), birthT = tex(64, 64, gl.R32F, gl.RED, gl.FLOAT, gl.NEAREST); let birthDirty = true;
  let W = 0, H = 0, lite = 1, main = null, chain = [], sprites = new Map();
  const free = t => { if (t) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); } };
  const pulses = new Float32Array(24);

  function resize(w, h) { if (w === W && h === H) return; W = canvas.width = w; H = canvas.height = h; free(main); chain.forEach(free); main = target(w, h); chain = []; let a = w, b = h; for (let i = 0; i < 6 && Math.min(a, b) > 12; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); chain.push(target(a, b)); } }
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };

  // One level: n dots, outer radius R, around c.
  function level(o) {
    const big = o.dot * 2 > 44, q = big ? P.qd : P.pt, u = q.u, n = Math.min(M, Math.ceil(o.n)); if (n < 1) return;
    gl.useProgram(q.p); gl.uniform2f(u.uRes, o.w, o.h); gl.uniform2f(u.uC, o.cx, o.cy);
    gl.uniform1f(u.uN, o.n); gl.uniform1f(u.uR, o.R); gl.uniform1f(u.uSp, o.sp); gl.uniform1f(u.uHole, o.hole); gl.uniform1f(u.uDot, o.dot); gl.uniform1f(u.uTime, o.time); gl.uniform1f(u.uMorph, o.morph || 0); gl.uniform1f(u.uSort, o.sort || 0);
    gl.uniform1f(u.uNow, o.now || 0); gl.uniform1f(u.uReplay, o.replay ?? -1); gl.uniform1f(u.uAmp, o.amp ?? 1); gl.uniform1f(u.uSpin, 1); gl.uniform1f(u.uMinPx, o.minPx || .75); gl.uniform1f(u.uSpawn, o.spawn || 0); gl.uniform1f(u.uOnly, o.only || 0); gl.uniform1f(u.uPad, o.sprite ? 1.18 : 1); gl.uniform1i(u.uShape, o.shape || 0); gl.uniform1i(u.uKinds, o.kinds ? 1 : 0); const step = n > 3e5 ? lite : 1; gl.uniform1i(u.uStep, step);
    gl.uniform4fv(u.uPulse, o.pulses || pulses.fill(0)); gl.uniform2f(u.uTilt, o.tx || 0, o.ty || 0);
    bind(0, kindT); bind(1, birthT); bind(2, o.sprite || kindT); gl.uniform1i(u.uKind, 0); gl.uniform1i(u.uBirth, 1); gl.uniform1i(u.uTex, 2); gl.uniform1f(u.uTexOn, o.sprite ? 1 : 0);
    if (big) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(n, 9000)); else gl.drawArrays(gl.POINTS, 0, Math.ceil(n / step));
  }
  // The picture of a full level, seen from far enough away.
  function sprite(key, o) {
    let s = sprites.get(key); if (s && !o.redo) return s.t; const S = 1024; if (!s) { s = target(S, S, true); sprites.set(key, s); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.viewport(0, 0, S, S); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const R = S * .42, hole = R * o.holeK, sp = Math.sqrt((R * R - hole * hole) / M); level({ w: S, h: S, cx: S / 2, cy: S / 2, n: M, R, sp, hole: hole * hole, dot: sp * .5, time: 9, morph: o.shape ? 1 : 0, shape: o.shape, sort: o.sort, kinds: o.kinds, now: 1e6, sprite: null });
    gl.bindTexture(gl.TEXTURE_2D, s.t); gl.generateMipmap(gl.TEXTURE_2D); return s.t;
  }
  const full = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  return {
    gl, half, resize, kinds, sprites, set lite(k) { lite = k; }, // slow machines draw every k-th dot, a little bigger
    setKind(i, k) { if (i >= KW * KW) return; kinds[i] = k; if (lo === hi) { lo = i; hi = i + 1; } else { if (i < lo) lo = i; if (i >= hi) hi = i + 1; } },
    setBirth(i, t) { births[i & 4095] = t; birthDirty = true; },
    clearBirths() { births.fill(-99); birthDirty = true; },
    dropSprites() { for (const s of sprites.values()) free(s); sprites.clear(); },
    // v: { cx, cy, R, rb, Z (levels, continuous), count, viewN, shapeOf(L) -> {shape, morph}, sort, time, now, ... } in device pixels
    draw(v) {
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (hi > lo) { const a = lo >> 10, b = (hi - 1) >> 10; bind(0, kindT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, a, KW, b - a + 1, gl.RED, gl.UNSIGNED_BYTE, kinds, a * KW); lo = hi = 0; }
      if (birthDirty) { bind(1, birthT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 64, gl.RED, gl.FLOAT, births); birthDirty = false; }
      const { cx, cy, R, rb, time } = v, L = Math.max(0, Math.floor(v.Z)), n = L ? Math.pow(10, 6 * (v.Z - L)) : v.count, holeK = rb / R * 1.22, S = v.scale ?? 1;
      const below = L ? v.shapeOf(L - 1) : null;
      let spr = null; if (L) spr = sprite(L - 1 === 0 ? 'zero' : 's' + below.shape + (below.sort > .5 ? 'h' : ''), { shape: below.shape, sort: below.sort > .5 ? 1 : 0, kinds: L === 1, holeK });
      gl.bindFramebuffer(gl.FRAMEBUFFER, main.f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      const base = { w: W, h: H, cx, cy, time, now: v.now, pulses: v.pulses, tx: v.tx, ty: v.ty, minPx: .75 * Math.max(1, v.dpr * .8) };
      if (v.dark > 0) { const u = P.bg.u; gl.useProgram(P.bg.p); gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uC, cx, cy); gl.uniform1f(u.uZ, v.Z); gl.uniform1f(u.uA, v.dark); gl.uniform1f(u.uMin, rb); gl.uniform1f(u.uMax, Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.05); gl.uniform1f(u.uStreak, v.streak || 0); gl.uniform1f(u.uClear, R); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 5200); }
      let fill = 0;
      if (!L) {
        const hole = rb * 1.22, sp = Math.min(v.maxSp, Math.sqrt((R * R - hole * hole) / Math.max(1, v.viewN)));
        level({ ...base, n, R, sp: sp * S, hole: hole * hole, dot: Math.min(sp * .5, v.maxSp * .36) * (S < 1 ? S : 1), kinds: true, replay: v.replay, spawn: rb * .8, amp: v.amp, only: v.only });
      } else {
        const me = v.shapeOf(L), Rs = R * S, sp = Rs / (Math.sqrt(Math.max(0, n - 1)) + .5), inner = sp * .5, t = Math.min(1, Math.max(0, (inner - rb) / (rb * 1.5))), hole = rb * 1.15 * (1 - t);
        const lg = 6 * (v.Z - L), m = Math.min(1, Math.max(0, (lg - 2.3) / 2.2)), morph = me.shape ? me.morph * m * m * (3 - 2 * m) : 0;
        level({ ...base, n, R: Rs, sp, hole: hole * hole, dot: inner, sprite: spr, shape: me.shape, morph, sort: me.sort, amp: v.amp });
        fill = 1;
        if (inner > rb * 1.02) { const k = inner / R, h2 = R * holeK * k, s2 = Math.sqrt((inner * inner - h2 * h2) / M); level({ ...base, pulses: null, n: M, R: inner, sp: s2, hole: h2 * h2, dot: s2 * .5, kinds: L === 1, now: 1e6, shape: below.shape, morph: below.shape ? below.morph : 0, sort: below.sort, amp: v.amp * Math.min(1, (inner / rb - 1.02) * 2) }); }
      }
      if (v.button > 0) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const u = P.btn.u; gl.useProgram(P.btn.p); gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uC, cx, cy); gl.uniform1f(u.uRb, rb * v.button); gl.uniform1f(u.uFill, fill * (1 - (v.plain || 0))); gl.uniform1f(u.uHover, v.hover || 0); gl.uniform1f(u.uRing, 1); gl.uniform1f(u.uHeld, v.held || 0); bind(0, spr || kindT); gl.uniform1i(u.uTex, 0); full(); }
      gl.disable(gl.BLEND); let src = main; gl.useProgram(P.down.p); gl.uniform1i(P.down.u.uTex, 0);
      chain.forEach((t, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, t.w, t.h); bind(0, src.t); gl.uniform2f(P.down.u.uPx, 1 / src.w, 1 / src.h); gl.uniform1f(P.down.u.uFirst, i ? 0 : 1); full(); src = t; });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.up.p); gl.uniform1i(P.up.u.uTex, 0);
      for (let i = chain.length - 1; i > 0; i--) { const t = chain[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, t.w, t.h); bind(0, chain[i].t); gl.uniform2f(P.up.u.uPx, 1 / chain[i].w, 1 / chain[i].h); gl.uniform1f(P.up.u.uK, .85); full(); }
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); const u = P.out.u; gl.useProgram(P.out.p); bind(0, main.t); bind(1, chain[0].t); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uBloom, 1); gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uC, cx, cy); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uGlow, v.glow || 0); gl.uniform1f(u.uGlowR, v.glowR || R); gl.uniform1f(u.uDim, v.dim ?? 1); gl.uniform1f(u.uBloomK, v.bloom ?? .12); full();
    },
  };
}
