/* Kod kontrolü: HTML (DOMParser), CSS (yalıtılmış iframe + hesaplanmış stil), Python (Skulpt, Web Worker içinde). */
(function (G) {
  'use strict';
  const CODE = G.CODE = G.CODE || {};
  const L = () => (G.SQ && G.SQ.lang) || 'tr';
  const pick = (o) => (o && typeof o === 'object' && !Array.isArray(o)) ? (o[L()] || o.tr) : o;
  CODE.pick = pick;
  const M = {
    empty: { tr: 'Önce bir şeyler yaz.', en: 'Write something first.', de: 'Schreib zuerst etwas.' },
    ok: { tr: 'Doğru!', en: 'Correct!', de: 'Richtig!' },
    css_diff: { tr: (s, p, a, b) => `<code>${s}</code> için <code>${p}</code> beklenenden farklı: sende <code>${a}</code>, olması gereken <code>${b}</code>.`, en: (s, p, a, b) => `<code>${p}</code> on <code>${s}</code> is off: yours is <code>${a}</code>, expected <code>${b}</code>.`, de: (s, p, a, b) => `<code>${p}</code> bei <code>${s}</code> stimmt nicht: bei dir <code>${a}</code>, erwartet <code>${b}</code>.` },
    css_src: { tr: 'Kural henüz istenen biçimde değil. Seçiciyi ve değeri kontrol et.', en: 'The rule isn’t written as asked yet. Check the selector and value.', de: 'Die Regel ist noch nicht wie verlangt. Prüfe Selektor und Wert.' },
    py_out: { tr: (inp) => `Çıktı beklenenden farklı${inp}.`, en: (inp) => `The output differs from what’s expected${inp}.`, de: (inp) => `Die Ausgabe weicht ab${inp}.` },
    py_with: { tr: (v) => ` (girdi: ${v})`, en: (v) => ` (input: ${v})`, de: (v) => ` (Eingabe: ${v})` },
    py_timeout: { tr: 'Program çok uzun sürdü ve durduruldu. Sonsuz bir döngü olabilir mi?', en: 'The program took too long and was stopped. Could there be an infinite loop?', de: 'Das Programm lief zu lange und wurde gestoppt. Gibt es eine Endlosschleife?' },
    py_noinput: { tr: 'Program beklenenden fazla girdi istedi.', en: 'The program asked for more input than expected.', de: 'Das Programm wollte mehr Eingaben als erwartet.' },
    too_many_inputs: { tr: 'Program çok fazla girdi istedi ve durduruldu.', en: 'The program asked for too many inputs and was stopped.', de: 'Das Programm wollte zu viele Eingaben und wurde gestoppt.' },
    py_unavailable: { tr: 'Kod motoru yüklenemedi. Uygulamayı yeniden aç.', en: 'The code engine could not load. Reopen the app.', de: 'Die Code-Engine konnte nicht geladen werden. Öffne die App neu.' }
  };
  const msg = (k, ...a) => { const v = pick(M[k]); return typeof v === 'function' ? v(...a) : v; };
  CODE.msg = msg;
  const norm = (s) => String(s || '').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();

  /* ---------- HTML yapı denetimi ----------
     Tarayıcı bozuk HTML'i sessizce onarır (ör. <title><head>…</head></title> yine de çalışır), bu yüzden kontrol
     DOMParser'a bırakılmaz: etiketler tek tek okunur; açılış/kapanış sırası, iç içe yazım ve hangi etiketin nerede
     durabileceği denetlenir. */
  const HM = {
    unknown: { tr: (t) => `<code>&lt;${t}&gt;</code> diye bir HTML etiketi yok. Yazımı kontrol et.`, en: (t) => `There is no HTML tag called <code>&lt;${t}&gt;</code>. Check the spelling.`, de: (t) => `Ein HTML-Tag <code>&lt;${t}&gt;</code> gibt es nicht. Prüfe die Schreibweise.` },
    unclosed: { tr: (t) => `<code>&lt;${t}&gt;</code> açıldı ama kapatılmadı. Sonuna <code>&lt;/${t}&gt;</code> ekle.`, en: (t) => `<code>&lt;${t}&gt;</code> is opened but never closed. Add <code>&lt;/${t}&gt;</code>.`, de: (t) => `<code>&lt;${t}&gt;</code> wird geöffnet, aber nicht geschlossen. Ergänze <code>&lt;/${t}&gt;</code>.` },
    order: { tr: (c, o) => `<code>&lt;/${c}&gt;</code> yanlış yerde: önce içerideki <code>&lt;${o}&gt;</code> kapanmalı. İç içe etiketler ters sırayla kapanır.`, en: (c, o) => `<code>&lt;/${c}&gt;</code> is in the wrong place: the inner <code>&lt;${o}&gt;</code> must close first. Nested tags close in reverse order.`, de: (c, o) => `<code>&lt;/${c}&gt;</code> steht falsch: Zuerst muss das innere <code>&lt;${o}&gt;</code> schließen. Verschachtelte Tags schließen in umgekehrter Reihenfolge.` },
    stray: { tr: (c) => `<code>&lt;/${c}&gt;</code> kapatılıyor ama hiç açılmamış.`, en: (c) => `<code>&lt;/${c}&gt;</code> closes a tag that was never opened.`, de: (c) => `<code>&lt;/${c}&gt;</code> schließt ein Tag, das nie geöffnet wurde.` },
    voidclose: { tr: (c) => `<code>&lt;${c}&gt;</code> kendi kendini kapatır; <code>&lt;/${c}&gt;</code> yazılmaz.`, en: (c) => `<code>&lt;${c}&gt;</code> is self-closing; don’t write <code>&lt;/${c}&gt;</code>.`, de: (c) => `<code>&lt;${c}&gt;</code> schließt sich selbst; schreib kein <code>&lt;/${c}&gt;</code>.` },
    inside: { tr: (c, p) => `<code>&lt;${c}&gt;</code>, <code>&lt;${p}&gt;</code> içine yazılmaz.`, en: (c, p) => `<code>&lt;${c}&gt;</code> can’t go inside <code>&lt;${p}&gt;</code>.`, de: (c, p) => `<code>&lt;${c}&gt;</code> darf nicht in <code>&lt;${p}&gt;</code> stehen.` },
    parent: { tr: (c, p) => `<code>&lt;${c}&gt;</code> yalnızca <code>&lt;${p}&gt;</code> içinde durabilir.`, en: (c, p) => `<code>&lt;${c}&gt;</code> can only go inside <code>&lt;${p}&gt;</code>.`, de: (c, p) => `<code>&lt;${c}&gt;</code> darf nur in <code>&lt;${p}&gt;</code> stehen.` },
    textonly: { tr: (p) => `<code>&lt;${p}&gt;</code> içine yalnızca yazı yazılır, etiket konmaz.`, en: (p) => `<code>&lt;${p}&gt;</code> holds plain text only, no tags.`, de: (p) => `In <code>&lt;${p}&gt;</code> steht nur Text, keine Tags.` },
    twice: { tr: (c) => `Bir sayfada yalnızca bir <code>&lt;${c}&gt;</code> olur.`, en: (c) => `A page has only one <code>&lt;${c}&gt;</code>.`, de: (c) => `Eine Seite hat nur ein <code>&lt;${c}&gt;</code>.` },
    headfirst: { tr: '<code>&lt;head&gt;</code>, <code>&lt;body&gt;</code>’den önce gelir.', en: '<code>&lt;head&gt;</code> comes before <code>&lt;body&gt;</code>.', de: '<code>&lt;head&gt;</code> kommt vor <code>&lt;body&gt;</code>.' },
    headtext: { tr: '<code>&lt;head&gt;</code> içine doğrudan yazı yazılmaz; sayfada görünecek yazılar <code>&lt;body&gt;</code> içine.', en: 'Don’t write text directly in <code>&lt;head&gt;</code>; visible text goes in <code>&lt;body&gt;</code>.', de: 'In <code>&lt;head&gt;</code> steht kein sichtbarer Text; der gehört in <code>&lt;body&gt;</code>.' },
    selfclose: { tr: (c) => `<code>&lt;${c} /&gt;</code> biçiminde kapatılmaz; <code>&lt;${c}&gt;…&lt;/${c}&gt;</code> yaz.`, en: (c) => `<code>&lt;${c}&gt;</code> can’t self-close; write <code>&lt;${c}&gt;…&lt;/${c}&gt;</code>.`, de: (c) => `<code>&lt;${c}&gt;</code> schließt sich nicht selbst; schreib <code>&lt;${c}&gt;…&lt;/${c}&gt;</code>.` },
    quote: { tr: (c) => `<code>&lt;${c}&gt;</code> etiketinde bir tırnak işareti kapanmamış.`, en: (c) => `A quote mark in the <code>&lt;${c}&gt;</code> tag isn’t closed.`, de: (c) => `In <code>&lt;${c}&gt;</code> ist ein Anführungszeichen nicht geschlossen.` },
    broken: { tr: 'Bir etiket yarım kalmış: <code>&lt;</code> ile açılan etiket <code>&gt;</code> ile kapanmalı.', en: 'A tag is unfinished: a tag opened with <code>&lt;</code> must end with <code>&gt;</code>.', de: 'Ein Tag ist unvollständig: Was mit <code>&lt;</code> beginnt, endet mit <code>&gt;</code>.' }
  };
  const hm = (k, ...a) => { const v = pick(HM[k]); return typeof v === 'function' ? v(...a) : v; };
  const KNOWN = new Set('a abbr address area article aside audio b base bdi bdo blockquote body br button canvas caption cite code col colgroup data datalist dd del details dfn dialog div dl dt em embed fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hgroup hr html i iframe img input ins kbd label legend li link main map mark menu meta meter nav noscript object ol optgroup option output p param picture pre progress q rp rt ruby s samp script search section select slot small source span strong style sub summary sup svg table tbody td template textarea tfoot th thead time title tr track u ul var video wbr center font'.split(' '));
  const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
  const OPT_END = new Set('thead tbody tfoot optgroup rt rp'.split(' ')); // ders amaçlı: p, li, td… da kapatılmalı
  const RAW = new Set(['script', 'style', 'textarea', 'title']);
  const BLOCK = new Set('address article aside blockquote details dialog div dl fieldset figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr main menu nav ol p pre section table ul search'.split(' '));
  const PHRASE = new Set('abbr b bdi bdo button cite code data dfn em i kbd label mark q s samp small span strong sub sup time u var h1 h2 h3 h4 h5 h6 p'.split(' '));
  const HEADKIDS = new Set('title meta link style script base noscript template'.split(' '));
  const PARENTS = { li: ['ul', 'ol', 'menu'], tr: ['table', 'thead', 'tbody', 'tfoot'], td: ['tr'], th: ['tr'], thead: ['table'], tbody: ['table'], tfoot: ['table'], caption: ['table'], colgroup: ['table'], col: ['colgroup', 'table'], option: ['select', 'datalist', 'optgroup'], optgroup: ['select'], dt: ['dl', 'div'], dd: ['dl', 'div'], figcaption: ['figure'], legend: ['fieldset'], summary: ['details'], source: ['video', 'audio', 'picture'], track: ['video', 'audio'], rt: ['ruby'], rp: ['ruby'], head: ['html'], body: ['html'] };
  CODE.lintHTML = function (src) {
    src = String(src);
    const st = []; const seen = {}; let i = 0, hasBody = /<body[\s>]/i.test(src), hasHtml = /<html[\s>]/i.test(src);
    const top = () => st[st.length - 1];
    const text = (t) => { if (/\S/.test(t) && top() === 'head') return hm('headtext'); return null; };
    while (i < src.length) {
      const lt = src.indexOf('<', i);
      if (lt < 0) { const e = text(src.slice(i)); if (e) return e; break; }
      { const e = text(src.slice(i, lt)); if (e) return e; }
      if (src.startsWith('<!--', lt)) { const end = src.indexOf('-->', lt + 4); i = end < 0 ? src.length : end + 3; continue; }
      if (/^<!doctype/i.test(src.slice(lt, lt + 9))) { const end = src.indexOf('>', lt); if (end < 0) return hm('broken'); i = end + 1; continue; }
      const m = /^<(\/?)([a-zA-Z][a-zA-Z0-9-]*)/.exec(src.slice(lt));
      if (!m) { i = lt + 1; continue; } // yazı içindeki "<" (ör. 3 < 5)
      // etiketin sonu: tırnak içindeki > sayılmaz
      let j = lt + m[0].length, q = null;
      for (; j < src.length; j++) { const c = src[j]; if (q) { if (c === q) q = null; } else if (c === '"' || c === "'") q = c; else if (c === '>') break; else if (c === '<') break; }
      const name = m[2].toLowerCase(), close = !!m[1];
      if (q) return hm('quote', name);
      if (j >= src.length || src[j] !== '>') return hm('broken');
      const raw = src.slice(lt, j + 1); i = j + 1;
      if (!KNOWN.has(name)) return hm('unknown', name);
      if (close) {
        if (VOID.has(name)) return hm('voidclose', name);
        if (!st.includes(name)) return hm('stray', name);
        while (top() !== name) { if (OPT_END.has(top())) st.pop(); else return hm('order', name, top()); }
        st.pop(); continue;
      }
      const par = top() || '';
      if (name === 'html' && st.length) return hm('inside', 'html', par);
      if ((name === 'head' || name === 'body' || name === 'html') && seen[name]) return hm('twice', name);
      if (name === 'head' && seen.body) return hm('headfirst');
      if (PARENTS[name] && !(PARENTS[name].includes(par) || (!par && !hasHtml && (name === 'head' || name === 'body')))) {
        if (OPT_END.has(name) && par === name) st.pop(); // <li>…<li> gibi kapanmadan devam
        else if (!(OPT_END.has(name) && OPT_END.has(par) && st.length > 1 && PARENTS[name].includes(st[st.length - 2]))) return hm('parent', name, PARENTS[name].join('&gt;, &lt;'));
        else st.pop();
      }
      if (par === 'head' && !HEADKIDS.has(name)) return hm('inside', name, 'head');
      if (HEADKIDS.has(name) && name !== 'script' && name !== 'style' && name !== 'template' && name !== 'noscript' && par && par !== 'head' && hasBody) return hm('parent', name, 'head');
      if (BLOCK.has(name) && par && PHRASE.has(par)) return hm('inside', name, par);
      if (name === 'a' && st.includes('a')) return hm('inside', 'a', 'a');
      if (name === 'button' && st.includes('button')) return hm('inside', 'button', 'button');
      seen[name] = true;
      if (VOID.has(name)) continue;
      if (/\/\s*>$/.test(raw) && name !== 'svg') return hm('selfclose', name);
      if (RAW.has(name)) {
        const end = src.toLowerCase().indexOf('</' + name, i);
        const inner = end < 0 ? src.slice(i) : src.slice(i, end);
        if ((name === 'title' || name === 'textarea') && /<\/?[a-zA-Z]/.test(inner)) return hm('textonly', name);
        if (end < 0) return hm('unclosed', name);
        i = src.indexOf('>', end) + 1 || src.length; continue;
      }
      st.push(name);
    }
    const left = st.filter(t => !OPT_END.has(t) && !(t === 'html' || t === 'head' || t === 'body') );
    if (left.length) return hm('unclosed', left[left.length - 1]);
    // html/head/body açıldıysa kapanmalı
    const lb = st.filter(t => t === 'html' || t === 'head' || t === 'body');
    if (lb.length) return hm('unclosed', lb[lb.length - 1]);
    return null;
  };
  /* ---------- HTML ---------- */
  CODE.checkHTML = function (src, ex) {
    if (!String(src).trim()) return { ok: false, msg: msg('empty') };
    { const le = CODE.lintHTML(src); if (le) return { ok: false, msg: le }; }
    const doc = new DOMParser().parseFromString(src, 'text/html');
    for (const r of ex.req || []) {
      let fail = false;
      if (r.src) fail = !r.src.test(src);
      else {
        let els = [];
        try { els = Array.from(doc.querySelectorAll(r.s)); } catch (e) { els = []; }
        if (r.n && els.length < r.n) fail = true;
        else if (r.txt && !els.some(e => norm(e.textContent).includes(norm(r.txt)))) fail = true;
        else if (r.attr && !els.some(e => { const v = e.getAttribute(r.attr); if (v == null) return false; if (r.val !== undefined) return v.toLowerCase().includes(String(r.val).toLowerCase()); if (r.min) return v.trim().length >= r.min; return true; })) fail = true;
        else if (!r.n && !r.txt && !r.attr && !els.length) fail = true;
      }
      if (fail) return { ok: false, msg: G.UI.esc(pick(r.msg)) };
    }
    return { ok: true, msg: '' };
  };

  /* ---------- Önizleme ---------- */
  const BASE = '<style>html{font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1d2433;background:#fff}body{margin:12px}</style>';
  CODE.srcdoc = function (lang, code, html) {
    if (lang === 'css') return BASE + (html || '') + `<style>${String(code).replace(/<\/style/gi, '')}</style>`;
    return BASE + String(code);
  };
  // Kullanıcı kodu çalıştırılmaz: sandbox içinde betik izni yok.
  CODE.preview = function (iframe, lang, code, html) {
    iframe.setAttribute('sandbox', '');
    iframe.srcdoc = CODE.srcdoc(lang, code, html);
  };

  /* ---------- CSS ---------- */
  function frame(doc) {
    return new Promise((res) => {
      const f = document.createElement('iframe');
      f.setAttribute('sandbox', 'allow-same-origin');
      f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
      f.style.cssText = 'position:fixed;left:-9999px;top:0;width:720px;height:600px;border:0;visibility:hidden';
      let done = false;
      const fin = () => { if (done) return; done = true; res(f); };
      f.onload = fin; setTimeout(fin, 1500);
      f.srcdoc = doc; document.body.appendChild(f);
    });
  }
  const readStyles = (f, cmp) => cmp.map(([sel, prop]) => {
    let els = []; try { els = Array.from(f.contentDocument.querySelectorAll(sel)); } catch (e) { }
    return els.map(e => f.contentWindow.getComputedStyle(e).getPropertyValue(prop).trim());
  });
  /* CSS yazım denetimi: süslü parantez dengesi, eksik iki nokta/noktalı virgül, bilinmeyen özellik ya da geçersiz değer.
     (Tarayıcı hatalı satırı sessizce atlar; bu yüzden hesaplanan stil tek başına yetmez.) */
  const CM = {
    brace: { tr: 'Süslü parantezler dengesiz: her <code>{</code> bir <code>}</code> ile kapanmalı.', en: 'Unbalanced braces: every <code>{</code> needs a <code>}</code>.', de: 'Klammern unausgeglichen: Jede <code>{</code> braucht eine <code>}</code>.' },
    stray: { tr: (t) => `<code>${t}</code> bir kuralın içinde değil. Önce seçiciyi yaz, sonra <code>{ … }</code> içine özellikleri.`, en: (t) => `<code>${t}</code> isn’t inside a rule. Write a selector, then properties inside <code>{ … }</code>.`, de: (t) => `<code>${t}</code> steht in keiner Regel. Schreib zuerst einen Selektor, dann die Eigenschaften in <code>{ … }</code>.` },
    colon: { tr: (t) => `<code>${t}</code> satırında <code>:</code> eksik. Biçim: <code>özellik: değer;</code>`, en: (t) => `<code>${t}</code> is missing a <code>:</code>. Format: <code>property: value;</code>`, de: (t) => `In <code>${t}</code> fehlt ein <code>:</code>. Form: <code>eigenschaft: wert;</code>` },
    prop: { tr: (p) => `<code>${p}</code> diye bir CSS özelliği yok. Yazımı kontrol et.`, en: (p) => `There is no CSS property called <code>${p}</code>. Check the spelling.`, de: (p) => `Eine CSS-Eigenschaft <code>${p}</code> gibt es nicht. Prüfe die Schreibweise.` },
    value: { tr: (p, v) => `<code>${p}: ${v}</code> geçersiz. Değeri kontrol et; iki özellik arasında <code>;</code> unutulmuş olabilir.`, en: (p, v) => `<code>${p}: ${v}</code> is invalid. Check the value; a <code>;</code> between two properties may be missing.`, de: (p, v) => `<code>${p}: ${v}</code> ist ungültig. Prüfe den Wert; vielleicht fehlt ein <code>;</code> zwischen zwei Eigenschaften.` },
    sel: { tr: (t) => `<code>${t}</code> geçerli bir seçici değil.`, en: (t) => `<code>${t}</code> isn’t a valid selector.`, de: (t) => `<code>${t}</code> ist kein gültiger Selektor.` }
  };
  const cm = (k, ...a) => { const v = pick(CM[k]); return typeof v === 'function' ? v(...a) : v; };
  const hEsc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').slice(0, 60);
  const splitTop = (str, ch) => { const out = []; let d = 0, q = null, cur = ''; for (const c of str) { if (q) { if (c === q) q = null; } else if (c === '"' || c === "'") q = c; else if (c === '(') d++; else if (c === ')') d--; else if (c === ch && d === 0) { out.push(cur); cur = ''; continue; } cur += c; } out.push(cur); return out; };
  function lintDecls(body) {
    for (let d of splitTop(body, ';')) {
      d = d.trim(); if (!d) continue;
      const k = d.indexOf(':'); if (k < 0) return cm('colon', hEsc(d));
      const prop = d.slice(0, k).trim().toLowerCase(); let val = d.slice(k + 1).trim().replace(/\s*!important\s*$/i, '');
      if (!/^(--[\w-]+|-?[a-z][a-z-]*)$/.test(prop)) return cm('prop', hEsc(prop));
      if (prop.startsWith('--')) continue;
      if (!val) return cm('value', hEsc(prop), '');
      if (typeof CSS !== 'undefined' && CSS.supports) {
        if (!CSS.supports(prop, 'initial') && !CSS.supports(prop, val)) return cm('prop', hEsc(prop));
        if (!/var\(/i.test(val) && !CSS.supports(prop, val)) return cm('value', hEsc(prop), hEsc(val));
      }
    }
    return null;
  }
  CODE.lintCSS = function (css) {
    const src = String(css).replace(/\/\*[\s\S]*?\*\//g, ' ');
    let depth = 0; for (const c of src) { if (c === '{') depth++; else if (c === '}') { depth--; if (depth < 0) return cm('brace'); } } if (depth) return cm('brace');
    const block = (text, kf) => {
      let i = 0;
      while (i < text.length) {
        const o = text.indexOf('{', i);
        const head = (o < 0 ? text.slice(i) : text.slice(i, o)).trim();
        if (o < 0) { if (head) { if (/^@import\b|^@charset\b/i.test(head)) return null; return cm('stray', hEsc(head)); } return null; }
        // eşleşen kapanış
        let d = 0, j = o; for (; j < text.length; j++) { if (text[j] === '{') d++; else if (text[j] === '}') { d--; if (!d) break; } }
        const inner = text.slice(o + 1, j); i = j + 1;
        const lead = head.replace(/^(@import[^;]*;|@charset[^;]*;)\s*/i, '');
        if (/^@(media|supports|container|layer)\b/i.test(lead)) { const e = block(inner, false); if (e) return e; continue; }
        if (/^@(-webkit-)?keyframes\b/i.test(lead)) { const e = block(inner, true); if (e) return e; continue; }
        if (/^@font-face\b/i.test(lead)) continue;
        if (/;/.test(lead)) return cm('stray', hEsc(lead.split(';')[0]));
        if (!lead) return cm('sel', '');
        if (!kf && typeof document !== 'undefined') { try { document.createDocumentFragment().querySelector(lead.replace(/::?(before|after|placeholder|selection|marker|first-line|first-letter)\b/gi, '')); } catch (e) { return cm('sel', hEsc(lead)); } }
        if (kf && !/^((from|to|\d+(\.\d+)?%)\s*,?\s*)+$/i.test(lead)) return cm('sel', hEsc(lead));
        if (/\{|\}/.test(inner)) return cm('brace');
        const e = lintDecls(inner); if (e) return e;
      }
      return null;
    };
    return block(src, false);
  };
  CODE.checkCSS = async function (css, ex) {
    if (!String(css).trim()) return { ok: false, msg: msg('empty') };
    { const le = CODE.lintCSS(css); if (le) return { ok: false, msg: le }; }
    if (ex.cmp && ex.cmp.length) {
      const [fu, fs] = await Promise.all([frame(CODE.srcdoc('css', css, ex.html)), frame(CODE.srcdoc('css', ex.sol, ex.html))]);
      try {
        const a = readStyles(fu, ex.cmp), b = readStyles(fs, ex.cmp);
        for (let i = 0; i < ex.cmp.length; i++) {
          const k = b[i].findIndex((v, j) => v !== a[i][j]);
          if (k >= 0) return { ok: false, msg: msg('css_diff', G.UI.esc(ex.cmp[i][0]), ex.cmp[i][1], G.UI.esc(a[i][k] || '—'), G.UI.esc(b[i][k])) };
        }
      } finally { fu.remove(); fs.remove(); }
    }
    if (ex.src && !ex.src.test(css)) return { ok: false, msg: msg('css_src') };
    return { ok: true, msg: '' };
  };

  /* ---------- Python ---------- */
  let W = null, seq = 0; const pending = new Map();
  function worker() {
    if (W) return W;
    try { W = new Worker('js/pyworker.js'); } catch (e) { W = null; return null; }
    W.onmessage = (e) => { const p = pending.get(e.data.id); if (p) { pending.delete(e.data.id); clearTimeout(p.t); p.res(e.data); } };
    W.onerror = () => { pending.forEach(p => { clearTimeout(p.t); p.res({ ok: false, error: msg('py_unavailable'), out: '', console: '' }); }); pending.clear(); try { W.terminate(); } catch (x) { } W = null; };
    return W;
  }
  CODE.warmPy = () => { const w = worker(); if (w) w.postMessage({ id: 'warm', op: 'warm' }); };
  CODE.runPy = function (code, inputs, opt) {
    return new Promise((res) => {
      const w = worker(); if (!w) return res({ ok: false, error: msg('py_unavailable'), out: '', console: '' });
      const id = 'p' + (++seq);
      const t = setTimeout(() => { pending.delete(id); try { W.terminate(); } catch (e) { } W = null; res({ ok: false, timeout: true, error: msg('py_timeout'), out: '', console: '' }); }, 8000);
      pending.set(id, { res, t });
      w.postMessage(Object.assign({ id, op: 'run', code: String(code), inputs: inputs || [] }, opt || {}));
    });
  };
  // Python hata mesajlarını anlaşılır hâle getir
  const PYE = {
    tr: [[/AttributeError: '(\w+)' object has no attribute '(\w+)'/, (m, t, a) => `“${t}” türünde “${a}” diye bir özellik ya da metot yok. Yazımı kontrol et; örneğin listeye ekleme append ile yapılır.`], [/ModuleNotFoundError|ImportError/, () => 'Bu modül tarayıcıdaki Python’da yok. Derslerde yalnızca temel modüller (math, random) kullanılabilir.'], [/EOF while parsing|unexpected EOF|was never closed/, () => 'Kod beklenmedik yerde bitti: açılan bir parantez, köşeli ayraç ya da tırnak kapanmamış olabilir.'], [/takes (\d+) positional arguments? but (\d+) (?:were|was) given/, (m, a, b) => `Fonksiyon ${a} değer bekliyor ama ${b} değer verdin. Çağrıdaki değer sayısını kontrol et.`], [/NameError: name '(\w+)' is not defined/, (m, n) => `“${n}” diye bir değişken ya da fonksiyon yok. Yazımı kontrol et; tanımlamadan önce kullanmış olabilir misin?`], [/IndentationError|expected an indented block|unindent/i, () => 'Girinti hatası: if/for/while/def satırından sonraki satırlar 4 boşluk içeride olmalı.'], [/SyntaxError/, () => 'Yazım hatası: iki nokta (:), parantez ya da tırnaklardan biri eksik olabilir.'], [/TypeError: cannot concatenate|can only concatenate|unsupported operand type\(s\) for \+: 'int' and 'str'|'str' and 'int'/, () => 'Metin ile sayıyı + ile birleştiremezsin. str() ile metne ya da int() ile sayıya çevir.'], [/ZeroDivisionError/, () => 'Sıfıra bölme yapılamaz.'], [/ValueError: invalid literal for int/, () => 'Sayıya çevrilemeyen bir metin var (int()). Girdiyi kontrol et.'], [/IndexError/, () => 'Listede olmayan bir sıraya ulaşmaya çalıştın. Sıralar 0’dan başlar.'], [/KeyError: (.+)/, (m, k) => `Sözlükte ${k} anahtarı yok. Önce “in” ile kontrol et ya da .get() kullan.`], [/TypeError/, () => 'Tür hatası: bir işleme uygun olmayan türde değer verdin.']],
    en: [[/AttributeError: '(\w+)' object has no attribute '(\w+)'/, (m, t, a) => `A “${t}” has no attribute or method called “${a}”. Check the spelling; for example, lists grow with append.`], [/ModuleNotFoundError|ImportError/, () => 'This module isn’t available in the browser’s Python. Lessons only use basic modules (math, random).'], [/EOF while parsing|unexpected EOF|was never closed/, () => 'The code ended too early: a bracket, parenthesis or quote may not be closed.'], [/takes (\d+) positional arguments? but (\d+) (?:were|was) given/, (m, a, b) => `The function expects ${a} value(s) but you gave ${b}. Check the call.`], [/NameError: name '(\w+)' is not defined/, (m, n) => `There is no variable or function called “${n}”. Check the spelling; did you use it before defining it?`], [/IndentationError|expected an indented block|unindent/i, () => 'Indentation error: lines after if/for/while/def must be indented by 4 spaces.'], [/SyntaxError/, () => 'Syntax error: a colon (:), bracket or quote may be missing.'], [/TypeError: cannot concatenate|can only concatenate|unsupported operand type\(s\) for \+: 'int' and 'str'|'str' and 'int'/, () => 'You can’t join text and a number with +. Convert with str() or int().'], [/ZeroDivisionError/, () => 'You can’t divide by zero.'], [/ValueError: invalid literal for int/, () => 'Some text can’t be turned into a number (int()). Check the input.'], [/IndexError/, () => 'You tried to reach a position the list doesn’t have. Positions start at 0.'], [/KeyError: (.+)/, (m, k) => `The dictionary has no key ${k}. Check with “in” first or use .get().`], [/TypeError/, () => 'Type error: a value of the wrong type was used.']],
    de: [[/AttributeError: '(\w+)' object has no attribute '(\w+)'/, (m, t, a) => `Ein „${t}“ hat kein Attribut und keine Methode „${a}“. Prüfe die Schreibweise; Listen wachsen z. B. mit append.`], [/ModuleNotFoundError|ImportError/, () => 'Dieses Modul gibt es im Browser-Python nicht. Die Lektionen nutzen nur Grundmodule (math, random).'], [/EOF while parsing|unexpected EOF|was never closed/, () => 'Der Code endet zu früh: Eine Klammer oder ein Anführungszeichen ist wohl nicht geschlossen.'], [/takes (\d+) positional arguments? but (\d+) (?:were|was) given/, (m, a, b) => `Die Funktion erwartet ${a} Wert(e), du hast ${b} übergeben. Prüfe den Aufruf.`], [/NameError: name '(\w+)' is not defined/, (m, n) => `Es gibt keine Variable oder Funktion „${n}“. Prüfe die Schreibweise; hast du sie vor der Definition benutzt?`], [/IndentationError|expected an indented block|unindent/i, () => 'Einrückungsfehler: Zeilen nach if/for/while/def müssen 4 Leerzeichen eingerückt sein.'], [/SyntaxError/, () => 'Syntaxfehler: Es fehlt vielleicht ein Doppelpunkt (:), eine Klammer oder ein Anführungszeichen.'], [/TypeError: cannot concatenate|can only concatenate|unsupported operand type\(s\) for \+: 'int' and 'str'|'str' and 'int'/, () => 'Text und Zahl lassen sich nicht mit + verbinden. Wandle mit str() oder int() um.'], [/ZeroDivisionError/, () => 'Durch null kann man nicht teilen.'], [/ValueError: invalid literal for int/, () => 'Ein Text lässt sich nicht in eine Zahl umwandeln (int()). Prüfe die Eingabe.'], [/IndexError/, () => 'Du wolltest eine Position, die die Liste nicht hat. Positionen beginnen bei 0.'], [/KeyError: (.+)/, (m, k) => `Das Dictionary hat keinen Schlüssel ${k}. Prüfe zuerst mit „in“ oder nutze .get().`], [/TypeError/, () => 'Typfehler: Ein Wert hat den falschen Typ.']]
  };
  CODE.pyError = function (e) {
    if (/TimeLimitError/.test(String(e))) return msg('py_timeout');
    const s = String(e || ''); const line = (s.match(/on line (\d+)/) || [])[1];
    for (const [re, f] of PYE[L()] || PYE.tr) { const m = s.match(re); if (m) return f(...m) + (line ? ({ tr: ` (satır ${line})`, en: ` (line ${line})`, de: ` (Zeile ${line})` })[L()] : ''); }
    return s;
  };
  const clean = (s) => String(s || '').replace(/\r/g, '').split('\n').map(x => x.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
  /* ---------- JavaScript ve C# (ortak worker) ---------- */
  let W2 = null; const pending2 = new Map();
  function worker2() {
    if (W2) return W2;
    try { W2 = new Worker('js/codeworker.js'); } catch (e) { W2 = null; return null; }
    W2.onmessage = (e) => { const p = pending2.get(e.data.id); if (p) { pending2.delete(e.data.id); clearTimeout(p.t); p.res(e.data); } };
    W2.onerror = () => { pending2.forEach(p => { clearTimeout(p.t); p.res({ ok: false, error: msg('py_unavailable'), out: '', console: '' }); }); pending2.clear(); try { W2.terminate(); } catch (x) { } W2 = null; };
    return W2;
  }
  function runW2(lang, code, inputs, opt) {
    return new Promise((res) => {
      const w = worker2(); if (!w) return res({ ok: false, error: msg('py_unavailable'), out: '', console: '' });
      const id = 'j' + (++seq);
      const t = setTimeout(() => { pending2.delete(id); try { W2.terminate(); } catch (e) { } W2 = null; res({ ok: false, timeout: true, error: msg('py_timeout'), out: '', console: '' }); }, 5000);
      pending2.set(id, { res, t });
      w.postMessage(Object.assign({ id, op: 'run', lang, code: String(code), inputs: inputs || [] }, opt || {}));
    });
  }
  CODE.CONSOLE = new Set(['python', 'js', 'cs']);
  CODE.run = (lang, code, inputs, opt) => lang === 'python' ? CODE.runPy(code, inputs, opt) : runW2(lang, code, inputs, opt);
  /* Etkileşimli çalıştırma: program girdi isteyince ask(istem, önceki sonuç) çağrılır; değer gelince program aynı
     rastgelelik tohumuyla baştan, girilen değerlerle çalıştırılır (sonuç aynı olur). ask null dönerse durdurulur. */
  CODE.live = async function (lang, code, ask) {
    const inputs = [], seed = (Math.random() * 2147483647) | 0;
    for (; ;) {
      const r = await CODE.run(lang, code, inputs, { interactive: true, seed });
      if (!r.needInput || !r.ok) { r.inputs = inputs; return r; }
      if (inputs.length >= 60) return Object.assign(r, { ok: false, needInput: false, error: msg('too_many_inputs'), inputs });
      const v = await ask(r.prompt || '', r, inputs.length);
      if (v === null || v === undefined) return Object.assign(r, { stopped: true, needInput: false, inputs });
      inputs.push(String(v));
    }
  };
  CODE.warm = (lang) => { if (lang === 'python') CODE.warmPy(); else { const w = worker2(); if (w) w.postMessage({ id: 'warm', op: 'warm' }); } };
  const JSE = {
    tr: [[/(fetch|XMLHttpRequest|WebSocket|importScripts) is not (a function|a constructor|defined)/, () => 'Konsolda ağ erişimi yok; kodun güvenlik için yalıtılmış çalışır.'], [/document|window/, () => 'Konsolda web sayfası (document/window) yok. Çıktı için console.log, girdi için prompt kullan.'], [/missing \) after argument list/, () => 'Bir fonksiyon çağrısında kapanış parantezi “)” eksik.'], [/Unexpected end of input/, () => 'Kod beklenmedik yerde bitti: bir “}” ya da “)” kapanmamış.'], [/Invalid or unexpected token|unterminated string/i, () => 'Kapanmamış bir tırnak ya da geçersiz bir karakter var. Metinleri aynı tırnakla açıp kapat.'], [/is not iterable/, () => 'for…of ile yalnızca dizi, metin gibi dolaşılabilen değerler üzerinde dönebilirsin.'], [/ReferenceError: (\S+) is not defined/, (m, n) => `“${n}” diye bir değişken ya da fonksiyon yok. Yazımı (büyük-küçük harf dahil) kontrol et.`], [/SyntaxError/, () => 'Yazım hatası: bir parantez, süslü parantez, tırnak ya da virgül eksik olabilir.'], [/TypeError: (.+) is not a function/, (m, n) => `${n} bir fonksiyon değil. Adını ve parantezleri kontrol et.`], [/TypeError: Cannot read propert/, () => 'Tanımsız (undefined) ya da null bir değerin özelliğine erişmeye çalıştın.'], [/TypeError: Assignment to constant/, () => 'const ile tanımlanan değişkene yeni değer atanamaz; let kullan.'], [/RangeError/, () => 'Sonsuz döngü ya da çok derin özyineleme olabilir.']],
    en: [[/(fetch|XMLHttpRequest|WebSocket|importScripts) is not (a function|a constructor|defined)/, () => 'The console has no network access; your code runs isolated for safety.'], [/document|window/, () => 'The console has no web page (document/window). Use console.log for output and prompt for input.'], [/missing \) after argument list/, () => 'A function call is missing its closing parenthesis “)”.'], [/Unexpected end of input/, () => 'The code ended too early: a “}” or “)” is not closed.'], [/Invalid or unexpected token|unterminated string/i, () => 'There is an unclosed quote or an invalid character. Open and close text with the same quote.'], [/is not iterable/, () => 'for…of only works on iterable values such as arrays and strings.'], [/ReferenceError: (\S+) is not defined/, (m, n) => `There is no variable or function called “${n}”. Check the spelling (including upper/lower case).`], [/SyntaxError/, () => 'Syntax error: a bracket, brace, quote or comma may be missing.'], [/TypeError: (.+) is not a function/, (m, n) => `${n} is not a function. Check its name and the brackets.`], [/TypeError: Cannot read propert/, () => 'You tried to read a property of undefined or null.'], [/TypeError: Assignment to constant/, () => 'A const variable can’t be reassigned; use let.'], [/RangeError/, () => 'Maybe an endless loop or too deep recursion.']],
    de: [[/(fetch|XMLHttpRequest|WebSocket|importScripts) is not (a function|a constructor|defined)/, () => 'Die Konsole hat keinen Netzwerkzugriff; dein Code läuft sicher isoliert.'], [/document|window/, () => 'In der Konsole gibt es keine Webseite (document/window). Nutze console.log für Ausgaben und prompt für Eingaben.'], [/missing \) after argument list/, () => 'Bei einem Funktionsaufruf fehlt die schließende Klammer „)“.'], [/Unexpected end of input/, () => 'Der Code endet zu früh: Eine „}“ oder „)“ ist nicht geschlossen.'], [/Invalid or unexpected token|unterminated string/i, () => 'Ein Anführungszeichen ist nicht geschlossen oder ein Zeichen ist ungültig. Öffne und schließe Text mit demselben Zeichen.'], [/is not iterable/, () => 'for…of funktioniert nur mit durchlaufbaren Werten wie Arrays und Strings.'], [/ReferenceError: (\S+) is not defined/, (m, n) => `Es gibt keine Variable oder Funktion „${n}“. Prüfe die Schreibweise (auch Groß-/Kleinschreibung).`], [/SyntaxError/, () => 'Syntaxfehler: Es fehlt vielleicht eine Klammer, ein Anführungszeichen oder ein Komma.'], [/TypeError: (.+) is not a function/, (m, n) => `${n} ist keine Funktion. Prüfe Namen und Klammern.`], [/TypeError: Cannot read propert/, () => 'Du wolltest eine Eigenschaft von undefined oder null lesen.'], [/TypeError: Assignment to constant/, () => 'Einer const-Variable kann man nichts neu zuweisen; nimm let.'], [/RangeError/, () => 'Vielleicht eine Endlosschleife oder zu tiefe Rekursion.']]
  };
  const CSE = {
    tr: [[/InvalidCast/, () => 'Bir değer bu türe dönüştürülemedi. Dönüşümü Convert ya da Parse ile yap.'], [/OverflowException/, () => 'Sayı bu türe sığmayacak kadar büyük. Daha büyük bir tür (long, double) dene.'], [/FormatException/, () => 'Metin sayıya çevrilemedi (int.Parse). Girdiyi kontrol et ya da try/catch kullan.'], [/DivideByZeroException/, () => 'Tamsayıyı sıfıra bölemezsin.'], [/IndexOutOfRange|ArgumentOutOfRange/, () => 'Dizinin ya da listenin olmayan bir konumuna eriştin. Konumlar 0’dan başlar.'], [/KeyNotFoundException/, () => 'Sözlükte (Dictionary) bu anahtar yok. Önce ContainsKey ile kontrol et.'], [/NullReference/, () => 'null bir değeri kullanmaya çalıştın.'], [/CompileError: (\S+) is not defined/, (m, n) => `“${n}” tanımlı değil. Yazımı ve büyük-küçük harfi kontrol et (C# büyük-küçük harfe duyarlıdır).`], [/CompileError/, () => 'Derleme hatası: noktalı virgül (;), parantez ya da süslü parantez eksik olabilir.']],
    en: [[/InvalidCast/, () => 'A value couldn’t be converted to this type. Use Convert or Parse.'], [/OverflowException/, () => 'The number is too large for this type. Try a bigger type (long, double).'], [/FormatException/, () => 'The text couldn’t be turned into a number (int.Parse). Check the input or use try/catch.'], [/DivideByZeroException/, () => 'You can’t divide an integer by zero.'], [/IndexOutOfRange|ArgumentOutOfRange/, () => 'You reached a position the array or list doesn’t have. Positions start at 0.'], [/KeyNotFoundException/, () => 'The Dictionary has no such key. Check with ContainsKey first.'], [/NullReference/, () => 'You tried to use a null value.'], [/CompileError: (\S+) is not defined/, (m, n) => `“${n}” is not defined. Check spelling and case (C# is case-sensitive).`], [/CompileError/, () => 'Compile error: a semicolon (;), bracket or brace may be missing.']],
    de: [[/InvalidCast/, () => 'Ein Wert ließ sich nicht in diesen Typ umwandeln. Nutze Convert oder Parse.'], [/OverflowException/, () => 'Die Zahl ist zu groß für diesen Typ. Versuche einen größeren Typ (long, double).'], [/FormatException/, () => 'Der Text ließ sich nicht in eine Zahl umwandeln (int.Parse). Prüfe die Eingabe oder nutze try/catch.'], [/DivideByZeroException/, () => 'Eine ganze Zahl kann man nicht durch null teilen.'], [/IndexOutOfRange|ArgumentOutOfRange/, () => 'Du hast eine Position angesprochen, die es im Array oder in der Liste nicht gibt. Positionen beginnen bei 0.'], [/KeyNotFoundException/, () => 'Das Dictionary hat diesen Schlüssel nicht. Prüfe zuerst mit ContainsKey.'], [/NullReference/, () => 'Du wolltest einen null-Wert benutzen.'], [/CompileError: (\S+) is not defined/, (m, n) => `„${n}“ ist nicht definiert. Prüfe Schreibweise und Groß-/Kleinschreibung (C# unterscheidet sie).`], [/CompileError/, () => 'Kompilierfehler: Es fehlt vielleicht ein Semikolon (;), eine Klammer oder geschweifte Klammer.']]
  };
  CODE.errText = function (lang, e) {
    if (lang === 'python') return CODE.pyError(e);
    const s = String(e || ''); const tbl = (lang === 'cs' ? CSE : JSE); const line = lang === 'js' ? null : null;
    const raw = lang === 'cs' ? s.replace(/__wl\b/g, 'Console.WriteLine').replace(/__w\b/g, 'Console.Write').replace(/__rl\b/g, 'Console.ReadLine').replace(/__parseInt\b/g, 'int.Parse').replace(/__parseDbl\b/g, 'double.Parse').replace(/__\w+/g, '').replace(/^CompileError: /, '') : s;
    for (const [re, f] of tbl[L()] || tbl.tr) { const m = s.match(re); if (m) return f(...m) + ' <small class="mute">(' + G.UI.esc(raw.slice(0, 120)) + ')</small>'; }
    return G.UI.esc(raw);
  };
  /* Serbest metin: görev belirli bir yazıyı istemiyorsa (soruda geçmiyorsa) çözümdeki metin parçaları (ör. "Merhaba")
     çıktıda herhangi bir yazı olabilir. Görev bir yazıyı açıkça istiyorsa (ör. “QuaTro Kafe”) o yazı zorunlu kalır.
     Sayılar, hesaplanan değerler ve noktalama aynen karşılaştırılır. */
  const qText = (q) => (q && typeof q === 'object' ? Object.values(q).join(' \u0001 ') : String(q || '')).replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').toLocaleLowerCase('tr');
  CODE.freeParts = function (sol, q) {
    const qt = qText(q), parts = [];
    const re = /(?:\b[fF]|\$)?("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)/g; let m;
    while ((m = re.exec(String(sol)))) {
      const body = m[1].slice(1, -1).replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\(.)/g, '$1');
      for (const frag of body.split(/\$?\{[^{}]*\}/)) for (const piece of frag.split(/\n/)) {
        const t = piece.replace(/^[\s:;,.!?\-–—=>*#|()[\]]+|[\s:;,.!?\-–—=>*#|()[\]]+$/g, '');
        if (!/\p{L}{3,}/u.test(t) && !/\s/.test(t)) continue;
        if (qt.includes(t.toLocaleLowerCase('tr'))) continue;
        parts.push(t);
      }
    }
    return [...new Set(parts)].sort((x, y) => y.length - x.length);
  };
  const esc_re = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  CODE.looseMatch = function (got, want, free) {
    if (!free.length) return false;
    const toks = []; let w = want;
    free.forEach((f, k) => { w = w.replace(new RegExp('(?<![\\p{L}\\p{N}])' + esc_re(f) + '(?![\\p{L}\\p{N}])', 'gu'), '\u0000' + k + '\u0000'); });
    const pat = w.split(/\u0000(\d+)\u0000/).map((x, k) => k % 2 ? '([^\\n]+?)' : esc_re(x)).join('');
    try { return new RegExp('^' + pat + '$').test(got); } catch (e) { return false; }
  };
  CODE.checkRun = async function (lang, code, ex) {
    if (!String(code).trim()) return { ok: false, msg: msg('empty') };
    for (const h of ex.has || []) if (!h.re.test(code)) return { ok: false, msg: G.UI.esc(pick(h.msg)) };
    const runs = ex.runs && ex.runs.length ? ex.runs : [[]];
    let first = null;
    for (const inp of runs) {
      const [u, s] = [await CODE.run(lang, code, inp), await CODE.run(lang, ex.sol, inp)];
      if (!first) first = u;
      if (!u.ok) return { ok: false, msg: u.timeout ? u.error : CODE.errText(lang, u.error), run: u };
      if (u.needInput) return { ok: false, msg: msg('py_noinput'), run: u };
      if (clean(u.out) !== clean(s.out) && !CODE.looseMatch(clean(u.out), clean(s.out), CODE.freeParts(ex.sol, ex.q))) return { ok: false, msg: msg('py_out', inp.length ? msg('py_with', G.UI.esc(inp.join(', '))) : ''), run: u, want: s.out };
    }
    return { ok: true, msg: '', run: first };
  };
  CODE.checkPy = async function (code, ex) {
    if (!String(code).trim()) return { ok: false, msg: msg('empty') };
    for (const h of ex.has || []) if (!h.re.test(code)) return { ok: false, msg: G.UI.esc(pick(h.msg)) };
    const runs = ex.runs && ex.runs.length ? ex.runs : [[]];
    let first = null;
    for (const inp of runs) {
      const [u, s] = [await CODE.runPy(code, inp), await CODE.runPy(ex.sol, inp)];
      if (!first) first = u;
      if (!u.ok) return { ok: false, msg: u.timeout ? u.error : CODE.pyError(u.error), run: u };
      if (u.needInput) return { ok: false, msg: msg('py_noinput'), run: u };
      if (clean(u.out) !== clean(s.out) && !CODE.looseMatch(clean(u.out), clean(s.out), CODE.freeParts(ex.sol, ex.q))) return { ok: false, msg: msg('py_out', inp.length ? msg('py_with', G.UI.esc(inp.join(', '))) : ''), run: u, want: s.out };
    }
    return { ok: true, msg: '', run: first };
  };
})(window);
