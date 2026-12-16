/* 虹の製品サイトの共通の動き（B-Watchdog・Niji AMS）
   1) 言語（公開のページは言語ごとの URL に分けて組む＝deploy/lang_pages.py。<html data-lang-fixed> のページは、
      その言語のまま。分ける前の下書き（3 言語が 1 枚）では、日本語・English・中文のボタンで切り替え、?lang= に残す）
   2) 右端の目次（節の .eyebrow から組む。PC は右端の目盛り、スマホ・タブレットは右下の「目次」）
   2b) 枠の中でスクロールする画面（下に続く印）
   3) 節の現在地（製品の帯の近道と、右端の目次を同じ計算で）
   （節が現れる動きは付けない。読み込んだ時点で全部が見える状態を保つ）
   決まりの正本は、虹の製品サイトの共通の決まり（社内の書類） */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');

  /* ---- 1) 言語 ---- */
  var LANGS = ['ja', 'en', 'zh'];
  var HTML_LANG = { ja: 'ja', en: 'en', zh: 'zh-Hans' };
  var fixed = root.hasAttribute('data-lang-fixed');
  var meta = {};
  try {
    var m = document.getElementById('pageMeta');
    if (m) meta = JSON.parse(m.textContent);
  } catch (e) { meta = {}; }

  function fromQuery() {
    try { return new URLSearchParams(location.search).get('lang'); } catch (e) { return null; }
  }
  function apply(lang, remember) {
    if (LANGS.indexOf(lang) < 0) lang = 'ja';
    root.setAttribute('data-ui-lang', lang);
    root.setAttribute('lang', HTML_LANG[lang]);
    var b = document.querySelectorAll('[data-lang-btn]');
    for (var i = 0; i < b.length; i++) {
      b[i].setAttribute('aria-pressed', b[i].getAttribute('data-lang-btn') === lang ? 'true' : 'false');
    }
    /* 画像の説明（alt）も言語で替える: <img data-alt-ja="…" data-alt-en="…" data-alt-zh="…"> */
    var im = document.querySelectorAll('img[data-alt-ja]');
    for (var j = 0; j < im.length; j++) {
      var v = im[j].getAttribute('data-alt-' + lang) || im[j].getAttribute('data-alt-ja');
      if (v) im[j].setAttribute('alt', v);
    }
    nameToc(lang);
    var t = meta[lang];
    if (t) {
      if (t.title) document.title = t.title;
      var d = document.querySelector('meta[name="description"]');
      if (d && t.description) d.setAttribute('content', t.description);
    }
    if (remember) {
      try {
        var u = new URL(location.href);
        if (lang === 'ja') u.searchParams.delete('lang'); else u.searchParams.set('lang', lang);
        history.replaceState(null, '', u.toString());
      } catch (e) {}
    }
  }
  /* ---- 2) 右端の目次 ---- */
  var TOC_NAME = { ja: 'このページの目次', en: 'On this page', zh: '本页目录' };
  var secs = [].slice.call(document.querySelectorAll('main > section[id]'));
  var tocItems = [];
  var toc = null;
  function flat(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  /* 見出しの .eyebrow: 英語は地の文、日本語・中国語は .l-ja・.l-zh。冒頭（.hero）と .eyebrow の無い節は載せない */
  function labelOf(sec) {
    var eb = sec.classList.contains('hero') ? null : sec.querySelector('.eyebrow');
    if (!eb) return null;
    var en = '';
    for (var n = eb.firstChild; n; n = n.nextSibling) if (n.nodeType === 3) en += n.nodeValue;
    en = en.replace(/\s+/g, ' ').trim();
    var ja = flat(eb.querySelector('.l-ja')) || en;
    if (!ja) return null;
    return { ja: ja, en: en || ja, zh: flat(eb.querySelector('.l-zh')) || en || ja };
  }
  function nameToc(lang) {
    if (toc) toc.querySelector('nav').setAttribute('aria-label', TOC_NAME[lang] || TOC_NAME.ja);
  }
  (function buildToc() {
    var ol = document.createElement('ol');
    secs.forEach(function (s) {
      var lb = labelOf(s);
      if (!lb) return;
      var a = document.createElement('a');
      a.href = '#' + s.id;
      a.innerHTML = '<span class="toc__lb"><span class="l-ja"></span><span class="l-en"></span><span class="l-zh"></span></span><span class="toc__tick" aria-hidden="true"></span>';
      var sp = a.firstChild.childNodes;
      sp[0].textContent = lb.ja; sp[1].textContent = lb.en; sp[2].textContent = lb.zh;
      var li = document.createElement('li');
      li.appendChild(a);
      ol.appendChild(li);
      tocItems.push({ i: secs.indexOf(s), a: a });
    });
    var main = document.getElementById('main');
    if (tocItems.length < 3 || !main) return;
    toc = document.createElement('div');
    toc.className = 'toc';
    toc.innerHTML = '<button type="button" class="toc__btn" aria-expanded="false" aria-controls="tocNav"><span class="toc__ic" aria-hidden="true"><i></i><i></i><i></i></span><span class="l-ja">目次</span><span class="l-en">Contents</span><span class="l-zh">目录</span></button><nav class="toc__nav" id="tocNav"></nav>';
    toc.lastChild.appendChild(ol);
    main.parentNode.insertBefore(toc, main.nextSibling);
    var btn = toc.firstChild;
    function setOpen(v) {
      toc.classList.toggle('is-open', v);
      btn.setAttribute('aria-expanded', v ? 'true' : 'false');
    }
    btn.addEventListener('click', function () {
      var v = !toc.classList.contains('is-open');
      setOpen(v);
      if (v) { var c = ol.querySelector('[aria-current]') || ol.querySelector('a'); if (c) { c.focus({ preventScroll: true }); c.scrollIntoView({ block: 'nearest' }); } }
    });
    ol.addEventListener('click', function (ev) { if (ev.target.closest('a')) setOpen(false); });
    document.addEventListener('click', function (ev) {
      if (toc.classList.contains('is-open') && !toc.contains(ev.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && toc.classList.contains('is-open')) { setOpen(false); btn.focus(); }
    });
  })();

  apply(fixed ? root.getAttribute('data-ui-lang') : fromQuery(), false);
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target.closest('[data-lang-btn]') : null;
    if (!t) return;
    ev.preventDefault();
    apply(t.getAttribute('data-lang-btn'), true);
  });

  /* ---- 2b) 枠の中でスクロールする画面（.browser > .view.scroll）: 少し動かしたら「下に続く」の印を消す ---- */
  /*      中身が枠より短い（スクロールできない）ときは、印を出さない */
  [].forEach.call(document.querySelectorAll('.browser .view.scroll'), function (v) {
    function fit() { v.parentNode.classList.toggle('no-scroll', v.scrollHeight <= v.clientHeight + 4); }
    v.addEventListener('scroll', function () {
      if (v.scrollTop > 24) v.parentNode.classList.add('is-scrolled');
    }, { passive: true });
    [].forEach.call(v.querySelectorAll('img'), function (im) { im.addEventListener('load', fit); });
    window.addEventListener('resize', fit);
    window.addEventListener('load', fit);
    fit();
  });

  /* ---- 3) 節の現在地 ----
     画面の高さの 45% の線を越えた最後の節を「今の節」にする。いちばん下まで来たら最後の節。
     右端の目次は、冒頭を過ぎてから出し、目盛りの下が紺の帯なら白の目盛りにする */
  var bar = {};
  var links = document.querySelectorAll('.pbar nav a[href^="#"]');
  for (var j = 0; j < links.length; j++) bar[links[j].getAttribute('href').slice(1)] = links[j];
  var state = { bar: null, toc: -1, tone: '' };
  function mark(a, on, v) { if (a) { if (on) a.setAttribute('aria-current', v); else a.removeAttribute('aria-current'); } }
  function update() {
    ticking = false;
    var vh = window.innerHeight, line = vh * 0.45;
    var end = window.scrollY + vh >= document.documentElement.scrollHeight - 2;
    var top = [], i, curBar = null, curToc = -1, tone = '';
    for (i = 0; i < secs.length; i++) top.push(secs[i].getBoundingClientRect());
    for (i = 0; i < secs.length; i++) {
      if (top[i].top > line) break;
      if (bar[secs[i].id]) curBar = secs[i].id;
    }
    if (curBar !== state.bar) { mark(bar[state.bar], false); mark(bar[curBar], true, 'true'); state.bar = curBar; }
    if (!toc) return;
    for (i = 0; i < tocItems.length; i++) {
      if (top[tocItems[i].i].top > line) break;
      curToc = i;
    }
    if (end && tocItems.length) curToc = tocItems.length - 1;
    if (curToc !== state.toc) {
      if (state.toc >= 0) mark(tocItems[state.toc].a, false);
      if (curToc >= 0) mark(tocItems[curToc].a, true, 'location');
      toc.classList.toggle('is-shown', curToc >= 0);
      if (curToc < 0) { toc.classList.remove('is-open'); toc.firstChild.setAttribute('aria-expanded', 'false'); }
      state.toc = curToc;
    }
    for (i = 0; i < secs.length; i++) {
      if (top[i].top <= vh / 2 && top[i].bottom > vh / 2) {
        if (secs[i].classList.contains('sec--night') || secs[i].classList.contains('hero')) tone = 'dark';
        break;
      }
    }
    if (tone !== state.tone) { if (tone) toc.setAttribute('data-tone', tone); else toc.removeAttribute('data-tone'); state.tone = tone; }
  }
  var ticking = false;
  function ask() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', ask);
  window.addEventListener('load', ask);
  update();
})();
