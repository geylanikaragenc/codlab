/* Microsoft SQL Server (T-SQL) lehçesi. Kullanıcının T-SQL sorgusu çalıştırılmadan önce motorun anladığı SQL'e çevrilir;
   örnek çözümler de SQL Server ortamında T-SQL olarak gösterilir. Desteklenenler: TOP (n), OFFSET…FETCH, GETDATE/SYSDATETIME,
   ISNULL, LEN, SUBSTRING, CHARINDEX, IIF, CONCAT, STRING_AGG, DATEDIFF, DATEADD, DATEPART, YEAR/MONTH/DAY, CAST(… AS (N)VARCHAR),
   [köşeli] adlar, N'…' metinleri, GO satırları, sys.tables, INFORMATION_SCHEMA.TABLES/COLUMNS, sp_help, @@VERSION. */
(function (G) {
  'use strict';
  const SQ = G.SQ = G.SQ || {};

  // Metin sabitlerini koru: yalnızca sabit dışındaki kısımlar dönüştürülür
  function guard(sql, fn) {
    const lits = []; let out = '', i = 0;
    while (i < sql.length) {
      const c = sql[i];
      if (c === "'" || ((c === 'N' || c === 'n') && sql[i + 1] === "'" && !/\w/.test(sql[i - 1] || ''))) {
        const st = c === "'" ? i : i + 1; let j = st + 1;
        while (j < sql.length) { if (sql[j] === "'" && sql[j + 1] === "'") j += 2; else if (sql[j] === "'") break; else j++; }
        lits.push(sql.slice(st, j + 1)); out += `\u0001${lits.length - 1}\u0001`; i = j + 1; continue;
      }
      out += c; i++;
    }
    out = fn(out, (t) => t.replace(/\u0001(\d+)\u0001/g, (m, k) => lits[+k]));
    return out.replace(/\u0001(\d+)\u0001/g, (m, k) => lits[+k]);
  }
  // f(arg1, arg2…) çağrılarını iç içe parantezlere dikkat ederek dönüştür
  function calls(s, name, fn) {
    const re = new RegExp('\\b' + name + '\\s*\\(', 'gi'); let m, guardN = 0;
    while ((m = re.exec(s)) && guardN++ < 200) {
      let d = 1, j = m.index + m[0].length, args = [], st = j;
      for (; j < s.length && d > 0; j++) { const c = s[j]; if (c === '(') d++; else if (c === ')') { d--; if (!d) break; } else if (c === ',' && d === 1) { args.push(s.slice(st, j)); st = j + 1; } }
      if (d) break;
      args.push(s.slice(st, j)); args = args.map(a => a.trim());
      const rep = fn(args); if (rep == null) continue;
      s = s.slice(0, m.index) + rep + s.slice(j + 1); re.lastIndex = m.index + 1;
    }
    return s;
  }
  const PART = { year: '%Y', yy: '%Y', yyyy: '%Y', month: '%m', mm: '%m', m: '%m', day: '%d', dd: '%d', d: '%d', hour: '%H', hh: '%H', minute: '%M', mi: '%M', n: '%M', second: '%S', ss: '%S', s: '%S', weekday: '%w', dw: '%w', dayofyear: '%j', dy: '%j' };
  const UNIT = { day: 'days', dd: 'days', d: 'days', month: 'months', mm: 'months', m: 'months', year: 'years', yy: 'years', yyyy: 'years', hour: 'hours', hh: 'hours', minute: 'minutes', mi: 'minutes', n: 'minutes', second: 'seconds', ss: 'seconds', s: 'seconds' };
  function stmt(s) {
    s = s.replace(/^\s*GO\s*;?\s*$/gim, '');
    // metin birleştirme: 'a' + x + 'b' → 'a' || x || 'b' (bir metin sabitine bitişik + işaretleri)
    for (let k = 0; k < 3; k++) s = s.replace(/(\u0001\d+\u0001)\s*\+\s*/g, '$1 || ').replace(/\s*\+\s*(\u0001\d+\u0001)/g, ' || $1');
    s = s.replace(/\[([^\]\n]+)\]/g, '"$1"');
    s = s.replace(/@@VERSION/gi, "'Microsoft SQL Server 2022 (RTM) - 16.0 · QuaTro sanal sunucu'");
    s = s.replace(/\bGETDATE\s*\(\s*\)|\bSYSDATETIME\s*\(\s*\)|\bCURRENT_TIMESTAMP\b/gi, "datetime('now')");
    s = s.replace(/\bISNULL\s*\(/gi, 'ifnull(').replace(/\bLEN\s*\(/gi, 'length(').replace(/\bSUBSTRING\s*\(/gi, 'substr(').replace(/\bTRY_CAST\s*\(/gi, 'cast(');
    s = s.replace(/\bAS\s+N?VARCHAR\s*(\(\s*(\d+|max)\s*\))?/gi, 'as text').replace(/\bAS\s+N?CHAR\s*\(\s*\d+\s*\)/gi, 'as text').replace(/\bAS\s+(DECIMAL|NUMERIC)\s*\([^)]*\)/gi, 'as real').replace(/\bAS\s+FLOAT\b/gi, 'as real').replace(/\bAS\s+(BIGINT|SMALLINT|TINYINT)\b/gi, 'as integer').replace(/\bAS\s+DATETIME2?\b/gi, 'as text').replace(/\bAS\s+DATE\b/gi, 'as text');
    s = calls(s, 'CHARINDEX', (a) => a.length >= 2 ? `instr(${a[1]}, ${a[0]})` : null);
    s = calls(s, 'IIF', (a) => a.length === 3 ? `(case when ${a[0]} then ${a[1]} else ${a[2]} end)` : null);
    s = calls(s, 'CONCAT', (a) => '(' + a.map(x => `ifnull(${x}, '')`).join(' || ') + ')');
    s = calls(s, 'STRING_AGG', (a) => `group_concat(${a.join(', ')})`);
    s = calls(s, 'DATEPART', (a) => PART[a[0].toLowerCase()] ? `cast(strftime('${PART[a[0].toLowerCase()]}', ${a[1]}) as integer)` : null);
    s = calls(s, 'DATENAME', (a) => PART[a[0].toLowerCase()] ? `strftime('${PART[a[0].toLowerCase()]}', ${a[1]})` : null);
    s = calls(s, 'YEAR', (a) => `cast(strftime('%Y', ${a[0]}) as integer)`);
    s = calls(s, 'MONTH', (a) => `cast(strftime('%m', ${a[0]}) as integer)`);
    s = calls(s, 'DAY', (a) => `cast(strftime('%d', ${a[0]}) as integer)`);
    s = calls(s, 'EOMONTH', (a) => `date(${a[0]}, 'start of month', '+1 month', '-1 day')`);
    s = calls(s, 'DATEDIFF', (a) => {
      const u = (a[0] || '').toLowerCase(); const x = a[1], y = a[2];
      if (/^(day|dd|d)$/.test(u)) return `cast(julianday(${y}) - julianday(${x}) as integer)`;
      if (/^(hour|hh)$/.test(u)) return `cast((julianday(${y}) - julianday(${x})) * 24 as integer)`;
      if (/^(minute|mi|n)$/.test(u)) return `cast((julianday(${y}) - julianday(${x})) * 1440 as integer)`;
      if (/^(month|mm|m)$/.test(u)) return `((cast(strftime('%Y', ${y}) as integer) - cast(strftime('%Y', ${x}) as integer)) * 12 + cast(strftime('%m', ${y}) as integer) - cast(strftime('%m', ${x}) as integer))`;
      if (/^(year|yy|yyyy)$/.test(u)) return `(cast(strftime('%Y', ${y}) as integer) - cast(strftime('%Y', ${x}) as integer))`;
      return null;
    });
    s = calls(s, 'DATEADD', (a) => UNIT[(a[0] || '').toLowerCase()] ? `datetime(${a[2]}, (${a[1]}) || ' ${UNIT[a[0].toLowerCase()]}')` : null);
    // sistem görünümleri
    s = s.replace(/\bINFORMATION_SCHEMA\.TABLES\b/gi, "(select name as table_name, 'BASE TABLE' as table_type from sqlite_master where type = 'table' and name <> 'dual')");
    s = s.replace(/\bINFORMATION_SCHEMA\.COLUMNS\b/gi, "(select m.name as table_name, p.name as column_name, p.type as data_type, case when p.\"notnull\" then 'NO' else 'YES' end as is_nullable from sqlite_master m join pragma_table_info(m.name) p where m.type = 'table')");
    s = s.replace(/\b(sys\.tables|sys\.objects|sysobjects)\b/gi, "(select name, 'U' as type from sqlite_master where type = 'table' and name <> 'dual')");
    s = s.replace(/\bdbo\./gi, '');
    // OFFSET n ROWS FETCH NEXT m ROWS ONLY
    s = s.replace(/\bOFFSET\s+(\d+)\s+ROWS?\s+FETCH\s+(NEXT|FIRST)\s+(\d+)\s+ROWS?\s+ONLY/gi, 'limit $3 offset $1');
    s = s.replace(/\bOFFSET\s+(\d+)\s+ROWS?\b(?!\s+FETCH)/gi, 'limit -1 offset $1');
    // SELECT … INTO yeni_tablo FROM … → CREATE TABLE yeni_tablo AS SELECT … FROM …
    s = s.replace(/^\s*select\s+([\s\S]+?)\s+into\s+([\w$"]+)\s+from\s/i, 'create table $2 as select $1 from ');
    // SELECT [DISTINCT] TOP (n) [PERCENT]… → … LIMIT n (en dıştaki ve alt sorgulardaki her SELECT için)
    s = topToLimit(s);
    return s;
  }
  function topToLimit(s) {
    const re = /\bselect\s+(distinct\s+)?top\s*\(?\s*(\d+)\s*\)?\s*(?:with\s+ties\s+)?/i; let m, n = 0;
    while ((m = re.exec(s)) && n++ < 20) {
      const start = m.index, after = start + m[0].length;
      // bu SELECT'in bittiği yer: aynı parantez derinliğinde ilk kapanan parantez ya da metin sonu
      let d = 0, j = after; for (; j < s.length; j++) { const c = s[j]; if (c === '(') d++; else if (c === ')') { if (d === 0) break; d--; } else if (c === ';' && d === 0) break; }
      const body = s.slice(after, j).replace(/\s+$/, '');
      s = s.slice(0, start) + 'select ' + (m[1] || '') + body + ' limit ' + m[2] + s.slice(start + m[0].length + s.slice(after, j).length);
    }
    return s;
  }
  SQ.translateMS = function (sql) {
    let s = String(sql || '').trim();
    // sp_help / sp_columns tablo  → sütun listesi
    let mm = s.match(/^(?:exec(?:ute)?\s+)?sp_(?:help|columns)\s+'?(?:dbo\.)?([\w$]+)'?\s*;?\s*$/i);
    if (mm) return `select name as column_name, type as data_type, case when "notnull" then 'NO' else 'YES' end as nullable, case when pk then 'PK' else '' end as "key" from pragma_table_info('${mm[1].toLowerCase()}')`;
    if (/^(?:exec(?:ute)?\s+)?sp_tables\s*;?$/i.test(s)) return "select name as table_name from sqlite_master where type = 'table' and name <> 'dual' order by name";
    return guard(s, stmt);
  };

  /* Örnek çözümleri T-SQL olarak göster (Oracle/SQLite → SQL Server) */
  SQ.toMS = function (sql) {
    return guard(String(sql || ''), (s, lit) => {
      s = s.replace(/\bifnull\s*\(|\bnvl\s*\(/gi, 'ISNULL(').replace(/\blength\s*\(/gi, 'LEN(').replace(/\bsubstr\s*\(/gi, 'SUBSTRING(');
      s = s.replace(/\bsysdate\b/gi, 'GETDATE()');
      const F = { hh24: 'hour', hh: 'hour', mi: 'minute', yyyy: 'year', mm: 'month', dd: 'day', '%Y': 'year', '%m': 'month', '%d': 'day', '%H': 'hour', '%M': 'minute' };
      s = calls(s, 'to_char', (a) => { const f = lit(a[1] || '').replace(/'/g, '').toLowerCase(); return F[f] ? (F[f] === 'year' ? `YEAR(${a[0]})` : `DATEPART(${F[f]}, ${a[0]})`) : null; });
      s = calls(s, 'strftime', (a) => { const f = lit(a[0] || '').replace(/'/g, ''); return F[f] ? `DATEPART(${F[f]}, ${a[1]})` : null; });
      s = s.replace(/\s*\|\|\s*/g, ' + ');
      s = s.replace(/^\s*create\s+table\s+([\w$]+)\s+as\s+select\s+([\s\S]+?)\s+from\s/i, 'select $2 into $1 from ');
      s = s.replace(/\bgroup_concat\s*\(/gi, 'STRING_AGG(');
      // ... order by x limit n offset k → OFFSET k ROWS FETCH NEXT n ROWS ONLY
      s = s.replace(/\blimit\s+(\d+)\s+offset\s+(\d+)/gi, 'OFFSET $2 ROWS FETCH NEXT $1 ROWS ONLY');
      // select … limit n → select top n … (her SELECT için, aynı derinlikte)
      for (let guardN = 0; guardN < 20; guardN++) {
        const lm = /\blimit\s+(\d+)\b/i.exec(s); if (!lm) break;
        // limit'in ait olduğu SELECT: geriye doğru aynı derinlikteki son 'select'
        let d = 0, k = lm.index - 1, selAt = -1;
        for (; k >= 0; k--) { const c = s[k]; if (c === ')') d++; else if (c === '(') { if (d === 0) break; d--; } else if (d === 0 && /select\b/i.test(s.slice(k, k + 7)) && !/\w/.test(s[k - 1] || '')) { selAt = k; break; } }
        if (selAt < 0) break;
        const dm = /^select\s+(distinct\s+)?/i.exec(s.slice(selAt));
        s = s.slice(0, selAt) + 'select ' + (dm[1] || '') + 'TOP ' + lm[1] + ' ' + s.slice(selAt + dm[0].length, lm.index).replace(/\s+$/, '') + s.slice(lm.index + lm[0].length);
      }
      return s;
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
