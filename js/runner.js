/* Ana iş parçacığı tarafı: kullanıcı SQL'ini Web Worker'da çalıştırır, zaman aşımında işçiyi yeniden başlatır.
   Worker kullanılamazsa aynı API ile ana iş parçacığında çalışır. */
(function (G) {
  'use strict';
  const SQ = G.SQ;
  const TIMEOUT = 6000;
  let w = null, seq = 0, pending = {}, failed = false, gen = 0;
  const specs = {}; // oturum → {world, lab} (yeniden başlatmada yeniden açılır)
  const local = {}; // yedek mod oturumları
  function start() {
    if (failed || typeof Worker === 'undefined') { failed = true; return null; }
    try {
      w = new Worker('js/worker.js'); gen++;
      w.onmessage = (ev) => { const p = pending[ev.data.id]; if (!p) return; clearTimeout(p.t); delete pending[ev.data.id]; p.res(ev.data.res); };
      w.onerror = (e) => { e.preventDefault && e.preventDefault(); failed = true; Object.values(pending).forEach(p => { clearTimeout(p.t); p.res(fallback(p.msg)); }); pending = {}; };
      Object.entries(specs).forEach(([s, sp]) => w.postMessage({ id: 'o' + (++seq), op: 'open', session: s, world: sp.world, lab: sp.lab, lang: SQ.lang }));
    } catch (e) { failed = true; w = null; }
    return w;
  }
  function fallback(m) {
    try {
      const open = () => SQ.openWorld(m.world || (m.lab ? SQ.labWorld(m.lab) : 'hr'), m.lab ? SQ.labExtra(m.lab) : '');
      if (m.op === 'open') { if (local[m.session]) local[m.session].close(); local[m.session] = open(); return { ok: true }; }
      if (m.op === 'close') { if (local[m.session]) { local[m.session].close(); delete local[m.session]; } return { ok: true }; }
      let db = m.session ? (local[m.session] = local[m.session] || open()) : open();
      const list = m.op === 'run' ? [m.sql] : m.sqls; const out = list.map(s => SQ.run(db, m.dialect === 'ms' && !m.raw && SQ.translateMS ? SQ.translateMS(s) : s, { raw: !!m.raw }));
      if (!m.session) db.close();
      return m.op === 'run' ? out[0] : out;
    } catch (e) { return { ok: false, error: e.message, hint: e.message }; }
  }
  function call(msg, timeout) {
    msg.lang = SQ.lang;
    if (failed || (!w && !start())) return Promise.resolve(fallback(msg));
    return new Promise((res) => {
      const id = ++seq; msg.id = id;
      const t = setTimeout(() => {
        delete pending[id];
        try { w.terminate(); } catch (e) { }
        w = null; Object.values(pending).forEach(p => { clearTimeout(p.t); p.res({ ok: false, error: 'timeout', hint: SQ.explainError('timeout'), timeout: true }); }); pending = {};
        start();
        const r = { ok: false, error: 'timeout', hint: SQ.explainError('timeout'), timeout: true };
        res(msg.op === 'many' ? msg.sqls.map(() => r) : r);
        SQ.onWorkerReset && SQ.onWorkerReset();
      }, timeout || TIMEOUT);
      pending[id] = { res, t, msg };
      w.postMessage(msg);
    });
  }
  SQ.W = {
    open(session, world, lab) { specs[session] = { world, lab }; return call({ op: 'open', session, world, lab }, 20000); },
    close(session) { delete specs[session]; return call({ op: 'close', session }); },
    run(session, sql, raw, dialect) { const sp = specs[session] || {}; return call({ op: 'run', session, sql, raw, dialect, world: sp.world, lab: sp.lab }); },
    many(session, sqls) { const sp = specs[session] || {}; return call({ op: 'many', session, sqls, world: sp.world, lab: sp.lab }); },
    fresh(sqls, world, lab) { return call({ op: 'many', sqls, world, lab }, 8000); },
    warm() { if (!w && !failed) start(); return call({ op: 'ping' }, 20000); },
    get mode() { return failed ? 'main' : 'worker'; }
  };
  // Kullanıcı sorgusunu işçide, referansı ana tarafta çalıştırıp karşılaştırır
  SQ.checkAsync = async function (userSql, refSql, world) {
    const [u] = await SQ.W.fresh([userSql], world);
    const db = SQ.openWorld(world); const r = SQ.run(db, refSql); db.close();
    if (!r.ok) return { ok: false, why: 'referr', user: u, ref: r };
    return Object.assign({ user: u, ref: r }, SQ.compare(u, r, refSql));
  };
  SQ.checkDMLAsync = async function (userSql, refSql, verifySql, world) {
    const [u, a] = await SQ.W.fresh([userSql, verifySql], world);
    if (!u.ok) return { ok: false, why: 'error', user: u };
    const db = world ? SQ.openWorld(world) : SQ.newDB(); SQ.run(db, refSql); const b = SQ.run(db, verifySql); db.close();
    return Object.assign({ user: Object.assign({}, a, { changes: u.changes }), ref: b }, SQ.compare(a, b, verifySql));
  };
})(window);
