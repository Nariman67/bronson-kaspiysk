/* Первый экран: фото зала с картой глубины. Камера едет вниз вместе с прокруткой,
   буквы висят под потолком внутри лампы, свет включается по лампам. */
(function () {
  'use strict';

  var root = document.documentElement;
  var hero = document.getElementById('hero'), pin = hero.querySelector('.hero__pin');
  var img = document.getElementById('hall'), cv = hero.querySelector('canvas');
  var lead = hero.querySelector('.hero__a');
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function fallback() { root.classList.add('lit'); }

  var gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return fallback();

  var VS = '#version 300 es\nin vec2 a;out vec2 v;void main(){v=vec2(a.x,-a.y)*.5+.5;gl_Position=vec4(a,0,1);}';
  var FS = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D uP, uM, uW;
uniform vec4 uC, uL;
uniform vec2 uO;
uniform vec3 uS;
uniform float uA, uD, uX;
const float F = .36, ZL = .44;
const vec2 VP = vec2(.62, .44);

vec2 safe(vec2 q) { return clamp(q, vec2(.002), vec2(.998)); }
float glowAt(vec2 q) { q = safe(q); return texture(uM, vec2(q.x * .5, q.y * 720. / 1240.)).r; }
float depthAt(vec2 q) { q = safe(q); return texture(uM, vec2(.5 + q.x * .5, q.y * 720. / 1240.)).r; }
float frontAt(vec2 q) { return q.y > .355 ? 1. : texture(uM, vec2(q.x, (720. + max(q.y, .001) * 1440.) / 1240.)).r; }
float word(vec2 q) {
  vec2 t = (q - uL.xy) / uL.zw;
  if (t.x < 0. || t.x > 1. || t.y < 0. || t.y > 1.) return 0.;
  return texture(uW, t).r;
}
void main() {
  vec2 uv = uC.xy + v * uC.zw;
  float d0 = 0.;
  vec2 q = uv;
  for (int i = 0; i < 7; i++) q = mix(q, uv - uO * (depthAt(q) - F), .8);
  vec3 m = vec3(glowAt(q), frontAt(q), depthAt(q));
  vec3 c = texture(uP, q).rgb;
  float lamp = smoothstep(.74, .93, min(c.r, min(c.g, c.b))) * step(q.y, .41);
  float s = mix(uS.z, mix(uS.y, uS.x, smoothstep(.30, .46, m.b)), smoothstep(.14, .26, m.b));
  float amb = mix(.20, 1., uA);
  vec3 col = c * mix(amb, 1., lamp * s);
  col = mix(col, c * .10, lamp * (1. - s));
  col *= mix(1., .55 + .45 * s, m.r * (1. - lamp));

  /* letters, from the back edge to the face */
  float face = 0., side = 0., t = 0.;
  if (uX > 0. && uv.y < .34) {
    for (int i = 0; i < 18; i++) {
      t = 1. - float(i) / 17.;
      vec2 w = uv - uO * (ZL - .05 * t - F);
      w = VP + (w - VP) * (1. + .062 * t);
      float k = word(w);
      if (i == 17) face = k; else side = mix(side, 1. - t, k);
      if (i < 17) d0 = max(i == 0 ? 0. : d0, k);
    }
    float body = max(face, d0);
    vec2 w = uv - uO * (ZL - F);
    float sh = textureLod(uW, (w + vec2(-.012, -.016) - uL.xy) / uL.zw, 4.).r * step(uv.y, uL.y + uL.w + .05);
    col *= 1. - .42 * sh * (1. - lamp) * uA;
    float L = mix(.20, 1., uA);
    vec3 cs = mix(vec3(.060, .064, .072), vec3(.30, .30, .31), side * side) * L;
    vec3 cf = vec3(.945, .935, .905) * L * (.86 + .20 * m.r * uS.x);
    vec3 cl = mix(cs, cf, face);
    float occ = m.g;
    col = mix(col, cl, body * (1. - occ) * uX);
    col += vec3(.95, .97, 1.) * m.r * .10 * body * (1. - occ) * uS.x;
  }
  o = vec4(col * uD, 1.);
}`;

  function sh(t, s) {
    var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x));
    return x;
  }
  var U = {}, small = Math.min(screen.width, screen.height) < 700;

  function tex(unit, src, mip) {
    var t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  function wordCanvas() {
    var c = document.createElement('canvas'); c.width = 2048; c.height = 320;
    var x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 320);
    var k = 1960 / 828; x.setTransform(k, 0, 0, k, 44, (320 - 104 * k) / 2);
    x.fillStyle = '#fff'; x.fill(new Path2D(document.getElementById('word-path').getAttribute('d')));
    return c;
  }

  var W = 0, H = 0, crop, let_, cap = small ? 2 : 1.5, slow = 0, seenF = 0;
  function size() {
    var w = pin.clientWidth, h = pin.clientHeight;
    var r = Math.min(devicePixelRatio || 1, cap);
    if (w * r > 2560) r = 2560 / w;
    W = w; H = h;
    cv.width = Math.round(w * r); cv.height = Math.round(h * r);
    gl.viewport(0, 0, cv.width, cv.height);
  }

  /* what part of the photo is in frame: p = 0 lamps, p = 1 chairs */
  function frame(p) {
    var a = (W / H) / .75, zw, zh, x, y, e = p * p * (3 - 2 * p), pad = .03;
    if (a >= 1) {
      zw = 1 - pad * 2; zh = zw / a;
      x = pad; y = .004 + (Math.min(.52, 1 - zh - pad) - .004) * e;
    } else {
      zh = (1 - pad) * (1 - .16 * e); zw = zh * a;
      x = .012 + (.30 - .012) * e; y = .004 + .13 * e;
    }
    crop = [x, y, zw, zh];
    /* letters keep their place in the hall */
    var z0 = a >= 1 ? 1 - pad * 2 : (1 - pad) * a, x0 = a >= 1 ? pad : .012;
    var lw = z0 * (a >= 1 ? .86 : .93), full = lw * 2048 / 1960, lh = full * (320 / 2048) * .75;
    var cy = a >= 1 ? .078 : .086;
    let_ = [x0 + (z0 - full) / 2, cy - lh / 2, full, lh];
  }

  var mx = 0, my = 0, tx = 0, ty = 0, t0 = 0, sp = 0, cur = -1, on = false, raf = 0, last = 0, faded = 1;
  function ramp(t, a, b) { t = (t - a) / (b - a); return t < 0 ? 0 : t > 1 ? 1 : t; }
  function lampOn(t, a) { /* a tube blinks once before it holds */
    if (t < a) return 0;
    if (t < a + .07) return .7;
    if (t < a + .16) return .12;
    return .55 + .45 * ramp(t, a + .16, a + .5);
  }

  function draw(now) {
    raf = 0;
    if (!on) return;
    var dt = Math.min(50, now - last); last = now;
    /* a weak phone gets fewer pixels instead of a jerky picture */
    if (t0 && cap > 1 && now - t0 > 400) {
      seenF++; if (dt > 30) slow++;
      if (seenF === 40) { if (slow > 16) { cap = Math.max(1, cap - .5); size(); } seenF = slow = 0; }
    }
    var t = calm ? 9 : (now - t0) / 1000;
    var tall = W / H < .75;
    var range = hero.offsetHeight - H;
    var want = range > 0 ? Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / range)) : 0;
    if (cur < 0 || calm) cur = want;
    cur += (want - cur) * (1 - Math.exp(-dt / 90));
    var k = 1 - Math.exp(-dt / 160);
    if (small && !calm) { tx = Math.sin(now / 2600); ty = Math.cos(now / 3400) * .6; }
    mx += (tx - mx) * k; my += (ty - my) * k;
    frame(cur);
    var s1 = lampOn(t, .25), s2 = lampOn(t, .62), s3 = lampOn(t, .92);
    var amb = s1 * .5 + s2 * .3 + s3 * .2;
    var dim = 1 - .52 * ramp(cur, tall ? .25 : .35, .85);
    var fade = 1 - ramp(-hero.getBoundingClientRect().top / H, .12, .5);
    if (fade !== faded) { faded = fade; lead.style.opacity = fade; lead.style.visibility = fade ? '' : 'hidden'; }
    gl.uniform4fv(U.uC, crop); gl.uniform4fv(U.uL, let_);
    gl.uniform2f(U.uO, mx * -.020, my * -.012 - (cur - .2) * .036);
    gl.uniform3f(U.uS, s1, s2, s3);
    gl.uniform1f(U.uA, amb); gl.uniform1f(U.uD, dim); gl.uniform1f(U.uX, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    var busy = t < 2.2 || Math.abs(want - cur) > 5e-4 || Math.abs(tx - mx) + Math.abs(ty - my) > .002 || (small && !calm);
    if (busy) ask();
  }
  function ask() { if (!raf && on) raf = requestAnimationFrame(draw); }

  function start(map) {
    try {
      var p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p);
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      ['uP', 'uM', 'uW', 'uC', 'uL', 'uO', 'uS', 'uA', 'uD', 'uX'].forEach(function (n) { U[n] = gl.getUniformLocation(p, n); });
      tex(0, img, true); tex(1, map, false); tex(2, wordCanvas(), true);
      gl.uniform1i(U.uP, 0); gl.uniform1i(U.uM, 1); gl.uniform1i(U.uW, 2);
    } catch (e) { return fallback(); }
    size();
    t0 = last = performance.now(); on = true;
    draw(t0);
    root.classList.add('gl');
    addEventListener('resize', function () {
      /* address bar on phones changes only the height: do not rebuild for that */
      if (small && pin.clientWidth === W && Math.abs(pin.clientHeight - H) < 120) return;
      size(); ask();
    });
    addEventListener('scroll', ask, { passive: true });
    if (!small && !calm) addEventListener('pointermove', function (e) {
      tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; ask();
    }, { passive: true });
    new IntersectionObserver(function (e) { on = e[0].isIntersecting; last = performance.now(); ask(); }).observe(hero);
    cv.addEventListener('webglcontextlost', function () { on = false; root.classList.remove('gl'); fallback(); });
  }

  var map = new Image(); map.src = 'img/hall-map.webp';
  Promise.all([img.decode(), map.decode()]).then(function () { start(map); }, fallback);
})();
