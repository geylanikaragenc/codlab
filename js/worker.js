/* SQL çalıştırıcı Web Worker: kullanıcı sorguları ana iş parçacığını dondurmaz; uzun sürerse ana taraf işçiyi sonlandırır. */
self.window = undefined;
let ready = null;
const sessions = {};
function boot() {
  if (ready) return ready;
  ready = (async () => {
    importScripts('hrdb.js', 'oracle.js', 'engine.js', 'worlds.js', 'labs.js', 'labs_more.js', 'mssql.js');
    try { importScripts('../vendor/sql-wasm.js'); await SQ.init(self.initSqlJs, { locateFile: (f) => '../vendor/' + f }); }
    catch (e) { importScripts('../vendor/sql-asm.js'); await SQ.init(self.initSqlJs); }
  })();
  return ready;
}
function open(world, lab) { return SQ.openWorld(world || (lab ? SQ.labWorld(lab) : 'hr'), lab ? SQ.labExtra(lab) : ''); }
self.onmessage = async (ev) => {
  const m = ev.data; let res;
  try {
    await boot();
    SQ.lang = m.lang || 'tr';
    if (m.op === 'open') { if (sessions[m.session]) sessions[m.session].close(); sessions[m.session] = open(m.world, m.lab); res = { ok: true }; }
    else if (m.op === 'close') { if (sessions[m.session]) { sessions[m.session].close(); delete sessions[m.session]; } res = { ok: true }; }
    else if (m.op === 'run' || m.op === 'many') {
      let db = m.session ? sessions[m.session] : null; let temp = false;
      if (!db && m.session) { db = sessions[m.session] = open(m.world, m.lab); }
      if (!db) { db = open(m.world, m.lab); temp = true; }
      const list = m.op === 'run' ? [m.sql] : m.sqls;
      const out = list.map(s => SQ.run(db, m.dialect === 'ms' && !m.raw ? SQ.translateMS(s) : s, { raw: !!m.raw }));
      if (temp) db.close();
      res = m.op === 'run' ? out[0] : out;
    }
    else if (m.op === 'ping') res = { ok: true };
  } catch (e) { res = { ok: false, error: String(e && e.message || e), hint: String(e && e.message || e) }; }
  self.postMessage({ id: m.id, res });
};
