/* Návody Makeful: jazyk CZ/EN.
   Pořadí: ?lang=en|cs (nebo ?language=en) → dříve zvolený jazyk → jazyk prohlížeče (cs/sk = čeština, jinak angličtina).
   Texty jsou v HTML dvakrát: data-l="cs" a data-l="en"; CSS ukazuje jen ten, který odpovídá <html lang>. */
(function () {
  var KEY = 'mf-lang';
  var p = new URLSearchParams(location.search);
  var q = (p.get('lang') || p.get('language') || '').toLowerCase();
  var lang = null;
  if (q === 'en') lang = 'en';
  else if (q === 'cs' || q === 'cz') lang = 'cs';
  if (!lang) { try { lang = sessionStorage.getItem(KEY) || localStorage.getItem(KEY); } catch (e) {} }
  if (lang !== 'cs' && lang !== 'en') {
    var nl = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    lang = /^(cs|sk)/i.test(nl) ? 'cs' : 'en';
  }
  document.documentElement.lang = lang;

  function setLang(l) {
    lang = l;
    document.documentElement.lang = l;
    try { sessionStorage.setItem(KEY, l); localStorage.setItem(KEY, l); } catch (e) {}
    var t = document.querySelector('title[data-cs]');
    if (t) document.title = t.getAttribute('data-' + l);
    var u = new URL(location.href);
    u.searchParams.delete('language');
    u.searchParams.set('lang', l);
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  }

  document.addEventListener('DOMContentLoaded', function () {
    setLang(lang);
    var b = document.getElementById('lang-toggle');
    if (b) b.addEventListener('click', function () { setLang(lang === 'en' ? 'cs' : 'en'); });
  });
})();
