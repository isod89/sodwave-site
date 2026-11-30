/* sodwave.com — v5: language, phone menu, the Products menu, the home carousel. */
(function () {
  var root = document.documentElement, body = document.body;

  // language: EN / FR, remembered (the same key as before: sw_lang)
  function setLang(l) {
    root.lang = l;
    body.classList.remove('lang-en', 'lang-fr');
    body.classList.add('lang-' + l);
    var t = document.getElementById('lang');
    if (t) {
      t.innerHTML = l === 'en' ? '<b>EN</b> / FR' : 'EN / <b>FR</b>';
      t.setAttribute('aria-label', l === 'en' ? 'Passer en français' : 'Switch to English');
    }
    try { localStorage.setItem('sw_lang', l); } catch (e) { /* private mode */ }
  }
  var saved; try { saved = localStorage.getItem('sw_lang'); } catch (e) { /* */ }
  setLang(saved || ((navigator.language || 'en').slice(0, 2) === 'fr' ? 'fr' : 'en'));
  var tog = document.getElementById('lang');
  if (tog) tog.addEventListener('click', function () { setLang(root.lang === 'en' ? 'fr' : 'en'); });

  var yr = document.getElementById('yr'); if (yr) yr.textContent = new Date().getFullYear();

  // the Products menu
  var mb = document.querySelector('.mm-btn'), mega = document.getElementById('mm-products');
  function setMega(open) {
    if (!mb || !mega) return;
    mega.hidden = !open;
    mb.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (mb && mega) {
    mb.addEventListener('click', function (e) { e.stopPropagation(); setMega(mega.hidden); });
    mega.addEventListener('click', function (e) { e.stopPropagation(); });
    document.addEventListener('click', function () { if (window.innerWidth > 960) setMega(false); });
  }

  // phone menu (the Products menu opens inside it)
  var nav = document.getElementById('nav'), menu = document.getElementById('menu');
  function closeMenu() { if (!nav) return; nav.classList.remove('open'); if (menu) menu.setAttribute('aria-expanded', 'false'); }
  if (menu && nav) {
    menu.addEventListener('click', function () { var o = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', o ? 'true' : 'false'); });
    nav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeMenu); });
    if (mega) mega.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { closeMenu(); setMega(false); }); });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenu(); setMega(false); } });
  // on a phone the Products menu sits in the open menu
  function placeMega() {
    if (!mega || !nav || !mb) return;
    var small = window.innerWidth <= 960;
    if (small && mega.parentNode !== nav) mb.insertAdjacentElement('afterend', mega);
    if (!small && mega.parentNode === nav) document.querySelector('.hd').appendChild(mega);
  }
  placeMega(); window.addEventListener('resize', placeMega);

  // the home carousel: three stories, changes by itself until someone picks one
  document.querySelectorAll('[data-hx]').forEach(function (hx) {
    var imgs = hx.querySelectorAll('.hx-bg img'), tabs = hx.querySelectorAll('.hx-tabs [role=tab]'), slides = hx.querySelectorAll('.hx-slide');
    var cur = 0, timer = null, still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function show(i, focus) {
      cur = (i + tabs.length) % tabs.length;
      imgs.forEach(function (im, k) { im.classList.toggle('on', k === cur); });
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === cur ? 'true' : 'false'); t.tabIndex = k === cur ? 0 : -1; });
      slides.forEach(function (s, k) { s.hidden = k !== cur; });
      if (focus) tabs[cur].focus();
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () { stop(); show(k); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); stop(); show(cur + (e.key === 'ArrowRight' ? 1 : -1), true); }
      });
    });
    show(0);
    if (!still) {
      timer = setInterval(function () { if (!document.hidden) show(cur + 1); }, 6500);
      hx.addEventListener('focusin', stop);
    }
  });
})();
