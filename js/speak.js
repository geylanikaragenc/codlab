/* Sesli okuma. Cihazın kendi ses motoru kullanılır (ücretsiz, çevrimdışı da çalışır), ama:
   - her dil için cihazdaki en doğal ses seçilir (Natural / Neural / Online / Premium / Google sesleri öne alınır),
   - metin parçalara bölünür: arayüz dilindeki cümleler o dilin sesiyle, SQL/kod terimleri (LIMIT, SELECT, print…) ve kod parçaları İngilizce sesle okunur,
   - İngilizce ses yoksa terimler okunuşlarıyla yazılır (LIMIT → "limit", "lımıt" değil).
   window.SPEAK.read(el, { lang, onEnd }) · SPEAK.stop() · SPEAK.busy() · SPEAK.voices() */
(function (G) {
  'use strict';
  const ss = G.speechSynthesis;
  const LOC = { tr: 'tr-TR', en: 'en-US', de: 'de-DE' };
  const SQLW = 'SELECT FROM WHERE JOIN LEFT RIGHT INNER OUTER FULL CROSS GROUP BY ORDER HAVING LIMIT OFFSET FETCH FIRST ROWS ONLY DISTINCT COUNT SUM AVG MIN MAX AND OR NOT NULL IS IN LIKE BETWEEN AS ON UNION ALL INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE INDEX VIEW DROP ALTER ADD COLUMN PRIMARY KEY FOREIGN REFERENCES CASE WHEN THEN ELSE END WITH OVER PARTITION RANK ROW_NUMBER DENSE_RANK LAG LEAD COALESCE NVL ROUND SUBSTR UPPER LOWER LENGTH TRIM DESC ASC EXISTS ANY DEFAULT CHECK UNIQUE COMMIT ROLLBACK GRANT REVOKE TRUNCATE INTERSECT MINUS EXCEPT TOP DUAL SYSDATE TO_CHAR TO_DATE VARCHAR VARCHAR2 NUMBER INTEGER INT DATE TEXT BOOLEAN TRUE FALSE NOW'.split(' ');
  const SQLSET = new Set(SQLW);
  // Küçük harfle de olsa İngilizce okunacak (Türkçede ve Almancada anlamı olmayan) teknik sözcükler
  const TECH = new Set('select where limit join null true false print input def elif while return function const let var console log string boolean int float void public static class import python javascript html css sql div span href src alert document window null undefined array list dict tuple range len append push foreach lambda async await'.split(' '));
  const SAY = { avg: 'average', nvl: 'N V L', substr: 'substring', desc: 'descending', asc: 'ascending', elif: 'else if', def: 'def', len: 'length', str: 'string', println: 'print line', sysdate: 'sys date', to_char: 'to char', to_date: 'to date', row_number: 'row number', dense_rank: 'dense rank' };
  const ACR = { SQL: 'S Q L', HTML: 'H T M L', CSS: 'C S S', JS: 'J S', API: 'A P I', URL: 'U R L', ID: 'I D', 'C#': 'C sharp', PHP: 'P H P', JSON: 'Jason', DOM: 'dom' };
  // İngilizce ses bulunamazsa Türkçe sesle doğal okunuş
  const TRFB = { select: 'selekt', where: 'ver', join: 'coyn', from: 'from', group: 'grup', by: 'bay', order: 'ordır', having: 'heving', limit: 'limit', offset: 'ofset', distinct: 'distinkt', count: 'kaunt', sum: 'sam', avg: 'evıreyç', and: 'end', or: 'or', not: 'nat', null: 'nal', like: 'layk', between: 'bitvin', as: 'ez', on: 'on', update: 'apdeyt', insert: 'insört', into: 'intu', values: 'velyuz', delete: 'dilit', create: 'krieyt', table: 'teybıl', case: 'keys', when: 'ven', then: 'den', else: 'els', end: 'end', print: 'print', input: 'input', return: 'ritörn', function: 'fankşın', while: 'vayl', true: 'tru', false: 'fols', with: 'vid', over: 'ovır', partition: 'partişın', rank: 'renk', left: 'left', right: 'rayt', inner: 'inır', outer: 'autır', desc: 'dısk', asc: 'esk', sql: 'es ku el', html: 'eyç ti em el', css: 'si es es', python: 'paytın', javascript: 'cava skript' };

  let VO = null;
  function score(v, lang) {
    const n = v.name || ''; let s = 0;
    if (/natural|neural|online|premium|enhanced|wavenet|journey|studio|siri/i.test(n)) s += 20;
    if (/google/i.test(n)) s += 10;
    if (v.localService === false) s += 4;
    if ((v.lang || '').replace('_', '-').toLowerCase() === LOC[lang].toLowerCase()) s += 3;
    if (/compact|espeak|eloquence|novelty|whisper|bad news|bells|boing|bubbles|cellos|zarvox|trinoids|albert|jester|organ|superstar/i.test(n)) s -= 30;
    if (v.default) s += 1;
    return s;
  }
  function voices() {
    const all = ss ? ss.getVoices() : [];
    if (!all.length) return null;
    const out = {};
    for (const lg of ['tr', 'en', 'de']) {
      const list = all.filter(v => (v.lang || '').replace('_', '-').toLowerCase().startsWith(lg));
      list.sort((a, b) => score(b, lg) - score(a, lg));
      out[lg] = list[0] || null;
    }
    return out;
  }
  function ready() { return new Promise((res) => { if (!ss) return res(null); const v = voices(); if (v) return res(VO = v); let done = false; const f = () => { if (done) return; const w = voices(); if (w) { done = true; res(VO = w); } }; ss.addEventListener && ss.addEventListener('voiceschanged', f); setTimeout(() => { if (!done) { done = true; res(VO = voices() || {}); } }, 1200); }); }
  if (ss) ready();

  /* Kodu konuşma diline çevir (İngilizce ses için) */
  function codeSpeech(s) {
    return String(s)
      .replace(/C#/g, 'C sharp')
      .replace(/<\/?([a-z][a-z0-9]*)[^>]*>/gi, ' $1 ')
      .replace(/>=/g, ' greater than or equal to ').replace(/<=/g, ' less than or equal to ').replace(/<>|!=/g, ' not equal to ')
      .replace(/==+/g, ' equals ').replace(/=/g, ' equals ').replace(/>/g, ' greater than ').replace(/</g, ' less than ')
      .replace(/\*/g, ' star ').replace(/%/g, ' percent ').replace(/\+\+/g, ' plus plus ').replace(/\+/g, ' plus ')
      .replace(/\bdesc\b/gi, 'descending').replace(/\basc\b/gi, 'ascending').replace(/(\w)\.(\w)/g, '$1 dot $2').replace(/_/g, ' ')
      .replace(/[;{}()[\]"'`,:]/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/\b[A-Z][A-Z0-9_]+\b/g, (w) => ACR[w] || w.toLowerCase());
  }
  /* Düz metni [{text, en}] parçalarına ayır */
  function splitTerms(text, lang) {
    if (lang === 'en') return [{ text, en: true }];
    const parts = []; const re = /[A-Za-zÇĞİÖŞÜçğıöşü_#][A-Za-z0-9ÇĞİÖŞÜçğıöşü_#.]*/g; let last = 0, m;
    const isEn = (w) => { const core = w.replace(/[.]+$/, ''); if (ACR[core]) return true; if (/^[A-Z][A-Z0-9_]+$/.test(core) && SQLSET.has(core)) return true; return TECH.has(core.toLowerCase()) && !/[çğıöşüÇĞİÖŞÜ]/.test(core); };
    while ((m = re.exec(text))) {
      const w = m[0]; if (!isEn(w)) continue;
      if (m.index > last) parts.push({ text: text.slice(last, m.index), en: false });
      parts.push({ text: w.replace(/[.]+$/, ''), en: true, term: true }); last = m.index + w.replace(/[.]+$/, '').length;
    }
    if (last < text.length) parts.push({ text: text.slice(last), en: false });
    // yan yana İngilizce terimleri birleştir (ORDER BY tek parça okunur)
    const out = [];
    for (const p of parts) { const prev = out[out.length - 1]; if (prev && prev.en && p.en) prev.text += ' ' + p.text; else if (prev && prev.en && !p.en && /^\s+$/.test(p.text)) prev.text += p.text; else out.push(Object.assign({}, p)); }
    return out;
  }
  /* Öğeden parça listesi: <code> İngilizce kod, diğer metin dile göre */
  function segments(el, lang) {
    const segs = []; const SKIP = 'button, .listen, svg, .notr-skip';
    const walk = (n) => {
      if (n.nodeType === 3) { const t = n.nodeValue; if (t.trim()) splitTerms(t, lang).forEach(p => segs.push(p)); return; }
      if (n.nodeType !== 1 || n.matches(SKIP)) return;
      if (n.matches('code, kbd, .codeblock')) { const t = n.textContent; if (t.trim()) segs.push({ text: codeSpeech(t), en: true, code: true }); return; }
      const block = /^(P|LI|H\d|DIV|BR|TR|UL|OL)$/.test(n.tagName);
      n.childNodes.forEach(walk);
      if (block) segs.push({ text: '. ', en: false, pause: true });
    };
    walk(el);
    return segs;
  }
  /* Parçaları cümle sınırında bölüp birleştir: aynı sesli kısa parçalar tek konuşmada okunur */
  function plan(segs, lang) {
    const v = VO || {}; const enV = v.en, nativeV = v[lang] || null; const out = [];
    for (const s of segs) {
      let txt = s.text; let useEn = s.en && lang !== 'en';
      if (s.en && lang !== 'en' && !enV) { // İngilizce ses yok: okunuşla yaz
        useEn = false;
        txt = lang === 'tr' ? txt.split(/(\s+)/).map(w => TRFB[w.toLowerCase()] || (ACR[w] ? ACR[w] : w.toLowerCase())).join('') : txt.toLowerCase();
      } else if (s.en) txt = txt.split(/(\s+)/).map(w => ACR[w] || SAY[w.toLowerCase()] || (/^[A-Z][A-Z0-9_]+$/.test(w) ? w.toLowerCase().replace(/_/g, ' ') : w)).join('');
      const voice = useEn ? enV : nativeV; const key = useEn ? 'en' : lang;
      const prev = out[out.length - 1];
      if (prev && !/[\p{L}\p{N}]/u.test(txt)) { prev.text += txt.replace(/\//g, ' '); continue; } // yalnız noktalama: ses değiştirme
      if (prev && prev.key === key) prev.text += (s.pause ? '' : ' ') + txt; else out.push({ key, voice, text: txt });
    }
    // uzun parçaları cümlelere böl (bazı tarayıcılar 15 sn'den uzun konuşmayı keser)
    const fin = [];
    out.forEach(p => { const t = p.text.replace(/\s+/g, ' ').replace(/(\.\s*){2,}/g, '. ').trim(); if (!t || /^[.\s]+$/.test(t)) return; const parts = t.length > 220 ? t.match(/[^.!?]+[.!?]*\s*/g) : [t]; let buf = ''; (parts || [t]).forEach(x => { if ((buf + x).length > 220 && buf) { fin.push({ key: p.key, voice: p.voice, text: buf.trim() }); buf = ''; } buf += x; }); if (buf.trim()) fin.push({ key: p.key, voice: p.voice, text: buf.trim() }); });
    return fin;
  }
  let token = 0;
  async function read(el, opts) {
    opts = opts || {}; if (!ss) return false;
    stop(); const my = ++token; await ready(); if (my !== token) return false;
    const lang = ['tr', 'en', 'de'].includes(opts.lang) ? opts.lang : 'tr';
    const items = plan(typeof el === 'string' ? splitTerms(el, lang) : segments(el, lang), lang);
    if (!items.length) { opts.onEnd && opts.onEnd(); return false; }
    items.forEach((it, i) => {
      const u = new SpeechSynthesisUtterance(it.text);
      if (it.voice) { u.voice = it.voice; u.lang = it.voice.lang; } else u.lang = LOC[it.key] || LOC[lang];
      const natural = it.voice && /natural|neural|online|premium|enhanced|google|siri/i.test(it.voice.name);
      u.rate = natural ? 1 : .96; u.pitch = 1;
      if (i === items.length - 1) { u.onend = () => { if (my === token) { token++; opts.onEnd && opts.onEnd(); } }; u.onerror = u.onend; }
      ss.speak(u);
    });
    return true;
  }
  function stop() { token++; try { ss && ss.cancel(); } catch (e) { } }
  G.SPEAK = { read, stop, busy: () => !!(ss && (ss.speaking || ss.pending)), voices: () => VO || voices(), ready, _plan: (el, lang) => plan(typeof el === 'string' ? splitTerms(el, lang) : segments(el, lang), lang), _code: codeSpeech };
})(typeof window !== 'undefined' ? window : globalThis);
