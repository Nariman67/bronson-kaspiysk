(function () {
  'use strict';

  var OPEN = 10, CLOSE = 20, Y = 'https://n278955.yclients.ru/company/270333/personal/';
  var root = document.documentElement;
  var $ = function (q, r) { return Array.prototype.slice.call((r || document).querySelectorAll(q)); };
  var one = function (q, r) { return (r || document).querySelector(q); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = matchMedia('(max-width: 900px)');
  var DATA = JSON.parse(document.getElementById('data').textContent);

  /* ---------- hours and the barber's pole ---------- */

  function now() { /* Kaspiysk lives by Moscow time */
    var d = new Date(Date.now() + 3 * 36e5);
    var set = /[?&]d=(\d{4})-(\d\d)-(\d\d)(?:T(\d\d))?/.exec(location.search);
    if (set) d = new Date(Date.UTC(+set[1], set[2] - 1, +set[3], set[4] ? +set[4] : d.getUTCHours(), d.getUTCMinutes()));
    return { m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours() };
  }
  function days(n) {
    var a = n % 10, b = n % 100;
    return n + '\u00a0' + (a === 1 && b !== 11 ? 'день' : a > 1 && a < 5 && (b < 12 || b > 14) ? 'дня' : 'дней');
  }
  function stripes(colors, w, h) {
    var s = '', step = 12, y, i = 0;
    for (y = -48; y < h + 72; y += step, i++) s += '<path fill="' + colors[i % colors.length] + '" d="M0 ' + (y + w * 0.7) + 'L' + w + ' ' + y + 'v' + (step + 0.3) + 'L0 ' + (y + w * 0.7 + step) + 'z"/>';
    return '<g class="roll' + (colors.length > 2 ? ' roll--4' : '') + '">' + s + '</g>';
  }
  function pole(cane) {
    if (cane) return '<svg viewBox="0 0 52 100" aria-hidden="true"><mask id="pm"><path d="M11 89V27a15 15 0 0 1 30 0v9" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/></mask>' +
      '<g mask="url(#pm)">' + stripes(['#EFE6D4', '#C9A463'], 52, 100) + '</g></svg>';
    return '<svg viewBox="0 0 40 100" aria-hidden="true"><clipPath id="pm"><path d="M7 20h26v60H7z"/></clipPath><g clip-path="url(#pm)">' + stripes(['#EFE6D4', '#C9A463', '#EFE6D4', '#0B0A08'], 40, 100) + '</g>' +
      '<path fill="#C9A463" d="M3 14h34v7H3zM3 79h34v7H3zM8 14a12 12 0 0 1 24 0zM8 86a12 12 0 0 0 24 0z"/></svg>';
  }
  var poleAt = one('.pole'), kind = null;
  function holidays() { var t = now(); return t.m === 12 || (t.m === 1 && t.d < 15); }      /* the New Year leaves by itself on January 15 */
  function clock() {
    var t = now(), work = t.h >= OPEN && t.h < CLOSE, fest = holidays();
    if (kind !== fest) { poleAt.innerHTML = pole(fest); kind = fest; }
    poleAt.classList.toggle('is-off', !work);
    one('[data-open-1]').textContent = work ? 'Открыто' : 'Откроемся';
    one('[data-open-2]').textContent = work ? 'до\u00a0' + CLOSE + ':00' : 'в\u00a0' + OPEN + ':00';
    one('[data-ny]').textContent = !fest ? 'Каждый день с\u00a010 до\u00a020' :
      t.m === 1 ? 'С Новым годом!' : t.d === 31 ? 'С наступающим!' : 'До Нового года ' + days(31 - t.d);
  }
  clock(); setInterval(clock, 30000);
  var FEST = holidays(), GOLD = window.GOLD;

  /* ---------- the light ---------- */

  /* the lion is drawn from the tip of the shield up, the crown is last */
  (function () {
    var G = 20, all = 0, run = 0, g = [];
    var parts = document.getElementById('crest-path').getAttribute('d').match(/M[^z]*z/g).map(function (d) {
      var p = /M(-?[\d.]+) (-?[\d.]+)/.exec(d); all += d.length;
      return [Math.hypot((p[1] - 200) * .7, p[2] - 371), d];
    }).sort(function (a, b) { return a[0] - b[0]; });
    parts.forEach(function (p) { var i = Math.min(G - 1, Math.floor(run / all * G)); g[i] = (g[i] || '') + p[1]; run += p[1].length; });
    one('[data-draw]').innerHTML = g.filter(Boolean).map(function (d, i) { return '<path pathLength="1" style="--i:' + i + '" d="' + d + '"/>'; }).join('');
  })();

  var hero = one('.hero'), hall = document.getElementById('hall'), sign = one('[data-light]'), lit = false;
  var lion = GOLD && GOLD.hero({
    canvas: one('[data-gl]'), sign: sign, at: 1.75, snow: FEST ? (phone.matches ? [90, 7] : [190, 14]) : null,
    crest: document.getElementById('crest-path').getAttribute('d'), plate: one('.sign__plate path').getAttribute('d'),
    show: function (on) { hero.classList.toggle('solid', on); }, lost: function () { hero.classList.remove('solid'); lion = null; }
  });
  function light() {
    if (lit) return;
    if (document.hidden) { document.addEventListener('visibilitychange', light, { once: true }); return; }   /* do not waste it on a hidden tab */
    lit = true; hero.classList.add('on'); if (lion) lion.on();
  }
  Promise.all([hall.decode ? hall.decode().catch(function () {}) : 0, lion ? lion.ready : 0]).then(light);
  setTimeout(light, 2200);
  sign.addEventListener('click', function () {
    if (lion && lion.turned()) return;                /* it was turned by hand, not pressed */
    hero.classList.remove('on'); lit = false; if (lion) lion.off();
    setTimeout(light, 350);
  });

  /* the golden ticket leans the same way as the lion */
  if (GOLD) setInterval(function () { if (opened) { root.style.setProperty('--tx', GOLD.tilt.gx.toFixed(3)); root.style.setProperty('--ty', GOLD.tilt.gy.toFixed(3)); } }, 60);

  /* ---------- the New Year: street snow, the garland, the ball ---------- */

  if (FEST && GOLD) {
    (function () {
      var b = one('[data-ball]'), flat = one('.foot__c'), made = false;
      new IntersectionObserver(function (e) {
        if (made || !e[e.length - 1].isIntersecting) return; made = true;
        GOLD.snowfall(one('[data-snow]'), phone.matches ? [150, 7, 1.25] : [340, 14, 1.45]);
        b.hidden = false; var r = GOLD.ball({ canvas: one('canvas', b), box: b });
        if (r) { flat.style.display = 'none'; r.catch(function () { b.hidden = true; flat.style.display = ''; }); } else b.hidden = true;
      }, { rootMargin: '700px' }).observe(one('.address'));
    })();
  }
  if (FEST) (function () {
    var g = one('[data-garland]'), was = 0;
    function make() {
      var w = g.clientWidth; if (!w || w === was) return; was = w;
      var n = w < 700 ? 2 : w < 1500 ? 4 : 5, s = w / n, sag = w < 700 ? 34 : 52, per = w < 700 ? 5 : 7, k = w < 700 ? .82 : 1.1, wire = '', glass = '', sets = ['', '', '', ''], c = 0;
      for (var i = 0; i < n; i++) {
        wire += 'M' + (i * s) + ' -2Q' + (i * s + s / 2) + ' ' + (sag * 2) + ' ' + (i * s + s) + ' -2';
        for (var j = 0; j < per; j++, c++) {
          var t = (j + .5) / per, x = i * s + t * s, y = 2 * (1 - t) * t * sag * 2 - 2, at = ' transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + ((c * 37) % 17 - 8) + ') scale(' + k + ')"';
          glass += '<g' + at + '><path fill="#7d6236" d="M-4-2h8v9h-8z"/><path fill="#5b4a2c" d="M-5 7h10q4 6 1 13-3 6-6 8-3-2-6-8-3-7 1-13z"/></g>';
          sets[c % 4] += '<g' + at + '><circle cy="16" r="34" fill="url(#lampglow)"/><path fill="#FFF3DC" d="M-5 7h10q4 6 1 13-3 6-6 8-3-2-6-8-3-7 1-13z"/></g>';
        }
      }
      g.innerHTML = '<svg><defs><radialGradient id="lampglow"><stop offset="0" stop-color="#DDBC80" stop-opacity=".75"/><stop offset=".45" stop-color="#C9A463" stop-opacity=".2"/><stop offset="1" stop-color="#C9A463" stop-opacity="0"/></radialGradient></defs><path fill="none" stroke="#8a6d3d" stroke-width="1.6" d="' + wire + '"/>' + glass + '</svg>' +
        sets.map(function (q, p) { return '<svg class="lamps" style="--p:' + p + '">' + q + '</svg>'; }).join('');
    }
    make(); addEventListener('resize', make);
    new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) g.classList.add('in'); }).observe(g);
  })();

  /* ---------- things come in as they are reached ---------- */

  (function () {
    var io = new IntersectionObserver(function (e) { e.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { threshold: .12 });
    $('[data-in]').forEach(function (el) { io.observe(el); });
  })();

  /* ---------- masters ---------- */

  var big = one('[data-big]'), men = $('.man', big), minis = $('[data-pick]'), at = 0, wait = 0;
  function mark(i) { at = i; minis.forEach(function (m, k) { m.classList.toggle('is-on', k === i); }); }
  function show(i, smooth) {
    if (phone.matches) { glide(men[i].offsetLeft - (big.clientWidth - men[i].offsetWidth) / 2, smooth ? 340 : 0); return; }
    if (i === at) return;
    var old = men[at];
    big.classList.add('flips');
    men[i].classList.remove('is-out'); void men[i].offsetWidth;
    old.classList.remove('is-on'); old.classList.add('is-out'); men[i].classList.add('is-on'); mark(i);
    clearTimeout(old.gone); old.gone = setTimeout(function () { old.classList.remove('is-out'); }, 640);
  }
  /* quicker than the browser's own smooth scroll */
  var gl = 0;
  function glide(to, ms) {
    cancelAnimationFrame(gl);
    if (!ms) { big.scrollLeft = to; return; }
    var from = big.scrollLeft, t0 = performance.now(); big.style.scrollSnapType = 'none';
    (function step(t) {
      var k = Math.min(1, Math.max(0, (t - t0) / ms)); big.scrollLeft = from + (to - from) * (1 - Math.pow(1 - k, 3));
      if (k < 1) gl = requestAnimationFrame(step); else big.style.scrollSnapType = '';
    })(t0);
  }
  big.addEventListener('pointerdown', function () { cancelAnimationFrame(gl); big.style.scrollSnapType = ''; });
  /* on the phone the cards stand in a half circle, like the photos below */
  function lean() {
    if (!phone.matches) return;
    var c = big.scrollLeft + big.clientWidth / 2;
    men.forEach(function (m) { var x = (m.offsetLeft + m.offsetWidth / 2 - c) / m.offsetWidth; x = Math.max(-1.3, Math.min(1.3, x)); m.style.setProperty('--x', x.toFixed(3)); m.style.setProperty('--z', (-Math.sin(Math.abs(x) * .6) * m.offsetWidth / 2).toFixed(1) + 'px'); });
  }
  lean(); addEventListener('resize', lean); addEventListener('load', lean);
  minis.forEach(function (m, i) {
    m.addEventListener('click', function () { clearTimeout(wait); show(i, true); });
    m.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !phone.matches) { clearTimeout(wait); wait = setTimeout(show, 110, i); } });
    m.addEventListener('pointerleave', function () { clearTimeout(wait); });
  });
  big.addEventListener('scroll', function () {
    if (!phone.matches) return;
    lean();
    var c = big.scrollLeft + big.clientWidth / 2, best = 0, d = 1e9;
    men.forEach(function (m, i) { var x = Math.abs(m.offsetLeft + m.offsetWidth / 2 - c); if (x < d) { d = x; best = i; } });
    if (best !== at) { men[at].classList.remove('is-on'); men[best].classList.add('is-on'); mark(best); }
  }, { passive: true });

  /* ---------- prices ---------- */

  var tb = $('[data-tabs] button'), ls = $('[data-lists] ul');
  function open(i, focus) {
    tb.forEach(function (b, k) { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; ls[k].hidden = k !== i; });
    if (focus) tb[i].focus();
  }
  tb.forEach(function (b, i) {
    b.addEventListener('click', function () { open(i); });
    b.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); open((i + d + tb.length) % tb.length, true); }
    });
  });

  /* ---------- concave wall of photos ---------- */

  var wall = one('[data-wall]'), sh = $('img', wall), N = sh.length, pos = 0, vel = 0, drag = null, seen = false, wr = 0, wl = 0, R = 0, A = 0, goal = null;
  function measure() {
    var w = sh[0].offsetWidth, vw = wall.clientWidth;
    A = vw < 700 ? 20 : 17;                                   /* angle between neighbours */
    R = (w + (vw < 700 ? 10 : 16)) / 2 / Math.tan(A * Math.PI / 360);
    wall.style.perspective = Math.round(R * 1.02) + 'px';
    place();
  }
  function place() {
    for (var i = 0; i < N; i++) {
      var o = ((i - pos) % N + N) % N;
      if (o > N / 2) o -= N;
      var a = o * A, hide = Math.abs(a) > 78;
      sh[i].style.visibility = hide ? 'hidden' : '';
      if (!hide) sh[i].style.transform = 'translate(-50%,-50%) translateZ(' + (R * .86).toFixed(1) + 'px) rotateY(' + (-a).toFixed(2) + 'deg) translateZ(' + (-R).toFixed(1) + 'px)';
    }
  }
  function turn(t) {
    wr = 0;
    if (!seen) return;
    var dt = Math.min(50, t - wl) / 1000; wl = t;
    if (!drag) {
      if (goal !== null) {
        pos += (goal - pos) * (1 - Math.exp(-dt * 13));
        if (Math.abs(goal - pos) < .002) { pos = goal; goal = null; }
      } else { vel += ((calm ? .16 : .27) - vel) * (1 - Math.exp(-dt * 1.5)); pos += vel * dt; }
    }
    place();
    wr = requestAnimationFrame(turn);
  }
  function spin() { if (!wr && seen) { wl = performance.now(); wr = requestAnimationFrame(turn); } }
  wall.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    drag = { x: e.clientX, p: pos, lx: e.clientX, lt: e.timeStamp, id: e.pointerId }; vel = 0; goal = null; spin();
  });
  wall.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var k = sh[0].offsetWidth * .86, dx = e.clientX - drag.x;
    if (Math.abs(dx) > 4 && !wall.hasPointerCapture(e.pointerId)) { wall.setPointerCapture(e.pointerId); wall.classList.add('is-drag'); }
    pos = drag.p - dx / k;
    var dt = e.timeStamp - drag.lt;
    if (dt > 0) { vel = .6 * vel + .4 * (-(e.clientX - drag.lx) / k / dt * 1000); drag.lx = e.clientX; drag.lt = e.timeStamp; }
  });
  function drop(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.timeStamp - drag.lt > 90) vel = 0;
    vel = Math.max(-4.5, Math.min(4.5, vel * 1.15)); drag = null; wall.classList.remove('is-drag'); spin();
  }
  wall.addEventListener('pointerup', drop); wall.addEventListener('pointercancel', drop);
  wall.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (d) { e.preventDefault(); goal = Math.round(goal === null ? pos : goal) + d; vel = 0; spin(); }
  });
  var pushed = calm;
  new IntersectionObserver(function (e) {
    var x = e[e.length - 1]; seen = x.isIntersecting; spin();
    if (!pushed && x.intersectionRatio > .3) { pushed = true; if (!drag) vel = 2.6; }          /* the first time it is seen it rolls out */
  }, { threshold: [0, .3] }).observe(wall);
  addEventListener('resize', measure);
  measure();

  /* ---------- header ---------- */

  new IntersectionObserver(function (e) { root.classList.toggle('past', !e[0].isIntersecting); }, { rootMargin: '-70px 0px 0px' }).observe(one('.hero__in'));

  /* ---------- windows: the phone's Back button closes them ---------- */

  var opened = null, jump = null;
  function openBox(box) {
    if (opened || !box.showModal) return false;
    opened = box; box.showModal(); root.style.overflow = 'hidden';
    history.pushState({ box: 1 }, '');
    return true;
  }
  function shut() { /* the page itself changes in popstate */ if (opened) history.back(); }
  addEventListener('popstate', function () {
    if (!opened) return;
    var b = opened; opened = null; b.close(); root.style.overflow = '';
    if (jump) { var j = jump; jump = null; requestAnimationFrame(function () { one(j).scrollIntoView(); }); }
  });
  $('dialog').forEach(function (d) { d.addEventListener('cancel', function (e) { e.preventDefault(); shut(); }); });
  $('[data-close]').forEach(function (b) { b.addEventListener('click', shut); });
  var menu = one('[data-menu-box]');
  one('[data-menu]').addEventListener('click', function () { openBox(menu); });
  $('a', menu).forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); jump = a.getAttribute('href'); shut(); }); });

  /* ---------- booking ---------- */

  var S = {}, CAT = {};
  DATA.cats.forEach(function (c) { c[2].forEach(function (s) { S[s[0]] = { id: s[0], n: s[1], p: s[2], m: s[3], y: s[4], g: s[5], c: c[0] }; }); CAT[c[0]] = c; });
  var M = { any: { n: 'Кто раньше свободен', y: -1 } };
  DATA.team.forEach(function (t) { M[t[0]] = { n: t[1], d: t[2], y: t[3] }; });

  var box = one('[data-book-box]'), pic = one('[data-b-pic]'), body = one('[data-b-body]'), bar = one('[data-b-bar]'), sum = one('[data-b-sum]'), next = one('[data-b-next]'), steps = $('[data-b-steps] li');
  var st = { s: [], m: null, cat: 'hair', step: 1, lock: false };

  function rub(n) { return String(n).replace(/(\d)(\d{3})$/, '$1\u00a0$2') + '\u00a0₽'; }
  function dur(m) { var h = Math.floor(m / 60); m %= 60; return [h ? h + '\u00a0ч' : '', m ? m + '\u00a0мин' : ''].filter(Boolean).join('\u00a0'); }
  function total(k) { return st.s.reduce(function (a, id) { return a + S[id][k]; }, 0); }
  function url() { return Y + 'select-time?o=m' + M[st.m].y + st.s.map(function (id) { return 's' + S[id].y; }).join(''); }

  function photo(src, man) {
    var last = pic.lastElementChild;
    if (last && last.getAttribute('src') === src) return;
    var im = new Image(); im.alt = ''; im.src = src; if (man) im.setAttribute('data-man', '');
    pic.appendChild(im);
    (im.decode ? im.decode() : Promise.resolve()).catch(function () {}).then(function () {
      im.className = 'is-on';
      setTimeout(function () { while (pic.firstElementChild !== im && im.parentNode) pic.removeChild(pic.firstElementChild); }, 400);
    });
  }
  function foot() {
    var n = st.s.length;
    next.disabled = !n;
    sum.innerHTML = n ? '<span>' + rub(total('p')) + '</span><small>' + dur(total('m')) + '</small>' : 'Выберите услугу';
  }
  function draw() {
    box.setAttribute('data-step', st.step);
    steps.forEach(function (li, i) {
      li.classList.toggle('is-on', i < st.step); li.classList.toggle('is-done', i + 1 < st.step && !(i === 1 && st.lock));
      one('button', li).setAttribute('aria-current', i + 1 === st.step ? 'step' : 'false');
    });
    bar.hidden = st.step !== 1; body.scrollTop = 0;
    if (st.step === 1) one1(); else if (st.step === 2) two(); else three();
  }
  function one1() {
    var cats = DATA.cats.filter(function (c) { return !st.lock || (st.m === 'sayad') === (c[0] === 'nails'); });
    if (!cats.some(function (c) { return c[0] === st.cat; })) st.cat = cats[0][0];
    photo('img/p-' + st.cat + '.webp');
    body.innerHTML = '<h2 tabindex="-1">' + (st.lock && M[st.m].d ? 'Что сделать у\u00a0' + M[st.m].g + '?' : 'Что делаем?') + '</h2>' +
      (cats.length > 1 ? '<div class="bcats">' + cats.map(function (c) { return '<button type="button" data-c="' + c[0] + '" aria-pressed="' + (c[0] === st.cat) + '">' + c[1] + '</button>'; }).join('') + '</div>' : '') +
      '<div class="blist">' + CAT[st.cat][2].map(function (s) {
        return '<label><input type="checkbox" value="' + s[0] + '"' + (st.s.indexOf(s[0]) >= 0 ? ' checked' : '') + '><span>' + s[1] + '<small>' + dur(s[3]) + '</small></span><b>' + rub(s[2]) + '</b></label>';
      }).join('') + '</div>';
    foot();
  }
  function two() {
    photo('img/s-timur.webp', true);
    body.innerHTML = '<h2 tabindex="-1">К\u00a0кому вас записать?</h2><div class="bteam">' + DATA.team.filter(function (t) { return t[0] !== 'sayad'; }).map(function (t) {
      return '<button type="button" data-who="' + t[0] + '"><i><img src="img/f-' + t[0] + '.webp" width="360" height="360" alt=""></i>' + t[1] + '</button>';
    }).join('') + '<button class="bany" type="button" data-who="any">Кто раньше свободен</button></div>';
  }
  function three() {
    var any = st.m === 'any';
    photo(any ? 'img/sign-900.webp' : 'img/m-' + st.m + '.webp', !any);
    body.innerHTML = '<h2 tabindex="-1">Осталось выбрать время</h2><div class="ticket"><div class="ticket__a"><svg aria-hidden="true"><use href="#crest"/></svg>' +
      '<h3>' + st.s.map(function (id) { return S[id].n; }).join(', ') + '</h3><dl><dt>Мастер</dt><dd>' + M[st.m].n + '</dd><dt>Займёт</dt><dd>' + dur(total('m')) + '</dd><dt>Адрес</dt><dd>Акулиничева,\u00a08</dd></dl></div>' +
      '<div class="ticket__b"><b>' + rub(total('p')) + '</b><a class="btn btn--ink" href="' + url() + '" target="_blank" rel="noopener">Выбрать время</a></div></div>' +
      '<p class="after">Откроется расписание Bronson: мастер и\u00a0услуги уже выбраны, нажмите на\u00a0свободный час.</p>';
  }
  function go(n) { st.step = n; draw(); var h = one('h2', body); if (h) h.focus({ preventScroll: true }); }

  body.addEventListener('change', function (e) {
    var id = e.target.value; if (!S[id]) return;
    if (!e.target.checked) st.s = st.s.filter(function (x) { return x !== id; });
    else {
      /* one haircut at a time; nails are another master, so another booking */
      st.s = st.s.filter(function (x) { return !(S[id].g && S[x].g === S[id].g) && (S[x].c === 'nails') === (S[id].c === 'nails'); });
      if (id === 'cutbeard') st.s = st.s.filter(function (x) { return x !== 'beard'; });
      if (id === 'beard') st.s = st.s.filter(function (x) { return x !== 'cutbeard'; });
      st.s.push(id);
    }
    $('input', body).forEach(function (i) { i.checked = st.s.indexOf(i.value) >= 0; });
    foot();
  });
  body.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.c) { st.cat = b.dataset.c; one1(); one('[data-c="' + st.cat + '"]', body).focus({ preventScroll: true }); }
    if (b.dataset.who) { st.m = b.dataset.who; go(3); }
  });
  body.addEventListener('pointerover', function (e) {
    var b = e.pointerType === 'mouse' && e.target.closest('[data-who]');
    if (b) photo(b.dataset.who === 'any' ? 'img/sign-900.webp' : 'img/m-' + b.dataset.who + '.webp', b.dataset.who !== 'any');
  });
  next.addEventListener('click', function () {
    if (!st.s.length) return;
    var nails = S[st.s[0]].c === 'nails';
    if (nails) st.m = 'sayad'; else if (!st.lock && st.m === 'sayad') st.m = null;
    go(nails || st.lock ? 3 : 2);
  });
  steps.forEach(function (li, i) {
    one('button', li).addEventListener('click', function () {
      if (!li.classList.contains('is-done')) return;
      go(i === 1 && S[st.s[0]].c === 'nails' ? 1 : i + 1);
    });
  });
  var GEN = { timur: 'Тимура', gulya: 'Гули', marat: 'Марата', islam: 'Ислама', dzhamal: 'Джамала', asya: 'Аси', sayad: 'Саяда' };
  Object.keys(GEN).forEach(function (k) { M[k].g = GEN[k]; });

  function book(e) {
    var a = e.currentTarget, s = a.dataset.s, m = a.dataset.m;
    if (e.ctrlKey || e.metaKey || e.shiftKey || !box.showModal) return;   /* plain link to YCLIENTS */
    e.preventDefault();
    st = { s: s ? [s] : [], m: m || null, cat: s ? S[s].c : 'hair', step: 1, lock: !!m };
    if (!openBox(box)) return;
    pic.innerHTML = '';
    if (s && S[s].c === 'nails') { st.m = 'sayad'; go(3); } else go(s ? 2 : 1);
  }
  $('[data-book], [data-m], [data-s]').forEach(function (a) { a.addEventListener('click', book); });
})();
