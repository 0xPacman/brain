/* ═══════════════════════════════════════════════════════════
   Brainful — Living Orb.
   A region-limited WebGL fragment shader: domain-warped fbm noise
   interior in a narrow jade band (no lavender), sand rim, self-dithered.
   Breathes on one slow clock; JS can drive the breath during sessions.
   Robust fallback to a two-layer CSS orb when WebGL is unavailable.
   ═══════════════════════════════════════════════════════════ */

const VERT = `
attribute vec2 p;
void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

// Ashima 2D simplex noise (public domain) + fbm, jade-band shading.
const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_breath;   // 0..1 -> orb swell
uniform float u_warm;     // 0..1 -> inhale warmth
uniform float u_slow;     // 1 normal, ~0 reduced-motion

vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
float snoise(vec2 v){
  const vec4 C=vec4(0.211324865,0.366025404,-0.577350269,0.024390243);
  vec2 i=floor(v+dot(v,C.yy));
  vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
  vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1;
  i=mod289(i);
  vec3 pp=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
  vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0);
  m=m*m; m=m*m;
  vec3 x=2.0*fract(pp*C.www)-1.0;
  vec3 h=abs(x)-0.5;
  vec3 ox=floor(x+0.5);
  vec3 a0=x-ox;
  m*=1.79284291-0.85373472*(a0*a0+h*h);
  vec3 g;
  g.x=a0.x*x0.x+h.x*x0.y;
  g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.0*dot(m,g);
}
float fbm(vec2 p){
  float v=0.0, a=0.5;
  mat2 m=mat2(1.6,1.2,-1.2,1.6);
  for(int i=0;i<3;i++){ v+=a*snoise(p); p=m*p; a*=0.5; }
  return v;
}
const vec3 INK  = vec3(0.031,0.055,0.075);
const vec3 JADE = vec3(0.408,0.760,0.635);   // #68c2a2
const vec3 TEAL = vec3(0.255,0.560,0.505);   // deeper eucalyptus
const vec3 SAND = vec3(0.878,0.776,0.612);
const float TAU = 6.2831853;

void main(){
  vec2 uv=(gl_FragCoord.xy-0.5*u_res)/min(u_res.x,u_res.y);
  float t=u_time*u_slow;
  float scale=mix(0.82,1.14,u_breath);
  vec2 mo=u_mouse*0.05;
  vec2 p=uv/scale*1.7+mo;
  vec2 q=vec2(fbm(p+0.05*t), fbm(p+vec2(5.2,1.3)-0.04*t));
  float n=fbm(p+2.2*q);                 // low warp = calm
  float r=length(uv)/scale;
  float core=smoothstep(0.55,0.05,r);
  float halo=exp(-r*r*5.2);
  float rim=smoothstep(0.60,0.47,r)*smoothstep(0.34,0.52,r);
  // narrow jade<->teal band only; hue travel is tiny
  vec3 col=mix(TEAL,JADE,0.5+0.5*n);
  col=mix(col,SAND,rim*0.30);
  col=mix(col,JADE*1.06,u_warm*0.5);    // subtle warmth on inhale
  col*=(0.58+0.62*core);
  vec3 outc=INK+col*(core*0.92+halo*0.5);
  // ordered dither — kills banding
  outc+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-0.5)/255.0;
  gl_FragColor=vec4(outc,1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
  return s;
}

export class LivingOrb {
  constructor(container, { reduced = false } = {}) {
    this.container = container;
    this.reduced = reduced;
    this.breath = 0.5; this.target = 0.5; this.rampRate = 0;
    this.warm = 0; this.warmTarget = 0;
    this.mx = 0; this.my = 0; this.tmx = 0; this.tmy = 0;
    this.mode = "idle";
    this.raf = 0; this.last = 0; this.t0 = null; this.acc = 0;
    this.visible = true; this.mount();
  }

  mount() {
    const canvas = document.createElement("canvas");
    canvas.className = "orb-canvas";
    this.canvas = canvas;
    let gl = null;
    try { gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: false, powerPreference: "low-power" }); } catch {}
    if (!gl) { this.fallback(); return; }
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) { this.fallback(); return; }
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { this.fallback(); return; }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.gl = gl; this.prog = prog;
    this.u = {
      res: gl.getUniformLocation(prog, "u_res"),
      time: gl.getUniformLocation(prog, "u_time"),
      mouse: gl.getUniformLocation(prog, "u_mouse"),
      breath: gl.getUniformLocation(prog, "u_breath"),
      warm: gl.getUniformLocation(prog, "u_warm"),
      slow: gl.getUniformLocation(prog, "u_slow"),
    };
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); cancelAnimationFrame(this.raf); }, false);
    canvas.addEventListener("webglcontextrestored", () => { this.mount(); this.start(); }, false);

    this.container.appendChild(canvas);
    this.resize();
    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);
    this._io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) { this.resize(); this.start(); } else this.stop(); }, { threshold: 0.01 });
    this._io.observe(canvas);
    this._onVis = () => { if (document.hidden) this.stop(); else if (this.visible) this.start(); };
    document.addEventListener("visibilitychange", this._onVis);
    this._onMove = (ev) => { const b = canvas.getBoundingClientRect(); this.tmx = ((ev.clientX - b.left) / b.width) * 2 - 1; this.tmy = -(((ev.clientY - b.top) / b.height) * 2 - 1); };
    window.addEventListener("pointermove", this._onMove, { passive: true });
    this.start();
  }

  fallback() {
    this.isFallback = true;
    this.container.innerHTML = "";
    const core = document.createElement("div"); core.className = "orb__core";
    const halo = document.createElement("div"); halo.className = "orb__halo";
    this.container.append(halo, core);
    this.coreEl = core; this.haloEl = halo;
  }

  resize() {
    if (!this.gl) return;
    const b = this.container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5) * 0.7; // render at 0.7x, blur hides it
    const w = Math.max(1, Math.round(b.width * dpr)), h = Math.max(1, Math.round(b.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; this.gl.viewport(0, 0, w, h); }
  }

  setMode(mode) { this.mode = mode; if (mode === "idle") { this.rampRate = 0; } }
  // ramp the swell toward a target over `secs`, optionally warming (inhale)
  rampTo(v, secs, warm = 0) { this.target = v; this.rampRate = secs > 0 ? (v - this.breath) / secs : 0; this._rampSecs = secs; this.warmTarget = warm; this.mode = "session"; }
  rest() { this.setMode("idle"); this.warmTarget = 0; }

  start() { if (this.raf || (!this.gl && !this.isFallback)) return; this.last = performance.now(); this.raf = requestAnimationFrame((t) => this.loop(t)); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }

  loop(now) {
    this.raf = requestAnimationFrame((t) => this.loop(t));
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    // ~30fps cap
    this.acc += now - (this._prev || now); this._prev = now;
    if (this.acc < 33 && this._prev !== now) { /* still update breath below at low cost */ }
    if (this.t0 == null) this.t0 = now;
    const time = (now - this.t0) / 1000;

    // breath update
    if (this.reduced) { this.breath = 0.58; }
    else if (this.mode === "idle") { this.breath = 0.5 + 0.30 * Math.sin(time * (TAU_JS / 11)); }
    else { // session ramp
      if (this.rampRate) { this.breath += this.rampRate * dt; if ((this.rampRate > 0 && this.breath >= this.target) || (this.rampRate < 0 && this.breath <= this.target)) { this.breath = this.target; this.rampRate = 0; } }
    }
    this.warm += (this.warmTarget - this.warm) * Math.min(1, dt * 2);
    this.tmx *= 0.985; this.tmy *= 0.985; // decay cursor to rest
    this.mx += (this.tmx - this.mx) * 0.06; this.my += (this.tmy - this.my) * 0.06;

    if (this.isFallback) { this.paintFallback(); return; }
    if (this.acc < 33) return; this.acc = 0;
    const gl = this.gl; if (!gl) return;
    gl.uniform2f(this.u.res, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.u.time, time);
    gl.uniform2f(this.u.mouse, this.mx, this.my);
    gl.uniform1f(this.u.breath, this.breath);
    gl.uniform1f(this.u.warm, this.warm);
    gl.uniform1f(this.u.slow, this.reduced ? 0.0 : 1.0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  paintFallback() {
    if (!this.coreEl) return;
    const s = 0.9 + 0.14 * this.breath;
    this.coreEl.style.transform = `scale(${(s * 0.86).toFixed(3)})`;
    this.haloEl.style.transform = `scale(${s.toFixed(3)})`;
    this.haloEl.style.opacity = (0.55 + 0.4 * this.breath).toFixed(2);
  }

  destroy() {
    this.stop();
    window.removeEventListener("resize", this._onResize);
    document.removeEventListener("visibilitychange", this._onVis);
    window.removeEventListener("pointermove", this._onMove);
    if (this._io) this._io.disconnect();
    if (this.gl) { const ext = this.gl.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext(); }
    if (this.canvas && this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
    this.container && (this.container.innerHTML = "");
  }
}
const TAU_JS = 6.2831853;
