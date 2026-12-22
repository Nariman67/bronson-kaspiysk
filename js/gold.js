/* The golden lion, the snow and the ball: plain WebGL2, no libraries.
   Without WebGL2 the page keeps its flat lion, nothing is lost. */
(function () {
  'use strict';

  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  var part = function (x, a, b) { return clamp((x - a) / (b - a), 0, 1); };
  var soft = function (x) { return x * x * (3 - 2 * x); };

  /* ---------- where the visitor looks from: mouse or the phone in the hand ---------- */

  var tilt = { x: 0, y: 0, gx: 0, gy: 0 }, base = null;
  addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    tilt.gx = e.clientX / innerWidth * 2 - 1; tilt.gy = e.clientY / innerHeight * 2 - 1;
  }, { passive: true });
  addEventListener('deviceorientation', function (e) {
    if (e.gamma === null || e.beta === null) return;
    var side = innerWidth > innerHeight, a = side ? e.beta : e.gamma, b = side ? e.gamma : e.beta;
    if (!base) base = [a, b];
    base[0] += (a - base[0]) * .012; base[1] += (b - base[1]) * .012;       /* gets used to the way the phone is held */
    tilt.gx = clamp((a - base[0]) / 22, -1, 1); tilt.gy = clamp((b - base[1]) / 22, -1, 1);
  });

  /* ---------- helpers ---------- */

  function context(cv) {
    var gl = null;
    try { gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); } catch (e) { /* no 3D here */ }
    return gl;
  }
  function program(gl, vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
      var h = gl.createShader(s[0]); gl.shaderSource(h, '#version 300 es\nprecision highp float;\n' + s[1]); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) || 'shader');
      gl.attachShader(p, h);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
    var u = { p: p }, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return u;
  }
  function picture(gl, src) {
    var im = new Image(); im.src = src;
    return im.decode().then(function () {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D);
      return t;
    });
  }
  function buffer(gl, data, index) {
    var b = gl.createBuffer(), k = index ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER;
    gl.bindBuffer(k, b); gl.bufferData(k, data, gl.STATIC_DRAW); return b;
  }
  function turnBy(yaw, pitch, roll) {               /* column-major 3x3 */
    var a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll);
    return new Float32Array([a * e + b * d * f, c * f, -b * e + a * d * f, -a * f + b * d * e, c * e, b * f + a * d * e, b * c, -d, a * c]);
  }
  /* a view draws only while it is on the screen */
  function live(cv, draw, size) {
    var on = false, id = 0, last = 0, less = 1, slow = 0, seen = 0;
    function fit() {
      var w = cv.clientWidth, h = cv.clientHeight, k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / Math.max(1, w * h))) * less;
      if (!w || !h) return;
      var W = Math.round(w * k), H = Math.round(h * k);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      size(w, h, W / w);
    }
    function frame(t) {
      id = on ? requestAnimationFrame(frame) : 0;
      var dt = Math.min(.05, (t - last) / 1000);
      /* a weak phone gets a lighter picture instead of a jerky one */
      if (++seen > 10) { slow += t - last > 42 ? 1 : 0; if (seen === 60) { if (slow > 30 && less > .5) { less *= .7; fit(); } seen = slow = 0; } }
      last = t;
      var k = 1 - Math.exp(-dt * 5); tilt.x += (tilt.gx - tilt.x) * k; tilt.y += (tilt.gy - tilt.y) * k;
      draw(t / 1000, dt);
    }
    if (window.ResizeObserver) new ResizeObserver(fit).observe(cv); else addEventListener('resize', fit);
    fit();
    new IntersectionObserver(function (e) { on = e[e.length - 1].isIntersecting; if (on && !id) { last = performance.now(); id = requestAnimationFrame(frame); } }).observe(cv);
    return fit;
  }

  /* ---------- what the gold sees around it: the square lamp, the hall, a window ---------- */

  var ROOM = 'float band(float x,float w){return exp(-x*x/(w*w));}' +
    'float lamp(vec3 r){return band(r.y*.92+r.x*.36-.40,.085)+.8*band(r.y*.86-r.x*.46-.52,.07)+.45*band(r.x*.9-r.y*.2+.72,.09)+.35*band(r.x-.80,.07);}' +
    'vec3 gold(vec3 r){float u=r.y*.5+.5;vec3 c=mix(vec3(.25,.165,.07),vec3(.90,.71,.42),smoothstep(.12,.80,u*.72+r.z*.30));' +
    'c*=.90+.30*r.x*r.y+.15*sin(r.x*5.+r.y*3.);return c+vec3(1.,.87,.62)*lamp(r)*.72;}';

  /* ---------- the crest: a black plate with raised gold lines on both sides ---------- */

  var CREST_V = 'layout(location=0) in vec3 a;uniform mat3 R;uniform vec2 Z;uniform vec4 V;uniform float F,S;out vec3 vP;out vec2 vU;' +
    'void main(){vec3 q=R*vec3(a.xy,mix(Z.x,Z.y,a.z)*S);float w=(F-q.z)/F;vP=q;vU=a.xy;gl_Position=vec4(V.xy*w+q.xy*V.zw,-q.z/420.*w,w);}';
  var CREST_F = 'in vec3 vP;in vec2 vU;uniform sampler2D T;uniform mat3 R;uniform float F,S,G,B,E,side,ink,L,hard,wall;out vec4 o;' + ROOM +
    'float D(vec2 u){return ((side>.5?textureLod(T,u,1.5).r:texture(T,u,-.6).r)*255.-128.)/127.*G;}' +
    'void main(){vec2 u=vec2((vU.x+212.)/424.,(197.5-vU.y)/395.);float d=D(u);vec2 e=vec2(E/424.,E/395.);' +
    'vec2 g=vec2(D(u+vec2(e.x,0.))-D(u-vec2(e.x,0.)),D(u-vec2(0.,e.y))-D(u+vec2(0.,e.y)))/(2.*E);float m=length(g);g/=max(m,1e-4);' +
    'float a=1.;vec3 n=vec3(-g,0.);' +
    'if(side<.5){n=vec3(-g*clamp(1.-d/B,0.,1.)*min(1.,m)*.86,S);a=clamp(d/max(fwidth(d),1e-4)+.5,0.,1.);if(a<hard)discard;}' +
    'n=normalize(R*n);vec3 v=normalize(vec3(0.,0.,F)-vP);vec3 r=reflect(-v,n);float f=pow(1.-max(dot(n,v),0.),3.);' +
    'vec3 c=ink>.5?vec3(.043,.039,.031)+vec3(1.,.87,.62)*lamp(r)*(.05+.5*f)+vec3(.30,.23,.12)*f:gold(r);' +
    'if(side>.5)c*=wall;o=vec4(min(c*L,vec3(1.,.93,.77)),a);}';
  var WIRE_V = 'layout(location=0) in vec2 a;uniform vec4 P;uniform vec2 W;uniform float k;void main(){vec2 p=mix(P.xy,P.zw,a.x),d=normalize(P.zw-P.xy);p+=vec2(-d.y,d.x)*a.y*k;gl_Position=vec4(p.x/W.x*2.-1.,1.-p.y/W.y*2.,0.,1.);}';
  var WIRE_F = 'uniform float L;out vec4 o;void main(){o=vec4(.79,.64,.39,1.)*L*.75;}';

  /* ---------- snow: far and near flakes, a few crystals that turn in the air ---------- */

  var SNOW_V = 'layout(location=0) in vec4 s;uniform vec2 W,K;uniform float t,k,big_;out float A;' +
    'void main(){float z=s.z,big=step(.945,s.w);vec2 b=W+120.;' +
    'float x=s.x*b.x+sin(t*(.35+s.w*.5)+s.x*40.)*mix(8.,26.,z)+K.x*z*46.,y=s.y*b.y+t*mix(20.,78.,z)*(1.+big*.6)+K.y*z*26.;' +
    'vec2 p=mod(vec2(x,y),b)-60.;float q=big_*mix(mix(1.8,5.2,z*z),mix(12.,26.,fract(s.w*97.)),big);A=mix(mix(.35,.95,z),.17,big);' +
    'gl_Position=vec4(p.x/W.x*2.-1.,1.-p.y/W.y*2.,0.,1.);gl_PointSize=q*k;}';
  var SNOW_F = 'in float A;uniform float L;out vec4 o;void main(){float r=length(gl_PointCoord*2.-1.);o=vec4(.95,.92,.85,1.)*smoothstep(1.,.25,r)*A*L;}';
  var ICE_V = 'layout(location=0) in vec2 a;layout(location=1) in vec4 s;uniform vec2 W,K;uniform float t;out vec2 q;out float g;' +
    'void main(){vec2 b=W+120.;float z=.55+.45*s.z;float x=s.x*b.x+sin(t*.5+s.w*30.)*34.+K.x*z*60.,y=s.y*b.y+t*mix(34.,58.,s.z)+K.y*z*34.;vec2 c=mod(vec2(x,y),b)-60.;' +
    'float u=t*(.5+s.w)+s.x*9.,v=t*(.35+s.z*.6)+s.y*9.;vec3 p=vec3(a,0.);p=vec3(p.x*cos(v)-p.y*sin(v),p.x*sin(v)+p.y*cos(v),0.);p=vec3(p.x*cos(u),p.y,p.x*sin(u));p=vec3(p.x,p.y*.94-p.z*.34,p.z*.94+p.y*.34);' +
    'float w=1.+p.z*.16;c+=p.xy*mix(9.,19.,s.z)/w;q=a;g=pow(abs(cos(u)),6.);gl_Position=vec4(c.x/W.x*2.-1.,1.-c.y/W.y*2.,0.,1.);}';
  var ICE_F = 'in vec2 q;in float g;uniform float L;out vec4 o;float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a,e=p-a;return length(e-d*clamp(dot(e,d)/dot(d,d),0.,1.));}' +
    'void main(){float a=atan(q.y,q.x),r=length(q);a=abs(mod(a+.5236,1.0472)-.5236);vec2 p=r*vec2(cos(a),sin(a));' +
    'float d=min(min(seg(p,vec2(0.),vec2(.93,0.)),seg(p,vec2(.42,0.),vec2(.62,.24))),min(seg(p,vec2(.64,0.),vec2(.82,.2)),seg(p,vec2(.2,0.),vec2(.26,.15))));' +
    'float w=max(fwidth(d),.001),m=clamp((.05-d)/w+.5,0.,1.);o=vec4(mix(vec3(.94,.90,.82),vec3(1.,.86,.58),g),1.)*m*(.45+.55*g)*L;}';

  function rnd(n) { var s = 7, o = new Float32Array(n); for (var i = 0; i < n; i++) { s = (s * 16807) % 2147483647; o[i] = s / 2147483647; } return o; }

  function snowIn(gl, many) {                       /* [flakes, crystals, size] */
    var far = program(gl, SNOW_V, SNOW_F), ice = program(gl, ICE_V, ICE_F);
    var a = gl.createVertexArray(), n = many[0], c = many[1];
    gl.bindVertexArray(a); buffer(gl, rnd(n * 4)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    var b = gl.createVertexArray();
    gl.bindVertexArray(b); buffer(gl, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    buffer(gl, rnd((n + c) * 4).slice(n * 4)); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
    return function (t, w, h, k, L, near) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(far.p); gl.bindVertexArray(a);
      gl.uniform2f(far.W, w, h); gl.uniform2f(far.K, tilt.x, tilt.y); gl.uniform1f(far.t, t); gl.uniform1f(far.k, k); gl.uniform1f(far.L, L); gl.uniform1f(far.big_, many[2] || 1);
      var half = Math.floor(n * .6); if (near) gl.drawArrays(gl.POINTS, half, n - half); else gl.drawArrays(gl.POINTS, 0, half);
      if (!near) return;
      gl.useProgram(ice.p); gl.bindVertexArray(b);
      gl.uniform2f(ice.W, w, h); gl.uniform2f(ice.K, tilt.x, tilt.y); gl.uniform1f(ice.t, t); gl.uniform1f(ice.L, L);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, c);
    };
  }

  /* walls of the relief, taken from the same drawing as the flat logo */
  function walls(gl, d) {
    var tk = d.match(/[MLCz]|-?\d*\.?\d+/g), P = [], I = [], i = 0, c = '', x = 0, y = 0, first = 0, N = 3;
    function put() { P.push(x - 200, 185.5 - y, 0, x - 200, 185.5 - y, 1); }
    function join(a, b) { a *= 2; b *= 2; I.push(a, a + 1, b, b, a + 1, b + 1); }
    function count() { return P.length / 6; }
    while (i < tk.length) {
      if (/[MLCz]/.test(tk[i])) { c = tk[i++]; if (c === 'z') { join(count() - 1, first); continue; } }
      if (c === 'M') { x = +tk[i++]; y = +tk[i++]; first = count(); put(); c = 'L'; }
      else if (c === 'L') { x = +tk[i++]; y = +tk[i++]; put(); join(count() - 2, count() - 1); }
      else {
        var x0 = x, y0 = y, v = tk.slice(i, i + 6).map(Number); i += 6;
        for (var k = 1; k <= N; k++) {
          var t = k / N, u = 1 - t;
          x = u * u * u * x0 + 3 * u * u * t * v[0] + 3 * u * t * t * v[2] + t * t * t * v[4]; y = u * u * u * y0 + 3 * u * u * t * v[1] + 3 * u * t * t * v[3] + t * t * t * v[5];
          put(); join(count() - 2, count() - 1);
        }
      }
    }
    var a = gl.createVertexArray(); gl.bindVertexArray(a);
    buffer(gl, new Float32Array(P)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); buffer(gl, new Uint32Array(I), true);
    return { a: a, n: I.length };
  }

  /* o: canvas, sign (the button the lion hangs at), crest, plate (drawings), snow, at (second when the lion lights up) */
  function hero(o) {
    var gl = context(o.canvas); if (!gl) return null;
    var crest, wire, snow, relief, plate, face, line, texR, texP, ready = false, dead = false, t0 = 0, box = null, w = 1, h = 1, k = 1, yaw = 0, spin = 0, held = null, shown = false;
    try {
      crest = program(gl, CREST_V, CREST_F); wire = program(gl, WIRE_V, WIRE_F); if (o.snow) snow = snowIn(gl, o.snow);
      relief = walls(gl, o.crest); plate = walls(gl, o.plate);
      face = gl.createVertexArray(); gl.bindVertexArray(face); buffer(gl, new Float32Array([-212, -197.5, 1, 212, -197.5, 1, -212, 197.5, 1, 212, 197.5, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      line = gl.createVertexArray(); gl.bindVertexArray(line); buffer(gl, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    } catch (e) { return null; }
    var smooth = gl.getParameter(gl.SAMPLES) > 1;
    o.canvas.addEventListener('webglcontextlost', function () { dead = true; if (o.lost) o.lost(); });

    function solid(R, L, pop) {
      function use(tex, G, B, E, z0, z1, ink) {
        gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1f(crest.G, G); gl.uniform1f(crest.B, B); gl.uniform1f(crest.E, E); gl.uniform2f(crest.Z, z0, z1);
        return function (vao, n, side, S, black) {
          gl.uniform1f(crest.side, side); gl.uniform1f(crest.S, S); gl.uniform1f(crest.ink, black); gl.bindVertexArray(vao);
          if (n) gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0); else gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        };
      }
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); if (smooth) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.useProgram(crest.p); gl.uniformMatrix3fv(crest.R, false, R); gl.uniform1f(crest.F, 1250); gl.uniform1f(crest.L, L); gl.uniform1f(crest.hard, smooth ? .02 : .5);
      var s = box.w / 400; gl.uniform4f(crest.V, box.x / w * 2 - 1, 1 - box.y / h * 2, s / w * 2, s / h * 2);
      var T = 1 + 14 * pop, H = T + .3 + 5.5 * pop, d;
      gl.uniform1f(crest.wall, 1); d = use(texP, 20, 5, 1.6, -T, T); d(plate.a, plate.n, 1, 1, 0); d(face, 0, 0, 1, 1); d(face, 0, 0, -1, 1);
      gl.uniform1f(crest.wall, .5); d = use(texR, 5, 3, 1, T, H); d(relief.a, relief.n, 1, 1, 0); d(face, 0, 0, 1, 0); d(relief.a, relief.n, 1, -1, 0); d(face, 0, 0, -1, 0);
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.DEPTH_TEST);
    }
    function wires(R, L) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(wire.p); gl.bindVertexArray(line); gl.uniform2f(wire.W, w, h); gl.uniform1f(wire.k, .7); gl.uniform1f(wire.L, L);
      var s = box.w / 400;
      [-163, 163].forEach(function (x) {
        var X = R[0] * x + R[3] * 160, Y = R[1] * x + R[4] * 160, q = 1250 / (1250 - (R[2] * x + R[5] * 160));
        gl.uniform4f(wire.P, box.x + X * s * q, box.y - Y * s * q, box.x + x * .12 * s, box.y - 1500 * s); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
    }
    function draw(now, dt) {
      if (dead || !box) return;
      gl.viewport(0, 0, o.canvas.width, o.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var s = t0 ? now - t0 : -1, a = o.at, on = s > a && ready;
      var fall = t0 ? .25 + .75 * soft(part(s, a, a + .8)) : .12;
      if (snow) snow(now + 40, w, h, k, fall, false);
      if (on !== shown) { shown = on; if (o.show) o.show(on); if (on) { spin = 0; yaw = 0; } }
      if (on) {
        var q = s - a, L = calm ? .4 + .6 * soft(part(q, 0, .5)) : q < .07 ? .55 + q * 6 : q < .16 ? .35 : q < .26 ? 1.25 : q < .34 ? .6 : 1 + .5 * Math.exp(-(q - .34) * 2.4);
        var pop = part(q, .05, .95); pop = pop < 1 ? 1 - Math.pow(1 - pop, 3) * Math.cos(pop * 5) : 1;
        var r = part(q, .1, 2.5), whirl = calm ? -1.05 * (1 - soft(part(q, 0, 2.6))) : -Math.PI * 2 * Math.pow(1 - soft(Math.pow(r, .62)), 1.35);
        var rise = soft(part(q, calm ? .3 : 1.7, 3.6));
        if (!held) { yaw += spin * dt; spin *= Math.exp(-dt * 1.5); var home = Math.round(yaw / 6.28318) * 6.28318; if (Math.abs(spin) < 1.6) yaw += (home - yaw) * (1 - Math.exp(-dt * 2.6)); }
        var R = turnBy(whirl + yaw + rise * ((calm ? .32 : .40) * Math.sin(q * .85 - 1.2) + tilt.x * .5), rise * (.07 * Math.sin(q * .62) + tilt.y * .24), rise * .022 * Math.sin(q * 1.1));
        wires(R, Math.min(1, L)); solid(R, L, pop);
      }
      if (snow) snow(now + 40, w, h, k, fall, true);
    }
    function size(a, b, c) {
      w = a; h = b; k = c;
      var s = o.sign.getBoundingClientRect(), m = o.canvas.getBoundingClientRect();
      box = { x: s.left - m.left + s.width / 2, y: s.top - m.top + s.height / 2, w: s.width };
    }
    live(o.canvas, draw, size);

    /* the lion can be turned with a finger */
    var moved = 0;
    o.sign.addEventListener('pointerdown', function (e) { if (e.button) return; held = { x: e.clientX, t: e.timeStamp, id: e.pointerId }; moved = 0; });
    o.sign.addEventListener('pointermove', function (e) {
      if (!held || e.pointerId !== held.id) return;
      var dx = e.clientX - held.x, dt = Math.max(1, e.timeStamp - held.t) / 1000; moved += Math.abs(dx);
      if (moved > 6 && !o.sign.hasPointerCapture(e.pointerId)) o.sign.setPointerCapture(e.pointerId);
      yaw += dx * .012; spin = clamp(.5 * spin + .5 * dx * .012 / dt, -14, 14); held.x = e.clientX; held.t = e.timeStamp;
    });
    function free(e) { if (held && e.pointerId === held.id) { if (e.timeStamp - held.t > 90) spin = 0; held = null; } }
    o.sign.addEventListener('pointerup', free); o.sign.addEventListener('pointercancel', free);

    return {
      ready: Promise.all([picture(gl, 'img/relief.webp'), picture(gl, 'img/plate.webp')]).then(function (t) { texR = t[0]; texP = t[1]; ready = true; return true; }, function () { return false; }),
      on: function () { t0 = performance.now() / 1000; }, off: function () { t0 = 0; },
      turned: function () { return moved > 6; }
    };
  }

  /* snow alone, for the photo of the street */
  function snowfall(cv, many) {
    var gl = context(cv), fall, w = 1, h = 1, k = 1; if (!gl) return;
    try { fall = snowIn(gl, many); } catch (e) { return; }
    live(cv, function (t) {
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      fall(t + 90, w, h, k, 1, false); fall(t + 90, w, h, k, 1, true);
    }, function (a, b, c) { w = a; h = b; k = c; });
  }

  /* ---------- the New Year ball with the same lion ---------- */

  var BALL_V = 'layout(location=0) in vec2 a;out vec2 q;void main(){q=a*1.04;gl_Position=vec4(a,0.,1.);}';
  var BALL_F = 'in vec2 q;uniform mat3 R;uniform sampler2D T;out vec4 o;' + ROOM +
    'float D(vec2 u){return (texture(T,u,-.6).r*255.-128.)/127.*5.;}' +
    'void main(){float r=length(q),a=clamp((1.-r)/fwidth(r)+.5,0.,1.);if(a<=0.)discard;vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));vec3 p=n*R;float s=p.z<0.?-1.:1.;' +
    'vec2 c=vec2(p.x*s,p.y)*acos(min(1.,abs(p.z)))/max(length(p.xy),1e-3);vec2 x=c*222.;vec2 u=vec2((x.x+212.)/424.,(197.5-x.y)/395.),e=vec2(.7/424.,.7/395.);float d=D(u);' +
    'bool in_=u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.;if(!in_)d=-5.;vec2 g=in_?vec2(D(u+vec2(e.x,0.))-D(u-vec2(e.x,0.)),D(u-vec2(0.,e.y))-D(u+vec2(0.,e.y)))/1.4:vec2(0.);' +
    'float m=clamp(d/max(fwidth(d),.001)+.5,0.,1.);if(abs(d)>4.9)m=step(0.,d);p=normalize(p+vec3(g.x*s,g.y,0.)*smoothstep(2.4,0.,abs(d))*.30);' +
    'vec3 f=reflect(vec3(0.,0.,-1.),normalize(R*p));float k=pow(1.-n.z,2.6);vec3 au=gold(f)*(1.-.55*k)+vec3(1.,.87,.62)*band(length(q-vec2(-.36,.46)),.10)*.9,ik=vec3(.05,.044,.034)+vec3(1.,.87,.62)*lamp(f)*.22;' +
    'o=vec4(mix(au,ik,m),1.)*a;}';
  function ball(o) {
    var gl = context(o.canvas), p, sq, tex = null, yaw = -2.6, v = 2.2, held = null, rock = 0, rv = 0, ly = scrollY, box = o.box; if (!gl) return null;
    try { p = program(gl, BALL_V, BALL_F); } catch (e) { return null; }
    sq = gl.createVertexArray(); gl.bindVertexArray(sq); buffer(gl, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    box.addEventListener('pointerdown', function (e) { held = { x: e.clientX, id: e.pointerId, t: e.timeStamp }; box.setPointerCapture(e.pointerId); });
    box.addEventListener('pointermove', function (e) {
      if (!held || held.id !== e.pointerId) return;
      var d = e.clientX - held.x; yaw += d * .011; v = clamp(d * .011 / Math.max(.004, (e.timeStamp - held.t) / 1000), -12, 12); rv += d * .02; held.x = e.clientX; held.t = e.timeStamp;
    });
    function free() { held = null; }
    box.addEventListener('pointerup', free); box.addEventListener('pointercancel', free);
    live(o.canvas, function (t, dt) {
      if (!tex) return;
      var y = scrollY; rv += clamp(y - ly, -60, 60) * .035; ly = y;                    /* scrolling rocks it on the thread */
      rv += (-rock * 14 - rv * 1.5) * dt; rock = clamp(rock + rv * dt, -.5, .5);
      if (!held) { v += ((calm ? .12 : .38) - v) * (1 - Math.exp(-dt * .9)); yaw += v * dt; }
      box.style.transform = 'rotate(' + (rock * 26 + Math.sin(t * .9) * 1.6).toFixed(2) + 'deg)';
      gl.viewport(0, 0, o.canvas.width, o.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(p.p); gl.uniformMatrix3fv(p.R, false, turnBy(yaw, .1 + tilt.y * .15, 0)); gl.bindVertexArray(sq); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }, function () {});
    return picture(gl, 'img/relief.webp').then(function (t) { tex = t; return true; });
  }

  window.GOLD = { hero: hero, snowfall: snowfall, ball: ball, tilt: tilt };
})();
