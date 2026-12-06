/* Oracle uyumluluk katmanı: derste öğrenilen Oracle sözdizimi SQLite (sql.js) üzerinde çalışsın. */
(function (G) {
  'use strict';
  const SQ = G.SQ = G.SQ || {};
  const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const MONTH = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  const DAY = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const p2 = (n) => String(n).padStart(2, '0');

  function parseDate(v) {
    if (v === null || v === undefined) return null;
    if (typeof v === 'number') return null;
    const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
    if (!m) return null;
    return { y: +m[1], mo: +m[2], d: +m[3], h: +(m[4] || 0), mi: +(m[5] || 0), s: +(m[6] || 0) };
  }
  const fmtDate = (o, withTime) => `${o.y}-${p2(o.mo)}-${p2(o.d)}` + (withTime ? ` ${p2(o.h)}:${p2(o.mi)}:${p2(o.s)}` : '');
  function nowStr() {
    const n = new Date();
    return fmtDate({ y: n.getFullYear(), mo: n.getMonth() + 1, d: n.getDate(), h: n.getHours(), mi: n.getMinutes(), s: n.getSeconds() }, true);
  }
  SQ.nowStr = nowStr;

  function toChar(v, fmt) {
    if (v === null || v === undefined) return null;
    if (fmt === undefined || fmt === null) return String(v);
    const d = parseDate(v);
    if (!d) {
      if (typeof v === 'number' || !isNaN(+v)) {
        const n = +v; const f = String(fmt);
        const dec = (f.split('.')[1] || '').replace(/[^09]/g, '').length;
        let s = n.toFixed(dec);
        if (f.includes(',')) { const [a, b] = s.split('.'); s = a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b ? '.' + b : ''); }
        return (f.includes('$') ? '$' : '') + s;
      }
      return String(v);
    }
    const dow = new Date(Date.UTC(d.y, d.mo - 1, d.d)).getUTCDay();
    return String(fmt).replace(/YYYY|YY|MONTH|MON|MM|DDD|DD|DY|DAY|D|HH24|HH12|HH|MI|SS|Q|AM|PM/gi, (t) => {
      const T = t.toUpperCase();
      switch (T) {
        case 'YYYY': return String(d.y);
        case 'YY': return String(d.y).slice(-2);
        case 'MM': return p2(d.mo);
        case 'MON': return MON[d.mo - 1];
        case 'MONTH': return MONTH[d.mo - 1];
        case 'DD': return p2(d.d);
        case 'DDD': { const s = Date.UTC(d.y, 0, 1), c = Date.UTC(d.y, d.mo - 1, d.d); return String(Math.floor((c - s) / 864e5) + 1).padStart(3, '0'); }
        case 'D': return String(dow + 1);
        case 'DY': return DAY[dow].slice(0, 3);
        case 'DAY': return DAY[dow];
        case 'HH24': return p2(d.h);
        case 'HH': case 'HH12': return p2(((d.h + 11) % 12) + 1);
        case 'MI': return p2(d.mi);
        case 'SS': return p2(d.s);
        case 'Q': return String(Math.floor((d.mo - 1) / 3) + 1);
        case 'AM': case 'PM': return d.h < 12 ? 'AM' : 'PM';
      }
      return t;
    });
  }
  function toDate(s, fmt) {
    if (s === null || s === undefined) return null;
    const str = String(s).trim();
    if (parseDate(str)) return str.length > 10 ? str : str.slice(0, 10);
    if (fmt) {
      const F = String(fmt).toUpperCase();
      const order = []; const re = F.replace(/YYYY|MM|DD|HH24|MI|SS/g, (t) => { order.push(t); return t === 'YYYY' ? '(\\d{4})' : '(\\d{1,2})'; }).replace(/[.\/\- :]/g, '\\D');
      const m = str.match(new RegExp('^' + re));
      if (m) {
        const o = { y: 1970, mo: 1, d: 1, h: 0, mi: 0, s: 0 };
        order.forEach((t, i) => { const v = +m[i + 1]; if (t === 'YYYY') o.y = v; else if (t === 'MM') o.mo = v; else if (t === 'DD') o.d = v; else if (t === 'HH24') o.h = v; else if (t === 'MI') o.mi = v; else o.s = v; });
        return fmtDate(o, order.some(t => t === 'HH24'));
      }
    }
    return null;
  }
  function monthsBetween(a, b) {
    const x = parseDate(a), y = parseDate(b); if (!x || !y) return null;
    return Math.round(((x.y - y.y) * 12 + (x.mo - y.mo) + (x.d - y.d) / 31) * 1e6) / 1e6;
  }
  function addMonths(a, n) {
    const x = parseDate(a); if (!x) return null;
    const t = new Date(Date.UTC(x.y, x.mo - 1 + Math.trunc(n), 1));
    const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
    return fmtDate({ y: t.getUTCFullYear(), mo: t.getUTCMonth() + 1, d: Math.min(x.d, last) }, false);
  }
  function extract(part, v) {
    const d = parseDate(v); if (!d) return null;
    const P = String(part).toUpperCase();
    return { YEAR: d.y, MONTH: d.mo, DAY: d.d, HOUR: d.h, MINUTE: d.mi, SECOND: d.s }[P] ?? null;
  }

  SQ.registerOracle = function (db) {
    const f = (name, fn) => db.create_function(name, fn);
    f('sysdate', () => nowStr());
    f('to_char', (v, fmt) => toChar(v, fmt));
    f('to_date', (s, fmt) => toDate(s, fmt));
    f('to_number', (s) => (s === null ? null : (isNaN(+s) ? null : +s)));
    f('nvl', (a, b) => (a === null || a === undefined ? b : a));
    f('nvl2', (a, b, c) => (a === null || a === undefined ? c : b));
    f('months_between', monthsBetween);
    f('add_months', addMonths);
    f('last_day', (a) => { const x = parseDate(a); if (!x) return null; return fmtDate({ y: x.y, mo: x.mo, d: new Date(Date.UTC(x.y, x.mo, 0)).getUTCDate() }); });
    f('ora_extract', extract);
    f('initcap', (s) => (s === null ? null : String(s).toLowerCase().replace(/(^|[^a-zçğıöşü])([a-zçğıöşü])/g, (m, a, b) => a + b.toUpperCase())));
    f('lpad', (s, n, c) => (s === null ? null : String(s).padStart(n, c === undefined ? ' ' : c).slice(0, n)));
    f('rpad', (s, n, c) => (s === null ? null : String(s).padEnd(n, c === undefined ? ' ' : c).slice(0, n)));
    f('decode', function () {
      const a = Array.from(arguments); const v = a[0];
      for (let i = 1; i + 1 < a.length; i += 2) if (a[i] === v) return a[i + 1];
      return a.length % 2 === 0 ? a[a.length - 1] : null;
    });
    db.run('PRAGMA case_sensitive_like = ON;');
  };

  /* ---------- Sorgu dönüştürücü ---------- */
  function mask(sql) {
    const lits = [];
    const out = sql.replace(/'(?:[^']|'')*'|"(?:[^"]|"")*"|--[^\n]*|\/\*[\s\S]*?\*\//g, (m) => {
      if (m.startsWith('--') || m.startsWith('/*')) return ' ';
      lits.push(m); return '\u0001' + (lits.length - 1) + '\u0002';
    });
    return { out, lits };
  }
  const unmask = (s, lits) => s.replace(/\u0001(\d+)\u0002/g, (m, i) => lits[+i]);
  function matchParen(s, open) { // s[open] === '('
    let d = 0;
    for (let i = open; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')') { d--; if (d === 0) return i; } }
    return -1;
  }
  function splitTop(s) { // üst düzey virgüllerden böl
    const parts = []; let d = 0, last = 0;
    for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '(') d++; else if (c === ')') d--; else if (c === ',' && d === 0) { parts.push(s.slice(last, i)); last = i + 1; } }
    parts.push(s.slice(last)); return parts;
  }
  function rewriteCalls(s, name, fn) {
    const re = new RegExp('\\b' + name + '\\s*\\(', 'i');
    let guard = 0, from = 0;
    while (guard++ < 200) {
      const sub = s.slice(from); const m = sub.match(re); if (!m) break;
      const start = from + m.index; const open = start + m[0].length - 1; const close = matchParen(s, open);
      if (close < 0) break;
      const inner = s.slice(open + 1, close);
      const rep = fn(inner);
      if (rep === null) { from = open + 1; continue; }
      s = s.slice(0, start) + rep + s.slice(close + 1);
      from = start + 1;
    }
    return s;
  }

  SQ.translate = function (sql, lits0) {
    const { out, lits } = lits0 ? { out: sql, lits: lits0 } : mask(sql);
    let s = out;
    const L = (t) => { const m = t.trim().match(/^\u0001(\d+)\u0002$/); return m ? lits[+m[1]].slice(1, -1) : null; };
    s = s.replace(/\bsystimestamp\b|\bsysdate\b(?!\s*\()|\bcurrent_date\b/gi, 'sysdate()');
    s = rewriteCalls(s, 'extract', (inner) => {
      const m = inner.match(/^\s*(year|month|day|hour|minute|second)\s+from\s+([\s\S]+)$/i);
      if (!m) return null;
      return `CAST(ora_extract('${m[1].toUpperCase()}', ${m[2]}) AS INTEGER)`;
    });
    s = rewriteCalls(s, 'to_char', (inner) => {
      const a = splitTop(inner);
      const fmt = a.length > 1 ? L(a[1]) : null;
      const call = `ora_to_char(${a.join(',')})`;
      if (fmt && /^(?:YYYY|YY|MM|DD|HH24|HH|MI|SS|Q|D|DDD)$/i.test(fmt.trim())) return `CAST(${call} AS NUMERIC)`;
      return call;
    }).replace(/\bora_to_char\(/g, 'to_char(');
    s = s.replace(/(=|\bin)\s*(?:any|some)\s*\(/gi, ' IN (').replace(/(<>|!=)\s*all\s*\(/gi, ' NOT IN (');
    s = s.replace(/\bminus\b/gi, 'EXCEPT');
    s = s.replace(/\bfetch\s+first\s+(\d+)\s+rows?\s+only\b/gi, 'LIMIT $1');
    // İç içe aggregate: select min(avg(x)) from ... group by ...  ->  select min(__v) from (select avg(x) as __v from ... group by ...)
    let guard = 0;
    const AG = '(min|max|avg|sum|count)';
    const re = new RegExp('\\bselect\\s+' + AG + '\\s*\\(\\s*' + AG + '\\s*\\(', 'i');
    while (guard++ < 10) {
      const m = s.match(re); if (!m) break;
      const st = m.index; const outerOpen = s.indexOf('(', st + 6);
      const outerClose = matchParen(s, outerOpen); if (outerClose < 0) break;
      const innerExpr = s.slice(outerOpen + 1, outerClose);
      // sorgunun sonu: kapsayan parantez ya da metin sonu
      let d = 0, end = s.length;
      for (let i = outerClose + 1; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')') { if (d === 0) { end = i; break; } d--; } else if (s[i] === ';' && d === 0) { end = i; break; } }
      const rest = s.slice(outerClose + 1, end);
      if (/^\s*,/.test(rest)) break; // yanında başka sütun varsa dokunma
      const rep = `select ${m[1]}(__v) from (select ${innerExpr} as __v ${rest})`;
      s = s.slice(0, st) + rep + s.slice(end);
    }
    return unmask(s, lits);
  };

  /* Türkçe hata açıklamaları */
  SQ.explainError = function (msg) {
    const m = String(msg || '');
    let r;
    if (SQ.lang === 'de') {
      if ((r = m.match(/no such column: ([\w.]+)/i))) return `Es gibt keine Spalte „${r[1]}“. Prüfe Schreibweise und Alias (e., d., j.); mit dem Schema-Button siehst du die Tabellen.`;
      if ((r = m.match(/no such table: ([\w.]+)/i))) return `Es gibt keine Tabelle „${r[1]}“. Öffne das Schema, um die Tabellen dieser Datenbank zu sehen.`;
      if ((r = m.match(/ambiguous column name: ([\w.]+)/i))) return `„${r[1]}“ gibt es in mehreren Tabellen. Setze den Tabellen-Alias davor (z. B. e.${r[1]}).`;
      if ((r = m.match(/near "([^"]*)": syntax error/i))) return `Syntaxfehler bei „${r[1]}“. Prüfe Kommas, Anführungszeichen und die Reihenfolge (SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY).`;
      if (/incomplete input/i.test(m)) return 'Die Abfrage ist unvollständig: Vielleicht fehlt eine schließende Klammer oder ein Anführungszeichen.';
      if (/misuse of aggregate/i.test(m)) return 'Aggregatfunktionen (COUNT, AVG, SUM …) sind in WHERE nicht erlaubt. Für Bedingungen auf Gruppen nimm HAVING.';
      if (/unrecognized token/i.test(m)) return 'Ein Zeichen wurde nicht erkannt. Für Texte einfache Anführungszeichen (\') verwenden.';
      if (/wrong number of arguments/i.test(m)) return 'Eine Funktion hat die falsche Anzahl an Argumenten bekommen.';
      if (/interrupted|timeout/i.test(m)) return 'Die Abfrage dauerte zu lange und wurde gestoppt.';
      return m;
    }
    if (SQ.lang === 'en') {
      if ((r = m.match(/no such column: ([\w.]+)/i))) return `There is no column named “${r[1]}”. Check the spelling and the alias (e., d., j.); use the Schema button to see tables.`;
      if ((r = m.match(/no such table: ([\w.]+)/i))) return `There is no table named “${r[1]}”. Open the schema to see this database’s tables.`;
      if ((r = m.match(/ambiguous column name: ([\w.]+)/i))) return `“${r[1]}” exists in more than one table. Prefix it with a table alias (e.g. e.${r[1]}).`;
      if ((r = m.match(/near "([^"]*)": syntax error/i))) return `Syntax error near “${r[1]}”. Check commas, quotes and keyword order (SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY).`;
      if (/incomplete input/i.test(m)) return 'The query is incomplete: there may be an unclosed parenthesis or quote.';
      if (/misuse of aggregate/i.test(m)) return 'Aggregate functions (COUNT, AVG, SUM...) can’t be used in WHERE. Use HAVING for conditions on groups.';
      if (/unrecognized token/i.test(m)) return 'There is an unrecognized character. Use single quotes (\') for text.';
      if (/wrong number of arguments/i.test(m)) return 'A function received the wrong number of arguments.';
      if (/interrupted|timeout/i.test(m)) return 'The query took too long and was stopped.';
      return m;
    }
    if (/interrupted|timeout/i.test(m)) return 'Sorgu çok uzun sürdü ve durduruldu.';
    if ((r = m.match(/no such column: ([\w.]+)/i))) return `“${r[1]}” adında bir sütun yok. Yazımı ve takma adı (e., d., j.) kontrol et; şemaya bakmak için 📋 düğmesini kullan.`;
    if ((r = m.match(/no such table: ([\w.]+)/i))) return `“${r[1]}” adında bir tablo yok. Bu veritabanının tablolarını görmek için şemayı aç.`;
    if ((r = m.match(/ambiguous column name: ([\w.]+)/i))) return `“${r[1]}” birden fazla tabloda var. Başına tablo takma adını ekle (örn. e.${r[1]}).`;
    if ((r = m.match(/near "([^"]*)": syntax error/i))) return `“${r[1]}” yakınında yazım hatası. Virgülleri, tırnakları ve anahtar kelimelerin sırasını kontrol et (SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY).`;
    if (/incomplete input/i.test(m)) return 'Sorgu yarım kalmış: kapanmamış parantez ya da tırnak olabilir.';
    if (/misuse of aggregate/i.test(m)) return 'Aggregate fonksiyonları (COUNT, AVG, SUM...) WHERE içinde kullanılamaz. Gruplara koşul için HAVING kullan.';
    if (/unrecognized token/i.test(m)) return 'Tanınmayan bir karakter var. Metinler için tek tırnak (\') kullan.';
    if (/wrong number of arguments/i.test(m)) return 'Fonksiyona yanlış sayıda değer verildi.';
    if (/aggregate functions are not allowed in the GROUP BY/i.test(m)) return 'GROUP BY içinde aggregate kullanılamaz.';
    return m;
  };
})(typeof window !== 'undefined' ? window : globalThis);
