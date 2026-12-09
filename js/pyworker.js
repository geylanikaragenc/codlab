/* Python çalıştırıcı (Skulpt). Ana iş parçacığından yalıtılmış; zaman aşımında ana taraf bu worker'ı sonlandırır. */
let ready = false, loadErr = null;
try { importScripts('../vendor/skulpt.min.js', '../vendor/skulpt-stdlib.js'); ready = typeof Sk !== 'undefined'; } catch (e) { loadErr = String(e); }

// Skulpt'ta olmayan yeni sözdizimini eşdeğerine çevirir: match/case (3.10) ve := (3.8). Satır sayısı korunur.
function prep(code) {
  let need = false; const lines = String(code).replace(/\r/g, '').split('\n');
  const ind = (l) => /^\s*/.exec(l)[0].length;
  const splitBar = (p) => { const out = []; let d = 0, q = null, cur = ''; for (const ch of p) { if (q) { cur += ch; if (ch === q) q = null; continue; } if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; } if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) d--; if (ch === '|' && !d) { out.push(cur.trim()); cur = ''; } else cur += ch; } out.push(cur.trim()); return out; };
  const altCond = (a) => {
    if (a === '_') return 'True';
    if (/^[A-Za-z_]\w*$/.test(a) && !/^(True|False|None)$/.test(a)) return `__mb("${a}")`;
    const as = /^(.+?)\s+as\s+([A-Za-z_]\w*)$/.exec(a); if (as) return `(${altCond(as[1])} and __mb("${as[2]}"))`;
    if (/^(int|str|float|bool|list|dict|tuple|set)\(\s*\)$/.test(a)) return `isinstance(__ms[0], ${a.slice(0, a.indexOf('('))})`;
    if (/^\[.*\]$|^\(.*,.*\)$/.test(a)) { const inner = a.slice(1, -1).trim(); const items = inner ? splitBar(inner.replace(/,/g, '|')) : []; if (items.every(x => /^[A-Za-z_]\w*$|^\*[A-Za-z_]\w*$/.test(x) || /^[-\d."']/.test(x))) { const star = items.findIndex(x => x.startsWith('*')); const len = star >= 0 ? `len(__ms[0]) >= ${items.length - 1}` : `len(__ms[0]) == ${items.length}`; return `(isinstance(__ms[0], (list, tuple)) and ${len}${items.map((x, k) => star >= 0 && k >= star ? '' : /^[A-Za-z_]\w*$/.test(x) ? (x === '_' ? '' : ` and __mbv("${x}", __ms[0][${k}])`) : ` and __ms[0][${k}] == ${x}`).join('')})`; } }
    return `__ms[0] == (${a})`;
  };
  const stack = [];
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i]; if (!l.trim() || /^\s*#/.test(l)) continue;
    const n = ind(l);
    while (stack.length && n <= stack[stack.length - 1].ind) stack.pop();
    const top = stack[stack.length - 1];
    const cm = /^(\s*)case\s+(.+?)\s*:\s*(#.*)?$/.exec(l);
    if (top && cm && n === top.caseInd) {
      let pat = cm[2], guard = null; const gm = /^(.+?)\s+if\s+(.+)$/.exec(pat); if (gm) { pat = gm[1]; guard = gm[2]; }
      const alts = splitBar(pat); const cond = alts.map(altCond).join(' or ');
      if (pat.trim() === '_' && !guard) lines[i] = `${cm[1]}${top.first ? 'if True' : 'else'}:`;
      else lines[i] = `${cm[1]}${top.first ? 'if' : 'elif'} (${cond})${guard ? ` and (${guard})` : ''}:`;
      top.first = false; need = true; continue;
    }
    const mm = /^(\s*)match\s+(.+?)\s*:\s*(#.*)?$/.exec(l);
    if (mm && !/^\s*match\s*[=.(\[]/.test(l)) {
      let j = i + 1; while (j < lines.length && (!lines[j].trim() || /^\s*#/.test(lines[j]))) j++;
      if (j < lines.length && /^\s*case\s/.test(lines[j]) && ind(lines[j]) > n) { lines[i] = `${mm[1]}if __ms.__setitem__(0, (${mm[2]})) is None:`; stack.push({ ind: n, caseInd: ind(lines[j]), first: true }); need = true; continue; }
    }
    if (l.includes(':=')) { const r = l.replace(/\(\s*([A-Za-z_]\w*)\s*:=\s*/g, (m, v) => `__w("${v}", `); if (r !== l) { lines[i] = r; need = true; } }
  }
  return { code: lines.join('\n'), need };
}
const HELP = "import sys as __sy;__mm=__sy.modules['__main__'];del __sy;__ms=[None];__w=lambda n,v:(setattr(__mm,n,v),v)[1];__mb=lambda n:(setattr(__mm,n,__ms[0]),True)[1];__mbv=lambda n,v:(setattr(__mm,n,v),True)[1]";

// interactive: girdi bitince program askıda kalır ve o ana kadarki çıktı "needInput" ile döner (ana taraf değeri sorup baştan çalıştırır)
function run(code, inputs, interactive, seed) {
  return new Promise((res) => {
    let out = '', con = '', needInput = false, done = false;
    const fin = (r) => { if (!done) { done = true; res(r); } };
    const queue = (inputs || []).slice();
    const pp = prep(code);
    const shift = seed != null || pp.need ? 1 : 0;
    const fixLine = (s) => shift ? String(s).replace(/on line (\d+)/g, (m, n) => 'on line ' + Math.max(1, n - shift)) : s;
    Sk.configure({
      __future__: Sk.python3,
      execLimit: 5000,
      killableWhile: true, killableFor: true,
      output: (t) => { out += t; con += t; if (out.length > 50000) throw new Sk.builtin.RuntimeError('output too long'); },
      inputfunTakesPrompt: true,
      inputfun: (p) => {
        con += (p == null ? '' : String(p));
        if (!queue.length) {
          needInput = true;
          if (interactive) { fin({ ok: true, out, console: con, needInput: true, prompt: p == null ? '' : String(p) }); return new Promise(() => { }); }
          con += '\n'; return '';
        }
        const v = String(queue.shift()); con += v + '\n'; return v;
      },
      read: (f) => { if (Sk.builtinFiles === undefined || Sk.builtinFiles.files[f] === undefined) throw "File not found: '" + f + "'"; return Sk.builtinFiles.files[f]; }
    });
    const head = [seed != null ? 'import random as __qr;__qr.seed(' + (seed | 0) + ');del __qr' : '', pp.need ? HELP : ''].filter(Boolean).join(';');
    const src = (shift ? head + '\n' : '') + pp.code;
    Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, src, true))
      .then(() => fin({ ok: true, out, console: con, needInput }), (err) => fin({ ok: false, out, console: con, needInput, error: fixLine(err && err.toString ? err.toString() : String(err)) }));
  });
}

onmessage = async (e) => {
  const m = e.data;
  if (m.op === 'warm') return;
  if (!ready) { postMessage({ id: m.id, ok: false, out: '', console: '', error: 'Python unavailable: ' + loadErr }); return; }
  try { const r = await run(m.code, m.inputs, m.interactive, m.seed); r.id = m.id; postMessage(r); }
  catch (err) { postMessage({ id: m.id, ok: false, out: '', console: '', error: String(err) }); }
};
