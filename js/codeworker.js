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

function runJS(code, inputs) {
  let out = '', con = '', needInput = false; const q = (inputs || []).slice();
  const write = (s) => { out += s; con += s; if (out.length > 50000) throw new Error('output too long'); };
  const log = (...a) => write(a.map((x, i) => show(x, 0, true)).join(' ') + '\n');
  const fakeConsole = { log, info: log, warn: log, error: log, table: (x) => log(x) };
  const prompt = (p) => { con += (p ? p + ' ' : ''); if (!q.length) { needInput = true; con += '\n'; return null; } const v = String(q.shift()); con += v + '\n'; return v; };
  const alert = (m) => log(String(m));
  try {
    const fn = new Function('console', 'prompt', 'alert', 'document', 'window', 'globalThis', 'self', '"use strict";\n' + code);
    fn(fakeConsole, prompt, alert, undefined, undefined, undefined, undefined);
    return { ok: true, out, console: con, needInput };
  } catch (e) {
    return { ok: false, out, console: con, needInput, error: (e && e.name ? e.name + ': ' + e.message : String(e)), line: lineOf(e) };
  }
}
function lineOf(e) { const m = /<anonymous>:(\d+):\d+/.exec(e && e.stack || ''); return m ? Math.max(1, +m[1] - 3) : null; }

let csInstalled = false;
function runCS(code, inputs) {
  let out = '', con = '', needInput = false; const q = (inputs || []).slice();
  const io = { write: (s) => { out += s; con += s; if (out.length > 50000) throw new Error('output too long'); }, read: () => { if (!q.length) { needInput = true; con += '\n'; return null; } const v = String(q.shift()); con += v + '\n'; return v; } };
  let js;
  try { js = CSHARP.transpile(code); } catch (e) { return { ok: false, out: '', console: '', error: 'CompileError: ' + (e && e.message || e) }; }
  CSHARP.install(self, io);
  try { new Function('"use strict";\n' + js)(); return { ok: true, out, console: con, needInput }; }
  catch (e) {
    if (e && e.Type) return { ok: false, out, console: con, needInput, error: `Unhandled exception. System.${e.Type}: ${e.message}` };
    if (e instanceof SyntaxError || e instanceof ReferenceError) return { ok: false, out, console: con, needInput, error: 'CompileError: ' + e.message };
    return { ok: false, out, console: con, needInput, error: String(e && e.message || e) };
  }
}

lockNet();
onmessage = (e) => {
  const m = e.data; if (m.op === 'warm') return;
  let r;
  try { r = m.lang === 'cs' ? runCS(m.code, m.inputs) : runJS(m.code, m.inputs); }
  catch (err) { r = { ok: false, out: '', console: '', error: String(err) }; }
  r.id = m.id; postMessage(r);
};
