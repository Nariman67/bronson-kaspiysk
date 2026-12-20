(function () {
  'use strict';

  var OPEN = 10, CLOSE = 20;
  var BOOK = 'https://n278955.yclients.ru/company/270333/personal/select-services?o=m';

  /* имя, дательный падеж, номер в YCLIENTS, подпись */
  var TEAM = [
    ['marat', 'Марат', 'Марату', 3807335, '112 отзывов'],
    ['gulya', 'Гуля', 'Гуле', 1366235, '324 отзыва'],
    ['timur', 'Тимур', 'Тимуру', 3057263, '104 отзыва'],
    ['islam', 'Ислам', 'Исламу', 5381730, 'Топ-барбер'],
    ['asya', 'Ася', 'Асе', 5655405, 'Топ-барбер'],
    ['dzhamal', 'Джамал', 'Джамалу', 5974293, 'Топ-барбер'],
    ['sayad', 'Саяд', 'Саяду', 3804766, 'Маникюр и педикюр']
  ];

  /* услуга, цена, время как в YCLIENTS */
  var PRICES = [
    ['hair', 'Стрижки', [
      ['Стрижка', 1600, '45 минут'],
      ['Стрижка и борода', 3000, 'полтора часа'],
      ['Стрижка ножницами', 1800, 'час'],
      ['Под машинку, две насадки', 900, '30 минут'],
      ['Под машинку, одна насадка', 700],
      ['Окантовка с подборкой', 800, '30 минут'],
      ['Окантовка по краевой', 400, '20 минут'],
      ['Мытьё и укладка', 600, '15 минут']]],
    ['beard', 'Борода', [
      ['Усы и борода', 1400, '30 минут'],
      ['Бритьё опасным лезвием', 1600, '45 минут'],
      ['Бритьё головы шейвером', 1000, '30 минут'],
      ['Бритьё бороды шейвером', 800, '30 минут'],
      ['Камуфляж седины, борода', 1100, '30 минут'],
      ['Камуфляж седины, голова', 1200, '45 минут']]],
    ['care', 'Уход', [
      ['Детокс бороды и лица', 1200, '20 минут'],
      ['SPA-процедура London', 1500],
      ['Чёрная маска', 1500],
      ['SPA для головы', 800, '15 минут'],
      ['SPA для лица', 800, '15 минут'],
      ['Воск', 500, '15 минут'],
      ['Воск, нос и уши', 300, '15 минут']]],
    ['nails', 'Ногти', [
      ['Маникюр', 1500],
      ['Педикюр', 2000]]]
  ];

  var WALL = [
    'Барбер стрижёт ножницами', 'Три мастера за работой', 'Ножницы и машинка', 'Мастер поправляет бороду',
    'Лев на стене зала', 'Готовая борода', 'Инструменты на столике', 'Стрижка машинкой',
    'Мастер и гость у зеркала', 'Борода и ножницы крупно', 'Косметика под лампами', 'Мастер стрижёт гостя'
  ];

  var root = document.documentElement;
  var $ = function (q, r) { return Array.prototype.slice.call((r || document).querySelectorAll(q)); };
  var one = function (q) { return document.querySelector(q); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- часы работы и столбик ---------- */

  function now() { /* Каспийск живёт по московскому времени */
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
    for (y = -48; y < h + 72; y += step, i++) {
      s += '<path fill="' + colors[i % colors.length] + '" d="M0 ' + (y + w * 0.7) + 'L' + w + ' ' + y + 'v' + (step + 0.3) + 'L0 ' + (y + w * 0.7 + step) + 'z"/>';
    }
    return '<g class="roll' + (colors.length > 2 ? ' roll--4' : '') + '">' + s + '</g>';
  }
  function pole(cane) {
    if (cane) {
      var p = 'M11 89V27a15 15 0 0 1 30 0v9';
      return '<svg viewBox="0 0 52 100" aria-hidden="true"><mask id="pm"><path d="' + p + '" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/></mask>' +
        '<g mask="url(#pm)">' + stripes(['#F7F6F1', '#A81A17'], 52, 100) + '</g></svg>';
    }
    return '<svg viewBox="0 0 40 100" aria-hidden="true"><clipPath id="pm"><path d="M7 20h26v60H7z"/></clipPath>' +
      '<g clip-path="url(#pm)">' + stripes(['#F7F6F1', '#A81A17', '#F7F6F1', '#2F4A7C'], 40, 100) + '</g>' +
      '<path fill="currentColor" d="M3 14h34v7H3zM3 79h34v7H3zM8 14a12 12 0 0 1 24 0zM8 86a12 12 0 0 0 24 0z"/></svg>';
  }
  var poleAt = one('.pole'), kind = null;
  function clock() {
    var t = now(), work = t.h >= OPEN && t.h < CLOSE, fest = t.m === 12 || (t.m === 1 && t.d < 15);
    if (kind !== fest) { poleAt.innerHTML = pole(fest); kind = fest; }
    poleAt.classList.toggle('is-off', !work);
    one('[data-open-1]').textContent = work ? 'Открыто' : 'Откроемся';
    one('[data-open-2]').textContent = work ? 'до\u00a0' + CLOSE + ':00' : 'в\u00a0' + OPEN + ':00';
    one('[data-ny]').textContent = !fest ? 'Каждый день с\u00a010 до\u00a020' :
      t.m === 1 ? 'С Новым годом!' : t.d === 31 ? 'С наступающим!' : 'До Нового года ' + days(31 - t.d) + ', запись открыта';
  }
  clock();
  setInterval(clock, 30000);

  /* ---------- мастера ---------- */

  var team = one('[data-team]');
  team.innerHTML = TEAM.map(function (m) {
    return '<li><a href="' + BOOK + m[3] + '" target="_blank" rel="noopener" aria-label="Записаться к ' + m[2] + '">' +
      '<img src="img/m-' + m[0] + '.webp" width="680" height="1040" alt="" loading="lazy" draggable="false">' +
      '<span class="team__t"><b>' + m[1] + '</b><span class="team__more"><small>' + m[4] + '</small>' +
      '<span class="btn btn--red">Записаться к&nbsp;' + m[2] + '</span></span></span></a></li>';
  }).join('');
  var cards = $('li', team);
  function pick(el) { cards.forEach(function (c) { c.classList.toggle('is-on', c === el); }); }
  pick(cards[1]);
  cards.forEach(function (c) {
    c.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') pick(c); });
    c.addEventListener('focusin', function () { pick(c); });
    /* на большом сенсорном экране первый тап раскрывает, второй записывает */
    c.addEventListener('click', function (e) {
      if (matchMedia('(min-width: 901px)').matches && !c.classList.contains('is-on')) { e.preventDefault(); pick(c); }
    });
  });

  /* ---------- цены ---------- */

  var tabs = one('[data-tabs]'), lists = one('[data-lists]'), pics = one('[data-pics]');
  tabs.innerHTML = PRICES.map(function (c, i) {
    return '<button role="tab" type="button" id="tab-' + c[0] + '" aria-controls="list-' + c[0] + '" aria-selected="' + !i + '"' + (i ? ' tabindex="-1"' : '') + '>' + c[1] + '</button>';
  }).join('');
  lists.innerHTML = PRICES.map(function (c, i) {
    return '<ul role="tabpanel" style="--n:' + c[2].length + '" id="list-' + c[0] + '" aria-labelledby="tab-' + c[0] + '"' + (i ? ' hidden' : '') + '>' + c[2].map(function (s) {
      return '<li><span>' + s[0] + (s[2] ? '<small>' + s[2] + '</small>' : '') + '</span><b>' + String(s[1]).replace(/(\d)(\d{3})$/, '$1\u00a0$2') + '\u00a0₽</b></li>';
    }).join('') + (c[0] === 'nails' ? '<li class="who">Делает Саяд</li>' : '') + '</ul>';
  }).join('');
  pics.innerHTML = PRICES.map(function (c, i) {
    return '<img src="img/p-' + c[0] + '.webp" width="840" height="1300" alt="" loading="lazy"' + (i ? '' : ' class="is-on"') + '>';
  }).join('');
  var tb = $('button', tabs), ls = $('ul', lists), ps = $('img', pics), z = 1;
  var go = one('.prices .btn--red'), any = go.href;
  function open(i, focus) {
    if (tb[i].getAttribute('aria-selected') === 'true') return;
    tb.forEach(function (b, k) { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; ls[k].hidden = k !== i; });
    ps.forEach(function (p, k) { if (k !== i) p.classList.remove('is-on'); });
    ps[i].style.zIndex = ++z;
    go.href = PRICES[i][0] === 'nails' ? BOOK + 3804766 : any;
    go.textContent = PRICES[i][0] === 'nails' ? 'Записаться к\u00a0Саяду' : 'Выбрать время';
    void ps[i].offsetWidth;
    ps[i].classList.add('is-on');
    if (focus) tb[i].focus();
  }
  tb.forEach(function (b, i) {
    b.addEventListener('click', function () { open(i); });
    b.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); open((i + d + tb.length) % tb.length, true); }
    });
  });

  /* ---------- вогнутая стена фотографий ---------- */

  var wall = one('[data-wall]');
  wall.innerHTML = WALL.map(function (t, i) {
    return '<img src="img/w-' + (i + 1) + '.webp" width="680" height="1020" alt="' + t + '" loading="lazy" draggable="false">';
  }).join('');
  var sh = $('img', wall), N = sh.length, pos = 0, vel = 0, drag = null, seen = false, wr = 0, wl = 0, R = 0, A = 0, goal = null;

  function measure() {
    var w = sh[0].offsetWidth, vw = wall.clientWidth;
    A = vw < 700 ? 20 : 17;                                   /* угол между соседями */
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
        pos += (goal - pos) * (1 - Math.exp(-dt * 9));
        if (Math.abs(goal - pos) < .002) { pos = goal; goal = null; }
      } else {
        vel += ((calm ? 0 : .16) - vel) * (1 - Math.exp(-dt * 1.6));
        pos += vel * dt;
      }
    }
    place();
    if (!(calm && !drag && goal === null && Math.abs(vel) < .01)) wr = requestAnimationFrame(turn);
  }
  function spin() { if (!wr && seen) { wl = performance.now(); wr = requestAnimationFrame(turn); } }

  wall.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    drag = { x: e.clientX, p: pos, lx: e.clientX, lt: e.timeStamp, id: e.pointerId }; vel = 0; goal = null; spin();
  });
  wall.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var k = sh[0].offsetWidth * 1.05, dx = e.clientX - drag.x;
    if (Math.abs(dx) > 4 && !wall.hasPointerCapture(e.pointerId)) { wall.setPointerCapture(e.pointerId); wall.classList.add('is-drag'); }
    pos = drag.p - dx / k;
    var dt = e.timeStamp - drag.lt;
    if (dt > 0) { vel = .6 * vel + .4 * (-(e.clientX - drag.lx) / k / dt * 1000); drag.lx = e.clientX; drag.lt = e.timeStamp; }
  });
  function drop(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.timeStamp - drag.lt > 90) vel = 0;
    vel = Math.max(-3, Math.min(3, vel)); drag = null; wall.classList.remove('is-drag'); spin();
  }
  wall.addEventListener('pointerup', drop);
  wall.addEventListener('pointercancel', drop);
  wall.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (d) { e.preventDefault(); goal = Math.round(goal === null ? pos : goal) + d; vel = 0; spin(); }
  });
  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; spin(); }, { rootMargin: '200px' }).observe(wall);
  addEventListener('resize', measure);
  measure();

  /* ---------- шапка и нижняя панель ---------- */

  new IntersectionObserver(function (e) { root.classList.toggle('past', !e[0].isIntersecting); }, { rootMargin: '-40% 0px 0px' }).observe(one('.hero__a'));
})();
