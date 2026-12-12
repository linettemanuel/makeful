/* Přepínač jazyka CZ/EN pro vánoční e-shop a kvíz.
   ?lang=en přeloží stránku podle slovníku assets/i18n-en.json (klíče = české texty, čísla nahrazená {0}, {1}…;
   {*} = proměnná část, {a|b} = datum den|měsíc). Logika stránek zůstává česká, mění se jen to, co návštěvník vidí. */
(function () {
  var DICT_URL = 'assets/i18n-en.json?v=20261212a';
  var KEY = 'mf-lang';
  var params = new URLSearchParams(location.search);
  var q = (params.get('lang') || '').toLowerCase();
  var lang = 'cs';
  try {
    if (q === 'en') { lang = 'en'; sessionStorage.setItem(KEY, 'en'); }
    else if (q === 'cs' || q === 'cz') { sessionStorage.setItem(KEY, 'cs'); }
    else if (sessionStorage.getItem(KEY) === 'en') lang = 'en';
  } catch (e) { if (q === 'en') lang = 'en'; }
  window.__mfLang = lang;

  function withLang(url, l) {
    try {
      var u = new URL(url, location.href);
      if (u.origin !== location.origin) return url;
      u.searchParams.delete('lang');
      if (l === 'en') u.searchParams.append('lang', 'en');
      return u.pathname + u.search + u.hash;
    } catch (e) { return url; }
  }

  // Přepínač v hlavičce
  function makeBtn() {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'mf-lang';
    b.setAttribute('data-no-i18n', '');
    b.textContent = lang === 'en' ? 'CZ' : 'EN';
    b.setAttribute('aria-label', lang === 'en' ? 'Česká verze' : 'English version');
    b.onclick = function () {
      var to = lang === 'en' ? 'cs' : 'en';
      try { sessionStorage.setItem(KEY, to); } catch (e) {}
      location.href = withLang(location.href, to);
    };
    return b;
  }
  function addToggle() {
    // kvíz: vlastní horní lišta (překresluje se při každém kroku)
    var app = document.getElementById('newUI');
    if (app) {
      var place = function () {
        var top = app.querySelector('.m-top');
        if (!top || top.querySelector('.mf-lang')) return;
        var slot = top.querySelector('.m-tools');
        if (slot) { slot.insertBefore(makeBtn(), slot.querySelector('.m-close')); return; }
        var last = top.lastElementChild;
        if (last && last.tagName === 'SPAN' && !last.textContent.trim()) last.appendChild(makeBtn());
        else { top.classList.add('mf-has-lang'); top.insertBefore(makeBtn(), last); }
      };
      place();
      new MutationObserver(place).observe(app, { childList: true, subtree: true });
      return;
    }
    if (document.querySelector('.mf-lang')) return;
    var b = makeBtn();
    var actions = document.querySelector('.site-header .nav-actions');
    var nav = document.querySelector('.site-header .nav');
    if (actions) actions.insertBefore(b, actions.firstChild);
    else if (nav) nav.insertBefore(b, nav.querySelector('.nav-cta'));
    else { b.classList.add('mf-lang-float'); document.body.appendChild(b); }
  }
  var css = document.createElement('style');
  css.textContent = '.mf-lang{flex:0 0 auto;height:32px;min-width:38px;padding:0 9px;border:1px solid rgba(32,39,71,.18);border-radius:999px;background:rgba(255,255,255,.85);color:#202747;font-family:inherit;font-weight:800;font-size:12px;line-height:1;letter-spacing:.04em;cursor:pointer}' +
    '.mf-lang:hover{border-color:#986cff;color:#7a4fd8}.mf-lang:focus-visible{outline:2px solid #986cff;outline-offset:2px}' +
    '.m-top.mf-has-lang{grid-template-columns:42px 1fr auto auto!important}.m-top>span>.mf-lang{float:right}'+
    '.site-header .nav>.mf-lang{margin-left:auto;margin-right:10px}' +
    '.mf-lang-float{position:fixed;top:12px;right:12px;z-index:9999}' +
    'html.mf-tr body{opacity:0}';
  (document.head || document.documentElement).appendChild(css);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addToggle); else addToggle();

  if (lang !== 'en') return;

  // URL vždy s lang=en (i když stránka sama přepisuje adresu)
  document.documentElement.lang = 'en';
  document.documentElement.classList.add('mf-tr');
  ['replaceState', 'pushState'].forEach(function (m) {
    var orig = history[m];
    history[m] = function (s, t, url) {
      if (url != null) url = withLang(String(url), 'en');
      return orig.call(this, s, t, url);
    };
  });
  history.replaceState(history.state, '', location.href);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href');
    if (!h || h.charAt(0) === '#' || /^(mailto|tel|javascript):/i.test(h)) return;
    var nh = withLang(h, 'en');
    if (nh !== h) a.setAttribute('href', nh);
  }, true);

  var NUM = /\d+(?:[ \u00a0]\d{3})*(?:,\d+)?/g;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var dict = null, wild = [];
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function prep(d) {
    dict = d;
    Object.keys(d).forEach(function (k) {
      var t = d[k];
      // varianty s ořezanou proměnnou částí na začátku/konci ("Cena {*}" → "Cena")
      var ks = k, ts = t;
      if (/^\{\*\}/.test(ks) && /^\{\*\}/.test(ts)) { ks = ks.replace(/^\{\*\}\s*/, ''); ts = ts.replace(/^\{\*\}\s*/, ''); }
      if (/\{\*\}$/.test(ks) && /\{\*\}$/.test(ts)) { ks = ks.replace(/\s*\{\*\}$/, ''); ts = ts.replace(/\s*\{\*\}$/, ''); }
      if (ks !== k && ks && !(ks in dict) && ks.indexOf('{*}') < 0) dict[ks] = ts;
      if (k.indexOf('{*}') >= 0) wild.push([new RegExp('^' + esc(k).replace(/\\\{\\\*\\\}/g, '(.+?)') + '$'), t]);
    });
  }
  function fill(t, nums, caps) {
    var ci = 0;
    return t.replace(/\{(\d+)\|(\d+)\}/g, function (_, a, b) {
      var m = parseInt(nums[+b], 10);
      return (nums[+a] || '') + ' ' + (MONTHS[m - 1] || nums[+b]);
    }).replace(/\{(\d+)\}/g, function (_, n) { return nums[+n] != null ? nums[+n] : ''; })
      .replace(/\{\*\}/g, function () { return caps[ci++] || ''; });
  }
  function caseFix(r, s) {
    var a = s.charAt(0), b = r.charAt(0);
    if (a === a.toLowerCase() && a !== a.toUpperCase()) return b.toLowerCase() + r.slice(1);
    return b.toUpperCase() + r.slice(1);
  }
  function tr(raw) {
    var s = raw.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    if (!s || !/[A-Za-z\u00C0-\u017E]/.test(s)) return null;
    var r = core(s);
    if (r != null) return r;
    var c = s.charAt(0), alt = (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()) + s.slice(1);
    if (alt !== s && (r = core(alt)) != null) return caseFix(r, s);
    var qm = s.match(/^[\u201E"\u201C'\u201A](.+?)[\u201C"\u201D'\u2018]$/);
    if (qm && (r = tr(qm[1])) != null) return '\u201C' + r + '\u201D';
    var seps = [' \u00B7 ', ': ', ' \u2013 '];
    for (var i = 0; i < seps.length; i++) {
      if (s.indexOf(seps[i]) > 0) {
        var any = false, parts = s.split(seps[i]).map(function (p) { var t = tr(p); if (t != null) any = true; return t == null ? p : t; });
        if (any) return parts.join(seps[i]);
      }
    }
    return null;
  }
  function core(s) {
    var nums = [];
    var key = s.replace(NUM, function (m) { nums.push(m); return '{' + (nums.length - 1) + '}'; });
    if (Object.prototype.hasOwnProperty.call(dict, key)) return fill(dict[key], nums, []);
    for (var i = 0; i < wild.length; i++) {
      var m = key.match(wild[i][0]);
      if (m) {
        var caps = m.slice(1).map(function (c) {
          var orig = c.replace(/\{(\d+)\}/g, function (_, n) { return nums[+n]; });
          var r = tr(orig);
          return r == null ? orig : r;
        });
        return fill(wild[i][1], nums, caps);
      }
    }
    return null;
  }
  var ATTRS = ['placeholder', 'alt', 'title', 'aria-label'];
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1 };
  function skip(el) { return !el || (el.closest && el.closest('[data-no-i18n],[contenteditable="true"]')); }
  function doText(n) {
    if (!n.parentNode || SKIP[n.parentNode.nodeName] || skip(n.parentNode)) return;
    var v = n.nodeValue, r = tr(v);
    if (r != null) {
      var lead = v.match(/^\s*/)[0], trail = v.match(/\s*$/)[0];
      var nv = lead + r + trail;
      if (nv !== v) n.nodeValue = nv;
    }
  }
  function doAttrs(el) {
    if (skip(el)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = el.getAttribute(ATTRS[i]);
      if (a) { var r = tr(a); if (r != null && r !== a) el.setAttribute(ATTRS[i], r); }
    }
    if (el.nodeName === 'INPUT' && /^(submit|button)$/i.test(el.type) && el.value) { var rv = tr(el.value); if (rv != null) el.value = rv; }
    if (el.nodeName === 'META' && /^(description|og:title|og:description)$/.test(el.getAttribute('name') || el.getAttribute('property') || '')) {
      var c = el.getAttribute('content'); var rc = c && tr(c); if (rc) el.setAttribute('content', rc);
    }
  }
  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.nodeType === 1) { if (skip(root)) return; doAttrs(root); }
    var it = document.createTreeWalker(root, 5, null), n;
    while ((n = it.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  function title() { var r = tr(document.title); if (r) document.title = r; }
  function start() {
    walk(document.documentElement); title();
    document.documentElement.classList.remove('mf-tr');
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'childList') { for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]); }
        else if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttrs(m.target);
      }
      title();
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(['value', 'content']) });
  }
  var ready = document.readyState !== 'loading';
  if (!ready) document.addEventListener('DOMContentLoaded', function () { ready = true; if (dict) start(); });
  setTimeout(function () { document.documentElement.classList.remove('mf-tr'); }, 2500);
  fetch(DICT_URL).then(function (r) { return r.json(); }).then(function (d) {
    prep(d);
    if (ready) start();
  }).catch(function () { document.documentElement.classList.remove('mf-tr'); });
})();
