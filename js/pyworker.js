/* Python çalıştırıcı (Skulpt). Ana iş parçacığından yalıtılmış; zaman aşımında ana taraf bu worker'ı sonlandırır. */
let ready = false, loadErr = null;
try { importScripts('../vendor/skulpt.min.js', '../vendor/skulpt-stdlib.js'); ready = typeof Sk !== 'undefined'; } catch (e) { loadErr = String(e); }

function run(code, inputs) {
  let out = '', con = '', needInput = false;
  const queue = (inputs || []).slice();
  Sk.configure({
    __future__: Sk.python3,
    execLimit: 5000,
    killableWhile: true, killableFor: true,
    output: (t) => { out += t; con += t; if (out.length > 50000) throw new Sk.builtin.RuntimeError('output too long'); },
    inputfunTakesPrompt: true,
    inputfun: (p) => { con += (p || ''); if (!queue.length) { needInput = true; con += '\n'; return ''; } const v = String(queue.shift()); con += v + '\n'; return v; },
    read: (f) => { if (Sk.builtinFiles === undefined || Sk.builtinFiles.files[f] === undefined) throw "File not found: '" + f + "'"; return Sk.builtinFiles.files[f]; }
  });
  return Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, code, true))
    .then(() => ({ ok: true, out, console: con, needInput }), (err) => ({ ok: false, out, console: con, needInput, error: err && err.toString ? err.toString() : String(err) }));
}

onmessage = async (e) => {
  const m = e.data;
  if (m.op === 'warm') return;
  if (!ready) { postMessage({ id: m.id, ok: false, out: '', console: '', error: 'Python unavailable: ' + loadErr }); return; }
  try { const r = await run(m.code, m.inputs); r.id = m.id; postMessage(r); }
  catch (err) { postMessage({ id: m.id, ok: false, out: '', console: '', error: String(err) }); }
};
