/* C# çalıştırıcı (eğitim alt kümesi). C# kaynağını JavaScript'e çevirir ve bir Web Worker içinde çalıştırır.
   Desteklenenler: üst düzey ifadeler (top-level statements), Main içeren Program sınıfı, int/double/string/bool/char/var,
   diziler, List<T>, Dictionary<K,V>, if/else, switch, for/foreach/while/do, yerel fonksiyonlar, sınıflar (alan, özellik,
   kurucu, metot, kalıtım, override ToString), try/catch/throw, string interpolation ($"{x:F2}"), temel LINQ, Math, Console.
   Tamsayı bölmesi C#'taki gibi kesilir (iki taraf da tamsayı türündeyse). */
(function (G) {
  'use strict';
  const CS = G.CSHARP = {};

  /* ---------------- 1. Sözcükleme ---------------- */
  const OPS = ['>>=', '<<=', '??=', '=>', '==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '??', '?.', '::', '<<'];
  function lex(src) {
    const t = []; let i = 0; const n = src.length;
    while (i < n) {
      const c = src[i];
      if (/\s/.test(c)) { let j = i; while (j < n && /\s/.test(src[j])) j++; t.push({ k: 'ws', v: src.slice(i, j) }); i = j; continue; }
      if (c === '/' && src[i + 1] === '/') { let j = src.indexOf('\n', i); if (j < 0) j = n; t.push({ k: 'ws', v: ' ' }); i = j; continue; }
      if (c === '/' && src[i + 1] === '*') { let j = src.indexOf('*/', i + 2); j = j < 0 ? n : j + 2; t.push({ k: 'ws', v: ' ' }); i = j; continue; }
      if (c === '$' && (src[i + 1] === '"' || (src[i + 1] === '@' && src[i + 2] === '"'))) {
        let j = i + (src[i + 1] === '@' ? 3 : 2); const parts = []; let buf = '';
        while (j < n && src[j] !== '"') {
          if (src[j] === '{' && src[j + 1] === '{') { buf += '{'; j += 2; continue; }
          if (src[j] === '}' && src[j + 1] === '}') { buf += '}'; j += 2; continue; }
          if (src[j] === '\\' && src[i + 1] !== '@') { buf += src[j] + src[j + 1]; j += 2; continue; }
          if (src[j] === '{') {
            parts.push({ s: buf }); buf = ''; let d = 1, k = j + 1, inS = false;
            while (k < n && d) { const ch = src[k]; if (inS) { if (ch === '\\') k++; else if (ch === '"') inS = false; } else if (ch === '"') inS = true; else if (ch === '{') d++; else if (ch === '}') d--; if (d) k++; }
            let expr = src.slice(j + 1, k), fmt = '', depth = 0, inq = false;
            for (let q = 0; q < expr.length; q++) { const ch = expr[q]; if (ch === '"') inq = !inq; if (inq) continue; if ('([{'.includes(ch)) depth++; else if (')]}'.includes(ch)) depth--; else if (ch === ':' && !depth && expr[q + 1] !== ':' && !/\?[^:]*$/.test(expr.slice(0, q))) { fmt = expr.slice(q + 1); expr = expr.slice(0, q); break; } }
            let align = ''; const am = /^(.*?),\s*(-?\d+)\s*$/.exec(expr); if (am && !/[(\[]/.test(expr.slice(expr.lastIndexOf(',')))) { expr = am[1]; align = am[2]; }
            parts.push({ e: expr, f: fmt, a: align }); j = k + 1; continue;
          }
          buf += src[j]; j++;
        }
        parts.push({ s: buf }); t.push({ k: 'interp', v: parts }); i = j + 1; continue;
      }
      if (c === '@' && src[i + 1] === '"') { let j = i + 2, s = ''; while (j < n) { if (src[j] === '"' && src[j + 1] === '"') { s += '"'; j += 2; continue; } if (src[j] === '"') break; s += src[j++]; } t.push({ k: 'str', v: JSON.stringify(s) }); i = j + 1; continue; }
      if (c === '"') { let j = i + 1; while (j < n && src[j] !== '"') { if (src[j] === '\\') j++; j++; } t.push({ k: 'str', v: src.slice(i, j + 1) }); i = j + 1; continue; }
      if (c === "'") { let j = i + 1; while (j < n && src[j] !== "'") { if (src[j] === '\\') j++; j++; } const inner = src.slice(i + 1, j); t.push({ k: 'chr', v: JSON.stringify(JSON.parse('"' + inner.replace(/"/g, '\\"') + '"')) }); i = j + 1; continue; }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        const m = /^(0x[0-9a-fA-F_]+|[0-9_]*\.?[0-9_]+(?:[eE][+-]?[0-9]+)?)([fFdDmMlLuU]{0,2})/.exec(src.slice(i));
        const raw = m[1].replace(/_/g, ''), suf = m[2].toLowerCase();
        t.push({ k: 'num', v: raw, dbl: /[.eE]/.test(raw) && !/^0x/i.test(raw) || /[fdm]/.test(suf) }); i += m[0].length; continue;
      }
      if (/[A-Za-z_çğıöşüÇĞİÖŞÜ]/.test(c)) { const m = /^[A-Za-z_0-9çğıöşüÇĞİÖŞÜ]+/.exec(src.slice(i)); t.push({ k: 'id', v: m[0] }); i += m[0].length; continue; }
      const op = OPS.find(o => src.startsWith(o, i)); if (op) { t.push({ k: 'op', v: op }); i += op.length; continue; }
      t.push({ k: 'op', v: c }); i++;
    }
    return t;
  }

  /* ---------------- 2. Yardımcılar ---------------- */
  const PRIM = new Set(['int', 'long', 'short', 'byte', 'uint', 'ulong', 'double', 'float', 'decimal', 'string', 'bool', 'char', 'object', 'var', 'dynamic']);
  const DBL = new Set(['double', 'float', 'decimal']);
  const INTT = new Set(['int', 'long', 'short', 'byte', 'uint', 'ulong']);
  const MODS = new Set(['public', 'private', 'protected', 'internal', 'static', 'readonly', 'sealed', 'abstract', 'virtual', 'override', 'async', 'unsafe', 'extern', 'new', 'partial', 'const']);
  const KW = new Set(['if', 'else', 'for', 'foreach', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue', 'return', 'new', 'class', 'struct', 'try', 'catch', 'finally', 'throw', 'using', 'namespace', 'in', 'is', 'as', 'null', 'true', 'false', 'this', 'base', 'typeof', 'sizeof', 'enum', 'interface', 'record', 'goto', 'lock', 'yield', 'await', 'out', 'ref', 'params']);
  const sig = (t) => t.filter(x => x.k !== 'ws');

  // Belirteç dizisinde i konumundan başlayan tür ifadesinin bittiği konumu döndürür (yoksa -1). Boşlukları atlanmış dizi üzerinde çalışır.
  function typeEnd(s, i, known) {
    const x = s[i]; if (!x || x.k !== 'id') return -1;
    if (!(PRIM.has(x.v) || known.has(x.v) || /^(List|Dictionary|HashSet|Queue|Stack|IEnumerable|Func|Action|Tuple|KeyValuePair)$/.test(x.v))) return -1;
    let j = i + 1;
    if (s[j] && s[j].v === '<') { let d = 0; for (; j < s.length; j++) { if (s[j].v === '<') d++; else if (s[j].v === '>') { d--; if (!d) { j++; break; } } else if (s[j].v === '>>') { d -= 2; if (d <= 0) { j++; break; } } else if (!(s[j].k === 'id' || s[j].v === ',' || s[j].v === '[' || s[j].v === ']' || s[j].v === '?')) return -1; } }
    while (s[j] && s[j].v === '?') j++;
    while (s[j] && s[j].v === '[' && s[j + 1] && (s[j + 1].v === ']' || s[j + 1].v === ',')) { j += 2; while (s[j - 1].v === ',') j++; }
    while (s[j] && s[j].v === '?') j++;
    return j;
  }
  const baseType = (s, i, e) => s.slice(i, e).map(x => x.v).join('');
  function matchClose(s, i) { const o = s[i].v, c = { '(': ')', '[': ']', '{': '}' }[o]; let d = 0; for (let j = i; j < s.length; j++) { if (s[j].v === o) d++; else if (s[j].v === c) { d--; if (!d) return j; } } return s.length - 1; }

  /* ---------------- 3. Dönüştürücü ---------------- */
  function transpile(src) {
    const toks = sig(lex(src));
    const known = new Set(), classes = {}, enums = new Set(), dblVars = new Set(), dblFns = new Set(), strVars = new Set();
    // sınıf ve enum adlarını önceden topla
    for (let i = 0; i < toks.length; i++) {
      if ((toks[i].v === 'class' || toks[i].v === 'struct' || toks[i].v === 'record' || toks[i].v === 'interface') && toks[i + 1] && toks[i + 1].k === 'id') known.add(toks[i + 1].v);
      if (toks[i].v === 'enum' && toks[i + 1] && toks[i + 1].k === 'id') { known.add(toks[i + 1].v); enums.add(toks[i + 1].v); }
    }
    // double değişken ve fonksiyonlarını topla (bölme türü için)
    for (let i = 0; i < toks.length; i++) {
      const e = typeEnd(toks, i, known); if (e < 0) continue;
      const tn = toks[i].v, nm = toks[e];
      if (nm && nm.k === 'id' && toks[e + 1] && toks[e + 1].v === '(') { if (DBL.has(tn) && e === i + 1) dblFns.add(nm.v); continue; }
      if (nm && nm.k === 'id' && e === i + 1) {
        if (DBL.has(tn)) dblVars.add(nm.v);
        if (tn === 'string') strVars.add(nm.v);
        if (tn === 'var' && toks[e + 1] && toks[e + 1].v === '=') { const v = toks[e + 2]; if (v && v.k === 'num' && v.dbl) dblVars.add(nm.v); }
      }
    }
    const ctx = { known, classes, enums, dblVars, dblFns, strVars };
    // namespace ve using satırlarını temizle
    let s = [];
    for (let i = 0; i < toks.length; i++) {
      const x = toks[i];
      if (x.v === 'using' && toks[i + 1] && toks[i + 1].v !== '(') { while (i < toks.length && toks[i].v !== ';') i++; continue; }
      if (x.v === 'namespace') { let j = i + 1; while (j < toks.length && toks[j].v !== '{' && toks[j].v !== ';') j++; if (toks[j] && toks[j].v === '{') { const c = matchClose(toks, j); toks.splice(c, 1); } i = j; continue; }
      s.push(x);
    }
    // üst düzeyi: sınıflar / enumlar / ifadeler
    const top = [], defs = [], mainBodies = [];
    for (let i = 0; i < s.length; i++) {
      let j = i; while (s[j] && MODS.has(s[j].v)) j++;
      if (s[j] && (s[j].v === 'class' || s[j].v === 'struct' || s[j].v === 'record' || s[j].v === 'interface' || s[j].v === 'enum')) {
        let b = j; while (b < s.length && s[b].v !== '{' && s[b].v !== ';') b++;
        if (s[b].v === ';') { i = b; continue; }
        const c = matchClose(s, b); const head = s.slice(j, b), body = s.slice(b + 1, c);
        if (s[j].v === 'enum') defs.push(enumDef(head[1].v, body));
        else if (s[j].v !== 'interface') { const r = classDef(head, body, ctx); defs.push(r.js); if (r.main) mainBodies.push(r.main); }
        i = c; continue;
      }
      top.push(s[i]);
    }
    let out = defs.join('\n') + '\n' + block(top, ctx, null) + '\n' + mainBodies.join('\n');
    return out;
  }

  function enumDef(name, body) {
    const names = []; let k = 0;
    body.forEach(x => { if (x.k === 'id') names.push(x.v); });
    return `const ${name} = Object.freeze({${names.map((n) => `${n}: __enumVal(${JSON.stringify(name)}, ${JSON.stringify(n)}, ${k++})`).join(', ')}});`;
  }

  // Sınıf tanımı
  function classDef(head, body, ctx) {
    const name = head[1].v; let base = null;
    const ci = head.findIndex(x => x.v === ':');
    if (ci > 0) { const bases = head.slice(ci + 1).filter(x => x.k === 'id').map(x => x.v); base = bases.find(b => ctx.known.has(b) && !/^I[A-Z]/.test(b)) || null; }
    const info = { name, base, fields: new Set(), statics: new Set(), methods: new Set(), smethods: new Set() };
    ctx.classes[name] = info;
    // üyeleri ayır
    const members = []; let i = 0;
    while (i < body.length) {
      let j = i; const mods = []; while (body[j] && (MODS.has(body[j].v) || body[j].v === '[')) { if (body[j].v === '[') { j = matchClose(body, j) + 1; continue; } mods.push(body[j].v); j++; }
      if (!body[j]) break;
      // kurucu
      if (body[j].v === name && body[j + 1] && body[j + 1].v === '(') {
        const pc = matchClose(body, j + 1); let k = pc + 1, baseArgs = null;
        if (body[k] && body[k].v === ':') { const bp = k + 2; const bc = matchClose(body, bp); baseArgs = body.slice(bp + 1, bc); k = bc + 1; }
        let bodyT; if (body[k].v === '=>') { let e = k; while (body[e].v !== ';') e++; bodyT = body.slice(k + 1, e); k = e + 1; bodyT = bodyT.concat([{ k: 'op', v: ';' }]); }
        else { const bc = matchClose(body, k); bodyT = body.slice(k + 1, bc); k = bc + 1; }
        members.push({ kind: 'ctor', params: body.slice(j + 2, pc), baseArgs, body: bodyT }); i = k; continue;
      }
      const te = typeEnd(body, j, ctx.known.add(name) && ctx.known);
      let typeName = null, nameIdx = j;
      if (te > 0 && body[te] && body[te].k === 'id') { typeName = baseType(body, j, te); nameIdx = te; }
      else if (body[j].v === 'void' && body[j + 1] && body[j + 1].k === 'id') { typeName = 'void'; nameIdx = j + 1; }
      else { i = j + 1; continue; }
      const mname = body[nameIdx].v; const nx = body[nameIdx + 1];
      const isStatic = mods.includes('static') || mods.includes('const');
      if (nx && nx.v === '(') {
        const pc = matchClose(body, nameIdx + 1); let k = pc + 1, bodyT;
        if (body[k] && body[k].v === '=>') { let e = k; while (body[e].v !== ';') e++; bodyT = [{ k: 'id', v: 'return' }].concat(body.slice(k + 1, e), [{ k: 'op', v: ';' }]); k = e + 1; }
        else if (body[k] && body[k].v === '{') { const bc = matchClose(body, k); bodyT = body.slice(k + 1, bc); k = bc + 1; }
        else { while (body[k] && body[k].v !== ';') k++; k++; i = k; continue; }
        if (DBL.has(typeName)) ctx.dblFns.add(mname);
        members.push({ kind: 'method', name: mname, params: body.slice(nameIdx + 2, pc), body: bodyT, isStatic, type: typeName });
        (isStatic ? info.smethods : info.methods).add(mname); i = k; continue;
      }
      if (nx && nx.v === '{') { // özellik
        const bc = matchClose(body, nameIdx + 1); const acc = body.slice(nameIdx + 2, bc);
        let k = bc + 1, init = null;
        if (body[k] && body[k].v === '=') { let e = k; while (body[e].v !== ';') e++; init = body.slice(k + 1, e); k = e + 1; }
        const getIdx = acc.findIndex(x => x.v === 'get');
        if (getIdx >= 0 && acc[getIdx + 1] && (acc[getIdx + 1].v === '{' || acc[getIdx + 1].v === '=>')) {
          let gb; if (acc[getIdx + 1].v === '=>') { let e = getIdx + 2; while (acc[e] && acc[e].v !== ';') e++; gb = [{ k: 'id', v: 'return' }].concat(acc.slice(getIdx + 2, e), [{ k: 'op', v: ';' }]); }
          else { const gc = matchClose(acc, getIdx + 1); gb = acc.slice(getIdx + 2, gc); }
          members.push({ kind: 'getter', name: mname, body: gb, isStatic });
        } else members.push({ kind: 'field', name: mname, init, isStatic, type: typeName });
        if (DBL.has(typeName)) ctx.dblVars.add(mname);
        (isStatic ? info.statics : info.fields).add(mname); i = k; continue;
      }
      if (nx && nx.v === '=>') { let e = nameIdx + 2; while (body[e].v !== ';') e++; members.push({ kind: 'getter', name: mname, body: [{ k: 'id', v: 'return' }].concat(body.slice(nameIdx + 2, e), [{ k: 'op', v: ';' }]), isStatic }); info.fields.add(mname); i = e + 1; continue; }
      // alan(lar): tür ad (= ifade)? (, ad (= ifade)?)* ;
      let k = nameIdx; let e = k; let d = 0; while (e < body.length) { const v = body[e].v; if ('([{'.includes(v)) d++; else if (')]}'.includes(v)) d--; else if (v === ';' && !d) break; e++; }
      const decl = body.slice(k, e); const parts = []; let cur = [], dd = 0; decl.forEach(x => { if ('([{'.includes(x.v)) dd++; if (')]}'.includes(x.v)) dd--; if (x.v === ',' && !dd) { parts.push(cur); cur = []; } else cur.push(x); }); parts.push(cur);
      parts.forEach(p => { const fn = p[0].v; const init = p[1] && p[1].v === '=' ? p.slice(2) : null; members.push({ kind: 'field', name: fn, init, isStatic, type: typeName }); (isStatic ? info.statics : info.fields).add(fn); if (DBL.has(typeName)) ctx.dblVars.add(fn); });
      i = e + 1;
    }
    // Program/Main sınıfı: statik üyeler üst düzeye
    const mainM = members.find(m => m.kind === 'method' && m.name === 'Main' && m.isStatic);
    if (mainM && !members.some(m => !m.isStatic && m.kind !== 'ctor')) {
      const parts = [];
      members.forEach(m => {
        if (m === mainM) return;
        if (m.kind === 'field') parts.push(`let ${m.name} = ${m.init ? expr(m.init, ctx, null) : defVal(m.type)};`);
        else if (m.kind === 'method') parts.push(`function ${m.name}(${params(m.params, ctx)}) {\n${block(m.body, ctx, null)}\n}`);
        else if (m.kind === 'getter') parts.push(`Object.defineProperty(globalThis, ${JSON.stringify(m.name)}, { get() {\n${block(m.body, ctx, null)}\n}, configurable: true });`);
      });
      delete ctx.classes[name];
      return { js: parts.join('\n'), main: block(mainM.body, ctx, null) };
    }
    const lines = [`class ${name}${base ? ' extends ' + base : ''} {`];
    members.forEach(m => {
      const scope = { cls: info, locals: new Set() };
      if (m.kind === 'field') lines.push(`  ${m.isStatic ? 'static ' : ''}${m.name} = ${m.init ? expr(m.init, ctx, m.isStatic ? { cls: info, locals: new Set(), stat: true } : scope) : defVal(m.type)};`);
      else if (m.kind === 'getter') lines.push(`  ${m.isStatic ? 'static ' : ''}get ${m.name}() {\n${block(m.body, ctx, m.isStatic ? { cls: info, locals: new Set(), stat: true } : scope)}\n  }`);
      else if (m.kind === 'ctor') {
        const ps = paramNames(m.params); ps.forEach(p => scope.locals.add(p));
        let pre = ''; if (base) pre = `super(${m.baseArgs ? exprList(m.baseArgs, ctx, scope) : ''});\n`;
        lines.push(`  constructor(${params(m.params, ctx)}) {\n${pre}${block(m.body, ctx, scope)}\n  }`);
      } else if (m.kind === 'method') {
        const sc = m.isStatic ? { cls: info, locals: new Set(), stat: true } : scope; paramNames(m.params).forEach(p => sc.locals.add(p));
        const nm = m.name === 'ToString' ? 'ToString' : m.name;
        lines.push(`  ${m.isStatic ? 'static ' : ''}${nm}(${params(m.params, ctx)}) {\n${block(m.body, ctx, sc)}\n  }`);
        if (m.name === 'ToString' && !m.isStatic) lines.push('  toString() { return this.ToString(); }');
      }
    });
    lines.push('}');
    if (base && !members.some(m => m.kind === 'ctor')) { /* JS varsayılan kurucusu super(...args) çağırır */ }
    return { js: lines.join('\n') };
  }
  const defVal = (t) => !t ? 'null' : (INTT.has(t) || DBL.has(t)) ? '0' : t === 'bool' ? 'false' : 'null';
  function paramNames(ps) { const out = []; let d = 0, cur = []; ps.concat([{ v: ',' }]).forEach(x => { if (x.v === '<' || x.v === '(' || x.v === '[') d++; if (x.v === '>' || x.v === ')' || x.v === ']') d--; if (x.v === ',' && !d) { const eq = cur.findIndex(y => y.v === '='); const head = eq >= 0 ? cur.slice(0, eq) : cur; const id = head.filter(y => y.k === 'id').pop(); if (id) out.push(id.v); cur = []; } else cur.push(x); }); return out; }
  function params(ps, ctx) {
    const out = []; let d = 0, cur = [];
    ps.concat([{ v: ',' }]).forEach(x => {
      if (x.v === '<' || x.v === '(' || x.v === '[') d++; if (x.v === '>' || x.v === ')' || x.v === ']') d--;
      if (x.v === ',' && !d) {
        const eq = cur.findIndex(y => y.v === '='); const head = eq >= 0 ? cur.slice(0, eq) : cur; const id = head.filter(y => y.k === 'id' && !['ref', 'out', 'params', 'in', 'this'].includes(y.v)).pop();
        if (id) { const tn = head[0] && head[0].v; if (DBL.has(tn)) ctx.dblVars.add(id.v); if (tn === 'string') ctx.strVars.add(id.v); out.push((head.some(y => y.v === 'params') ? '...' : '') + id.v + (eq >= 0 ? ' = ' + expr(cur.slice(eq + 1), ctx, null) : '')); }
        cur = [];
      } else cur.push(x);
    });
    return out.join(', ');
  }

  // Bir ifade dizisini (statement listesi) JS'e çevirir
  function block(t, ctx, scope) {
    const out = []; let i = 0;
    const atStmtStart = (k) => k === 0 || [';', '{', '}', ':'].includes(t[k - 1].v) || (t[k - 1].v === ')' && false);
    while (i < t.length) {
      const x = t[i];
      // yerel fonksiyon: (static)? TYPE NAME ( ... ) {   ya da void
      if (atStmtStart(i)) {
        let j = i; while (t[j] && (t[j].v === 'static' || t[j].v === 'async')) j++;
        let te = typeEnd(t, j, ctx.known); if (te < 0 && t[j] && t[j].v === 'void') te = j + 1;
        if (te > 0 && t[te] && t[te].k === 'id' && t[te + 1] && t[te + 1].v === '(' && !KW.has(t[te].v)) {
          const pc = matchClose(t, te + 1);
          if (t[pc + 1] && (t[pc + 1].v === '{' || t[pc + 1].v === '=>')) {
            const fname = t[te].v; if (DBL.has(t[j].v)) ctx.dblFns.add(fname);
            const sc = { cls: scope && scope.cls, locals: new Set(scope ? scope.locals : []), stat: scope && scope.stat }; paramNames(t.slice(te + 2, pc)).forEach(p => sc.locals.add(p));
            let bodyT, k;
            if (t[pc + 1].v === '=>') { let e = pc + 2; while (t[e].v !== ';') e++; bodyT = [{ k: 'id', v: 'return' }].concat(t.slice(pc + 2, e), [{ k: 'op', v: ';' }]); k = e + 1; }
            else { const bc = matchClose(t, pc + 1); bodyT = t.slice(pc + 2, bc); k = bc + 1; }
            out.push(`function ${fname}(${params(t.slice(te + 2, pc), ctx)}) {\n${block(bodyT, ctx, sc)}\n}`); i = k; continue;
          }
        }
        // değişken bildirimi
        let cj = i, isConst = false; if (t[cj] && t[cj].v === 'const') { isConst = true; cj++; }
        const de = typeEnd(t, cj, ctx.known);
        if (de > 0 && t[de] && t[de].k === 'id' && !KW.has(t[de].v) && t[de + 1] && ['=', ';', ','].includes(t[de + 1].v)) {
          const tn = baseType(t, cj, de); let e = de, d = 0; while (e < t.length) { const v = t[e].v; if ('([{'.includes(v)) d++; else if (')]}'.includes(v)) d--; else if (v === ';' && !d) break; e++; }
          if (scope) declNames(t.slice(de, e)).forEach(n => scope.locals.add(n));
          out.push((isConst ? 'const ' : 'let ') + declList(t.slice(de, e), tn, ctx, scope) + ';'); i = e + 1; continue;
        }
      }
      if (x.v === 'foreach') {
        const pc = matchClose(t, i + 1); const inside = t.slice(i + 2, pc); const inI = inside.findIndex(y => y.v === 'in');
        const head = inside.slice(0, inI); const vname = head[head.length - 1].v; if (scope) scope.locals.add(vname);
        if (head.length >= 2 && DBL.has(head[0].v)) ctx.dblVars.add(vname);
        out.push(`for (const ${vname} of __it(${expr(inside.slice(inI + 1), ctx, scope)}))`); i = pc + 1; continue;
      }
      if (x.v === 'for' && t[i + 1] && t[i + 1].v === '(') {
        const pc = matchClose(t, i + 1); const inside = t.slice(i + 2, pc); const parts = [[]]; let d = 0; inside.forEach(y => { if ('([{'.includes(y.v)) d++; if (')]}'.includes(y.v)) d--; if (y.v === ';' && !d) parts.push([]); else parts[parts.length - 1].push(y); });
        let init = parts[0]; const te2 = typeEnd(init, 0, ctx.known); let initJs;
        if (te2 > 0 && init[te2] && init[te2].k === 'id') { if (scope) declNames(init.slice(te2)).forEach(n => scope.locals.add(n)); initJs = 'let ' + declList(init.slice(te2), baseType(init, 0, te2), ctx, scope); }
        else initJs = expr(init, ctx, scope);
        out.push(`for (${initJs}; ${expr(parts[1] || [], ctx, scope)}; ${expr(parts[2] || [], ctx, scope)})`); i = pc + 1; continue;
      }
      if (x.v === 'catch') {
        let k = i + 1, vname = '__e', type = null;
        if (t[k] && t[k].v === '(') { const pc = matchClose(t, k); const inner = t.slice(k + 1, pc); type = inner[0] && inner[0].v; if (inner[1] && inner[1].k === 'id') vname = inner[1].v; k = pc + 1; }
        if (scope) scope.locals.add(vname);
        // ardışık catch bloklarını tek catch altında birleştir
        const branches = []; let kk = i;
        while (t[kk] && t[kk].v === 'catch') {
          let k2 = kk + 1, vn = '__e', ty = null; if (t[k2].v === '(') { const pc = matchClose(t, k2); const inner = t.slice(k2 + 1, pc); ty = inner[0] && inner[0].v; if (inner[1] && inner[1].k === 'id') vn = inner[1].v; k2 = pc + 1; }
          const bc = matchClose(t, k2); branches.push({ ty, vn, body: t.slice(k2 + 1, bc) }); kk = bc + 1;
        }
        let js = 'catch (__ex) {\n__ex = __wrapEx(__ex);\n';
        branches.forEach((b, bi) => { js += `${bi ? 'else ' : ''}if (__isEx(__ex, ${JSON.stringify(b.ty || 'Exception')})) { let ${b.vn} = __ex;\n${block(b.body, ctx, scope)}\n}\n`; });
        js += 'else throw __ex;\n}'; out.push(js); i = kk; continue;
      }
      if (x.v === 'case' || (x.v === 'default' && t[i + 1] && t[i + 1].v === ':')) {
        let e = i + 1; while (t[e] && t[e].v !== ':') e++; out.push(x.v === 'case' ? `case ${expr(t.slice(i + 1, e), ctx, scope)}:` : 'default:'); i = e + 1; continue;
      }
      if (['if', 'while', 'switch'].includes(x.v) && t[i + 1] && t[i + 1].v === '(') { const pc = matchClose(t, i + 1); out.push(`${x.v} (${expr(t.slice(i + 2, pc), ctx, scope)})`); i = pc + 1; continue; }
      if (['{', '}', 'else', 'do', 'try', 'finally', 'break', 'continue'].includes(x.v) || x.v === ';') { out.push(x.v === '{' ? '{' : x.v === '}' ? '}' : x.v === ';' ? ';' : x.v + ' '); i++; continue; }
      // ifade/komut: ; ya da { (lambda gövdesi yok) kadar
      let e = i, d = 0; while (e < t.length) { const v = t[e].v; if ('([{'.includes(v)) d++; else if (')]}'.includes(v)) { if (!d) break; d--; } else if (v === ';' && !d) break; e++; }
      out.push(expr(t.slice(i, e), ctx, scope) + (t[e] && t[e].v === ';' ? ';' : '')); i = (t[e] && t[e].v === ';') ? e + 1 : e;
      if (i === e && t[e] && t[e].v === '}') { /* blok sonu, bir sonraki turda */ }
    }
    return out.join('\n');
  }
  function declNames(t) { const names = []; let d = 0; t.forEach((y, k) => { if ('([{'.includes(y.v)) d++; if (')]}'.includes(y.v)) d--; if (!d && y.k === 'id' && (k === 0 || t[k - 1].v === ',')) names.push(y.v); }); return names; }
  function declList(t, tn, ctx, scope) {
    const parts = []; let cur = [], d = 0; t.forEach(y => { if ('([{'.includes(y.v)) d++; if (')]}'.includes(y.v)) d--; if (y.v === ',' && !d) { parts.push(cur); cur = []; } else cur.push(y); }); parts.push(cur);
    return parts.map(p => {
      const nm = p[0].v; if (DBL.has(tn)) ctx.dblVars.add(nm); if (tn === 'string') ctx.strVars.add(nm);
      if (p[1] && p[1].v === '=') {
        let init = p.slice(2);
        if (init[0] && init[0].v === '{' && /\[\]$/.test(tn)) { const c = matchClose(init, 0); return nm + ' = [' + exprList(init.slice(1, c), ctx, scope) + ']'; }
        if (init[0] && init[0].v === '[' && /(\[\]|List<|IEnumerable<)/.test(tn)) { const c = matchClose(init, 0); return nm + ' = [' + exprList(init.slice(1, c), ctx, scope) + ']'; }
        if (init[0] && init[0].v === 'new' && init[1] && init[1].v === '(') { // hedef türlü new()
          const pc = matchClose(init, 1); const ttoks = lex(tn).filter(z => z.k !== 'ws');
          init = [init[0]].concat(ttoks, init.slice(1));
        }
        return nm + ' = ' + expr(init, ctx, scope);
      }
      return nm + (INTT.has(tn) || DBL.has(tn) ? ' = 0' : tn === 'bool' ? ' = false' : '');
    }).join(', ');
  }
  function exprList(t, ctx, scope) { const parts = []; let cur = [], d = 0; t.forEach(y => { if ('([{'.includes(y.v)) d++; if (')]}'.includes(y.v)) d--; if (y.v === ',' && !d) { parts.push(cur); cur = []; } else cur.push(y); }); if (cur.length) parts.push(cur); return parts.map(p => expr(p, ctx, scope)).join(', '); }

  const CASTS = { int: 'Math.trunc', long: 'Math.trunc', short: 'Math.trunc', byte: 'Math.trunc', double: '__dbl', float: '__dbl', decimal: '__dbl', string: 'String', char: '__chr', object: '', bool: 'Boolean' };
  // İfade dönüştürücü
  function expr(t, ctx, scope) {
    if (!t.length) return '';
    let o = [];
    for (let i = 0; i < t.length; i++) {
      const x = t[i], prev = o.length ? o[o.length - 1] : null, pt = t[i - 1];
      if (x.k === 'interp') { o.push({ v: '`' + x.v.map(p => p.s !== undefined ? p.s.replace(/\\(?!["\\nt0])/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${').replace(/\\"/g, '"') : '${__fmt(' + expr(sig(lex(p.e)), ctx, scope) + (p.f ? ', ' + JSON.stringify(p.f) : ', ""') + (p.a ? ', ' + p.a : '') + ')}').join('') + '`', str: true }); continue; }
      if (x.k === 'str' || x.k === 'chr') { o.push({ v: x.v, str: true }); continue; }
      if (x.k === 'num') { o.push({ v: x.v, dbl: x.dbl, num: true }); continue; }
      // cast: ( type ) operand
      if (x.v === '(' && t[i + 1] && t[i + 1].k === 'id' && CASTS[t[i + 1].v] !== undefined && t[i + 2] && t[i + 2].v === ')' && t[i + 3] && (t[i + 3].k !== 'op' || t[i + 3].v === '(' || t[i + 3].v === '-')) {
        const { end } = primary(t, i + 3); const inner = expr(t.slice(i + 3, end), ctx, scope); const fn = CASTS[t[i + 1].v];
        o.push({ v: fn ? `${fn}(${inner})` : `(${inner})`, dbl: DBL.has(t[i + 1].v), cast: t[i + 1].v }); i = end - 1; continue;
      }
      if (x.v === 'new') {
        // new TYPE[n] / new TYPE[] {..} / new List<T>(){..} / new Dictionary<..>{..} / new Cls(..) { Prop = v }
        const te = typeEnd(t, i + 1, ctx.known); let k = te > 0 ? te : i + 2;
        const tn = te > 0 ? baseType(t, i + 1, te) : (t[i + 1] ? t[i + 1].v : '');
        if (t[i + 1] && (t[i + 1].v === '[' )) { const c = matchClose(t, i + 1); const b = matchClose(t, c + 1); o.push({ v: '[' + exprList(t.slice(c + 2, b), ctx, scope) + ']' }); i = b; continue; } // new[] {..}
        // dizi: tür sonrası [ ifade ]
        const bi = te > 0 ? te : i + 2; const arrTokStart = (t[i + 1] && t[i + 1].k === 'id') ? (te > 0 ? te : i + 2) : -1;
        if (arrTokStart > 0 && t[arrTokStart - 1] && t[arrTokStart - 1].v === ']' && /\[\]$/.test(tn) && t[arrTokStart] && t[arrTokStart].v === '{') { const c = matchClose(t, arrTokStart); o.push({ v: '[' + exprList(t.slice(arrTokStart + 1, c), ctx, scope) + ']' }); i = c; continue; }
        let j = i + 2; while (t[j] && t[j].v === '.') j += 2; // Namespace.Tür
        if (t[i + 1] && t[i + 1].k === 'id' && t[j] && t[j].v === '[' && t[j + 1] && t[j + 1].v !== ']') {
          const c = matchClose(t, j); const n = expr(t.slice(j + 1, c), ctx, scope); const el = t[i + 1].v;
          let k2 = c + 1; if (t[k2] && t[k2].v === '{') { const c2 = matchClose(t, k2); o.push({ v: '[' + exprList(t.slice(k2 + 1, c2), ctx, scope) + ']' }); i = c2; continue; }
          o.push({ v: `__arr(${n}, ${defVal(el) === 'null' ? (el === 'string' ? 'null' : 'null') : defVal(el)})` }); i = c; continue;
        }
        if (/^(List|HashSet|Queue|Stack|IEnumerable)\b/.test(tn)) {
          let args = ''; if (t[k] && t[k].v === '(') { const c = matchClose(t, k); args = expr(t.slice(k + 1, c), ctx, scope); k = c + 1; }
          let items = null; if (t[k] && t[k].v === '{') { const c = matchClose(t, k); items = exprList(t.slice(k + 1, c), ctx, scope); k = c + 1; }
          const kind = tn.startsWith('HashSet') ? 'set' : tn.startsWith('Queue') ? 'queue' : tn.startsWith('Stack') ? 'stack' : 'list';
          o.push({ v: `__coll(${JSON.stringify(kind)}, ${items !== null ? '[' + items + ']' : (args && !/^\d+$/.test(args.trim()) ? args : '[]')})` }); i = k - 1; continue;
        }
        if (/^Dictionary\b/.test(tn)) {
          let k2 = k; if (t[k2] && t[k2].v === '(') { k2 = matchClose(t, k2) + 1; }
          let pairs = '[]'; if (t[k2] && t[k2].v === '{') {
            const c = matchClose(t, k2); const inner = t.slice(k2 + 1, c); const ps = []; let p = 0;
            while (p < inner.length) {
              if (inner[p].v === '{') { const pc = matchClose(inner, p); ps.push('[' + exprList(inner.slice(p + 1, pc), ctx, scope) + ']'); p = pc + 1; }
              else if (inner[p].v === '[') { const pc = matchClose(inner, p); let e = pc + 2, d = 0; while (e < inner.length && !(inner[e].v === ',' && !d)) { if ('([{'.includes(inner[e].v)) d++; if (')]}'.includes(inner[e].v)) d--; e++; } ps.push('[' + expr(inner.slice(p + 1, pc), ctx, scope) + ', ' + expr(inner.slice(pc + 2, e), ctx, scope) + ']'); p = e; }
              else p++;
            }
            pairs = '[' + ps.join(', ') + ']'; k2 = c + 1;
          }
          o.push({ v: `__dict(${pairs})` }); i = k2 - 1; continue;
        }
        if (/Exception$/.test(tn)) { const c = matchClose(t, k); o.push({ v: `new __Ex(${JSON.stringify(tn)}${c > k + 1 ? ', ' + expr(t.slice(k + 1, c), ctx, scope) : ''})` }); i = c; continue; }
        if (tn === 'Random') { let c = k; if (t[k] && t[k].v === '(') c = matchClose(t, k); o.push({ v: 'new __Random()' }); i = c; continue; }
        if (tn === 'StringBuilder') { const c = matchClose(t, k); o.push({ v: `new __SB(${expr(t.slice(k + 1, c), ctx, scope)})` }); i = c; continue; }
        if (t[i + 1] && t[i + 1].k === 'id') {
          const c = t[k] && t[k].v === '(' ? matchClose(t, k) : k - 1; let js = `new ${t[i + 1].v}(${c > k ? exprList(t.slice(k + 1, c), ctx, scope) : ''})`;
          let k2 = c + 1; if (t[k2] && t[k2].v === '{') { const c2 = matchClose(t, k2); const inits = []; let cur = [], d = 0; t.slice(k2 + 1, c2).forEach(y => { if ('([{'.includes(y.v)) d++; if (')]}'.includes(y.v)) d--; if (y.v === ',' && !d) { inits.push(cur); cur = []; } else cur.push(y); }); if (cur.length) inits.push(cur); js = `__init(${js}, {${inits.map(p => p[0].v + ': ' + expr(p.slice(2), ctx, scope)).join(', ')}})`; k2 = c2 + 1; }
          o.push({ v: js }); i = k2 - 1; continue;
        }
      }
      if (x.k === 'id') {
        const nx = t[i + 1], afterDot = pt && (pt.v === '.' || pt.v === '?.');
        if (afterDot) {
          const map = { Length: 'length', Count: nx && nx.v === '(' ? '__Count' : 'length' };
          o.push({ v: map[x.v] || x.v }); continue;
        }
        if (x.v === 'Console' && nx && nx.v === '.') { const m = t[i + 2].v; o.push({ v: m === 'WriteLine' ? '__wl' : m === 'Write' ? '__w' : m === 'ReadLine' ? '__rl' : m === 'Clear' ? '(()=>{})' : '__console_' + m }); i += 2; continue; }
        if ((x.v === 'int' || x.v === 'long') && nx && nx.v === '.') { const m = t[i + 2].v; o.push({ v: m === 'Parse' ? '__parseInt' : m === 'TryParse' ? '__tryParseInt' : m === 'MaxValue' ? '2147483647' : m === 'MinValue' ? '-2147483648' : '__int_' + m }); i += 2; continue; }
        if ((x.v === 'double' || x.v === 'float' || x.v === 'decimal') && nx && nx.v === '.') { const m = t[i + 2].v; o.push({ v: m === 'Parse' ? '__parseDbl' : m === 'TryParse' ? '__tryParseDbl' : m === 'MaxValue' ? 'Number.MAX_VALUE' : m === 'NaN' ? 'NaN' : m === 'IsNaN' ? 'Number.isNaN' : '__dbl_' + m, dbl: true }); i += 2; continue; }
        if (x.v === 'bool' && nx && nx.v === '.') { o.push({ v: '__parseBool' }); i += 2; continue; }
        if ((x.v === 'string' || x.v === 'String') && nx && nx.v === '.') { const m = t[i + 2].v; o.push({ v: m === 'Empty' ? '""' : '__string.' + m }); i += 2; continue; }
        if (x.v === 'char' && nx && nx.v === '.') { o.push({ v: '__char.' + t[i + 2].v }); i += 2; continue; }
        if (x.v === 'Math' && nx && nx.v === '.') { o.push({ v: '__Math.' + t[i + 2].v, dbl: !['Max', 'Min', 'Abs'].includes(t[i + 2].v) }); i += 2; continue; }
        if (x.v === 'Convert' && nx && nx.v === '.') { const m = t[i + 2].v; o.push({ v: '__Convert.' + m, dbl: /Double|Decimal|Single/.test(m) }); i += 2; continue; }
        if (x.v === 'Array' && nx && nx.v === '.') { o.push({ v: '__Array.' + t[i + 2].v }); i += 2; continue; }
        if (x.v === 'Enumerable' && nx && nx.v === '.') { o.push({ v: '__Enumerable.' + t[i + 2].v }); i += 2; continue; }
        if (x.v === 'Environment' && nx && nx.v === '.' && t[i + 2].v === 'NewLine') { o.push({ v: '"\\n"', str: true }); i += 2; continue; }
        if (x.v === 'DateTime' || x.v === 'Thread') { o.push({ v: '__' + x.v }); continue; }
        if (x.v === 'base') { o.push({ v: 'super' }); continue; }
        if (x.v === 'nameof' && nx && nx.v === '(') { const c = matchClose(t, i + 1); o.push({ v: JSON.stringify(t[c - 1].v), str: true }); i = c; continue; }
        if (x.v === 'is' || x.v === 'as') { o.push({ v: x.v === 'is' ? ' instanceof ' : '' }); if (x.v === 'as') i++; continue; }
        if (x.v === 'out' || x.v === 'ref' || x.v === 'in') { continue; }
        // sınıf üyesine çıplak erişim -> this.
        if (scope && scope.cls && !scope.locals.has(x.v)) {
          const cls = memberOwner(ctx, scope.cls, x.v);
          if (cls) { o.push({ v: (cls.stat ? cls.name : (scope.stat ? scope.cls.name : 'this')) + '.' + x.v, dbl: ctx.dblVars.has(x.v) }); continue; }
        }
        o.push({ v: x.v, id: true, dbl: ctx.dblVars.has(x.v) || (nx && nx.v === '(' && ctx.dblFns.has(x.v)), strv: ctx.strVars.has(x.v) });
        continue;
      }
      if (x.v === '/' ) { o.push({ v: '/', div: true }); continue; }
      if (x.v === '==') { o.push({ v: '===' }); continue; } if (x.v === '!=') { o.push({ v: '!==' }); continue; }
      o.push({ v: x.v });
    }
    // tamsayı bölmesi: çarpımsal terimleri bul
    return intDiv(o);
  }
  function primary(t, i) { // basit birincil ifade sonu (cast işleneni için)
    let j = i; if (t[j] && t[j].v === '-') j++;
    if (t[j] && t[j].v === '(') j = matchClose(t, j) + 1; else j++;
    while (t[j] && (t[j].v === '.' || t[j].v === '(' || t[j].v === '[')) { if (t[j].v === '.') j += 2; else j = matchClose(t, j) + 1; }
    return { end: j };
  }
  function memberOwner(ctx, cls, name) {
    let c = cls; while (c) { if (c.fields.has(name) || c.methods.has(name)) return { name: c.name, stat: false }; if (c.statics.has(name) || c.smethods.has(name)) return { name: c.name, stat: true }; c = c.base ? ctx.classes[c.base] : null; }
    return null;
  }
  // o: belirteç nesneleri dizisi; '/' içeren tamsayı terimlerini __idiv(a, b) ile sarar
  function intDiv(o) {
    if (!o.some(x => x.div)) return joinToks(o);
    const STOP = new Set(['+', '-', '<', '>', '<=', '>=', '===', '!==', '&&', '||', '?', ':', ',', '=', '+=', '-=', '*=', '/=', '%=', '??', 'return', ';', '!', '=>']);
    const isOpen = (v) => v === '(' || v === '[' || v === '{';
    const isClose = (v) => v === ')' || v === ']' || v === '}';
    let i = 0;
    while (i < o.length) {
      if (!o[i].div) { i++; continue; }
      // sol terim başlangıcı
      let s = i - 1, d = 0;
      for (; s >= 0; s--) { const v = o[s].v; if (isClose(v)) d++; else if (isOpen(v)) { if (!d) break; d--; } else if (!d && STOP.has(v) && !(v === '-' && s > 0 && STOP.has(o[s - 1].v))) break; }
      s++;
      // sağ işlenen sonu (tek birincil)
      let e = i + 1; if (o[e] && (o[e].v === '-' || o[e].v === '!')) e++;
      if (o[e] && isOpen(o[e].v)) { let dd = 0; for (; e < o.length; e++) { if (isOpen(o[e].v)) dd++; else if (isClose(o[e].v)) { dd--; if (!dd) break; } } e++; } else e++;
      while (o[e] && (o[e].v === '.' || o[e].v === '(' || o[e].v === '[' || o[e].v === '?.')) { if (o[e].v === '.' || o[e].v === '?.') e += 2; else { let dd = 0; for (; e < o.length; e++) { if (isOpen(o[e].v)) dd++; else if (isClose(o[e].v)) { dd--; if (!dd) break; } } e++; } }
      const L = o.slice(s, i), R = o.slice(i + 1, e);
      const isDbl = L.concat(R).some(y => y.dbl || (y.v || '').startsWith('__dbl') || y.v === '__Math.Sqrt' || y.v === '__Math.Pow');
      const join = (a) => intDiv(a.map(y => Object.assign({}, y)));
      const rep = { v: isDbl ? `(${join(L)}) / (${join(R)})` : `__idiv(${join(L)}, ${join(R)})`, dbl: isDbl };
      o.splice(s, e - s, rep); i = s + 1;
    }
    return intDiv(o.filter(x => x));
  }

  function joinToks(o) {
    let out = '';
    const tight = new Set(['.', '?.', '(', ')', '[', ']', ',', ';', '++', '--', '!']);
    o.forEach((x, k) => {
      const v = x.v; if (v === '' || v === undefined) return;
      const p = k ? o[k - 1].v : '';
      let sp = out.length > 0;
      if (tight.has(v) && v !== '!' && v !== '(') sp = false;
      if (v === '(' && /[\w$\]\)]$/.test(out)) sp = false;
      if (p === '.' || p === '?.' || p === '(' || p === '[' || p === '!' ) sp = false;
      if ((v === '++' || v === '--') ) sp = false;
      if ((p === '++' || p === '--') && /^[\w$]/.test(v) && k >= 2 && !/[\w$\)\]]/.test(String(o[k - 2].v).slice(-1))) sp = false;
      if (p === '-' && k >= 2 && /^(=|\(|,|return|\+|-|\*|\/|<|>|===|!==|\?|:|&&|\|\|)$/.test(o[k - 2].v)) sp = false;
      if (p === '-' && k === 1) sp = false;
      out += (sp ? ' ' : '') + v;
    });
    return out;
  }
  CS.transpile = transpile;

  /* ---------------- 4. Çalışma zamanı ---------------- */
  CS.install = function (g, io) {
    const def = (obj, name, fn) => { try { Object.defineProperty(obj, name, { value: fn, writable: true, configurable: true }); } catch (e) { } };
    class Ex extends Error { constructor(type, msg) { super(msg === undefined ? 'Exception of type \'System.' + type + '\' was thrown.' : msg); this.Type = type; } get Message() { return this.message; } }
    g.__Ex = Ex;
    const EXMAP = { FormatException: 'FormatException', DivideByZeroException: 'DivideByZeroException', IndexOutOfRangeException: 'IndexOutOfRangeException', KeyNotFoundException: 'KeyNotFoundException', InvalidOperationException: 'InvalidOperationException', ArgumentException: 'ArgumentException', NullReferenceException: 'NullReferenceException', OverflowException: 'OverflowException', ArgumentOutOfRangeException: 'ArgumentOutOfRangeException' };
    g.__wrapEx = (e) => { if (e instanceof Ex) return e; if (e && e.__timeout) throw e; if (e instanceof TypeError) return new Ex('NullReferenceException', 'Object reference not set to an instance of an object.'); return new Ex('Exception', String(e && e.message || e)); };
    const PARENT = { FormatException: 'SystemException', DivideByZeroException: 'ArithmeticException', OverflowException: 'ArithmeticException', ArithmeticException: 'SystemException', IndexOutOfRangeException: 'SystemException', KeyNotFoundException: 'SystemException', InvalidOperationException: 'SystemException', ArgumentOutOfRangeException: 'ArgumentException', ArgumentException: 'SystemException', NullReferenceException: 'SystemException', SystemException: 'Exception' };
    g.__isEx = (e, type) => { if (type === 'Exception') return true; let t = e.Type; while (t) { if (t === type) return true; t = PARENT[t]; } return false; };
    const fmtNum = (v, f) => {
      if (!f) return numStr(v);
      const m = /^([FfNnDdCcPpEe])(\d*)$/.exec(f);
      if (m) { const k = m[1].toUpperCase(), p = m[2] === '' ? (k === 'D' ? 0 : 2) : +m[2];
        if (k === 'F') return round(v, p).toFixed(p);
        if (k === 'N') return round(v, p).toFixed(p).replace(/\B(?=(\d{3})+(?!\d))/g, (s, o, str) => str.indexOf('.') > -1 && o > str.indexOf('.') ? '' : ',');
        if (k === 'D') return String(Math.trunc(v)).padStart(p, '0');
        if (k === 'P') return round(v * 100, p).toFixed(p) + ' %';
        if (k === 'C') return '¤' + round(v, p).toFixed(p);
        if (k === 'E') return v.toExponential(p).toUpperCase().replace(/E([+-])(\d)$/, 'E$100$2').replace(/E([+-])(\d\d)$/, 'E$10$2');
      }
      if (/^0+(\.0+)?$/.test(f)) { const dec = (f.split('.')[1] || '').length; return round(v, dec).toFixed(dec).padStart(f.length, '0'); }
      if (/^[#0]*\.?[#0]*$/.test(f)) { const dec = (f.split('.')[1] || '').length; return String(+round(v, dec).toFixed(dec)); }
      return numStr(v);
    };
    const round = (v, p) => { const m = Math.pow(10, p); const x = v * m; const r = Math.round(x); return (Math.abs(x % 1) === 0.5 ? (Math.abs(r) % 2 === 1 ? r - Math.sign(x) : r) : r) / m; };
    const numStr = (v) => { if (Object.is(v, -0)) return '0'; if (!isFinite(v)) return Number.isNaN(v) ? 'NaN' : (v > 0 ? '∞' : '-∞'); return String(v).replace(/e\+?/, 'E+').replace('E+-', 'E-'); };
    const fmt = g.__fmt = (v, f, align) => {
      let s;
      if (v === null || v === undefined) s = '';
      else if (typeof v === 'boolean') s = v ? 'True' : 'False';
      else if (typeof v === 'number') s = fmtNum(v, f);
      else if (Array.isArray(v)) s = v.__kind === 'list' ? 'System.Collections.Generic.List`1[System.Object]' : 'System.Object[]';
      else if (v && v.__enum) s = v.name;
      else if (v && typeof v === 'object' && typeof v.ToString === 'function' && v.ToString !== Object.prototype.ToString) s = String(v.ToString());
      else if (v && typeof v === 'object' && v.__kv) s = '[' + fmt(v.Key) + ', ' + fmt(v.Value) + ']';
      else if (v && typeof v === 'object' && v.constructor && v.constructor !== Object) s = v.constructor.name;
      else s = String(v);
      if (align) { const a = +align; s = a < 0 ? s.padEnd(-a) : s.padStart(a); }
      return s;
    };
    g.__wl = function (v) { io.write((arguments.length ? fmt(v) : '') + '\n'); };
    g.__w = function (v) { io.write(fmt(v)); };
    g.__rl = () => io.read();
    g.__enumVal = (type, name, i) => ({ __enum: type, name, valueOf() { return i; }, toString() { return name; } });
    g.__idiv = (a, b) => { if (typeof a === 'string' || typeof b === 'string') return a / b; if (b === 0) throw new Ex('DivideByZeroException', 'Attempted to divide by zero.'); return Math.trunc(a / b); };
    g.__dbl = (x) => +x; g.__chr = (x) => typeof x === 'number' ? String.fromCharCode(x) : x;
    const isInt = (s) => /^\s*[+-]?\d+\s*$/.test(String(s));
    g.__parseInt = (s) => { if (s === null || s === undefined) throw new Ex('ArgumentNullException', 'Value cannot be null.'); if (!isInt(s)) throw new Ex('FormatException', `The input string '${s}' was not in a correct format.`); return parseInt(s, 10); };
    g.__parseDbl = (s) => { if (typeof s === 'number') return s; if (!/^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?\s*$/.test(String(s))) throw new Ex('FormatException', `The input string '${s}' was not in a correct format.`); return parseFloat(s); };
    g.__parseBool = { Parse: (s) => { const v = String(s).trim().toLowerCase(); if (v === 'true') return true; if (v === 'false') return false; throw new Ex('FormatException', `String '${s}' was not recognized as a valid Boolean.`); } }.Parse;
    g.__Convert = { ToInt32: (x) => typeof x === 'number' ? round(x, 0) : typeof x === 'boolean' ? +x : g.__parseInt(x), ToDouble: (x) => typeof x === 'number' ? x : g.__parseDbl(x), ToString: (x) => fmt(x), ToBoolean: (x) => typeof x === 'string' ? g.__parseBool(x) : !!x, ToDecimal: (x) => typeof x === 'number' ? x : g.__parseDbl(x), ToInt64: (x) => typeof x === 'number' ? round(x, 0) : g.__parseInt(x), ToChar: (x) => String.fromCharCode(x) };
    g.__Math = { Max: Math.max, Min: Math.min, Abs: Math.abs, Sqrt: Math.sqrt, Pow: Math.pow, Floor: Math.floor, Ceiling: Math.ceil, Round: (v, p) => round(v, p || 0), Truncate: Math.trunc, PI: Math.PI, E: Math.E, Sign: Math.sign, Clamp: (v, a, b) => Math.min(Math.max(v, a), b), Log: Math.log, Log10: Math.log10, Sin: Math.sin, Cos: Math.cos };
    g.__string = { Join: (sep, xs, ...rest) => (rest.length ? [xs].concat(rest) : Array.from(__it(xs))).map(x => fmt(x)).join(sep), IsNullOrEmpty: (s) => s === null || s === undefined || s === '', IsNullOrWhiteSpace: (s) => s === null || s === undefined || !String(s).trim(), Concat: (...a) => a.map(x => fmt(x)).join(''), Format: (f, ...a) => f.replace(/\{(\d+)(?::([^}]+))?\}/g, (m, k, ff) => fmt(a[+k], ff)), Compare: (a, b) => a < b ? -1 : a > b ? 1 : 0, new: (c, n) => c.repeat(n) };
    g.__char = { IsDigit: (c) => /^\d$/.test(c), IsLetter: (c) => /^\p{L}$/u.test(c), IsUpper: (c) => /^\p{Lu}$/u.test(c), IsLower: (c) => /^\p{Ll}$/u.test(c), IsWhiteSpace: (c) => /^\s$/.test(c), ToUpper: (c) => c.toUpperCase(), ToLower: (c) => c.toLowerCase(), IsLetterOrDigit: (c) => /^[\p{L}\d]$/u.test(c) };
    g.__arr = (n, d) => { const a = new Array(n).fill(d); a.__kind = 'array'; return a; };
    g.__init = (o, props) => Object.assign(o, props);
    g.__coll = (kind, items) => { const a = Array.from(kind === 'set' ? new Set(items) : items); a.__kind = kind; return a; };
    g.__dict = (pairs) => {
      const m = new Map(pairs);
      const api = {
        Add(k, v) { if (m.has(k)) throw new Ex('ArgumentException', `An item with the same key has already been added. Key: ${fmt(k)}`); m.set(k, v); },
        ContainsKey(k) { return m.has(k); }, ContainsValue(v) { return [...m.values()].includes(v); }, Remove(k) { return m.delete(k); }, Clear() { m.clear(); },
        TryAdd(k, v) { if (m.has(k)) return false; m.set(k, v); return true; },
        GetValueOrDefault(k, d) { return m.has(k) ? m.get(k) : (d === undefined ? null : d); },
        get Keys() { const a = [...m.keys()]; a.__kind = 'list'; return a; }, get Values() { const a = [...m.values()]; a.__kind = 'list'; return a; },
        get length() { return m.size; }, __dictMap: m,
        [Symbol.iterator]: function* () { for (const [k, v] of m) yield { Key: k, Value: v, __kv: true }; }
      };
      return new Proxy(api, {
        get(tg, p) { if (p in tg || typeof p === 'symbol') return tg[p]; if (typeof p === 'string' && /^(OrderBy|OrderByDescending|Where|Select|First|Any|Sum|Max|Min|ToList|__Count|Average)$/.test(p)) { const arr = [...tg]; return arr[p].bind(arr); } if (!m.has(p) && !m.has(Number(p))) throw new Ex('KeyNotFoundException', `The given key '${p}' was not present in the dictionary.`); return m.has(p) ? m.get(p) : m.get(Number(p)); },
        set(tg, p, v) { if (m.has(Number(p)) && !m.has(p)) m.set(Number(p), v); else m.set(isNaN(p) || typeof [...m.keys()][0] === 'string' ? p : Number(p), v); return true; }
      });
    };
    g.__it = (x) => { if (x === null || x === undefined) throw new Ex('NullReferenceException', 'Object reference not set to an instance of an object.'); if (typeof x === 'string') return x.split(''); return x; };
    g.__Array = { Sort: (a) => a.Sort(), Reverse: (a) => { a.reverse(); }, IndexOf: (a, x) => a.indexOf(x), Fill: (a, v) => a.fill(v), Empty: () => [] , Resize: () => { } };
    g.__Enumerable = { Range: (s, c) => Array.from({ length: c }, (_, i) => s + i), Repeat: (v, c) => Array.from({ length: c }, () => v) };
    class Rnd { constructor() { this.s = 42; } Next(a, b) { if (b === undefined) { b = a; a = 0; } this.s = (this.s * 1103515245 + 12345) % 2147483648; return a + (this.s % Math.max(1, b - a)); } NextDouble() { this.s = (this.s * 1103515245 + 12345) % 2147483648; return this.s / 2147483648; } }
    g.__Random = Rnd;
    class SB { constructor(s) { this.s = s ? String(s) : ''; } Append(x) { this.s += fmt(x); return this; } AppendLine(x) { this.s += (x === undefined ? '' : fmt(x)) + '\n'; return this; } Insert(i, x) { this.s = this.s.slice(0, i) + fmt(x) + this.s.slice(i); return this; } Clear() { this.s = ''; return this; } get length() { return this.s.length; } ToString() { return this.s; } toString() { return this.s; } }
    g.__SB = SB;
    g.__DateTime = { get Now() { return { Year: 2026, Month: 1, Day: 1, Hour: 12 }; } };
    g.__tryParseInt = () => { throw new Ex('NotSupportedException', 'int.TryParse is not supported here; use int.Parse inside try/catch.'); };
    // String
    const S = String.prototype, A = Array.prototype;
    def(S, 'ToUpper', function () { return this.toLocaleUpperCase('en-US'); }); def(S, 'ToLower', function () { return this.toLocaleLowerCase('en-US'); });
    def(S, 'ToUpperInvariant', function () { return this.toUpperCase(); }); def(S, 'ToLowerInvariant', function () { return this.toLowerCase(); });
    def(S, 'Contains', function (x) { return this.includes(x); }); def(S, 'StartsWith', function (x) { return this.startsWith(x); }); def(S, 'EndsWith', function (x) { return this.endsWith(x); });
    def(S, 'IndexOf', function (x, s) { return this.indexOf(x, s); }); def(S, 'LastIndexOf', function (x) { return this.lastIndexOf(x); });
    def(S, 'Substring', function (s, l) { if (s < 0 || s > this.length || (l !== undefined && (l < 0 || s + l > this.length))) throw new Ex('ArgumentOutOfRangeException', 'Index and length must refer to a location within the string.'); return l === undefined ? this.slice(s) : this.substr(s, l); });
    def(S, 'Replace', function (a, b) { return this.split(a).join(b); }); def(S, 'Trim', function () { return this.trim(); }); def(S, 'TrimStart', function () { return this.trimStart(); }); def(S, 'TrimEnd', function () { return this.trimEnd(); });
    def(S, 'Split', function (sep) { const a = this.split(sep === undefined ? ' ' : sep); a.__kind = 'array'; return a; }); def(S, 'PadLeft', function (n, c) { return this.padStart(n, c || ' '); }); def(S, 'PadRight', function (n, c) { return this.padEnd(n, c || ' '); });
    def(S, 'Insert', function (i, x) { return this.slice(0, i) + x + this.slice(i); }); def(S, 'Remove', function (i, n) { return n === undefined ? this.slice(0, i) : this.slice(0, i) + this.slice(i + n); });
    def(S, 'ToCharArray', function () { return this.split(''); }); def(S, 'Equals', function (x) { return String(this) === x; }); def(S, 'CompareTo', function (x) { return this < x ? -1 : this > x ? 1 : 0; });
    def(S, 'ToString', function () { return String(this); }); def(S, 'Reverse', function () { return this.split('').reverse(); });
    def(S, '__Count', function (f) { return this.split('').filter(f || (() => true)).length; });
    def(Number.prototype, 'ToString', function (f) { return fmtNum(+this, f); }); def(Number.prototype, 'CompareTo', function (x) { return this < x ? -1 : this > x ? 1 : 0; }); def(Number.prototype, 'Equals', function (x) { return +this === x; });
    def(Boolean.prototype, 'ToString', function () { return this.valueOf() ? 'True' : 'False'; });
    // Liste / dizi / LINQ
    const cmp = (a, b) => (typeof a === 'number' && typeof b === 'number') ? a - b : (a < b ? -1 : a > b ? 1 : 0);
    const L = (a) => { a.__kind = 'list'; return a; };
    def(A, 'Add', function (x) { this.push(x); }); def(A, 'AddRange', function (xs) { for (const x of __it(xs)) this.push(x); });
    def(A, 'Remove', function (x) { const i = this.indexOf(x); if (i < 0) return false; this.splice(i, 1); return true; });
    def(A, 'RemoveAt', function (i) { if (i < 0 || i >= this.length) throw new Ex('ArgumentOutOfRangeException', 'Index was out of range. Must be non-negative and less than the size of the collection.'); this.splice(i, 1); });
    def(A, 'RemoveAll', function (f) { let n = 0; for (let i = this.length - 1; i >= 0; i--) if (f(this[i])) { this.splice(i, 1); n++; } return n; });
    def(A, 'Insert', function (i, x) { this.splice(i, 0, x); }); def(A, 'Contains', function (x) { return this.includes(x); }); def(A, 'IndexOf', function (x) { return this.indexOf(x); });
    def(A, 'Clear', function () { this.length = 0; }); def(A, 'Sort', function (f) { this.sort(f ? (a, b) => f(a, b) : cmp); }); def(A, 'Reverse', function () { if (this.__kind === 'list') { this.reverse(); return; } return this.slice().reverse(); });
    def(A, 'Where', function (f) { return L(this.filter((x, i) => f(x, i))); }); def(A, 'Select', function (f) { return L(this.map((x, i) => f(x, i))); });
    def(A, 'Sum', function (f) { return this.reduce((s, x) => s + (f ? f(x) : x), 0); });
    def(A, 'Max', function (f) { if (!this.length) throw new Ex('InvalidOperationException', 'Sequence contains no elements'); return this.map(x => f ? f(x) : x).reduce((a, b) => cmp(a, b) >= 0 ? a : b); });
    def(A, 'Min', function (f) { if (!this.length) throw new Ex('InvalidOperationException', 'Sequence contains no elements'); return this.map(x => f ? f(x) : x).reduce((a, b) => cmp(a, b) <= 0 ? a : b); });
    def(A, 'Average', function (f) { if (!this.length) throw new Ex('InvalidOperationException', 'Sequence contains no elements'); return this.reduce((s, x) => s + (f ? f(x) : x), 0) / this.length; });
    def(A, 'OrderBy', function (f) { return L(this.slice().sort((a, b) => cmp(f ? f(a) : a, f ? f(b) : b))); }); def(A, 'OrderByDescending', function (f) { return L(this.slice().sort((a, b) => cmp(f ? f(b) : b, f ? f(a) : a))); });
    def(A, 'ThenBy', function () { return this; });
    def(A, 'First', function (f) { const r = f ? this.find(f) : this[0]; if (r === undefined) throw new Ex('InvalidOperationException', 'Sequence contains no matching element'); return r; });
    def(A, 'FirstOrDefault', function (f) { const r = f ? this.find(f) : this[0]; return r === undefined ? null : r; }); def(A, 'Last', function () { return this[this.length - 1]; });
    def(A, 'Any', function (f) { return f ? this.some(f) : this.length > 0; }); def(A, 'All', function (f) { return this.every(f); });
    def(A, '__Count', function (f) { return f ? this.filter(f).length : this.length; }); def(A, 'Distinct', function () { return L(Array.from(new Set(this))); });
    def(A, 'Take', function (n) { return L(this.slice(0, n)); }); def(A, 'Skip', function (n) { return L(this.slice(n)); });
    def(A, 'ToList', function () { return L(this.slice()); }); def(A, 'ToArray', function () { const a = this.slice(); a.__kind = 'array'; return a; });
    def(A, 'Enqueue', function (x) { this.push(x); }); def(A, 'Dequeue', function () { if (!this.length) throw new Ex('InvalidOperationException', 'Queue empty.'); return this.shift(); });
    def(A, 'Push', function (x) { this.push(x); }); def(A, 'Pop', function () { if (!this.length) throw new Ex('InvalidOperationException', 'Stack empty.'); return this.pop(); }); def(A, 'Peek', function () { return this.__kind === 'stack' ? this[this.length - 1] : this[0]; });
    def(A, 'ForEach', function (f) { this.forEach(x => f(x)); }); def(A, 'GroupBy', function (f) { const m = new Map(); this.forEach(x => { const k = f(x); if (!m.has(k)) m.set(k, L([])); m.get(k).push(x); }); return L([...m].map(([k, v]) => Object.assign(v, { Key: k }))); });
    def(Object.prototype, 'ToString', function () { return this.constructor ? this.constructor.name : 'Object'; });
    def(Object.prototype, 'Equals', function (x) { return this === x; });
    def(Object.prototype, 'GetType', function () { const self = this; return { Name: self.constructor ? self.constructor.name : 'Object', ToString() { return this.Name; } }; });
  };
  // Dizi indeksi sınır denetimi için Proxy kullanmıyoruz (performans); dizinin dışı okunursa undefined -> IndexOutOfRange'a çevrilir
  CS.checkIndex = true;
})(typeof window !== 'undefined' ? window : (typeof self !== 'undefined' ? self : globalThis));
