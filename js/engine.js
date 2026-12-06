/* Veritabanı motoru: sql.js örnekleri, sorgu çalıştırma ve cevap karşılaştırma. */
(function (G) {
  'use strict';
  const SQ = G.SQ = G.SQ || {};
  let SQL = null, baseBytes = null;

  SQ.init = async function (initSqlJs, opts) {
    SQL = await initSqlJs(Object.assign({ useOldExtensionFunctions: false }, opts || {}));
    const db = new SQL.Database();
    db.run(SQ.hrSQL());
    baseBytes = db.export();
    db.close();
  };
  // Diğer dünyalar (okul, hastane...) ilk kullanımda üretilip önbelleğe alınır
  const worldCache = {};
  SQ.openWorld = function (id, extraSQL) {
    if (!id || id === 'hr') return SQ.newDB(extraSQL);
    if (!worldCache[id]) { const d = new SQL.Database(); d.run(SQ.worldById(id).build()); worldCache[id] = d.export(); d.close(); }
    const db = new SQL.Database(worldCache[id]); SQ.registerOracle(db);
    if (extraSQL) db.run(extraSQL);
    return db;
  };
  SQ.labExtra = function (labId) { const l = (SQ.LABS || []).concat(SQ.WORLD_LABS || []).find(x => x.id === labId); return l && l.extra ? l.extra() : ''; };
  SQ.labWorld = function (labId) { const l = (SQ.LABS || []).concat(SQ.WORLD_LABS || []).find(x => x.id === labId); return (l && l.world) || 'hr'; };
  SQ.MAX_SQL = 20000;
  // Yeni, temiz bir HR veritabanı (isteğe bağlı ek SQL ile)
  SQ.newDB = function (extraSQL) {
    const db = new SQL.Database(baseBytes);
    SQ.registerOracle(db);
    if (extraSQL) db.run(extraSQL);
    return db;
  };

  SQ.run = function (db, sql, opt) {
    opt = opt || {};
    const src = String(sql || '').trim();
    if (!src) return { ok: false, error: ({ en: 'Empty query.', de: 'Leere Abfrage.' })[SQ.lang] || 'Boş sorgu.', hint: ({ en: 'Write an SQL query.', de: 'Schreibe eine SQL-Abfrage.' })[SQ.lang] || 'Bir SQL sorgusu yaz.' };
    if (src.length > SQ.MAX_SQL) return { ok: false, error: 'too long', hint: ({ en: 'The query is too long.', de: 'Die Abfrage ist zu lang.' })[SQ.lang] || 'Sorgu çok uzun.' };
    let tr;
    try { tr = opt.raw ? src : SQ.translate(src); } catch (e) { tr = src; }
    const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
    try {
      const res = db.exec(tr);
      const ms = Math.round((typeof performance !== 'undefined' ? performance : Date).now() - t0);
      const last = res.length ? res[res.length - 1] : null;
      return { ok: true, columns: last ? last.columns : [], rows: last ? last.values : [], changes: db.getRowsModified(), ms, translated: tr };
    } catch (e) {
      return { ok: false, error: e.message, hint: SQ.explainError(e.message), translated: tr };
    }
  };

  const norm = (v) => {
    if (v === null || v === undefined) return '∅';
    if (typeof v === 'number') return (Math.round(v * 100) / 100).toString();
    const s = String(v).trim();
    if (s !== '' && !isNaN(+s) && /^-?\d+(\.\d+)?$/.test(s)) return (Math.round(+s * 100) / 100).toString();
    return s;
  };
  const rowKey = (r) => r.map(norm).join('␟');
  const hasOrder = (sql) => /\border\s+by\b/i.test(String(sql).replace(/\([^()]*\)/g, ''));

  // Kullanıcı sonucu referansla eşleşiyor mu? Fazladan sütunlara izin verilir.
  SQ.compare = function (user, ref, refSql) {
    if (!user.ok) return { ok: false, why: 'error' };
    const R = ref.rows, U = user.rows;
    if (U.length !== R.length) return { ok: false, why: 'rows', got: U.length, want: R.length };
    const rc = ref.columns.length, uc = user.columns.length;
    if (uc < rc) return { ok: false, why: 'cols', got: uc, want: rc };
    const colSig = (rows, j) => rows.map(r => norm(r[j])).sort().join('|');
    const refSig = []; for (let j = 0; j < rc; j++) refSig.push(colSig(R, j));
    const userSig = []; for (let j = 0; j < uc; j++) userSig.push(colSig(U, j));
    const ordered = hasOrder(refSql);
    const assign = []; const used = new Array(uc).fill(false);
    const tryCheck = () => {
      const proj = U.map(r => assign.map(j => r[j]));
      if (ordered) {
        // Eşit sıralama değerleri arasındaki sıra farkını tolere et:
        // monoton giden bir sütun bul, aynı değerli ardışık satırları grup olarak karşılaştır.
        let strict = true;
        for (let i = 0; i < R.length; i++) if (rowKey(proj[i]) !== rowKey(R[i])) { strict = false; break; }
        if (strict) return true;
        const num = (v) => (v === null ? -Infinity : (isNaN(+v) ? v : +v));
        const mono = (j) => { let up = true, down = true; for (let i = 1; i < R.length; i++) { const a = num(R[i - 1][j]), b = num(R[i][j]); if (a > b) up = false; if (a < b) down = false; } return up || down; };
        for (let j = 0; j < rc; j++) {
          if (!mono(j)) continue;
          let ok = true, i = 0;
          while (i < R.length && ok) {
            let k = i; while (k + 1 < R.length && norm(R[k + 1][j]) === norm(R[i][j])) k++;
            const a = proj.slice(i, k + 1).map(rowKey).sort().join('\n'), b = R.slice(i, k + 1).map(rowKey).sort().join('\n');
            if (a !== b) ok = false; i = k + 1;
          }
          if (ok) return true;
        }
        return false;
      }
      const a = proj.map(rowKey).sort(), b = R.map(rowKey).sort();
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
      return true;
    };
    let steps = 0;
    const bt = (j) => {
      if (++steps > 5000) return false;
      if (j === rc) return tryCheck();
      for (let k = 0; k < uc; k++) {
        if (used[k] || userSig[k] !== refSig[j]) continue;
        used[k] = true; assign.push(k);
        if (bt(j + 1)) return true;
        used[k] = false; assign.pop();
      }
      return false;
    };
    if (bt(0)) return { ok: true, extra: uc > rc };
    // Sıralı sorguda eşit değerlerin sırası farklı olabilir: sırasız da eşleşiyorsa ve sıralama ölçütü tutuyorsa kabul et
    if (ordered) return { ok: false, why: 'order' };
    return { ok: false, why: 'values' };
  };

  SQ.check = function (userSql, refSql, extraSQL) {
    const db1 = SQ.newDB(extraSQL), db2 = SQ.newDB(extraSQL);
    try {
      const u = SQ.run(db1, userSql), r = SQ.run(db2, refSql);
      if (!r.ok) return { ok: false, user: u, ref: r, why: 'referr', msg: 'Referans sorgu hatası: ' + r.error };
      const c = SQ.compare(u, r, refSql);
      return Object.assign({ user: u, ref: r }, c);
    } finally { db1.close(); db2.close(); }
  };
  // DML alıştırmaları: iki kopya üzerinde çalıştır, doğrulama sorgusunu karşılaştır
  SQ.checkDML = function (userSql, refSql, verifySql) {
    const db1 = SQ.newDB(), db2 = SQ.newDB();
    try {
      const u = SQ.run(db1, userSql); if (!u.ok) return { ok: false, why: 'error', user: u };
      SQ.run(db2, refSql);
      const a = SQ.run(db1, verifySql), b = SQ.run(db2, verifySql);
      const c = SQ.compare(a, b, verifySql);
      return Object.assign({ user: Object.assign({}, a, { changes: u.changes }), ref: b }, c);
    } finally { db1.close(); db2.close(); }
  };

  SQ.whyText = function (c) {
    if (SQ.lang === 'de') {
      if (c.ok) return c.extra ? 'Richtig! (Du hast zusätzliche Spalten geliefert, das ist in Ordnung.)' : 'Richtig!';
      switch (c.why) {
        case 'error': return 'Die Abfrage lief nicht: ' + (c.user && c.user.hint);
        case 'rows': return `Die Zeilenzahl stimmt nicht: Deine Abfrage lieferte ${c.got} Zeilen, erwartet sind ${c.want}. Prüfe deinen Filter (WHERE/HAVING).`;
        case 'cols': return `Spalten fehlen: Du hast ${c.got} geliefert, mindestens ${c.want} sind nötig.`;
        case 'order': return 'Die Werte stimmen, aber die Reihenfolge nicht. Prüfe die Richtung bei ORDER BY (ASC/DESC).';
        case 'values': return 'Die Zeilenzahl stimmt, aber die Werte weichen ab. Prüfe die gewählten Spalten und deine Bedingungen.';
        default: return c.msg || 'Noch nicht.';
      }
    }
    if (SQ.lang === 'en') {
      if (c.ok) return c.extra ? 'Correct! (You also returned extra columns, that’s fine.)' : 'Correct!';
      switch (c.why) {
        case 'error': return 'The query did not run: ' + (c.user && c.user.hint);
        case 'rows': return `Row count doesn’t match: your query returned ${c.got} rows, ${c.want} expected. Check your filter (WHERE/HAVING).`;
        case 'cols': return `Missing columns: you returned ${c.got}, at least ${c.want} needed.`;
        case 'order': return 'The values are right but the order is different. Check the ORDER BY direction (ASC/DESC).';
        case 'values': return 'Row count is right but the values differ. Check the columns you select and your conditions.';
        default: return c.msg || 'Not yet.';
      }
    }
    if (c.ok) return c.extra ? 'Doğru! (Fazladan sütun da getirdin, sorun değil.)' : 'Doğru!';
    switch (c.why) {
      case 'error': return 'Sorgu çalışmadı: ' + (c.user && c.user.hint);
      case 'rows': return `Satır sayısı tutmuyor: senin sorgun ${c.got} satır, beklenen ${c.want} satır. Filtreyi (WHERE/HAVING) kontrol et.`;
      case 'cols': return `Sütun eksik: ${c.got} sütun getirdin, en az ${c.want} gerekli.`;
      case 'order': return 'Değerler doğru ama sıralama farklı. ORDER BY yönünü (ASC/DESC) kontrol et.';
      case 'values': return 'Satır sayısı doğru ama değerler farklı. Hangi sütunları seçtiğine ve koşullara bak.';
      default: return c.msg || 'Henüz değil.';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
