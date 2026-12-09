/* JavaScript ve C# çalıştırıcı. Ana iş parçacığından yalıtılmış Web Worker; zaman aşımında ana taraf bu worker'ı sonlandırır.
   Kullanıcı kodu ağa erişemez (fetch/XHR/WebSocket/importScripts kapatılır). */
importScripts('csharp.js');
const NET = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches', 'BroadcastChannel'];
const keep = {}; NET.forEach(k => { keep[k] = self[k]; });
function lockNet() { NET.forEach(k => { try { Object.defineProperty(self, k, { value: undefined, configurable: true, writable: true }); } catch (e) { } }); }

/* Node.js benzeri değer biçimlendirme (console.log çıktısı) */
function show(v, depth, top) {
  depth = depth || 0;
  if (typeof v === 'string') return top ? v : "'" + v + "'";
  if (v === null) return 'null'; if (v === undefined) return 'undefined';
  if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
  if (typeof v === 'bigint') return v + 'n';
  if (typeof v === 'function') return v.name ? `[Function: ${v.name}]` : '[Function (anonymous)]';
  if (typeof v === 'symbol') return v.toString();
  if (typeof v !== 'object') return String(v);
  if (depth > 2) return Array.isArray(v) ? '[Array]' : '[Object]';
  if (Array.isArray(v)) { if (!v.length) return '[]'; const s = v.map(x => show(x, depth + 1)); const one = '[ ' + s.join(', ') + ' ]'; return one.length <= 72 ? one : '[\n' + s.map(x => '  ' + x).join(',\n') + '\n]'; }
  if (v instanceof Map) return `Map(${v.size}) { ${[...v].map(([a, b]) => show(a, depth + 1) + ' => ' + show(b, depth + 1)).join(', ')} }`;
  if (v instanceof Set) return `Set(${v.size}) { ${[...v].map(x => show(x, depth + 1)).join(', ')} }`;
  if (v instanceof Error) return v.stack ? String(v.stack).split('\n')[0] : v.name + ': ' + v.message;
  const keys = Object.keys(v); const name = v.constructor && v.constructor !== Object ? v.constructor.name + ' ' : '';
  if (!keys.length) return name + '{}';
  const s = keys.map(k => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : "'" + k + "'") + ': ' + show(v[k], depth + 1));
  const one = name + '{ ' + s.join(', ') + ' }'; return one.length <= 72 ? one : name + '{\n' + s.map(x => '  ' + x).join(',\n') + '\n}';
}

// Girdi bitince (etkileşimli modda) program durdurulur; o ana kadarki çıktı ve istenen girdinin metni döner.
const NEED = { need: true };
let RUN = null; // geçerli çalıştırma: { interactive, snap }
function needMore(promptText, st) {
  st.needInput = true;
  if (RUN && RUN.interactive) { if (!RUN.snap) RUN.snap = { out: st.out, console: st.con, prompt: promptText }; throw NEED; }
  st.con += '\n'; return null;
}
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function paused() { const s = RUN.snap; return { ok: true, out: s.out, console: s.console, needInput: true, prompt: s.prompt || '' }; }

