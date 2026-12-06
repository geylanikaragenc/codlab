/* Çok dilli arayüz (tr, en, de). Arayüz metinleri Türkçe yazılır; başka dil seçilince ekrana gelen metin düğümleri sözlükle çevrilir.
   SQL ders/lab içerikleri elle çevrilmiş katmanlardan (content_en.js, content_de.js), HTML/CSS/Python kursları kendi içlerindeki tr/en/de alanlarından gelir. */
(function (G) {
  'use strict';
  const SQ = G.SQ;
  const LANGS = ['tr', 'en', 'de'];
  const I = G.I18N = { lang: 'tr', missing: new Set() };
  const D = { en: {}, de: {} }, PAT = { en: [], de: [] };
  const SKIP = 'code, pre, textarea, script, style, .notr, .codeblock, .result td, .editor, .srvlog, .boot, svg, .portal .msg, .console, iframe';
  function tr(text) {
    const k = text.trim(); if (!k) return null;
    const d = D[I.lang] || {};
    if (d[k] !== undefined) return text.replace(k, d[k]);
    for (const [re, f] of PAT[I.lang] || []) { const m = k.match(re); if (m) return text.replace(k, typeof f === 'function' ? f(...m) : k.replace(re, f)); }
    if (I.collect ? /[a-zA-ZçğıöşüÇĞİÖŞÜ]{2}/.test(k) : /[çğıöşüÇĞİÖŞÜ]|\b(ve|ile|bir|için|bu|kaç|satır|ders|görev)\b/i.test(k)) I.missing.add(k);
    return null;
  }
  function walk(root) {
    if (I.lang === 'tr' || !root) return;
    if (root.nodeType === 3) { const p = root.parentElement; if (!p || p.closest(SKIP)) return; const t = tr(root.nodeValue); if (t !== null && t !== root.nodeValue) root.nodeValue = t; return; }
    if (root.nodeType !== 1 || root.closest && root.closest(SKIP)) return;
    ['placeholder', 'aria-label', 'title', 'data-empty'].forEach(a => { if (root.hasAttribute && root.hasAttribute(a)) { const t = tr(root.getAttribute(a)); if (t !== null) root.setAttribute(a, t); } });
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: (n) => (n.nodeType === 1 && n.matches(SKIP)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n; while ((n = tw.nextNode())) {
      if (n.nodeType === 3) { const t = tr(n.nodeValue); if (t !== null && t !== n.nodeValue) n.nodeValue = t; }
      else ['placeholder', 'aria-label', 'title', 'data-empty'].forEach(a => { if (n.hasAttribute(a)) { const t = tr(n.getAttribute(a)); if (t !== null) n.setAttribute(a, t); } });
    }
  }
  let obs = null;
  function observe() {
    if (obs || typeof MutationObserver === 'undefined') return;
    obs = new MutationObserver((list) => { if (I.lang === 'tr') return; for (const m of list) { if (m.type === 'characterData') walk(m.target); else m.addedNodes.forEach(walk); } });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  // SQL ders içeriği katmanı
  let orig = null;
  function overlay(lang) {
    if (!SQ.UNITS) return;
    if (!orig) orig = JSON.parse(JSON.stringify(SQ.UNITS.map(u => ({ title: u.title, desc: u.desc, lessons: u.lessons.map(l => ({ title: l.title, ex: l.ex.map(e => ({ title: e.title, body: e.body, q: e.q, opts: e.opts, why: e.why })) })) }))));
    const E = lang === 'tr' ? {} : (SQ['LESSONS_' + lang.toUpperCase()] || {});
    SQ.UNITS.forEach((u, ui) => {
      const o = orig[ui]; const ue = E[u.id];
      u.title = ue ? ue.title : o.title; u.desc = ue ? ue.desc : o.desc;
      u.lessons.forEach((l, li) => {
        const lo = o.lessons[li]; const le = E[l.id];
        l.title = le ? le.title : lo.title;
        l.ex.forEach((e, ei) => { const eo = lo.ex[ei]; const ee = le && le.ex && le.ex[ei] || {}; ['title', 'body', 'q', 'opts', 'why'].forEach(k => { if (eo[k] !== undefined) e[k] = ee[k] !== undefined ? ee[k] : eo[k]; }); });
      });
    });
  }
  I.set = function (lang) {
    lang = LANGS.includes(lang) ? lang : 'tr';
    if (lang === I.lang && orig) return;
    I.lang = lang; SQ.lang = lang; document.documentElement.lang = lang;
    overlay(lang); observe();
    if (lang !== 'tr') walk(document.body);
  };
  I.t = (s) => { if (I.lang === 'tr') return s; const r = tr(s); return r === null ? s : r; };
  I.add = (dict, pats, lang) => { lang = lang || 'en'; Object.assign(D[lang], dict || {}); PAT[lang] = PAT[lang].concat(pats || []); };
  I.dict = (lang) => D[lang || I.lang] || {};
})(window);
