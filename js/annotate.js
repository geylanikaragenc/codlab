/* Çözüm notları: örnek çözümlerin satırlarının üstüne, ne işe yaradıklarını anlatan yorum satırları ekler.
   SQL, Python, JavaScript, C#, HTML ve CSS için kural tabanlı; Türkçe, İngilizce ve Almanca. Ağ ya da DOM kullanmaz. */
(function (G) {
  'use strict';
  const NOTE = {};

  /* ---------- SQL biçimlendirici ---------- */
  const FMT_UP = /^(select|from|where|and|or|join|left join|inner join|right join|on|group by|having|order by|limit|union all|union|as|asc|desc|in|is|null|not|like|between|distinct|count|sum|avg|min|max|round|insert into|values|update|set|delete|exists|case|when|then|else|end|over|partition by|create table)\b/i;
  const FMT_CL = ['LEFT JOIN', 'INNER JOIN', 'RIGHT JOIN', 'JOIN', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'UNION ALL', 'UNION', 'SET', 'VALUES'];
  NOTE.format = function (sql) {
    const s = String(sql).replace(/\s+/g, ' ').trim();
    let out = '', i = 0, btw = false; const st = [];
    const ind = () => '  '.repeat(st.filter((x) => x === 's').length);
    const nl = () => { out = out.replace(/ +$/, '') + '\n' + ind(); };
    while (i < s.length) {
      const c = s[i];
      if (c === "'") { let j = i + 1; while (j < s.length && !(s[j] === "'" && s[j + 1] !== "'")) j += s[j] === "'" ? 2 : 1; out += s.slice(i, j + 1); i = j + 1; continue; }
      if (c === '(') { const sub = /^\(\s*select\b/i.test(s.slice(i)); st.push(sub ? 's' : 'f'); out += '('; i++; if (sub) { while (s[i] === ' ') i++; nl(); } continue; }
      if (c === ')') { st.pop(); out += ')'; i++; continue; }
      if (/[A-Za-z_]/.test(c) && (i === 0 || !/[\w.$]/.test(s[i - 1]))) {
        const rest = s.slice(i), m = FMT_UP.exec(rest);
        if (m) {
          const kw = m[0].toUpperCase().replace(/\s+/g, ' ');
          if (st[st.length - 1] !== 'f' && i > 0) {
            if (FMT_CL.includes(kw) && !(kw === 'FROM' && /DELETE\s*$/.test(out))) nl();
            else if (kw === 'AND' || kw === 'OR') { if (btw && kw === 'AND') btw = false; else { nl(); out += '  '; } }
          }
          if (kw === 'BETWEEN') btw = true;
          out += kw; i += m[0].length; continue;
        }
        const w = /^[\w.$]+/.exec(rest)[0]; out += w; i += w.length; continue;
      }
      out += c; i++;
    }
    return out.replace(/\n\s*\n/g, '\n');
  };

  /* ---------- Yardımcılar ---------- */
  const lang = () => { const l = (G.SQ && G.SQ.lang) || 'tr'; return l === 'en' || l === 'de' ? l : 'tr'; };
  // Üst düzey virgüllerden böler (parantez ve tırnak içini korur)
  function splitTop(s, sep) {
    const out = []; let d = 0, q = null, cur = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { cur += c; if (c === q) q = null; continue; }
      if (c === "'" || c === '"') { q = c; cur += c; continue; }
      if (c === '(' || c === '[' || c === '{') d++;
      if (c === ')' || c === ']' || c === '}') d--;
      if (c === (sep || ',') && d === 0) { out.push(cur.trim()); cur = ''; continue; }
      cur += c;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  const short = (s, n) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length > (n || 46) ? s.slice(0, (n || 46) - 1) + '…' : s; };
  const bare = (x) => String(x).replace(/^\w+\./, '');

  /* ---------- SQL ---------- */
  const SQ_T = {
    tr: {
      all: 'tüm sütunlar', cnt: 'satır sayısı', cntd: (x) => `farklı ${x} sayısı`, sum: (x) => `${x} toplamı`, avg: (x) => `${x} ortalaması`, max: (x) => `en büyük ${x}`, min: (x) => `en küçük ${x}`,
      rank: 'sıra numarası (DENSE_RANK: eşitlere aynı sıra)', rounded: ' (yuvarlanmış)',
      select: (l, d) => `Sonuçta gösterilecek: ${l}${d ? ' (tekrarlar atılır)' : ''}`, sub: 'Alt sorgu: ',
      from: (t, a) => `Veri ${t} tablosundan okunur${a ? ` (kısa adı: ${a})` : ''}`, fromSub: 'Aşağıdaki alt sorgunun sonucu tablo gibi kullanılır',
      fromMany: (t) => `${t} tabloları koşulsuz birleşir (her satır her satırla eşleşir)`,
      join: (t, a, on) => `${t} tablosu bağlanır${a ? ` (kısa adı: ${a})` : ''}: ${on} eşleşen satırlar yan yana gelir`,
      ljoin: (t, a, on) => `${t} tablosu bağlanır (${on}); eşi olmayan satırlar da kalır, onların sütunları boş (NULL) gelir`,
      where: (c) => `Yalnızca şu satırlar kalır: ${c}`, and: (c) => `ve ${c}`, or: (c) => `ya da ${c}`,
      group: (g) => `Aynı ${g} değerine sahip satırlar tek grupta toplanır; sayma ve toplama her grup için ayrı yapılır`,
      having: (c) => `Gruplar süzülür: ${c}`, order: (o) => `Sıralama: ${o}`, desc: (x) => `${x} büyükten küçüğe`, asc: (x) => `${x} küçükten büyüğe`, cntDesc: 'en çok satırı olan grup en üstte', cntAsc: 'en az satırı olan grup en üstte',
      lim1: 'Yalnızca en üstteki satır alınır', lim: (n) => `İlk ${n} satır alınır`, union: 'Üstteki ve alttaki sorgunun sonuçları alt alta birleştirilir', unionAll: 'İki sonuç tekrarlar atılmadan alt alta eklenir',
      insert: (t) => `${t} tablosuna yeni satır eklenir`, values: 'Eklenecek değerler (sütun sırasıyla)', update: (t) => `${t} tablosundaki satırlar değiştirilir`, set: (x) => `Yeni değer: ${x}`, del: 'Satır silme işlemi', delFrom: (t) => `${t} tablosundan satır silinir`, create: (t) => `${t} adında yeni bir tablo oluşturulur`,
      isnull: (x) => `${x} boş (NULL) olanlar`, notnull: (x) => `${x} dolu olanlar`, eqSub: (x) => `${x}, alt sorgunun bulduğu değere eşit olanlar`, inSub: (x) => `${x}, alt sorgunun listesinde olanlar`, notInSub: (x) => `${x}, alt sorgunun listesinde olmayanlar`,
      inList: (x, l) => `${x} şunlardan biri olanlar: ${l}`, notInList: (x, l) => `${x} şunlardan hiçbiri olmayanlar: ${l}`,
      starts: (x, p) => `${x} '${p}' ile başlayanlar`, ends: (x, p) => `${x} '${p}' ile bitenler`, contains: (x, p) => `${x} içinde '${p}' geçenler`, like: (x, p) => `${x} '${p}' kalıbına uyanlar`,
      between: (x, a, b) => `${x} ${a} ile ${b} arasında olanlar (ikisi dahil)`, eq: (x, y) => `${x} = ${y} olanlar`, ne: (x, y) => `${x}, ${y} olmayanlar`, lt: (x, y) => `${x}, ${y} değerinden küçük olanlar`, gt: (x, y) => `${x}, ${y} değerinden büyük olanlar`, le: (x, y) => `${x}, ${y} veya daha küçük olanlar`, ge: (x, y) => `${x}, ${y} veya daha büyük olanlar`,
      hour: (x) => `${x} saatinin`, exists: 'alt sorgu en az bir satır bulursa', notExists: 'alt sorgu hiç satır bulmazsa'
    },
    en: {
      all: 'all columns', cnt: 'the number of rows', cntd: (x) => `the number of different ${x}`, sum: (x) => `the total of ${x}`, avg: (x) => `the average ${x}`, max: (x) => `the largest ${x}`, min: (x) => `the smallest ${x}`,
      rank: 'a rank number (DENSE_RANK: ties share a rank)', rounded: ' (rounded)',
      select: (l, d) => `Show in the result: ${l}${d ? ' (duplicates removed)' : ''}`, sub: 'Subquery: ',
      from: (t, a) => `Read data from the ${t} table${a ? ` (short name: ${a})` : ''}`, fromSub: 'Use the result of the subquery below as a table',
      fromMany: (t) => `Combine the ${t} tables with no condition (every row pairs with every row)`,
      join: (t, a, on) => `Join the ${t} table${a ? ` (short name: ${a})` : ''}: rows where ${on} are put side by side`,
      ljoin: (t, a, on) => `Join the ${t} table (${on}); rows without a match stay too, with empty (NULL) columns`,
      where: (c) => `Keep only rows where ${c}`, and: (c) => `and ${c}`, or: (c) => `or ${c}`,
      group: (g) => `Rows with the same ${g} form one group; counting and totals are done per group`,
      having: (c) => `Keep only groups where ${c}`, order: (o) => `Sort by ${o}`, desc: (x) => `${x}, largest first`, asc: (x) => `${x}, smallest first`, cntDesc: 'the biggest group first', cntAsc: 'the smallest group first',
      lim1: 'Take only the top row', lim: (n) => `Take the first ${n} rows`, union: 'Stack the results of the queries above and below', unionAll: 'Stack both results without removing duplicates',
      insert: (t) => `Add a new row to the ${t} table`, values: 'The values to add (in column order)', update: (t) => `Change rows in the ${t} table`, set: (x) => `New value: ${x}`, del: 'Delete rows', delFrom: (t) => `Delete rows from the ${t} table`, create: (t) => `Create a new table called ${t}`,
      isnull: (x) => `${x} is empty (NULL)`, notnull: (x) => `${x} is filled in`, eqSub: (x) => `${x} equals the value the subquery finds`, inSub: (x) => `${x} is in the subquery's list`, notInSub: (x) => `${x} is not in the subquery's list`,
      inList: (x, l) => `${x} is one of: ${l}`, notInList: (x, l) => `${x} is none of: ${l}`,
      starts: (x, p) => `${x} starts with '${p}'`, ends: (x, p) => `${x} ends with '${p}'`, contains: (x, p) => `${x} contains '${p}'`, like: (x, p) => `${x} matches '${p}'`,
      between: (x, a, b) => `${x} is between ${a} and ${b} (inclusive)`, eq: (x, y) => `${x} = ${y}`, ne: (x, y) => `${x} is not ${y}`, lt: (x, y) => `${x} is less than ${y}`, gt: (x, y) => `${x} is greater than ${y}`, le: (x, y) => `${x} is at most ${y}`, ge: (x, y) => `${x} is at least ${y}`,
      hour: (x) => `the hour of ${x}`, exists: 'the subquery finds at least one row', notExists: 'the subquery finds no rows'
    },
    de: {
      all: 'alle Spalten', cnt: 'die Anzahl der Zeilen', cntd: (x) => `die Anzahl verschiedener ${x}`, sum: (x) => `die Summe von ${x}`, avg: (x) => `der Durchschnitt von ${x}`, max: (x) => `der größte Wert von ${x}`, min: (x) => `der kleinste Wert von ${x}`,
      rank: 'eine Rangnummer (DENSE_RANK: gleiche Werte, gleicher Rang)', rounded: ' (gerundet)',
      select: (l, d) => `Im Ergebnis anzeigen: ${l}${d ? ' (ohne Duplikate)' : ''}`, sub: 'Unterabfrage: ',
      from: (t, a) => `Daten aus der Tabelle ${t} lesen${a ? ` (Kurzname: ${a})` : ''}`, fromSub: 'Das Ergebnis der Unterabfrage unten wie eine Tabelle verwenden',
      fromMany: (t) => `Die Tabellen ${t} ohne Bedingung verbinden (jede Zeile mit jeder Zeile)`,
      join: (t, a, on) => `Tabelle ${t} verbinden${a ? ` (Kurzname: ${a})` : ''}: Zeilen mit ${on} kommen nebeneinander`,
      ljoin: (t, a, on) => `Tabelle ${t} verbinden (${on}); Zeilen ohne Treffer bleiben, ihre Spalten sind leer (NULL)`,
      where: (c) => `Nur Zeilen behalten, in denen ${c}`, and: (c) => `und ${c}`, or: (c) => `oder ${c}`,
      group: (g) => `Zeilen mit gleichem ${g} bilden eine Gruppe; Zählen und Summen gelten je Gruppe`,
      having: (c) => `Nur Gruppen behalten, in denen ${c}`, order: (o) => `Sortieren nach ${o}`, desc: (x) => `${x}, größte zuerst`, asc: (x) => `${x}, kleinste zuerst`, cntDesc: 'größte Gruppe zuerst', cntAsc: 'kleinste Gruppe zuerst',
      lim1: 'Nur die oberste Zeile nehmen', lim: (n) => `Die ersten ${n} Zeilen nehmen`, union: 'Die Ergebnisse der Abfragen darüber und darunter untereinander setzen', unionAll: 'Beide Ergebnisse ohne Entfernen von Duplikaten untereinander setzen',
      insert: (t) => `Eine neue Zeile in die Tabelle ${t} einfügen`, values: 'Die einzufügenden Werte (in Spaltenreihenfolge)', update: (t) => `Zeilen der Tabelle ${t} ändern`, set: (x) => `Neuer Wert: ${x}`, del: 'Zeilen löschen', delFrom: (t) => `Zeilen aus der Tabelle ${t} löschen`, create: (t) => `Eine neue Tabelle ${t} anlegen`,
      isnull: (x) => `${x} leer (NULL) ist`, notnull: (x) => `${x} ausgefüllt ist`, eqSub: (x) => `${x} dem Wert der Unterabfrage entspricht`, inSub: (x) => `${x} in der Liste der Unterabfrage steht`, notInSub: (x) => `${x} nicht in der Liste der Unterabfrage steht`,
      inList: (x, l) => `${x} einer dieser Werte ist: ${l}`, notInList: (x, l) => `${x} keiner dieser Werte ist: ${l}`,
      starts: (x, p) => `${x} mit '${p}' beginnt`, ends: (x, p) => `${x} auf '${p}' endet`, contains: (x, p) => `${x} '${p}' enthält`, like: (x, p) => `${x} zum Muster '${p}' passt`,
      between: (x, a, b) => `${x} zwischen ${a} und ${b} liegt (einschließlich)`, eq: (x, y) => `${x} = ${y} ist`, ne: (x, y) => `${x} nicht ${y} ist`, lt: (x, y) => `${x} kleiner als ${y} ist`, gt: (x, y) => `${x} größer als ${y} ist`, le: (x, y) => `${x} höchstens ${y} ist`, ge: (x, y) => `${x} mindestens ${y} ist`,
      hour: (x) => `die Stunde von ${x}`, exists: 'die Unterabfrage mindestens eine Zeile findet', notExists: 'die Unterabfrage keine Zeile findet'
    }
  };

  function sqlExpr(x, T) {
    x = String(x).trim();
    const h = /^TO_CHAR\(\s*([\w.]+)\s*,\s*'hh24'\s*\)$/i.exec(x) || /^STRFTIME\(\s*'%H'\s*,\s*([\w.]+)\s*\)$/i.exec(x);
    if (h) return T.hour(bare(h[1]));
    return short(x, 40);
  }
  function sqlItem(it, T) {
    const as = /^(.*?)\s+(?:AS\s+)?([A-Za-z_]\w*)$/i.exec(it);
    let core = it, alias = null;
    if (as && !/^(DESC|ASC)$/i.test(as[2]) && /[()*\s]/.test(as[1]) && !/^(COUNT|SUM|AVG|MAX|MIN|ROUND)$/i.test(as[2])) { core = as[1]; alias = as[2]; }
    let m;
    const R = /^ROUND\((.*),\s*\d+\)$|^ROUND\((.*)\)$/i.exec(core);
    if (R) return sqlItem(R[1] || R[2], T) + T.rounded;
    if (core === '*') return T.all;
    if (/^COUNT\(\s*\*\s*\)$/i.test(core)) return T.cnt;
    if ((m = /^COUNT\(\s*DISTINCT\s+(.*)\)$/i.exec(core))) return T.cntd(bare(m[1]));
    if ((m = /^COUNT\((.*)\)$/i.exec(core))) return T.cnt;
    if ((m = /^(SUM|AVG|MAX|MIN)\((.*)\)$/i.exec(core))) return T[m[1].toLowerCase()](short(bare(m[2]), 34));
    if (/DENSE_RANK|RANK\(|ROW_NUMBER/i.test(core)) return T.rank + (alias ? ` → ${alias}` : '');
    if (alias) return alias;
    return short(bare(core), 34);
  }
  function sqlCond(c, T) {
    c = c.trim().replace(/^\(+\s*$/, '');
    let m;
    if ((m = /^NOT EXISTS\b/i.exec(c))) return T.notExists;
    if ((m = /^EXISTS\b/i.exec(c))) return T.exists;
    if ((m = /^(.+?)\s+IS\s+NOT\s+NULL$/i.exec(c))) return T.notnull(sqlExpr(m[1], T));
    if ((m = /^(.+?)\s+IS\s+NULL$/i.exec(c))) return T.isnull(sqlExpr(m[1], T));
    if ((m = /^(.+?)\s+NOT\s+IN\s*\(\s*$/i.exec(c)) || (m = /^(.+?)\s+NOT\s+IN\s*\(\s*SELECT/i.exec(c))) return T.notInSub(sqlExpr(m[1], T));
    if ((m = /^(.+?)\s+IN\s*\(\s*$/i.exec(c)) || (m = /^(.+?)\s+IN\s*\(\s*SELECT/i.exec(c))) return T.inSub(sqlExpr(m[1], T));
    if ((m = /^(.+?)\s+NOT\s+IN\s*\((.*)\)$/i.exec(c))) return T.notInList(sqlExpr(m[1], T), short(m[2], 40));
    if ((m = /^(.+?)\s+IN\s*\((.*)\)$/i.exec(c))) return T.inList(sqlExpr(m[1], T), short(m[2], 40));
    if ((m = /^(.+?)\s+(?:NOT\s+)?LIKE\s+'(.*)'$/i.exec(c))) {
      const x = sqlExpr(m[1], T), p = m[2], core = p.replace(/^%|%$/g, '');
      if (/[%_]/.test(core)) return T.like(x, p);
      if (p.endsWith('%') && !p.startsWith('%')) return T.starts(x, core);
      if (p.startsWith('%') && !p.endsWith('%')) return T.ends(x, core);
      if (p.startsWith('%') && p.endsWith('%')) return T.contains(x, core);
      return T.like(x, p);
    }
    if ((m = /^(.+?)\s+BETWEEN\s+(.+?)\s+AND\s+(.+)$/i.exec(c))) return T.between(sqlExpr(m[1], T), m[2], m[3]);
    if ((m = /^(.+?)\s*(<>|!=|<=|>=|=|<|>)\s*\(\s*$/.exec(c)) || (m = /^(.+?)\s*(<>|!=|<=|>=|=|<|>)\s*\(\s*SELECT/i.exec(c))) return m[2] === '=' ? T.eqSub(sqlExpr(m[1], T)) : T.where ? `${sqlExpr(m[1], T)} ${m[2]} (…)` : '';
    if ((m = /^(.+?)\s*(<>|!=|<=|>=|=|<|>)\s*(.+)$/.exec(c))) {
      const x = sqlExpr(m[1], T), y = short(m[3], 34);
      return { '=': T.eq, '<>': T.ne, '!=': T.ne, '<': T.lt, '>': T.gt, '<=': T.le, '>=': T.ge }[m[2]](x, y);
    }
    return short(c, 50);
  }
  function sqlLine(line, depth, T) {
    let t = line.trim(), m;
    if (!t || /^\)+;?$/.test(t)) return null;
    let bal = (t.match(/\(/g) || []).length - (t.match(/\)/g) || []).length;
    while (bal < 0 && /\)$/.test(t)) { t = t.slice(0, -1).trim(); bal++; }
    const pre = depth > 0 ? T.sub : '';
    if ((m = /^SELECT\s+(DISTINCT\s+)?(.*)$/i.exec(t))) {
      const items = splitTop(m[2].replace(/\s*\($/, ''));
      return pre + T.select(items.map((x) => sqlItem(x, T)).join(', '), !!m[1]);
    }
    if (/^SELECT$/i.test(t)) return pre + T.select('…', false);
    if ((m = /^FROM\s*\($/i.exec(t))) return T.fromSub;
    if ((m = /^FROM\s+(.*)$/i.exec(t))) {
      const parts = splitTop(m[1]);
      if (parts.length > 1) return T.fromMany(parts.map((p) => p.split(/\s+/)[0]).join(', '));
      const w = parts[0].split(/\s+/); return T.from(w[0], w[w.length - 1] !== w[0] && !/^\(/.test(w[w.length - 1]) ? w[w.length - 1].replace(/\)+$/, '') : null);
    }
    if ((m = /^(LEFT |INNER |RIGHT )?JOIN\s+(\w+)(?:\s+(?:AS\s+)?(\w+))?\s+ON\s+(.*)$/i.exec(t))) {
      const on = short(m[4], 44), al = m[3] && !/^ON$/i.test(m[3]) ? m[3] : null;
      return /LEFT|RIGHT/i.test(m[1] || '') ? T.ljoin(m[2], al, on) : T.join(m[2], al, on);
    }
    if ((m = /^WHERE\s+(.*)$/i.exec(t))) return T.where(sqlCond(m[1], T));
    if ((m = /^AND\s+(.*)$/i.exec(t))) return T.and(sqlCond(m[1], T));
    if ((m = /^OR\s+(.*)$/i.exec(t))) return T.or(sqlCond(m[1], T));
    if ((m = /^GROUP BY\s+(.*)$/i.exec(t))) return T.group(splitTop(m[1]).map(bare).join(', '));
    if ((m = /^HAVING\s+(.*)$/i.exec(t))) return T.having(sqlCond(m[1].replace(/COUNT\(\*\)/i, T.cnt), T));
    if ((m = /^ORDER BY\s+(.*)$/i.exec(t))) {
      return T.order(splitTop(m[1]).map((it) => {
        const d = /\s+DESC$/i.test(it), core = it.replace(/\s+(DESC|ASC)$/i, '');
        if (/^COUNT\(\*\)$/i.test(core)) return d ? T.cntDesc : T.cntAsc;
        const n = sqlItem(core, T);
        return d ? T.desc(n) : T.asc(n);
      }).join('; '));
    }
    if ((m = /^LIMIT\s+(\d+)/i.exec(t))) return m[1] === '1' ? T.lim1 : T.lim(m[1]);
    if (/^UNION ALL$/i.test(t)) return T.unionAll;
    if (/^UNION$/i.test(t)) return T.union;
    if ((m = /^INSERT INTO\s+(\w+)/i.exec(t))) return T.insert(m[1]);
    if (/^VALUES\b/i.test(t)) return T.values;
    if ((m = /^UPDATE\s+(\w+)/i.exec(t))) return T.update(m[1]);
    if ((m = /^SET\s+(.*)$/i.exec(t))) return T.set(short(m[1], 50));
    if ((m = /^DELETE\s+FROM\s+(\w+)/i.exec(t))) return T.delFrom(m[1]);
    if (/^DELETE$/i.test(t)) return T.del;
    if ((m = /^CREATE TABLE\s+(\w+)/i.exec(t))) return T.create(m[1]);
    return null;
  }
  NOTE.sql = function (sql, L) {
    const T = SQ_T[L || lang()];
    const f = /\n/.test(String(sql).trim()) && !/^\s*(--|\/\*)/m.test(sql) ? String(sql).trim() : NOTE.format(sql);
    const lines = f.split('\n'); const out = [];
    for (const line of lines) {
      const indent = /^\s*/.exec(line)[0];
      const depth = Math.floor(indent.replace(/  (AND|OR)/, '').length / 2);
      const c = /^\s*--/.test(line) ? null : sqlLine(line, /^\s*(AND|OR)\b/i.test(line) ? Math.max(0, (indent.length - 2) / 2) : depth, T);
      if (c) out.push(`${indent}-- ${c}`);
      out.push(line);
    }
    return out.join('\n');
  };

  /* ---------- Satır kurallı diller ---------- */
  const W = {
    tr: {
      print: 'Ekrana yazar', printF: 'Değerleri metnin içine yerleştirip ekrana yazar', printSame: 'Aynı satıra yazar (alt satıra geçmez)', input: (v) => `Kullanıcıdan metin okur, ${v} değişkenine koyar`, inputInt: (v) => `Kullanıcıdan sayı okur, ${v} değişkenine koyar`,
      import: (m) => `${m} modülünü kullanıma alır`, init: 'Nesne oluşturulurken çalışır; başlangıç değerlerini ayarlar', def: (f, a) => `${f} adında bir fonksiyon tanımlar${a ? ` (girdileri: ${a})` : ''}`, method: (f, a) => `${f} metodunu tanımlar${a ? ` (girdileri: ${a})` : ''}`,
      cls: (c, b) => `${c} adında bir sınıf (nesne kalıbı) tanımlar${b ? `; ${b} sınıfının özelliklerini devralır` : ''}`, ret: 'Sonucu fonksiyonu çağıran yere geri verir', retEmpty: 'Fonksiyondan hemen çıkar',
      range1: (v, n) => `${v} için 0'dan ${n} - 1'e kadar her sayıda tekrarlar`, range2: (v, a, b) => `${v} için ${a}'den ${b} - 1'e kadar her sayıda tekrarlar`, range3: (v, a, b, s) => `${v} için ${a}'den başlayıp ${s} adımla ${b}'ye kadar tekrarlar`,
      forIn: (v, c) => `${c} içindeki her öğe için tekrarlar (öğe: ${v})`, forKey: (v, c) => `${c} içindeki her anahtar için tekrarlar (anahtar: ${v})`,
      forC: (v, a, b, inc) => `${v} ${a}'dan başlayıp ${b} koşulu doğru oldukça ${inc ? 'birer artarak' : 'değişerek'} tekrarlar`,
      whileL: (c) => `${c} doğru olduğu sürece tekrarlar`, ifL: (c) => `Koşul: ${c} doğruysa bu blok çalışır`, elif: (c) => `Önceki koşul tutmadıysa ve ${c} doğruysa`, elseL: 'Üstteki koşul tutmadıysa bu blok çalışır',
      tryL: 'Hata çıkabilecek kodu dener', except: (e) => `Hata${e ? ` (${e})` : ''} olursa program durmaz, bu blok çalışır`, raise: (e) => `Bilerek hata${e ? ` (${e})` : ''} fırlatır`, brk: 'Döngüden hemen çıkar', cont: 'Döngünün bu turunu atlayıp sonrakine geçer',
      switchL: (x) => `${x} değerine göre doğru durumu seçer`, caseL: (v) => `Değer ${v} ise`, deflt: 'Hiçbir durum tutmazsa',
      append: (l) => `${l} listesinin sonuna yeni öğe ekler`, remove: (l) => `${l} listesinden öğe çıkarır`, sort: (l) => `${l} listesini sıralar`, forEach: (l) => `${l} içindeki her öğe için verilen işi yapar`,
      map: (l) => `${l} içindeki her öğeyi dönüştürüp yeni dizi yapar`, filter: (l) => `${l} içinden koşula uyanları seçer`, reduce: (l) => `${l} içindeki değerleri tek bir sonuçta toplar`, join: (l) => `${l} öğelerini aradaki ayraçla birleştirip metin yapar`,
      mapSet: (m) => `${m} sözlüğüne anahtar-değer ekler`, inc: (v, x) => `${v} değerini ${x} artırır`, dec: (v, x) => `${v} değerini ${x} azaltır`, inc1: (v) => `${v} değerini 1 artırır`, dec1: (v) => `${v} değerini 1 azaltır`,
      list: (v) => `${v} adında bir liste oluşturur`, dict: (v) => `${v} adında bir sözlük (anahtar → değer) oluşturur`, obj: (v) => `${v} adında bir nesne oluşturur`, newObj: (v, c) => `${c} sınıfından yeni bir nesne oluşturur, ${v} değişkenine koyar`,
      selfAttr: (a) => `Nesnenin ${a} özelliğini ayarlar`, assign: (v) => `${v} değişkenine değer verir`, multi: 'Birden çok değişkene aynı anda değer verir', constL: (v) => `Değişmeyecek ${v} sabitini tanımlar`, letL: (v) => `${v} değişkenini tanımlar`,
      call: (o, m) => `${o} nesnesinin ${m} metodunu çalıştırır`, fn: (f) => `${f} fonksiyonunu çalıştırır`, arrow: (f) => `${f} adında kısa bir fonksiyon (ok fonksiyonu) tanımlar`,
      ctor: 'Nesne oluşturulurken çalışır; başlangıç değerlerini ayarlar', main: 'Program buradan çalışmaya başlar', using: (u) => `${u} kütüphanesini kullanıma alır`, prop: (p, t) => `${p} özelliği (${t}): okunup değiştirilebilir`,
      typed: (t, v) => `${t} türünde ${v} değişkenini tanımlar`, varL: (v) => `${v} değişkenini tanımlar (türünü değerden anlar)`, parse: 'Metni sayıya çevirir', readLine: (v) => `Kullanıcının yazdığı satırı okur, ${v} değişkenine koyar`,
      arr: (v) => `${v} adında bir dizi oluşturur`, listOf: (v, t) => `${t} türünde öğeler tutan ${v} listesini oluşturur`, linq: (v) => `${v} için listeyi sorgular (LINQ)`, query: 'Sayfadaki öğeyi bulur', click: 'Öğeye tıklanınca çalışacak kodu bağlar', text: 'Öğenin yazısını değiştirir', throwL: 'Bilerek hata fırlatır'
    },
    en: {
      print: 'Print to the screen', printF: 'Put values into the text and print it', printSame: 'Print on the same line (no line break)', input: (v) => `Read text from the user into ${v}`, inputInt: (v) => `Read a number from the user into ${v}`,
      import: (m) => `Load the ${m} module`, init: 'Runs when an object is created; sets its starting values', def: (f, a) => `Define a function called ${f}${a ? ` (inputs: ${a})` : ''}`, method: (f, a) => `Define the ${f} method${a ? ` (inputs: ${a})` : ''}`,
      cls: (c, b) => `Define a class (object blueprint) called ${c}${b ? `; it inherits from ${b}` : ''}`, ret: 'Send the result back to the caller', retEmpty: 'Leave the function right away',
      range1: (v, n) => `Repeat for each ${v} from 0 to ${n} - 1`, range2: (v, a, b) => `Repeat for each ${v} from ${a} to ${b} - 1`, range3: (v, a, b, s) => `Repeat for ${v} from ${a} towards ${b} in steps of ${s}`,
      forIn: (v, c) => `Repeat for every item in ${c} (item: ${v})`, forKey: (v, c) => `Repeat for every key in ${c} (key: ${v})`,
      forC: (v, a, b, inc) => `Start ${v} at ${a} and repeat while ${b}${inc ? ', adding 1 each time' : ''}`,
      whileL: (c) => `Repeat as long as ${c}`, ifL: (c) => `If ${c}, run this block`, elif: (c) => `Otherwise, if ${c}`, elseL: 'If the condition above doesn’t hold, run this block',
      tryL: 'Try code that might fail', except: (e) => `If an error${e ? ` (${e})` : ''} happens, run this block instead of crashing`, raise: (e) => `Raise an error${e ? ` (${e})` : ''} on purpose`, brk: 'Leave the loop right away', cont: 'Skip to the next round of the loop',
      switchL: (x) => `Pick the matching case for ${x}`, caseL: (v) => `If the value is ${v}`, deflt: 'If no case matches',
      append: (l) => `Add a new item to the end of ${l}`, remove: (l) => `Remove an item from ${l}`, sort: (l) => `Sort ${l}`, forEach: (l) => `Do the given work for each item in ${l}`,
      map: (l) => `Turn each item of ${l} into a new value`, filter: (l) => `Keep the items of ${l} that pass the test`, reduce: (l) => `Combine the values of ${l} into one result`, join: (l) => `Join the items of ${l} into one text`,
      mapSet: (m) => `Add a key-value pair to ${m}`, inc: (v, x) => `Increase ${v} by ${x}`, dec: (v, x) => `Decrease ${v} by ${x}`, inc1: (v) => `Increase ${v} by 1`, dec1: (v) => `Decrease ${v} by 1`,
      list: (v) => `Create a list called ${v}`, dict: (v) => `Create a dictionary (key → value) called ${v}`, obj: (v) => `Create an object called ${v}`, newObj: (v, c) => `Create a new ${c} object and store it in ${v}`,
      selfAttr: (a) => `Set the object's ${a} property`, assign: (v) => `Give ${v} a value`, multi: 'Give several variables values at once', constL: (v) => `Define the constant ${v}`, letL: (v) => `Define the variable ${v}`,
      call: (o, m) => `Run the ${m} method of ${o}`, fn: (f) => `Run the ${f} function`, arrow: (f) => `Define a short (arrow) function called ${f}`,
      ctor: 'Runs when an object is created; sets its starting values', main: 'The program starts here', using: (u) => `Use the ${u} library`, prop: (p, t) => `The ${p} property (${t}): can be read and changed`,
      typed: (t, v) => `Define ${v} of type ${t}`, varL: (v) => `Define ${v} (type taken from the value)`, parse: 'Turn text into a number', readLine: (v) => `Read the line the user types into ${v}`,
      arr: (v) => `Create an array called ${v}`, listOf: (v, t) => `Create ${v}, a list of ${t} items`, linq: (v) => `Query the list for ${v} (LINQ)`, query: 'Find an element on the page', click: 'Run code when the element is clicked', text: 'Change the text of the element', throwL: 'Throw an error on purpose'
    },
    de: {
      print: 'Auf dem Bildschirm ausgeben', printF: 'Werte in den Text einsetzen und ausgeben', printSame: 'In derselben Zeile ausgeben (ohne Zeilenumbruch)', input: (v) => `Text vom Benutzer in ${v} einlesen`, inputInt: (v) => `Eine Zahl vom Benutzer in ${v} einlesen`,
      import: (m) => `Das Modul ${m} laden`, init: 'Läuft beim Erzeugen eines Objekts; setzt die Startwerte', def: (f, a) => `Eine Funktion ${f} definieren${a ? ` (Eingaben: ${a})` : ''}`, method: (f, a) => `Die Methode ${f} definieren${a ? ` (Eingaben: ${a})` : ''}`,
      cls: (c, b) => `Eine Klasse (Bauplan für Objekte) ${c} definieren${b ? `; sie erbt von ${b}` : ''}`, ret: 'Das Ergebnis an den Aufrufer zurückgeben', retEmpty: 'Die Funktion sofort verlassen',
      range1: (v, n) => `Für jedes ${v} von 0 bis ${n} - 1 wiederholen`, range2: (v, a, b) => `Für jedes ${v} von ${a} bis ${b} - 1 wiederholen`, range3: (v, a, b, s) => `${v} von ${a} bis ${b} in Schritten von ${s} durchlaufen`,
      forIn: (v, c) => `Für jedes Element in ${c} wiederholen (Element: ${v})`, forKey: (v, c) => `Für jeden Schlüssel in ${c} wiederholen (Schlüssel: ${v})`,
      forC: (v, a, b, inc) => `${v} bei ${a} beginnen und wiederholen, solange ${b}${inc ? ', jedes Mal um 1 erhöhen' : ''}`,
      whileL: (c) => `Wiederholen, solange ${c}`, ifL: (c) => `Wenn ${c}, diesen Block ausführen`, elif: (c) => `Sonst, wenn ${c}`, elseL: 'Wenn die Bedingung oben nicht zutrifft, diesen Block ausführen',
      tryL: 'Code versuchen, der fehlschlagen kann', except: (e) => `Bei einem Fehler${e ? ` (${e})` : ''} diesen Block ausführen statt abzustürzen`, raise: (e) => `Absichtlich einen Fehler${e ? ` (${e})` : ''} auslösen`, brk: 'Die Schleife sofort verlassen', cont: 'Zur nächsten Runde der Schleife springen',
      switchL: (x) => `Den passenden Fall für ${x} wählen`, caseL: (v) => `Wenn der Wert ${v} ist`, deflt: 'Wenn kein Fall passt',
      append: (l) => `Ein neues Element ans Ende von ${l} anhängen`, remove: (l) => `Ein Element aus ${l} entfernen`, sort: (l) => `${l} sortieren`, forEach: (l) => `Für jedes Element von ${l} die Aufgabe ausführen`,
      map: (l) => `Jedes Element von ${l} in einen neuen Wert umwandeln`, filter: (l) => `Die Elemente von ${l} behalten, die den Test bestehen`, reduce: (l) => `Die Werte von ${l} zu einem Ergebnis zusammenfassen`, join: (l) => `Die Elemente von ${l} zu einem Text verbinden`,
      mapSet: (m) => `Ein Schlüssel-Wert-Paar zu ${m} hinzufügen`, inc: (v, x) => `${v} um ${x} erhöhen`, dec: (v, x) => `${v} um ${x} verringern`, inc1: (v) => `${v} um 1 erhöhen`, dec1: (v) => `${v} um 1 verringern`,
      list: (v) => `Eine Liste ${v} anlegen`, dict: (v) => `Ein Wörterbuch (Schlüssel → Wert) ${v} anlegen`, obj: (v) => `Ein Objekt ${v} anlegen`, newObj: (v, c) => `Ein neues ${c}-Objekt erzeugen und in ${v} speichern`,
      selfAttr: (a) => `Die Eigenschaft ${a} des Objekts setzen`, assign: (v) => `${v} einen Wert geben`, multi: 'Mehreren Variablen gleichzeitig Werte geben', constL: (v) => `Die Konstante ${v} definieren`, letL: (v) => `Die Variable ${v} definieren`,
      call: (o, m) => `Die Methode ${m} von ${o} ausführen`, fn: (f) => `Die Funktion ${f} ausführen`, arrow: (f) => `Eine kurze Pfeilfunktion ${f} definieren`,
      ctor: 'Läuft beim Erzeugen eines Objekts; setzt die Startwerte', main: 'Hier startet das Programm', using: (u) => `Die Bibliothek ${u} verwenden`, prop: (p, t) => `Die Eigenschaft ${p} (${t}): lesbar und änderbar`,
      typed: (t, v) => `${v} vom Typ ${t} definieren`, varL: (v) => `${v} definieren (Typ ergibt sich aus dem Wert)`, parse: 'Text in eine Zahl umwandeln', readLine: (v) => `Die eingegebene Zeile in ${v} einlesen`,
      arr: (v) => `Ein Array ${v} anlegen`, listOf: (v, t) => `Die Liste ${v} mit Elementen vom Typ ${t} anlegen`, linq: (v) => `Die Liste für ${v} abfragen (LINQ)`, query: 'Ein Element auf der Seite finden', click: 'Code beim Klick auf das Element ausführen', text: 'Den Text des Elements ändern', throwL: 'Absichtlich einen Fehler auslösen'
    }
  };
  const cut = (s) => short(String(s).replace(/:$/, '').trim(), 38);
  // "if (" gibi bir başlangıçtan sonra dengeli parantez içini döndürür
  const parenArg = (t, kw) => { const m = new RegExp('^' + kw + '\\s*\\(').exec(t); if (!m) return null; let d = 1, i = m[0].length, q = null; for (; i < t.length; i++) { const c = t[i]; if (q) { if (c === q) q = null; continue; } if (c === '"' || c === "'" || c === '`') { q = c; continue; } if (c === '(') d++; else if (c === ')' && --d === 0) return t.slice(m[0].length, i); } return t.slice(m[0].length); };

  function pyLine(t, M) {
    let m;
    if (/^#/.test(t)) return null;
    if ((m = /^(?:import\s+([\w.]+)|from\s+([\w.]+)\s+import)/.exec(t))) return M.import(m[1] || m[2]);
    if (/^def __init__\(/.test(t)) return M.init;
    if ((m = /^def\s+(\w+)\((.*)\)\s*:/.exec(t))) { const a = m[2].split(',').map((x) => x.trim()).filter((x) => x && x !== 'self').join(', '); return /^\s*self\b/.test(m[2]) ? M.method(m[1], a) : M.def(m[1], a); }
    if ((m = /^class\s+(\w+)(?:\((\w+)\))?\s*:/.exec(t))) return M.cls(m[1], m[2]);
    if (/^return\s*$/.test(t)) return M.retEmpty;
    if (/^return\b/.test(t)) return M.ret;
    if ((m = /^for\s+(\w+)\s+in\s+range\((.*)\)\s*:/.exec(t))) { const a = splitTop(m[2]); return a.length === 1 ? M.range1(m[1], a[0]) : a.length === 2 ? M.range2(m[1], a[0], a[1]) : M.range3(m[1], a[0], a[1], a[2]); }
    if ((m = /^for\s+([\w, ]+?)\s+in\s+(.+):/.exec(t))) return M.forIn(m[1], cut(m[2]));
    if ((m = /^while\s+(.+):/.exec(t))) return M.whileL(cut(m[1]));
    if ((m = /^if\s+(.+?):/.exec(t))) return M.ifL(cut(m[1]));
    if ((m = /^elif\s+(.+?):/.exec(t))) return M.elif(cut(m[1]));
    if (/^else\s*:/.test(t)) return M.elseL;
    if (/^try\s*:/.test(t)) return M.tryL;
    if ((m = /^except\s*(\w+)?/.exec(t))) return M.except(m[1]);
    if ((m = /^raise\s+(\w+)/.exec(t))) return M.raise(m[1]);
    if (/^break\b/.test(t)) return M.brk;
    if (/^continue\b/.test(t)) return M.cont;
    if ((m = /^print\((.*)\)\s*$/.exec(t))) return /^[fF]["']|\.format\(/.test(m[1].trim()) || /,/.test(splitTop(m[1]).length > 1 ? ',' : '') ? M.printF : M.print;
    if ((m = /^(\w+)\s*=\s*(?:int|float)\(\s*input\(/.exec(t))) return M.inputInt(m[1]);
    if ((m = /^(\w+)\s*=\s*input\(/.exec(t))) return M.input(m[1]);
    if ((m = /^([\w.]+)\.append\(/.exec(t))) return M.append(m[1]);
    if ((m = /^([\w.]+)\.(?:remove|pop)\(/.exec(t))) return M.remove(m[1]);
    if ((m = /^([\w.]+)\.sort\(/.exec(t))) return M.sort(m[1]);
    if ((m = /^([\w.]+)\s*\+=\s*(.+)$/.exec(t))) return M.inc(m[1], cut(m[2]));
    if ((m = /^([\w.]+)\s*-=\s*(.+)$/.exec(t))) return M.dec(m[1], cut(m[2]));
    if ((m = /^self\.(\w+)\s*=/.exec(t))) return M.selfAttr(m[1]);
    if ((m = /^(\w+)\s*,\s*[\w, ]+=/.exec(t))) return M.multi;
    if ((m = /^(\w+)\s*=\s*\[/.exec(t))) return M.list(m[1]);
    if ((m = /^(\w+)\s*=\s*\{/.exec(t))) return M.dict(m[1]);
    if ((m = /^(\w+)\s*=\s*([A-Z]\w*)\(/.exec(t))) return M.newObj(m[1], m[2]);
    if ((m = /^([\w.]+)\s*=[^=]/.exec(t))) return M.assign(m[1]);
    if ((m = /^(\w+)\.(\w+)\(/.exec(t))) return M.call(m[1], m[2]);
    if ((m = /^(\w+)\(/.exec(t))) return M.fn(m[1]);
    return null;
  }

  const JS_KW = /^(if|for|while|switch|catch|function|return)$/;
  function jsLine(t, M) {
    let m;
    if (/^(\/\/|\/\*|\*)/.test(t) || /^[}\])]+[;,)]*$/.test(t) || /^\{\s*\w+\s*:/.test(t)) return null;
    t = t.replace(/^\}\s*/, '');
    if ((m = /^(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|\w+)\s*=>/.exec(t))) return M.arrow(m[1]);
    if ((m = /^(?:async\s+)?function\s+(\w+)\s*\((.*?)\)/.exec(t))) return M.def(m[1], m[2].trim());
    if ((m = /^class\s+(\w+)(?:\s+extends\s+(\w+))?/.exec(t))) return M.cls(m[1], m[2]);
    if (/^constructor\s*\(/.test(t)) return M.ctor;
    if ((m = /^(?:static\s+|async\s+|get\s+|set\s+)?(\w+)\s*\((.*?)\)\s*\{/.exec(t)) && !JS_KW.test(m[1])) return M.method(m[1], m[2].trim());
    if (/^return\s*;?$/.test(t)) return M.retEmpty;
    if (/^return\b/.test(t)) return M.ret;
    if ((m = /^for\s*\(\s*(?:let|var)\s+(\w+)\s*=\s*([^;]+);\s*([^;]+);\s*(\w+)(\+\+|\s*\+=\s*1)?/.exec(t))) return M.forC(m[1], m[2].trim(), cut(m[3]), !!m[5]);
    if ((m = /^for\s*\(\s*(?:const|let|var)\s+(\[?[\w, ]+\]?)\s+of\s+(.+?)\)\s*/.exec(t))) return M.forIn(m[1], cut(m[2]));
    if ((m = /^for\s*\(\s*(?:const|let|var)\s+(\w+)\s+in\s+(.+?)\)\s*/.exec(t))) return M.forKey(m[1], cut(m[2]));
    if ((m = parenArg(t, 'while')) !== null) return M.whileL(cut(m));
    if ((m = parenArg(t, 'else\\s+if')) !== null) return M.elif(cut(m));
    if ((m = parenArg(t, 'if')) !== null) return M.ifL(cut(m));
    if (/^else\b/.test(t)) return M.elseL;
    if ((m = parenArg(t, 'switch')) !== null) return M.switchL(cut(m));
    if ((m = /^case\s+(.+?):/.exec(t))) return M.caseL(m[1]);
    if (/^default\s*:/.test(t)) return M.deflt;
    if (/^try\b/.test(t)) return M.tryL;
    if ((m = /^catch\s*(?:\((\w+)\))?/.exec(t))) return M.except(m[1]);
    if (/^throw\b/.test(t)) return M.throwL;
    if (/^break\s*;?$/.test(t)) return M.brk;
    if (/^continue\s*;?$/.test(t)) return M.cont;
    if ((m = /^(?:const|let|var)\s+(\w+)\s*=\s*(?:Number|parseInt|parseFloat)\(\s*prompt\(/.exec(t))) return M.inputInt(m[1]);
    if ((m = /^(?:const|let|var)\s+(\w+)\s*=\s*prompt\(/.exec(t))) return M.input(m[1]);
    if ((m = /^console\.log\((.*)\)\s*;?$/.exec(t))) return /^`/.test(m[1].trim()) ? M.printF : M.print;
    if (/document\.(querySelector|getElementById)/.test(t) && /^(const|let|var)/.test(t)) return M.query;
    if (/addEventListener\(\s*['"]click/.test(t)) return M.click;
    if (/\.(textContent|innerText|innerHTML)\s*=/.test(t)) return M.text;
    if ((m = /^([\w.]+)\.push\(/.exec(t))) return M.append(m[1]);
    if ((m = /^([\w.]+)\.(?:pop|splice|shift)\(/.exec(t))) return M.remove(m[1]);
    if ((m = /^([\w.]+)\.sort\(/.exec(t))) return M.sort(m[1]);
    if ((m = /^([\w.]+)\.forEach\(/.exec(t))) return M.forEach(m[1]);
    if ((m = /^([\w.]+)\.set\(/.exec(t))) return M.mapSet(m[1]);
    if ((m = /^(?:const|let|var)\s+(\w+)\s*=\s*([\w.]+)\.map\(/.exec(t))) return M.map(m[2]);
    if ((m = /^(?:const|let|var)\s+(\w+)\s*=\s*([\w.]+)\.filter\(/.exec(t))) return M.filter(m[2]);
    if ((m = /^(?:const|let|var)\s+(\w+)\s*=\s*([\w.]+)\.reduce\(/.exec(t))) return M.reduce(m[2]);
    if ((m = /^(?:const|let|var)\s+(\w+)\s*=\s*([\w.]+)\.join\(/.exec(t))) return M.join(m[2]);
    if ((m = /^([\w.]+)\s*\+\+/.exec(t))) return M.inc1(m[1]);
    if ((m = /^([\w.]+)\s*--/.exec(t))) return M.dec1(m[1]);
    if ((m = /^([\w.]+)\s*\+=\s*(.+?);?$/.exec(t))) return M.inc(m[1], cut(m[2]));
    if ((m = /^([\w.]+)\s*-=\s*(.+?);?$/.exec(t))) return M.dec(m[1], cut(m[2]));
    if ((m = /^this\.(\w+)\s*=/.exec(t))) return M.selfAttr(m[1]);
    if ((m = /^(?:const|let|var)\s+(\w+)\s*=\s*\[/.exec(t))) return M.arr(m[1]);
    if ((m = /^(?:const|let|var)\s+(\w+)\s*=\s*new\s+Map\b/.exec(t))) return M.dict(m[1]);
    if ((m = /^(?:const|let|var)\s+(\w+)\s*=\s*\{/.exec(t))) return M.obj(m[1]);
    if ((m = /^(?:const|let|var)\s+(\w+)\s*=\s*new\s+(\w+)/.exec(t))) return M.newObj(m[1], m[2]);
    if ((m = /^const\s+(\w+)\s*=/.exec(t))) return M.constL(m[1]);
    if ((m = /^(?:let|var)\s+(\w+)/.exec(t))) return M.letL(m[1]);
    if ((m = /^(?:const|let)\s+\{/.exec(t))) return M.multi;
    if ((m = /^([\w.]+)\s*=[^=>]/.exec(t))) return M.assign(m[1]);
    if ((m = /^(\w+)\.(\w+)\(/.exec(t))) return M.call(m[1], m[2]);
    if ((m = /^(\w+)\(/.exec(t)) && !JS_KW.test(m[1])) return M.fn(m[1]);
    return null;
  }

  const CS_T = 'int|string|double|bool|decimal|char|long|float|var';
  function csLine(t, M) {
    let m;
    if (/^(\/\/|\/\*|\*)/.test(t) || /^[{}\])]+[;,)]*$/.test(t)) return null;
    t = t.replace(/^\}\s*/, '');
    if ((m = /^using\s+([\w.]+)\s*;/.exec(t))) return M.using(m[1]);
    if (/static\s+(?:void|int|async\s+\w+)\s+Main\s*\(/.test(t)) return M.main;
    if ((m = /^(?:public\s+|private\s+|internal\s+|abstract\s+|static\s+|sealed\s+)*class\s+(\w+)(?:\s*:\s*(\w+))?/.exec(t))) return M.cls(m[1], m[2]);
    if ((m = /^(?:public|private|protected)\s+([\w<>\[\]]+)\s+(\w+)\s*\{\s*get;/.exec(t))) return M.prop(m[2], m[1]);
    if ((m = /^(?:public|private|protected)\s+([A-Z]\w*)\s*\(/.exec(t))) return M.ctor;
    if ((m = /^(?:(?:public|private|protected|static|override|virtual|abstract|async)\s+)+[\w<>\[\]]+\s+(\w+)\s*\((.*?)\)/.exec(t))) return M.method(m[1], m[2].trim());
    if (/^return\s*;$/.test(t)) return M.retEmpty;
    if (/^return\b/.test(t)) return M.ret;
    if ((m = /^for\s*\(\s*(?:int|var)\s+(\w+)\s*=\s*([^;]+);\s*([^;]+);\s*(\w+)(\+\+|\s*\+=\s*1)?/.exec(t))) return M.forC(m[1], m[2].trim(), cut(m[3]), !!m[5]);
    if ((m = /^foreach\s*\(\s*[\w<>]+\s+(\w+)\s+in\s+(.+?)\)/.exec(t))) return M.forIn(m[1], cut(m[2]));
    if ((m = parenArg(t, 'while')) !== null) return M.whileL(cut(m));
    if ((m = parenArg(t, 'else\\s+if')) !== null) return M.elif(cut(m));
    if ((m = parenArg(t, 'if')) !== null) return M.ifL(cut(m));
    if (/^else\b/.test(t)) return M.elseL;
    if ((m = parenArg(t, 'switch')) !== null) return M.switchL(cut(m));
    if ((m = /^case\s+(.+?):/.exec(t))) return M.caseL(m[1]);
    if (/^default\s*:/.test(t)) return M.deflt;
    if (/^try\b/.test(t)) return M.tryL;
    if ((m = /^catch\s*(?:\(\s*(\w+)[^)]*\))?/.exec(t))) return M.except(m[1]);
    if (/^throw\b/.test(t)) return M.throwL;
    if (/^break\s*;$/.test(t)) return M.brk;
    if (/^continue\s*;$/.test(t)) return M.cont;
    if ((m = /^Console\.WriteLine\((.*)\)\s*;$/.exec(t))) return /^\$"/.test(m[1].trim()) ? M.printF : M.print;
    if (/^Console\.Write\(/.test(t)) return M.printSame;
    if ((m = /^(?:string|var)\s+(\w+)\s*=\s*Console\.ReadLine/.exec(t))) return M.readLine(m[1]);
    if ((m = /^(?:int|double|var)\s+(\w+)\s*=\s*(?:int|double)\.Parse\(\s*Console\.ReadLine/.exec(t))) return M.inputInt(m[1]);
    if ((m = /^(?:List<(\w+)>|var)\s+(\w+)\s*=\s*new\s+List<(\w+)>/.exec(t))) return M.listOf(m[2], m[1] || m[3]);
    if ((m = /^[\w]+\[\]\s+(\w+)\s*=/.exec(t))) return M.arr(m[1]);
    if ((m = /^var\s+(\w+)\s*=\s*[\w.]+\.(?:Where|OrderBy|OrderByDescending|Select|First|Count|Average|Sum|Max|Min)\b/.exec(t))) return M.linq(m[1]);
    if ((m = /^(?:var|[A-Z]\w*)\s+(\w+)\s*=\s*new\s+(\w+)/.exec(t))) return M.newObj(m[1], m[2]);
    if ((m = new RegExp(`^(${CS_T})\\s+(\\w+)\\s*(=|;)`).exec(t))) return m[1] === 'var' ? M.varL(m[2]) : M.typed(m[1], m[2]);
    if (/\b(int|double)\.Parse\(/.test(t)) return M.parse;
    if ((m = /^([\w.]+)\.Add\(/.exec(t))) return M.append(m[1]);
    if ((m = /^([\w.]+)\.Remove(?:At)?\(/.exec(t))) return M.remove(m[1]);
    if ((m = /^Array\.Sort\(\s*(\w+)/.exec(t))) return M.sort(m[1]);
    if ((m = /^([\w.]+)\.Sort\(/.exec(t))) return M.sort(m[1]);
    if ((m = /^([\w.]+)\s*\+\+/.exec(t))) return M.inc1(m[1]);
    if ((m = /^([\w.]+)\s*--/.exec(t))) return M.dec1(m[1]);
    if ((m = /^([\w.]+)\s*\+=\s*(.+?);$/.exec(t))) return M.inc(m[1], cut(m[2]));
    if ((m = /^([\w.]+)\s*-=\s*(.+?);$/.exec(t))) return M.dec(m[1], cut(m[2]));
    if ((m = /^([\w.]+)\s*=[^=>]/.exec(t))) return M.assign(m[1]);
    if ((m = /^(\w+)\.(\w+)\(/.exec(t))) return M.call(m[1], m[2]);
    return null;
  }

  /* ---------- HTML ---------- */
  const TAGS = {
    tr: { '!doctype': 'Tarayıcıya bunun bir HTML5 sayfası olduğunu söyler', html: 'Sayfanın tamamını sarar; lang sayfanın dilidir', head: 'Sayfa bilgileri (görünmez): başlık, karakter seti, stiller', body: 'Sayfada görünen her şey burada', title: 'Tarayıcı sekmesinde görünen başlık', meta: 'Sayfa hakkında bilgi (ör. karakter seti, ekran ayarı)', link: 'Dış dosya bağlar (genelde CSS)', style: 'Bu sayfanın CSS kuralları', script: 'JavaScript kodu',
      h1: 'Ana başlık (sayfada bir tane)', h2: 'Alt başlık', h3: 'Daha küçük alt başlık', h4: 'Küçük başlık', p: 'Paragraf', a: 'Bağlantı: href adresine gider', img: 'Resim: src dosyası, alt metni görmeyenler için açıklama', ul: 'Madde imli liste', ol: 'Numaralı liste', li: 'Liste maddesi', div: 'Grup kutusu (anlamı yok, düzen için)', span: 'Satır içi küçük grup', strong: 'Önemli (kalın) yazı', em: 'Vurgulu (eğik) yazı', b: 'Kalın yazı', i: 'Eğik yazı', br: 'Satır sonu', hr: 'Yatay ayırıcı çizgi',
      header: 'Sayfanın üst bölümü', nav: 'Gezinme menüsü', main: 'Sayfanın ana içeriği', section: 'Konu bölümü', article: 'Kendi başına anlamlı içerik (yazı, kart)', aside: 'Yan bilgi', footer: 'Sayfanın alt bölümü', figure: 'Resim ve açıklamasını birlikte tutar', figcaption: 'Resmin açıklaması',
      form: 'Form: kullanıcıdan bilgi toplar', label: 'Giriş alanının adı; for, alanın id’sine bağlanır', input: 'Giriş alanı', button: 'Düğme', select: 'Açılır liste', option: 'Açılır listedeki bir seçenek', textarea: 'Çok satırlı yazı alanı',
      table: 'Tablo', thead: 'Tablonun başlık bölümü', tbody: 'Tablonun gövdesi', tr: 'Tablo satırı', th: 'Başlık hücresi', td: 'Veri hücresi', video: 'Video oynatıcı; controls düğmeleri gösterir', audio: 'Ses oynatıcı', iframe: 'Sayfa içinde başka bir sayfa', blockquote: 'Alıntı', code: 'Kod parçası', pre: 'Biçimi korunan metin', small: 'Küçük yazı', mark: 'Vurgulanmış (işaretli) yazı', abbr: 'Kısaltma', time: 'Tarih/saat bilgisi', details: 'Açılıp kapanan bölüm', summary: 'Açılır bölümün başlığı' },
    en: { '!doctype': 'Tells the browser this is an HTML5 page', html: 'Wraps the whole page; lang is the page language', head: 'Page information (not shown): title, charset, styles', body: 'Everything visible on the page goes here', title: 'Title shown on the browser tab', meta: 'Information about the page (e.g. charset, viewport)', link: 'Links an outside file (usually CSS)', style: 'CSS rules for this page', script: 'JavaScript code',
      h1: 'Main heading (one per page)', h2: 'Subheading', h3: 'Smaller subheading', h4: 'Small heading', p: 'Paragraph', a: 'Link: goes to the href address', img: 'Image: src file; alt describes it for people who can’t see it', ul: 'Bulleted list', ol: 'Numbered list', li: 'List item', div: 'Group box (no meaning, for layout)', span: 'Small inline group', strong: 'Important (bold) text', em: 'Emphasised (italic) text', b: 'Bold text', i: 'Italic text', br: 'Line break', hr: 'Horizontal divider',
      header: 'Top part of the page', nav: 'Navigation menu', main: 'Main content of the page', section: 'Topic section', article: 'Self-contained content (post, card)', aside: 'Side information', footer: 'Bottom part of the page', figure: 'Keeps an image and its caption together', figcaption: 'Caption of the image',
      form: 'Form: collects information from the user', label: 'Name of an input; for links to the input’s id', input: 'Input field', button: 'Button', select: 'Drop-down list', option: 'An option in the drop-down', textarea: 'Multi-line text field',
      table: 'Table', thead: 'Header part of the table', tbody: 'Body of the table', tr: 'Table row', th: 'Header cell', td: 'Data cell', video: 'Video player; controls shows the buttons', audio: 'Audio player', iframe: 'Another page inside this page', blockquote: 'Quotation', code: 'Piece of code', pre: 'Text that keeps its formatting', small: 'Small text', mark: 'Highlighted text', abbr: 'Abbreviation', time: 'Date/time information', details: 'Section that opens and closes', summary: 'Title of the collapsible section' },
    de: { '!doctype': 'Sagt dem Browser, dass dies eine HTML5-Seite ist', html: 'Umschließt die ganze Seite; lang ist die Sprache', head: 'Seiteninfos (unsichtbar): Titel, Zeichensatz, Stile', body: 'Alles Sichtbare der Seite steht hier', title: 'Titel im Browser-Tab', meta: 'Infos über die Seite (z. B. Zeichensatz, Viewport)', link: 'Bindet eine externe Datei ein (meist CSS)', style: 'CSS-Regeln dieser Seite', script: 'JavaScript-Code',
      h1: 'Hauptüberschrift (eine pro Seite)', h2: 'Unterüberschrift', h3: 'Kleinere Unterüberschrift', h4: 'Kleine Überschrift', p: 'Absatz', a: 'Link: führt zur Adresse in href', img: 'Bild: Datei in src; alt beschreibt es für Menschen, die es nicht sehen', ul: 'Aufzählungsliste', ol: 'Nummerierte Liste', li: 'Listenpunkt', div: 'Gruppenbox (ohne Bedeutung, fürs Layout)', span: 'Kleine Inline-Gruppe', strong: 'Wichtiger (fetter) Text', em: 'Betonter (kursiver) Text', b: 'Fetter Text', i: 'Kursiver Text', br: 'Zeilenumbruch', hr: 'Waagerechte Trennlinie',
      header: 'Oberer Bereich der Seite', nav: 'Navigationsmenü', main: 'Hauptinhalt der Seite', section: 'Themenabschnitt', article: 'Eigenständiger Inhalt (Beitrag, Karte)', aside: 'Nebeninformation', footer: 'Unterer Bereich der Seite', figure: 'Hält Bild und Bildunterschrift zusammen', figcaption: 'Bildunterschrift',
      form: 'Formular: sammelt Eingaben des Benutzers', label: 'Name eines Eingabefelds; for zeigt auf dessen id', input: 'Eingabefeld', button: 'Schaltfläche', select: 'Auswahlliste', option: 'Eine Option der Auswahlliste', textarea: 'Mehrzeiliges Textfeld',
      table: 'Tabelle', thead: 'Kopfbereich der Tabelle', tbody: 'Hauptteil der Tabelle', tr: 'Tabellenzeile', th: 'Kopfzelle', td: 'Datenzelle', video: 'Videoplayer; controls zeigt die Schaltflächen', audio: 'Audioplayer', iframe: 'Eine andere Seite in dieser Seite', blockquote: 'Zitat', code: 'Codeschnipsel', pre: 'Text mit erhaltener Formatierung', small: 'Kleiner Text', mark: 'Hervorgehobener Text', abbr: 'Abkürzung', time: 'Datums-/Zeitangabe', details: 'Auf- und zuklappbarer Abschnitt', summary: 'Titel des aufklappbaren Abschnitts' }
  };
  const INPUT_T = { tr: { email: 'e-posta', password: 'şifre', number: 'sayı', date: 'tarih', checkbox: 'onay kutusu', radio: 'tek seçim düğmesi', text: 'yazı', submit: 'gönder düğmesi', range: 'kaydırıcı', color: 'renk', tel: 'telefon', search: 'arama' }, en: { email: 'email', password: 'password', number: 'number', date: 'date', checkbox: 'checkbox', radio: 'radio button', text: 'text', submit: 'submit button', range: 'slider', color: 'colour', tel: 'phone', search: 'search' }, de: { email: 'E-Mail', password: 'Passwort', number: 'Zahl', date: 'Datum', checkbox: 'Kontrollkästchen', radio: 'Optionsfeld', text: 'Text', submit: 'Absende-Schaltfläche', range: 'Schieberegler', color: 'Farbe', tel: 'Telefon', search: 'Suche' } };
  function htmlLine(t, L) {
    if (/^<!--/.test(t) || !/^</.test(t) || /^<\//.test(t)) return null;
    const D = TAGS[L], tags = []; let m; const re = /<(!doctype|[a-zA-Z][\w-]*)([^>]*)>/gi;
    while ((m = re.exec(t))) {
      const tag = m[1].toLowerCase(); if (tags.some((x) => x.tag === tag)) continue;
      let d = D[tag]; if (!d) continue;
      if (tag === 'input') { const ty = /type\s*=\s*"(\w+)"/i.exec(m[2]); if (ty && INPUT_T[L][ty[1].toLowerCase()]) d += ` (${INPUT_T[L][ty[1].toLowerCase()]})`; if (/\brequired\b/i.test(m[2])) d += L === 'tr' ? ', boş bırakılamaz' : L === 'de' ? ', Pflichtfeld' : ', required'; }
      tags.push({ tag, d });
    }
    if (!tags.length) return null;
    return tags.length === 1 ? tags[0].d : tags.slice(0, 3).map((x) => `<${x.tag}>: ${x.d}`).join('; ').replace(/<!doctype>/i, '<!DOCTYPE>');
  }

  /* ---------- CSS ---------- */
  const CSSP = {
    tr: { color: 'yazı rengi', background: 'arka plan', 'background-color': 'arka plan rengi', 'font-size': 'yazı boyutu', 'font-weight': 'yazı kalınlığı', 'font-family': 'yazı tipi', 'font-style': 'yazı stili (eğik vb.)', 'text-align': 'yazı hizası', 'text-decoration': 'alt çizgi gibi yazı süsü', 'text-transform': 'büyük/küçük harf', 'line-height': 'satır yüksekliği', 'letter-spacing': 'harf aralığı', margin: 'dış boşluk', 'margin-top': 'üst dış boşluk', 'margin-bottom': 'alt dış boşluk', padding: 'iç boşluk', border: 'kenarlık', 'border-bottom': 'alt kenarlık', 'border-left': 'sol kenarlık', 'border-radius': 'köşe yuvarlaklığı', width: 'genişlik', height: 'yükseklik', 'max-width': 'en fazla genişlik', 'min-height': 'en az yükseklik', display: 'görünüm biçimi', 'justify-content': 'ana eksende hizalama', 'align-items': 'çapraz eksende hizalama', gap: 'öğeler arası boşluk', 'flex-direction': 'dizilme yönü', 'flex-wrap': 'sığmayınca alt satıra geçme', flex: 'esneme payı', 'grid-template-columns': 'ızgara sütunları', 'box-shadow': 'gölge', transition: 'değişimin yumuşak geçişi', transform: 'dönüştürme (büyütme, döndürme, kaydırma)', animation: 'animasyon', opacity: 'saydamlık', cursor: 'fare imleci', position: 'konumlandırma', top: 'üstten konum', left: 'soldan konum', right: 'sağdan konum', bottom: 'alttan konum', 'z-index': 'üstte görünme sırası', overflow: 'taşan içerik', 'object-fit': 'resmin kutuya sığması', 'list-style': 'liste işareti', content: 'eklenecek içerik', visibility: 'görünürlük', 'aspect-ratio': 'en-boy oranı', outline: 'dış çizgi' },
    en: { color: 'text colour', background: 'background', 'background-color': 'background colour', 'font-size': 'text size', 'font-weight': 'text weight', 'font-family': 'font', 'font-style': 'font style (italic etc.)', 'text-align': 'text alignment', 'text-decoration': 'text decoration such as underline', 'text-transform': 'upper/lower case', 'line-height': 'line height', 'letter-spacing': 'letter spacing', margin: 'outer space', 'margin-top': 'outer space above', 'margin-bottom': 'outer space below', padding: 'inner space', border: 'border', 'border-bottom': 'bottom border', 'border-left': 'left border', 'border-radius': 'rounded corners', width: 'width', height: 'height', 'max-width': 'maximum width', 'min-height': 'minimum height', display: 'display type', 'justify-content': 'alignment on the main axis', 'align-items': 'alignment on the cross axis', gap: 'space between items', 'flex-direction': 'direction of the row', 'flex-wrap': 'wrap to the next line', flex: 'how much it grows', 'grid-template-columns': 'grid columns', 'box-shadow': 'shadow', transition: 'smooth change', transform: 'transform (scale, rotate, move)', animation: 'animation', opacity: 'opacity', cursor: 'mouse pointer', position: 'positioning', top: 'distance from top', left: 'distance from left', right: 'distance from right', bottom: 'distance from bottom', 'z-index': 'stacking order', overflow: 'overflowing content', 'object-fit': 'how the image fits', 'list-style': 'list marker', content: 'inserted content', visibility: 'visibility', 'aspect-ratio': 'aspect ratio', outline: 'outline' },
    de: { color: 'Textfarbe', background: 'Hintergrund', 'background-color': 'Hintergrundfarbe', 'font-size': 'Schriftgröße', 'font-weight': 'Schriftstärke', 'font-family': 'Schriftart', 'font-style': 'Schriftstil (kursiv usw.)', 'text-align': 'Textausrichtung', 'text-decoration': 'Textschmuck wie Unterstreichung', 'text-transform': 'Groß-/Kleinschreibung', 'line-height': 'Zeilenhöhe', 'letter-spacing': 'Buchstabenabstand', margin: 'Außenabstand', 'margin-top': 'Außenabstand oben', 'margin-bottom': 'Außenabstand unten', padding: 'Innenabstand', border: 'Rahmen', 'border-bottom': 'unterer Rahmen', 'border-left': 'linker Rahmen', 'border-radius': 'abgerundete Ecken', width: 'Breite', height: 'Höhe', 'max-width': 'maximale Breite', 'min-height': 'minimale Höhe', display: 'Darstellungsart', 'justify-content': 'Ausrichtung auf der Hauptachse', 'align-items': 'Ausrichtung auf der Querachse', gap: 'Abstand zwischen Elementen', 'flex-direction': 'Richtung', 'flex-wrap': 'Umbruch in die nächste Zeile', flex: 'Wachstumsanteil', 'grid-template-columns': 'Rasterspalten', 'box-shadow': 'Schatten', transition: 'weicher Übergang', transform: 'Verwandlung (skalieren, drehen, verschieben)', animation: 'Animation', opacity: 'Deckkraft', cursor: 'Mauszeiger', position: 'Positionierung', top: 'Abstand von oben', left: 'Abstand von links', right: 'Abstand von rechts', bottom: 'Abstand von unten', 'z-index': 'Stapelreihenfolge', overflow: 'überlaufender Inhalt', 'object-fit': 'Einpassen des Bildes', 'list-style': 'Listenzeichen', content: 'eingefügter Inhalt', visibility: 'Sichtbarkeit', 'aspect-ratio': 'Seitenverhältnis', outline: 'Umriss' }
  };
  const CSSV = {
    tr: { 'display:flex': 'öğeleri yan yana dizer (flex)', 'display:grid': 'ızgara düzeni kurar', 'display:none': 'gizler', 'display:block': 'tüm satırı kaplar', 'display:inline-block': 'satır içinde kutu gibi durur', 'flex-wrap:wrap': 'sığmayan alt satıra geçer', 'justify-content:center': 'ortalar', 'justify-content:space-between': 'aralarına eşit boşluk koyar', 'align-items:center': 'dikeyde ortalar', 'text-align:center': 'yazıyı ortalar', 'text-decoration:none': 'alt çizgiyi kaldırır', 'cursor:pointer': 'imleç el olur' },
    en: { 'display:flex': 'puts the children in a row (flex)', 'display:grid': 'creates a grid layout', 'display:none': 'hides it', 'display:block': 'takes the full line', 'display:inline-block': 'sits in the line like a box', 'flex-wrap:wrap': 'items that don’t fit move to the next line', 'justify-content:center': 'centres them', 'justify-content:space-between': 'spreads them with equal space between', 'align-items:center': 'centres them vertically', 'text-align:center': 'centres the text', 'text-decoration:none': 'removes the underline', 'cursor:pointer': 'the pointer becomes a hand' },
    de: { 'display:flex': 'ordnet die Kinder nebeneinander an (flex)', 'display:grid': 'baut ein Rasterlayout', 'display:none': 'versteckt es', 'display:block': 'nimmt die ganze Zeile ein', 'display:inline-block': 'steht wie eine Box in der Zeile', 'flex-wrap:wrap': 'was nicht passt, rutscht in die nächste Zeile', 'justify-content:center': 'zentriert sie', 'justify-content:space-between': 'verteilt sie mit gleichem Abstand', 'align-items:center': 'zentriert sie vertikal', 'text-align:center': 'zentriert den Text', 'text-decoration:none': 'entfernt die Unterstreichung', 'cursor:pointer': 'der Zeiger wird zur Hand' }
  };
  const SELT = {
    tr: { cls: (x) => `${x} sınıfındaki öğeler`, id: (x) => `${x} kimlikli öğe`, tag: (x) => `tüm <${x}> öğeleri`, hover: ' (fare üzerindeyken)', media: (q) => `Yalnızca ${q} olduğunda geçerli kurallar`, kf: (n) => `${n} adında animasyonun adımları`, from: 'Animasyonun başı', to: 'Animasyonun sonu', all: 'tüm öğeler', root: 'sayfanın kökü (genel değişkenler)', rule: (s, p) => `${s}${p ? ': ' + p : ''}`, prop: (p, v) => `${p}: ${v}`, var: (n) => `${n} adında CSS değişkeni` },
    en: { cls: (x) => `elements with the class ${x}`, id: (x) => `the element with the id ${x}`, tag: (x) => `all <${x}> elements`, hover: ' (when the mouse is over it)', media: (q) => `Rules that apply only when ${q}`, kf: (n) => `Steps of the ${n} animation`, from: 'Start of the animation', to: 'End of the animation', all: 'all elements', root: 'the page root (global variables)', rule: (s, p) => `${s}${p ? ': ' + p : ''}`, prop: (p, v) => `${p}: ${v}`, var: (n) => `CSS variable ${n}` },
    de: { cls: (x) => `Elemente mit der Klasse ${x}`, id: (x) => `das Element mit der id ${x}`, tag: (x) => `alle <${x}>-Elemente`, hover: ' (wenn die Maus darüber ist)', media: (q) => `Regeln, die nur gelten, wenn ${q}`, kf: (n) => `Schritte der Animation ${n}`, from: 'Anfang der Animation', to: 'Ende der Animation', all: 'alle Elemente', root: 'die Wurzel der Seite (globale Variablen)', rule: (s, p) => `${s}${p ? ': ' + p : ''}`, prop: (p, v) => `${p}: ${v}`, var: (n) => `CSS-Variable ${n}` }
  };
  function cssSel(sel, L) {
    const S = SELT[L];
    return sel.split(',').map((one) => {
      one = one.trim(); const hov = /:hover/.test(one); const base = one.replace(/:hover/g, '').trim();
      const last = base.split(/\s+|>/).filter(Boolean).pop() || base;
      let d;
      if (last === '*') d = S.all; else if (last === ':root') d = S.root;
      else if (/^\./.test(last)) d = S.cls(last.replace(/^\./, '').replace(/\..*/, ''));
      else if (/^#/.test(last)) d = S.id(last.slice(1));
      else d = S.tag(last.replace(/[:.[].*$/, ''));
      return d + (hov ? S.hover : '');
    }).join(', ');
  }
  function cssProps(body, L) {
    return body.split(';').map((d) => d.trim()).filter(Boolean).map((d) => {
      const i = d.indexOf(':'); if (i < 0) return null;
      const p = d.slice(0, i).trim().toLowerCase(), v = d.slice(i + 1).trim();
      if (/^--/.test(p)) return SELT[L].var(p);
      const special = CSSV[L][p + ':' + v.toLowerCase()];
      if (special) return special;
      const name = CSSP[L][p]; return name ? `${name} → ${short(v, 24)}` : null;
    }).filter(Boolean).join(', ');
  }
  function cssLine(t, L) {
    let m;
    if (/^\/\*/.test(t) || /^\}+$/.test(t)) return null;
    const S = SELT[L];
    if ((m = /^@media\s*(.*?)\s*\{/.exec(t))) { const q = m[1].replace(/\(max-width:\s*([\w.]+)\)/i, (x, w) => (L === 'tr' ? `ekran ${w} veya daha darsa` : L === 'de' ? `der Bildschirm höchstens ${w} breit ist` : `the screen is ${w} wide or less`)).replace(/\(min-width:\s*([\w.]+)\)/i, (x, w) => (L === 'tr' ? `ekran en az ${w} genişse` : L === 'de' ? `der Bildschirm mindestens ${w} breit ist` : `the screen is at least ${w} wide`)); return S.media(q); }
    if ((m = /^@keyframes\s+([\w-]+)/.exec(t))) return S.kf(m[1]);
    if ((m = /^(from|to|\d+%)\s*\{(.*)$/.exec(t))) { const p = cssProps(m[2].replace(/\}\s*$/, ''), L); return (m[1] === 'from' ? S.from : m[1] === 'to' ? S.to : m[1]) + (p ? ': ' + p : ''); }
    if ((m = /^([^{}]+?)\s*\{(.*)$/.exec(t))) { const p = cssProps(m[2].replace(/\}\s*$/, ''), L); return S.rule(cssSel(m[1], L), p); }
    if (/:/.test(t)) { const p = cssProps(t.replace(/\}\s*$/, ''), L); return p || null; }
    return null;
  }

  /* ---------- Genel ---------- */
  NOTE.annotate = function (code, lng, L) {
    L = L || lang(); lng = lng === 'js' ? 'javascript' : lng === 'cs' ? 'csharp' : lng === 'py' ? 'python' : lng;
    if (lng === 'sql') return NOTE.sql(code, L);
    const lines = String(code).replace(/\r/g, '').split('\n'), out = [];
    const M = W[L];
    let inStyle = false, inScript = false;
    for (const line of lines) {
      const ind = /^\s*/.exec(line)[0], t = line.trim();
      let c = null, kind = lng;
      if (lng === 'html') {
        if (/<\/style>/i.test(t)) inStyle = false; if (/<\/script>/i.test(t)) inScript = false;
        if (inStyle) kind = 'css'; else if (inScript) kind = 'javascript';
        if (/^<style\b/i.test(t) && !/<\/style>/i.test(t)) { c = htmlLine(t, L); inStyle = true; } else if (/^<script\b/i.test(t) && !/<\/script>/i.test(t)) { c = htmlLine(t, L); inScript = true; }
      }
      if (!c && t) {
        if (kind === 'python') c = pyLine(t, M);
        else if (kind === 'javascript') c = jsLine(t, M);
        else if (kind === 'csharp') c = csLine(t, M);
        else if (kind === 'css') c = cssLine(t, L);
        else if (kind === 'html') c = htmlLine(t, L);
      }
      if (c) {
        if (kind === 'python') out.push(`${ind}# ${c}`);
        else if (kind === 'css') out.push(`${ind}/* ${c} */`);
        else if (kind === 'html') out.push(`${ind}<!-- ${c} -->`);
        else out.push(`${ind}// ${c}`);
      }
      out.push(line);
    }
    return out.join('\n');
  };

  G.NOTE = NOTE;
  if (typeof module !== 'undefined') module.exports = NOTE;
})(typeof window !== 'undefined' ? window : globalThis);
