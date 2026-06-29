/* The Brooklyn Nomads — interactive mesh-gradient wallpaper.
   <mesh-wallpaper variant="drift|aurora|bloom|liquid"></mesh-wallpaper>
   Self-registering custom element. Reacts to cursor + clicks. Brand palette only. */
(function () {
  if (customElements.get('mesh-wallpaper')) return;

  // Brand palette, sRGB 0..1 (WebGL outputs sRGB directly to match the CSS).
  var V = {
    drift: { // light, calm — recommended for content pages
      base: [0.93, 0.89, 0.83], colA: [0.87, 0.68, 0.57], colB: [0.89, 0.78, 0.60],
      colC: [0.76, 0.75, 0.64], glow: [0.92, 0.78, 0.50], rip: [0.17, 0.13, 0.11],
      warp: 0.18, swirl: 0.6, flow: 0.0, speed: 0.34, add: 0.0, glowS: 0.12,
      css: 'radial-gradient(120% 120% at 30% 25%, #d98a5e, transparent 55%), radial-gradient(120% 120% at 75% 70%, #d4a44e, transparent 55%), #ece2d4'
    },
    aurora: { // dark, dramatic, luminous bands
      base: [0.11, 0.08, 0.06], colA: [0.55, 0.22, 0.14], colB: [0.50, 0.34, 0.14],
      colC: [0.24, 0.28, 0.16], glow: [0.85, 0.55, 0.28], rip: [0.90, 0.60, 0.30],
      warp: 0.30, swirl: 1.1, flow: 1.0, speed: 0.8, add: 1.0, glowS: 0.6,
      css: 'radial-gradient(120% 120% at 70% 20%, #5a2a1c, transparent 55%), #1c140e'
    },
    bloom: { // golden, blooming
      base: [0.90, 0.85, 0.77], colA: [0.85, 0.63, 0.30], colB: [0.80, 0.42, 0.26],
      colC: [0.92, 0.80, 0.55], glow: [0.95, 0.82, 0.50], rip: [0.88, 0.60, 0.30],
      warp: 0.12, swirl: 0.4, flow: 0.0, speed: 0.5, add: 0.0, glowS: 0.5,
      css: 'radial-gradient(120% 120% at 40% 30%, #dcae5e, transparent 55%), #e6dcc4'
    },
    liquid: { // olive swirl
      base: [0.86, 0.83, 0.74], colA: [0.50, 0.53, 0.33], colB: [0.80, 0.62, 0.32],
      colC: [0.74, 0.40, 0.26], glow: [0.70, 0.72, 0.45], rip: [0.55, 0.58, 0.36],
      warp: 0.34, swirl: 1.4, flow: 0.2, speed: 0.7, add: 0.0, glowS: 0.4,
      css: 'radial-gradient(120% 120% at 65% 35%, #8a8a52, transparent 55%), #dcd4c2'
    }
  };

  var VERT = 'attribute vec2 a; varying vec2 v_uv; void main(){ v_uv = a*0.5+0.5; gl_Position = vec4(a,0.0,1.0); }';

  var FRAG = [
    'precision highp float;',
    'varying vec2 v_uv;',
    'uniform vec2 u_res; uniform float u_time; uniform vec2 u_mouse; uniform float u_mvel;',
    'uniform vec3 u_base,u_colA,u_colB,u_colC,u_glowCol,u_rippleCol;',
    'uniform float u_warp,u_swirl,u_flow,u_speed,u_additive,u_glow;',
    'uniform int u_rCount; uniform vec2 u_rPos[8]; uniform float u_rAge[8];',
    'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.0-2.0*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),u.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),u.x),u.y);}',
    'float fbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.02;a*=0.5;}return v;}',
    'float gauss(vec2 a,vec2 b,float r){float d=distance(a,b);return exp(-d*d/(r*r));}',
    'void main(){',
    ' float aspect=u_res.x/max(u_res.y,1.0);',
    ' vec2 p=v_uv; p.x*=aspect;',
    ' vec2 m=u_mouse; m.x*=aspect;',
    ' float t=u_time*0.001*u_speed;',
    ' vec2 q=vec2(fbm(p*1.6+t), fbm(p*1.6+vec2(7.3,2.1)-t));',
    ' vec2 w=p+(q-0.5)*u_warp;',
    ' vec2 toM=w-m; float md=length(toM);',
    ' float infl=exp(-md*md*2.5);',
    ' float ang=u_swirl*infl;',
    ' mat2 R=mat2(cos(ang),-sin(ang),sin(ang),cos(ang));',
    ' w=m+R*toM;',
    ' w.x += u_flow*0.15*sin(w.y*3.0+t*2.0);',
    ' vec2 c0=vec2(0.30*aspect,0.30)+0.13*vec2(sin(t*1.1),cos(t*0.8));',
    ' vec2 c1=vec2(0.72*aspect,0.40)+0.12*vec2(cos(t*0.9),sin(t*1.2));',
    ' vec2 c2=vec2(0.45*aspect,0.72)+0.14*vec2(sin(t*0.7+1.0),cos(t*1.0));',
    ' vec2 c3=vec2(0.85*aspect,0.78)+0.10*vec2(sin(t*1.3),cos(t*0.6));',
    ' vec3 col=u_base;',
    ' float w0=gauss(w,c0,0.34); col=mix(mix(col,u_colA,clamp(w0,0.0,1.0)),col+u_colA*w0,u_additive);',
    ' float w1=gauss(w,c1,0.30); col=mix(mix(col,u_colB,clamp(w1,0.0,1.0)),col+u_colB*w1,u_additive);',
    ' float w2=gauss(w,c2,0.32); col=mix(mix(col,u_colC,clamp(w2,0.0,1.0)),col+u_colC*w2,u_additive);',
    ' float w3=gauss(w,c3,0.26); col=mix(mix(col,u_colA,clamp(w3,0.0,1.0)),col+u_colA*w3,u_additive);',
    ' float mg=exp(-md*md*(6.0-3.0*u_mvel));',
    ' col += u_glowCol*mg*(u_glow*(0.5+u_mvel));',
    ' for(int i=0;i<8;i++){',
    '  if(i>=u_rCount) break;',
    '  float age=u_rAge[i]; if(age<0.0) continue;',
    '  vec2 rp=u_rPos[i]; rp.x*=aspect;',
    '  float d=distance(p,rp);',
    '  float radius=age*0.6;',
    '  float ring=exp(-pow((d-radius)*9.0,2.0));',
    '  float life=clamp(1.0-age/1.6,0.0,1.0);',
    '  col += u_rippleCol*ring*life*0.9;',
    '  col += u_glowCol*exp(-d*d*8.0)*life*0.15;',
    ' }',
    ' col += (hash(gl_FragCoord.xy+u_time)-0.5)*0.015;',
    ' float vig=smoothstep(1.25,0.2,length(v_uv-0.5));',
    ' col*=mix(1.0,vig,0.18);',
    ' gl_FragColor=vec4(col,1.0);',
    '}'
  ].join('\n');

  function compile(gl, type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); }
    return s;
  }

  class MeshWallpaper extends HTMLElement {
    connectedCallback() {
      if (this._init) return; this._init = true;
      var cs = getComputedStyle(this);
      if (cs.position === 'static') this.style.position = 'absolute';
      this.style.display = 'block';
      var key = (this.getAttribute('variant') || 'drift').toLowerCase();
      this.cfg = V[key] || V.drift;

      var c = document.createElement('canvas');
      c.style.cssText = 'display:block;width:100%;height:100%;';
      this.appendChild(c); this.canvas = c;
      this.style.pointerEvents = this.style.pointerEvents || 'none';

      var gl = c.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false })
            || c.getContext('experimental-webgl');
      if (!gl) { this.style.background = this.cfg.css; return; }
      this.gl = gl;

      var prog = gl.createProgram();
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog); gl.useProgram(prog); this.prog = prog;

      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'a');
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      this.U = {};
      ['u_res','u_time','u_mouse','u_mvel','u_base','u_colA','u_colB','u_colC','u_glowCol',
       'u_rippleCol','u_warp','u_swirl','u_flow','u_speed','u_additive','u_glow','u_rCount',
       'u_rPos','u_rAge'].forEach(function (n) { this.U[n] = gl.getUniformLocation(prog, n + (n==='u_rPos'||n==='u_rAge'?'[0]':'')); }, this);

      var cf = this.cfg;
      gl.uniform3fv(this.U.u_base, cf.base); gl.uniform3fv(this.U.u_colA, cf.colA);
      gl.uniform3fv(this.U.u_colB, cf.colB); gl.uniform3fv(this.U.u_colC, cf.colC);
      gl.uniform3fv(this.U.u_glowCol, cf.glow); gl.uniform3fv(this.U.u_rippleCol, cf.rip);
      var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      gl.uniform1f(this.U.u_warp, cf.warp); gl.uniform1f(this.U.u_swirl, cf.swirl);
      gl.uniform1f(this.U.u_flow, cf.flow); gl.uniform1f(this.U.u_speed, cf.speed * (rm ? 0.35 : 1));
      gl.uniform1f(this.U.u_additive, cf.add); gl.uniform1f(this.U.u_glow, cf.glowS);
      this.reduced = rm;

      // interaction state
      this.tx = 0.5; this.ty = 0.5; this.mx = 0.5; this.my = 0.5; this.px = 0.5; this.py = 0.5;
      this.hasP = false; this.vel = 0; this.ripples = [];
      this.rPos = new Float32Array(16); this.rAge = new Float32Array(8);

      this._move = this.onMove.bind(this);
      this._down = this.onDown.bind(this);
      window.addEventListener('pointermove', this._move, { passive: true });
      window.addEventListener('pointerdown', this._down, { passive: true });

      this.ro = new ResizeObserver(this.resize.bind(this)); this.ro.observe(this);
      this.visible = true;
      this.io = new IntersectionObserver(function (es) { this.visible = es[0].isIntersecting; }.bind(this), { threshold: 0 });
      this.io.observe(this);
      this.resize();
      this._raf = requestAnimationFrame(this.frame.bind(this));
    }

    disconnectedCallback() {
      cancelAnimationFrame(this._raf);
      window.removeEventListener('pointermove', this._move);
      window.removeEventListener('pointerdown', this._down);
      if (this.ro) this.ro.disconnect();
      if (this.io) this.io.disconnect();
    }

    rect() { return this.getBoundingClientRect(); }

    onMove(e) {
      var r = this.rect(); if (r.width < 2) return;
      var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      if (x >= 0 && x <= 1 && y >= 0 && y <= 1) { this.hasP = true; this.tx = x; this.ty = 1 - y; }
      else this.hasP = false;
    }

    onDown(e) {
      /* click ripple disabled by request */
    }

    resize() {
      var gl = this.gl; if (!gl) return;
      var r = this.rect(), dpr = Math.min(1.5, window.devicePixelRatio || 1);
      var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w; this.canvas.height = h; gl.viewport(0, 0, w, h);
      }
    }

    frame(now) {
      this._raf = requestAnimationFrame(this.frame.bind(this));
      var gl = this.gl; if (!gl || !this.visible) return;

      var ax = 0.5 + 0.22 * Math.sin(now * 0.0003), ay = 0.5 + 0.18 * Math.cos(now * 0.00026);
      var txx = this.hasP ? this.tx : ax, tyy = this.hasP ? this.ty : ay;
      var k = this.hasP ? 0.12 : 0.05;
      this.mx += (txx - this.mx) * k; this.my += (tyy - this.my) * k;
      var inst = Math.min(1, Math.hypot(this.mx - this.px, this.my - this.py) * 14);
      this.vel += (inst - this.vel) * 0.1; this.px = this.mx; this.py = this.my;

      var alive = 0;
      for (var i = 0; i < 8; i++) {
        var rp = this.ripples[i];
        if (rp) { var age = (now - rp.t) / 1000; if (age <= 1.6) { this.rPos[i*2] = rp.x; this.rPos[i*2+1] = rp.y; this.rAge[i] = age; alive = i + 1; } else { this.rAge[i] = -1; } }
        else this.rAge[i] = -1;
      }
      this.ripples = this.ripples.filter(function (r) { return (now - r.t) / 1000 <= 1.6; });

      gl.uniform2f(this.U.u_res, this.canvas.width, this.canvas.height);
      gl.uniform1f(this.U.u_time, now);
      gl.uniform2f(this.U.u_mouse, this.mx, this.my);
      gl.uniform1f(this.U.u_mvel, this.vel);
      gl.uniform1i(this.U.u_rCount, this.ripples.length);
      gl.uniform2fv(this.U.u_rPos, this.rPos);
      gl.uniform1fv(this.U.u_rAge, this.rAge);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
  }

  customElements.define('mesh-wallpaper', MeshWallpaper);
})();