async function runJS(code, inputs) {
  const st = { out: '', con: '', needInput: false }; const q = (inputs || []).slice();
  const write = (s) => { st.out += s; st.con += s; if (st.out.length > 50000) throw new Error('output too long'); };
  const log = (...a) => write(a.map((x, i) => show(x, 0, true)).join(' ') + '\n');
  const fakeConsole = { log, info: log, warn: log, error: log, debug: log, table: (x) => log(x), clear: () => { }, group: log, groupEnd: () => { }, count: (l) => log((l || 'default') + ': 1'), time: () => { }, timeEnd: (l) => log((l || 'default') + ': 0ms') };
  const prompt = (p, d) => { const pt = p == null ? '' : String(p); st.con += (pt ? pt + ' ' : ''); if (!q.length) return needMore(pt, st); const v = String(q.shift()); st.con += v + '\n'; return v; };
  const alert = (m) => log(String(m));
  const confirm = (m) => { const v = prompt(m); return v != null && /^(e|evet|y|yes|j|ja|true|1|ok|tamam)$/i.test(String(v).trim()); };
  // Zamanlayıcılar: setTimeout/setInterval çıktıları da beklenir (en fazla ~3,5 sn)
  let err = null; const timers = new Set();
  const guard = (f) => function () { if (err || (RUN && RUN.snap)) return; try { return typeof f === 'function' ? f.apply(this, arguments) : undefined; } catch (e) { if (!err) err = e; } };
  const sT = (f, ms, ...a) => { const id = setTimeout(() => { timers.delete(id); guard(f)(...a); }, Math.min(+ms || 0, 3000)); timers.add(id); return id; };
  const sI = (f, ms, ...a) => { const id = setInterval(() => guard(f)(...a), Math.max(10, Math.min(+ms || 0, 3000))); timers.add(id); return id; };
  const cT = (id) => { clearTimeout(id); clearInterval(id); timers.delete(id); };
  const rej = (ev) => { if (!err) err = ev.reason; ev.preventDefault && ev.preventDefault(); };
  if (self.addEventListener) self.addEventListener('unhandledrejection', rej);
  const before = new Set(Object.getOwnPropertyNames(self));
  const fin = () => { timers.forEach(cT); if (self.removeEventListener) self.removeEventListener('unhandledrejection', rej); Object.getOwnPropertyNames(self).forEach(k => { if (!before.has(k)) { try { delete self[k]; } catch (x) { } } }); };
  try {
    // Tarayıcıdaki gibi gevşek mod: bildirilmeden atanan değişkenler de çalışır (çalıştırma sonunda temizlenir)
    const fn = new Function('console', 'prompt', 'alert', 'confirm', 'document', 'window', 'globalThis', 'self', 'require', 'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', code);
    const noPage = (n) => new Proxy({}, { get(_, k) { if (typeof k === 'symbol' || k === 'toString') return () => n; throw new ReferenceError(n + ' is not available in the console'); } });
    fn(fakeConsole, prompt, alert, confirm, noPage('document'), noPage('window'), undefined, undefined, undefined, sT, sI, cT, cT);
    const t0 = Date.now();
    await new Promise(r => setTimeout(r, 0));
    while (timers.size && !err && !(RUN && RUN.snap) && Date.now() - t0 < 3500) await new Promise(r => setTimeout(r, 15));
    await new Promise(r => setTimeout(r, 0));
    if (RUN && RUN.snap) return paused();
    if (err) throw err;
    return { ok: true, out: st.out, console: st.con, needInput: st.needInput };
  } catch (e) {
    if (e === NEED || (RUN && RUN.snap)) return paused();
    return { ok: false, out: st.out, console: st.con, needInput: st.needInput, error: (e && e.name ? e.name + ': ' + e.message : String(e)), line: lineOf(e) };
  } finally { fin(); }
}
function lineOf(e) { const m = /<anonymous>:(\d+):\d+/.exec(e && e.stack || ''); return m ? Math.max(1, +m[1] - 2) : null; }

function runCS(code, inputs) {
  const st = { out: '', con: '', needInput: false }; const q = (inputs || []).slice();
  const io = {
    write: (s) => { st.out += s; st.con += s; if (st.out.length > 50000) throw new Error('output too long'); },
    read: () => { if (!q.length) { const nl = st.con.lastIndexOf('\n'); return needMore(st.con.slice(nl + 1).trim(), st); } const v = String(q.shift()); st.con += v + '\n'; return v; },
    NEED
  };
  let js;
  try { js = CSHARP.transpile(code); } catch (e) { return { ok: false, out: '', console: '', error: 'CompileError: ' + (e && e.message || e) }; }
  CSHARP.install(self, io);
  let f;
  try { f = new Function('"use strict";\n' + js); } catch (e) { return { ok: false, out: '', console: '', error: 'CompileError: ' + (e && e.message || e), js }; }
  try { f(); if (RUN && RUN.snap) return paused(); return { ok: true, out: st.out, console: st.con, needInput: st.needInput }; }
  catch (e) {
    if (e === NEED || (RUN && RUN.snap)) return paused();
    if (e && e.Type) return { ok: false, out: st.out, console: st.con, needInput: st.needInput, error: `Unhandled exception. System.${e.Type}: ${e.message}` };
    if (e instanceof ReferenceError) return { ok: false, out: st.out, console: st.con, needInput: st.needInput, error: 'CompileError: ' + e.message };
    if (e instanceof TypeError && /of (null|undefined)/.test(e.message)) return { ok: false, out: st.out, console: st.con, needInput: st.needInput, error: 'Unhandled exception. System.NullReferenceException: Object reference not set to an instance of an object.' };
    if (e instanceof TypeError && /is not a function/.test(e.message)) return { ok: false, out: st.out, console: st.con, needInput: st.needInput, error: 'CompileError: ' + e.message.replace(/ is not a function/, '') + ' is not defined' };
    return { ok: false, out: st.out, console: st.con, needInput: st.needInput, error: String(e && e.message || e) };
  }
}

async function exec(m) {
  RUN = { interactive: !!m.interactive, snap: null };
  const R = Math.random; if (m.seed != null) Math.random = seeded(m.seed);
  try { return m.lang === 'cs' ? runCS(m.code, m.inputs) : await runJS(m.code, m.inputs); }
  finally { Math.random = R; RUN = null; }
}

lockNet();
// İstekler sırayla işlenir (zamanlayıcı bekleyen bir çalıştırma bitmeden diğeri başlamaz)
let queue = Promise.resolve();
onmessage = (e) => {
  const m = e.data; if (m.op === 'warm') return;
  queue = queue.then(async () => {
    let r;
    try { r = await exec(m); }
    catch (err) { r = { ok: false, out: '', console: '', error: String(err) }; }
    r.id = m.id; postMessage(r);
  });
};
