/* Çok dilli arayüz (tr, en, de). Arayüz metinleri Türkçe yazılır; başka dil seçilince ekrana gelen metin düğümleri sözlükle çevrilir.
   SQL ders/lab içerikleri elle çevrilmiş katmanlardan (content_en.js, content_de.js), HTML/CSS/Python kursları kendi içlerindeki tr/en/de alanlarından gelir. */
(function (G) {
  'use strict';
  const SQ = G.SQ;
  const LANGS = ['tr', 'en', 'de'];
  const I = G.I18N = { lang: 'tr', missing: new Set() };
  const D = { en: {}, de: {} }, PAT = { en: [], de: [] };
  const SKIP = 'code, pre, textarea, script, style, .notr, .codeblock, .result td, .editor, .srvlog, .boot, svg, .portal .msg, .console, iframe';
  const CACHE = { en: new Map(), de: new Map() };
  function tr(text) {
    const k = text.trim(); if (!k) return null;
    const C = CACHE[I.lang]; if (C && C.has(k)) { const v = C.get(k); return v === null ? null : text.replace(k, v); }
    const d = D[I.lang] || {}; let out = null;
    if (d[k] !== undefined) out = d[k];
    else for (const [re, f] of PAT[I.lang] || []) { const m = k.match(re); if (m) { out = typeof f === 'function' ? f(...m) : k.replace(re, f); break; } }
    if (out === null && (I.collect ? /[a-zA-ZçğıöşüÇĞİÖŞÜ]{2}/.test(k) : /[çğıöşüÇĞİÖŞÜ]|\b(ve|ile|bir|için|bu|kaç|satır|ders|görev)\b/i.test(k))) I.missing.add(k);
    if (C) { if (C.size > 5000) C.clear(); C.set(k, out); }
    return out === null ? null : text.replace(k, out);
  }
  // Her düğümün Türkçe aslı saklanır: dil değişince (Türkçeye dönüş dahil) çeviri hep asıldan yapılır, ekranda eski dil kalmaz.
  const ORIG = new WeakMap(), WROTE = new WeakMap(), AORIG = new WeakMap();
  const ATTRS = ['placeholder', 'aria-label', 'title', 'data-empty'];
  function textNode(n) {
    let src = ORIG.get(n);
    if (src === undefined || WROTE.get(n) !== n.nodeValue) { src = n.nodeValue; ORIG.set(n, src); }
    const t = I.lang === 'tr' ? src : tr(src); const v = t === null ? src : t;
    if (v !== n.nodeValue) n.nodeValue = v;
    WROTE.set(n, v);
  }
  function attrs(el) {
    let m = AORIG.get(el);
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      const cur = el.getAttribute(a); let src = m && m[a];
      if (!m || src === undefined || m['w:' + a] !== cur) { src = cur; m = m || {}; m[a] = src; AORIG.set(el, m); }
      const t = I.lang === 'tr' ? src : tr(src); const v = t === null ? src : t;
      if (v !== cur) el.setAttribute(a, v); m['w:' + a] = v;
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { const p = root.parentElement; if (!p || p.closest(SKIP)) return; textNode(root); return; }
    if (root.nodeType !== 1 || root.closest && root.closest(SKIP)) return;
    attrs(root);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: (n) => (n.nodeType === 1 && n.matches(SKIP)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n; while ((n = tw.nextNode())) { if (n.nodeType === 3) textNode(n); else attrs(n); }
  }
  let obs = null;
  function observe() {
    if (obs || typeof MutationObserver === 'undefined') return;
    obs = new MutationObserver((list) => {
      if (I.lang === 'tr') return;
      for (const m of list) {
        if (m.type === 'characterData') { if (WROTE.get(m.target) !== m.target.nodeValue) walk(m.target); }
        else m.addedNodes.forEach((n) => { if (n.isConnected) walk(n); });
      }
    });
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
    const prev = I.lang; I.lang = lang; SQ.lang = lang; document.documentElement.lang = lang;
    overlay(lang); observe();
    if (lang !== 'tr' || prev !== 'tr') walk(document.body);
  };
  I.t = (s) => { if (I.lang === 'tr') return s; const r = tr(s); return r === null ? s : r; };
  I.add = (dict, pats, lang) => { lang = lang || 'en'; Object.assign(D[lang], dict || {}); PAT[lang] = PAT[lang].concat(pats || []); };
  I.dict = (lang) => D[lang || I.lang] || {};
})(window);
