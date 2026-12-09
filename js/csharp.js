/* C# çalıştırıcı (eğitim alt kümesi). C# kaynağını JavaScript'e çevirir ve bir Web Worker içinde çalıştırır.
   Desteklenenler: üst düzey ifadeler (top-level statements), Main içeren Program sınıfı, int/double/string/bool/char/var,
   diziler, List<T>, Dictionary<K,V>, if/else, switch, for/foreach/while/do, yerel fonksiyonlar, sınıflar (alan, özellik,
   kurucu, metot, kalıtım, override ToString), try/catch/throw, string interpolation ($"{x:F2}"), temel LINQ, Math, Console.
   Tamsayı bölmesi C#'taki gibi kesilir (iki taraf da tamsayı türündeyse). */
(function (G) {
  'use strict';
  const CS = G.CSHARP = {};

  /* Virgülle böl: parantez ve jenerik tür argümanları (Dictionary<string, int>) içindeki virgüller bölmez */
  const GEN = /^(List|Dictionary|HashSet|Queue|Stack|IEnumerable|Func|Action|Tuple|KeyValuePair|SortedDictionary|LinkedList)$/;
  function splitTop(t) { const parts = []; let cur = [], d = 0, g = 0; t.forEach((y, i) => { if ('([{'.includes(y.v)) d++; else if (')]}'.includes(y.v)) d--; else if (y.v === '<' && i && GEN.test(t[i - 1].v)) g++; else if (g && y.v === '>') g--; if (y.v === ',' && !d && !g) { parts.push(cur); cur = []; } else cur.push(y); }); parts.push(cur); return parts; }
  /* ---------------- 1. Sözcükleme ---------------- */
  const OPS = ['>>=', '<<=', '??=', '..', '=>', '==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '??', '?.', '::', '<<'];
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
      const op = OPS.find(o => src.startsWith(o, i)); if (op) { t.push({ k: 'op', v: op, p: i }); i += op.length; continue; }
      t.push({ k: 'op', v: c, p: i }); i++;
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
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const BUILTIN_T = ['Random', 'StringBuilder', 'DateTime', 'TimeSpan', 'String', 'Int32', 'Int64', 'Double', 'Decimal', 'Boolean', 'Char', 'Object', 'Exception', 'ConsoleKeyInfo', 'ConsoleColor', 'Guid', 'SortedList', 'SortedSet', 'IList', 'ICollection', 'IDictionary', 'IReadOnlyList', 'Predicate', 'Comparison', 'ValueTuple', 'Nullable', 'Lazy', 'Task'];

  // Belirteç dizisinde i konumundan başlayan tür ifadesinin bittiği konumu döndürür (yoksa -1). Boşlukları atlanmış dizi üzerinde çalışır.
  function typeEnd(s, i, known, loose) {
    const x = s[i]; if (!x) return -1;
    let j;
    if (x.v === '(') { // demet türü: (int, string) ya da (int a, string b)
      const c = matchClose(s, i); let commas = 0;
      for (let k = i + 1; k < c; k++) { const v = s[k].v; if (v === ',') commas++; else if (!(s[k].k === 'id' || '<>[]?.'.includes(v) || v === '>>')) return -1; }
      if (!commas) return -1; j = c + 1;
    } else {
      if (x.k !== 'id') return -1;
      if (!(PRIM.has(x.v) || known.has(x.v) || /^(List|Dictionary|HashSet|Queue|Stack|IEnumerable|Func|Action|Tuple|KeyValuePair)$/.test(x.v) || (loose && !KW.has(x.v) && !MODS.has(x.v) && x.v !== 'void' && x.v !== 'var' || x.v === 'var'))) return -1;
      j = i + 1;
      while (loose && s[j] && s[j].v === '.' && s[j + 1] && s[j + 1].k === 'id' && s[j + 2] && (s[j + 2].k === 'id' || s[j + 2].v === '<' || s[j + 2].v === '.' || s[j + 2].v === '[')) j += 2; // System.Text.StringBuilder
    }
    if (s[j] && s[j].v === '<') { let d = 0; for (; j < s.length; j++) { if (s[j].v === '<') d++; else if (s[j].v === '>') { d--; if (!d) { j++; break; } } else if (s[j].v === '>>') { d -= 2; if (d <= 0) { j++; break; } } else if (!(s[j].k === 'id' || s[j].v === ',' || s[j].v === '[' || s[j].v === ']' || s[j].v === '?' || s[j].v === '(' || s[j].v === ')' || s[j].v === '.')) return -1; } }
    while (s[j] && s[j].v === '?') j++;
    while (s[j] && s[j].v === '[' && s[j + 1] && (s[j + 1].v === ']' || s[j + 1].v === ',')) { j += 2; while (s[j - 1].v === ',') j++; }
    while (s[j] && s[j].v === '?') j++;
    return j;
  }
  // ad<T, U> gibi jenerik parametre listesini atla
  const genSkip = (t, k) => { if (!t[k] || t[k].v !== '<') return k; let d = 0; for (let j = k; j < t.length; j++) { if (t[j].v === '<') d++; else if (t[j].v === '>') { d--; if (!d) return j + 1; } else if (t[j].v === '>>') { d -= 2; if (d <= 0) return j + 1; } else if (!(t[j].k === 'id' || t[j].v === ',')) return k; } return k; };
  const baseType = (s, i, e) => s.slice(i, e).map((x, k, a) => (k && x.k === 'id' && a[k - 1].k === 'id' ? ' ' : '') + x.v).join('');
  function matchClose(s, i) { const o = s[i].v, c = { '(': ')', '[': ']', '{': '}' }[o]; let d = 0; for (let j = i; j < s.length; j++) { if (s[j].v === o) d++; else if (s[j].v === c) { d--; if (!d) return j; } } return s.length - 1; }

  /* ---------------- 3. Dönüştürücü ---------------- */
  function transpile(src) {
    const toks = sig(lex(src));
    const known = new Set(BUILTIN_T), classes = {}, enums = new Set(), dblVars = new Set(), dblFns = new Set(), strVars = new Set();
    toks.forEach(x => { if (x.k === 'id' && /^[A-Z]\w*Exception$/.test(x.v)) known.add(x.v); });
    // sınıf ve enum adlarını önceden topla
    for (let i = 0; i < toks.length; i++) if (toks[i].v === 'record' && toks[i + 1] && (toks[i + 1].v === 'class' || toks[i + 1].v === 'struct')) toks.splice(i + 1, 1);
    const chrVars = new Set(), usingStatic = new Set();
    for (let i = 0; i < toks.length; i++) if (toks[i].v === 'using' && toks[i + 1] && toks[i + 1].v === 'static') { let j = i + 2; while (toks[j] && toks[j].v !== ';') j++; usingStatic.add(toks[j - 1].v); }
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
        if (tn === 'char') chrVars.add(nm.v);
        if (tn === 'var' && toks[e + 1] && toks[e + 1].v === '=') { const v = toks[e + 2]; if (v && v.k === 'num' && v.dbl) dblVars.add(nm.v); if (v && (v.k === 'str' || v.k === 'interp') && (!toks[e + 3] || toks[e + 3].v === ';')) strVars.add(nm.v); if (v && v.k === 'chr' && toks[e + 3] && toks[e + 3].v === ';') chrVars.add(nm.v); }
      }
    }
    const user = new Set(); for (let i = 0; i < toks.length; i++) if (/^(class|struct|record|interface|enum)$/.test(toks[i].v) && toks[i + 1] && toks[i + 1].k === 'id') user.add(toks[i + 1].v);
    const ctx = { known, classes, enums, dblVars, dblFns, strVars, chrVars, usingStatic, user, hoist: new Set(), swN: 0, extraDefs: [] };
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
        let b = j; while (b < s.length && s[b].v !== '{' && s[b].v !== ';' && s[b].v !== '(') b++;
        let recParams = null;
        if (s[b] && s[b].v === '(') { const pc = matchClose(s, b); recParams = s.slice(b + 1, pc); const rest = s.slice(pc + 1); let k = 0; while (rest[k] && rest[k].v !== '{' && rest[k].v !== ';') k++; s = s.slice(0, b).concat(rest.slice(0)); s.splice(b, 0, ...[]); b = b + k; if (!s[b]) b = s.length - 1; }
        if (s[b].v === ';') {
          if (recParams && s[j].v === 'record') { const r = classDef(s.slice(j, b), [], ctx, recParams); defs.push(r.js); }
          i = b; continue;
        }
        const c = matchClose(s, b); const head = s.slice(j, b), body = s.slice(b + 1, c);
        if (s[j].v === 'enum') defs.push(enumDef(head[1].v, body));
        else if (s[j].v !== 'interface') { const r = classDef(head, body, ctx, recParams); defs.push(...ctx.extraDefs.splice(0), r.js); if (r.main) mainBodies.push(r.main); }
        i = c; continue;
      }
      top.push(s[i]);
    }
    let out = defs.join('\n') + '\n' + block(top, ctx, null) + '\n' + mainBodies.join('\n');
    return out;
  }

  function enumDef(name, body) {
    const items = []; let k = 0; const seen = {};
    splitTop(body).filter(p => p.length && p[0].k === 'id').forEach(p => { // Ad, Ad = 5, Ad = 1 << 2, Ad = Diger
      if (p[1] && p[1].v === '=') { const rhs = p.slice(2).map(y => seen[y.v] !== undefined ? String(seen[y.v]) : y.v).join(' '); try { k = Function('return (' + rhs.replace(/[^0-9xXa-fA-F|&<>~+\-*()\s]/g, '') + ')')(); } catch (e) { k = 0; } }
      seen[p[0].v] = k; items.push([p[0].v, k]); k++;
    });
    return `const ${name} = Object.freeze({${items.map(([n, v]) => `${n}: __enumVal(${JSON.stringify(name)}, ${JSON.stringify(n)}, ${v})`).join(', ')}});`;
  }

  // Sınıf tanımı
  function classDef(head, body, ctx, recParams) {
    const name = head[1].v; let base = null; const isRec = head[0].v === 'record';
    if (recParams) { // record Kisi(string Ad, int Yas) -> özellikler + kurucu
      const ps = splitTop(recParams).filter(p => p.length); const extra = [];
      ps.forEach(p => { const id = p.filter(y => y.k === 'id').pop(); extra.push(...lex(`public ${p.slice(0, p.indexOf(id)).map(y => y.v).join(' ') || 'object'} ${id.v} { get; init; }`).filter(z => z.k !== 'ws')); });
      extra.push(...lex(`public ${name}(${ps.map(p => p.map(y => y.v).join(' ')).join(', ')}) { ${ps.map(p => { const id = p.filter(y => y.k === 'id').pop().v; return `this.${id} = ${id};`; }).join(' ')} }`).filter(z => z.k !== 'ws'));
      extra.push(...lex(`public void Deconstruct(${ps.map((p, k) => 'out object __d' + k).join(', ')}) { ${ps.map((p, k) => `__d${k} = this.${p.filter(y => y.k === 'id').pop().v};`).join(' ')} }`).filter(z => z.k !== 'ws'));
      body = extra.concat(body);
    }
    const ci = head.findIndex(x => x.v === ':');
    if (ci > 0) { let hd = head.slice(ci + 1); const wh = hd.findIndex(x => x.v === 'where'); if (wh >= 0) hd = hd.slice(0, wh); const bases = splitTop(hd).map(p => p[0] && p[0].v).filter(b => b && b !== name); base = bases.find(b => ctx.user.has(b) && !/^I[A-Z]/.test(b) && !ctx.enums.has(b)) || (bases.find(b => /Exception$/.test(b)) ? '__ExBase' : null); }
    const info = { name, base, fields: new Set(), statics: new Set(), methods: new Set(), smethods: new Set() };
    ctx.classes[name] = info;
    // üyeleri ayır
    const members = []; let i = 0;
    while (i < body.length) {
      let j = i; const mods = []; while (body[j] && (MODS.has(body[j].v) || body[j].v === '[')) { if (body[j].v === '[') { j = matchClose(body, j) + 1; continue; } mods.push(body[j].v); j++; }
      if (!body[j]) break;
      if (/^(class|struct|record|interface|enum)$/.test(body[j].v) && body[j + 1] && body[j + 1].k === 'id') { // iç içe tür: üst düzeye taşınır
        let b = j; while (b < body.length && body[b].v !== '{' && body[b].v !== ';') b++;
        if (body[b].v === ';') { i = b + 1; continue; }
        const c = matchClose(body, b); const nm = body[j + 1].v;
        if (body[j].v === 'enum') ctx.extraDefs.push(enumDef(nm, body.slice(b + 1, c)));
        else if (body[j].v !== 'interface') { const r = classDef(body.slice(j, b), body.slice(b + 1, c), ctx); ctx.extraDefs.push(r.js); }
        if (body[j].v !== 'interface') members.push({ kind: 'nested', name: nm });
        i = c + 1; continue;
      }
      // kurucu
      if (body[j].v === name && body[j + 1] && body[j + 1].v === '(') {
        const pc = matchClose(body, j + 1); let k = pc + 1, baseArgs = null;
        if (body[k] && body[k].v === ':') { const bp = k + 2; const bc = matchClose(body, bp); baseArgs = body.slice(bp + 1, bc); k = bc + 1; }
        let bodyT; if (body[k].v === '=>') { let e = k; while (body[e].v !== ';') e++; bodyT = body.slice(k + 1, e); k = e + 1; bodyT = bodyT.concat([{ k: 'op', v: ';' }]); }
        else { const bc = matchClose(body, k); bodyT = body.slice(k + 1, bc); k = bc + 1; }
        members.push({ kind: 'ctor', params: body.slice(j + 2, pc), baseArgs, body: bodyT }); i = k; continue;
      }
      ctx.known.add(name); const te = typeEnd(body, j, ctx.known, true);
      let typeName = null, nameIdx = j;
      if (te > 0 && body[te] && body[te].k === 'id') { typeName = baseType(body, j, te); nameIdx = te; }
      else if (body[j].v === 'void' && body[j + 1] && body[j + 1].k === 'id') { typeName = 'void'; nameIdx = j + 1; }
      else { i = j + 1; continue; }
      const mname = body[nameIdx].v; const gEnd = genSkip(body, nameIdx + 1); const nx = body[gEnd] && body[gEnd].v === '(' ? body[gEnd] : body[nameIdx + 1];
      const isStatic = mods.includes('static') || mods.includes('const');
      if (nx && nx.v === '(') {
        const pOpen = body[gEnd] && body[gEnd].v === '(' ? gEnd : nameIdx + 1;
        const pc = matchClose(body, pOpen); let k = pc + 1, bodyT;
        while (body[k] && body[k].v === 'where') { while (body[k] && body[k].v !== '{' && body[k].v !== '=>' && body[k].v !== ';') k++; }
        if (body[k] && body[k].v === '=>') { let e = k; while (body[e].v !== ';') e++; bodyT = [{ k: 'id', v: 'return' }].concat(body.slice(k + 1, e), [{ k: 'op', v: ';' }]); k = e + 1; }
        else if (body[k] && body[k].v === '{') { const bc = matchClose(body, k); bodyT = body.slice(k + 1, bc); k = bc + 1; }
        else { while (body[k] && body[k].v !== ';') k++; k++; (isStatic ? info.smethods : info.methods).add(mname); i = k; continue; }
        if (DBL.has(typeName)) ctx.dblFns.add(mname);
        members.push({ kind: 'method', name: mname, params: body.slice(pOpen + 1, pc), body: bodyT, isStatic, type: typeName });
        (isStatic ? info.smethods : info.methods).add(mname); i = k; continue;
      }
      if (nx && nx.v === '{') { // özellik
        const bc = matchClose(body, nameIdx + 1); const acc = body.slice(nameIdx + 2, bc);
        let k = bc + 1, init = null;
        if (body[k] && body[k].v === '=') { let e = k; while (body[e].v !== ';') e++; init = body.slice(k + 1, e); k = e + 1; }
        const getIdx = acc.findIndex(x => x.v === 'get'); const setIdx = acc.findIndex(x => x.v === 'set' || x.v === 'init');
        const accBody = (k, ret) => { if (!acc[k + 1]) return null; if (acc[k + 1].v === '=>') { let e = k + 2; while (acc[e] && acc[e].v !== ';') e++; return (ret ? [{ k: 'id', v: 'return' }] : []).concat(acc.slice(k + 2, e), [{ k: 'op', v: ';' }]); } if (acc[k + 1].v === '{') { const gc = matchClose(acc, k + 1); return acc.slice(k + 2, gc); } return null; };
        const gb = getIdx >= 0 ? accBody(getIdx, true) : null, sb = setIdx >= 0 ? accBody(setIdx, false) : null;
        if (gb || sb) {
          if (!gb || !sb) { members.push({ kind: 'field', name: '__' + mname, init, isStatic, type: typeName }); (isStatic ? info.statics : info.fields).add('__' + mname); }
          members.push({ kind: 'getter', name: mname, body: gb || [{ k: 'id', v: 'return' }, { k: 'id', v: 'this' }, { k: 'op', v: '.' }, { k: 'id', v: '__' + mname }, { k: 'op', v: ';' }], isStatic, setter: sb || [{ k: 'id', v: 'this' }, { k: 'op', v: '.' }, { k: 'id', v: '__' + mname }, { k: 'op', v: '=' }, { k: 'id', v: 'value' }, { k: 'op', v: ';' }] });
        } else members.push({ kind: 'field', name: mname, init, isStatic, type: typeName });
        if (DBL.has(typeName)) ctx.dblVars.add(mname);
        (isStatic ? info.statics : info.fields).add(mname); i = k; continue;
      }
      if (nx && nx.v === '=>') { let e = nameIdx + 2; while (body[e].v !== ';') e++; members.push({ kind: 'getter', name: mname, body: [{ k: 'id', v: 'return' }].concat(body.slice(nameIdx + 2, e), [{ k: 'op', v: ';' }]), isStatic }); info.fields.add(mname); i = e + 1; continue; }
      // alan(lar): tür ad (= ifade)? (, ad (= ifade)?)* ;
      let k = nameIdx; let e = k; let d = 0; while (e < body.length) { const v = body[e].v; if ('([{'.includes(v)) d++; else if (')]}'.includes(v)) d--; else if (v === ';' && !d) break; e++; }
      const decl = body.slice(k, e); const parts = splitTop(decl);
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
        else if (m.kind === 'method') parts.push(`function ${m.name}(${params(m.params, ctx)}) {\n${block(m.body, ctx, { cls: null, locals: new Set(paramNames(m.params)), refs: refParams(m.params) })}\n}`);
        else if (m.kind === 'getter') parts.push(`Object.defineProperty(globalThis, ${JSON.stringify(m.name)}, { get() {\n${block(m.body, ctx, null)}\n}, configurable: true });`);
      });
      delete ctx.classes[name];
      const ap = paramNames(mainM.params);
      return { js: parts.join('\n'), main: (ap.length ? `const ${ap[0]} = [];\n` : '') + block(mainM.body, ctx, null) };
    }
    const lines = [`class ${name}${base ? ' extends ' + base : ''} {`];
    members.forEach(m => {
      const scope = { cls: info, locals: new Set() };
      if (m.kind === 'nested') lines.push(`  static ${m.name} = ${m.name};`);
      else if (m.kind === 'field') lines.push(`  ${m.isStatic ? 'static ' : ''}${m.name} = ${m.init ? expr(m.init, ctx, m.isStatic ? { cls: info, locals: new Set(), stat: true } : scope) : defVal(m.type)};`);
      else if (m.kind === 'getter') {
        lines.push(`  ${m.isStatic ? 'static ' : ''}get ${m.name}() {\n${block(m.body, ctx, m.isStatic ? { cls: info, locals: new Set(), stat: true } : scope)}\n  }`);
        if (m.setter) lines.push(`  ${m.isStatic ? 'static ' : ''}set ${m.name}(value) {\n${block(m.setter, ctx, m.isStatic ? { cls: info, locals: new Set(['value']), stat: true } : { cls: info, locals: new Set(['value']) })}\n  }`);
      }
      else if (m.kind === 'ctor') {
        const ps = paramNames(m.params); ps.forEach(p => scope.locals.add(p));
        let pre = ''; if (base) pre = `super(${m.baseArgs ? exprList(m.baseArgs, ctx, scope) : ''});\n`;
        lines.push(`  constructor(${params(m.params, ctx)}) {\n${pre}${block(m.body, ctx, scope)}\n  }`);
      } else if (m.kind === 'method') {
        const sc = m.isStatic ? { cls: info, locals: new Set(), stat: true } : scope; paramNames(m.params).forEach(p => sc.locals.add(p)); sc.refs = refParams(m.params);
        const nm = m.name === 'ToString' ? 'ToString' : m.name;
        lines.push(`  ${m.isStatic ? 'static ' : ''}${nm}(${params(m.params, ctx)}) {\n${block(m.body, ctx, sc)}\n  }`);
        if (m.name === 'ToString' && !m.isStatic) lines.push('  toString() { return this.ToString(); }');
      }
    });
    if (isRec && !members.some(m => m.name === 'ToString')) lines.push(`  ToString() { return __recStr(this, ${JSON.stringify(name)}); }\n  toString() { return this.ToString(); }`);
    lines.push('}');
    const hasMain = members.some(m => m.kind === 'method' && m.name === 'Main' && m.isStatic);
    return { js: lines.join('\n'), main: hasMain ? `${name}.Main([]);` : null };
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
  // Desen (is Tür ad) ve out değişkenleri fonksiyon başında bildirilir
  function block(t, ctx, scope) {
    const saved = ctx.hoist; ctx.hoist = new Set();
    try { const body = block0(t, ctx, scope); return (ctx.hoist.size ? `let ${[...ctx.hoist].join(', ')};\n` : '') + body; }
    finally { ctx.hoist = saved; }
  }
  const isPause = (t, i) => t[i] && t[i].v === 'Console' && t[i + 1] && t[i + 1].v === '.' && t[i + 2] && /^(ReadLine|ReadKey|Read)$/.test(t[i + 2].v) && t[i + 3] && t[i + 3].v === '(';
  function block0(t, ctx, scope) {
    const out = []; let i = 0;
    const atStmtStart = (k) => k === 0 || [';', '{', '}', ':'].includes(t[k - 1].v) || (t[k - 1].v === ')' && false);
    while (i < t.length) {
      const x = t[i];
      // yerel fonksiyon: (static)? TYPE NAME ( ... ) {   ya da void
      if (atStmtStart(i)) {
        let j = i; while (t[j] && (t[j].v === 'static' || t[j].v === 'async')) j++;
        let te = typeEnd(t, j, ctx.known, true); if (te < 0 && t[j] && t[j].v === 'void') te = j + 1;
        const po = te > 0 ? genSkip(t, te + 1) : -1;
        if (te > 0 && t[te] && t[te].k === 'id' && t[po] && t[po].v === '(' && !KW.has(t[te].v)) {
          const pc = matchClose(t, po);
          if (t[pc + 1] && (t[pc + 1].v === '{' || t[pc + 1].v === '=>')) {
            const fname = t[te].v; if (DBL.has(t[j].v)) ctx.dblFns.add(fname);
            const sc = { cls: scope && scope.cls, locals: new Set(scope ? scope.locals : []), stat: scope && scope.stat, refs: refParams(t.slice(po + 1, pc)) }; paramNames(t.slice(po + 1, pc)).forEach(p => sc.locals.add(p));
            let bodyT, k;
            if (t[pc + 1].v === '=>') { let e = pc + 2; while (t[e].v !== ';') e++; bodyT = [{ k: 'id', v: 'return' }].concat(t.slice(pc + 2, e), [{ k: 'op', v: ';' }]); k = e + 1; }
            else { const bc = matchClose(t, pc + 1); bodyT = t.slice(pc + 2, bc); k = bc + 1; }
            out.push(`function ${fname}(${params(t.slice(po + 1, pc), ctx)}) {\n${block(bodyT, ctx, sc)}\n}`); i = k; continue;
          }
        }
        // değişken bildirimi
        let cj = i, isConst = false; if (t[cj] && t[cj].v === 'const') { isConst = true; cj++; }
        const de = typeEnd(t, cj, ctx.known, true);
        if (de > 0 && t[de] && t[de].k === 'id' && !KW.has(t[de].v) && t[de + 1] && ['=', ';', ','].includes(t[de + 1].v)) {
          const tn = baseType(t, cj, de); let e = de, d = 0; while (e < t.length) { const v = t[e].v; if ('([{'.includes(v)) d++; else if (')]}'.includes(v)) d--; else if (v === ';' && !d) break; e++; }
          if (scope) declNames(t.slice(de, e)).forEach(n => scope.locals.add(n));
          const dl = declList(t.slice(de, e), tn, ctx, scope); const nm0 = declNames(t.slice(de, e));
          out.push((nm0.every(n => ctx.hoist.has(n)) ? '' : (isConst ? 'const ' : 'let ')) + dl + ';'); i = e + 1; continue;
        }
      }
      // sonda kalan "Console.ReadLine();" (pencere kapanmasın diye beklet) atlanır
      if (atStmtStart(i) && isPause(t, i)) { const pc = matchClose(t, i + 3); if (t[pc + 1] && t[pc + 1].v === ';' && t.slice(pc + 2).every(y => y.v === '}' || y.v === ';')) { i = pc + 2; continue; } }
      // demet ayrıştırma: (int a, int b) = ...;  var (a, b) = ...;  (a, b) = (b, a);
      if (atStmtStart(i) && (x.v === '(' || (x.v === 'var' && t[i + 1] && t[i + 1].v === '('))) {
        const o0 = x.v === 'var' ? i + 1 : i; const c = matchClose(t, o0);
        if (t[c + 1] && t[c + 1].v === '=') {
          const parts = splitTop(t.slice(o0 + 1, c)); const names = parts.map(p => (p.filter(y => y.k === 'id').pop() || {}).v || '_');
          const decl = x.v === 'var' || parts.some(p => p.filter(y => y.k === 'id' || y.v === '>').length > 1);
          let e = c + 2, d = 0; while (e < t.length) { const v = t[e].v; if ('([{'.includes(v)) d++; else if (')]}'.includes(v)) d--; else if (v === ';' && !d) break; e++; }
          if (scope) names.forEach(n => scope.locals.add(n));
          const lhs = '[' + names.map(n => n === '_' ? '' : (decl ? n : expr([{ k: 'id', v: n }], ctx, scope))).join(', ') + ']';
          out.push(`${decl ? 'let ' : ''}${lhs} = __untup(${expr(t.slice(c + 2, e), ctx, scope)});`); i = e + 1; continue;
        }
      }
      if (x.v === 'throw' && t[i + 1] && t[i + 1].v === ';') { out.push('throw __ex;'); i += 2; continue; }
      if (x.v === 'switch' && t[i + 1] && t[i + 1].v === '(') { const r = patSwitch(t, i, ctx, scope); if (r) { out.push(r.js); i = r.end; continue; } }
      if (x.v === 'foreach') {
        const pc = matchClose(t, i + 1); const inside = t.slice(i + 2, pc); const inI = inside.findIndex(y => y.v === 'in');
        const head = inside.slice(0, inI);
        if (head[head.length - 1].v === ')') { const o0 = head.findIndex(y => y.v === '('); const names = splitTop(head.slice(o0 + 1, head.length - 1)).map(p => p.filter(y => y.k === 'id').pop().v); if (scope) names.forEach(n => scope.locals.add(n)); out.push(`for (const [${names.join(', ')}] of Array.from(__it(${expr(inside.slice(inI + 1), ctx, scope)}), __untup))`); i = pc + 1; continue; }
        const vname = head[head.length - 1].v; if (scope) scope.locals.add(vname); if (head[0] && head[0].v === 'char') ctx.chrVars.add(vname);
        if (head.length >= 2 && DBL.has(head[0].v)) ctx.dblVars.add(vname);
        out.push(`for (const ${vname} of __it(${expr(inside.slice(inI + 1), ctx, scope)}))`); i = pc + 1; continue;
      }
      if (x.v === 'for' && t[i + 1] && t[i + 1].v === '(') {
        const pc = matchClose(t, i + 1); const inside = t.slice(i + 2, pc); const parts = [[]]; let d = 0; inside.forEach(y => { if ('([{'.includes(y.v)) d++; if (')]}'.includes(y.v)) d--; if (y.v === ';' && !d) parts.push([]); else parts[parts.length - 1].push(y); });
        let init = parts[0]; const te2 = typeEnd(init, 0, ctx.known, true); let initJs;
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
          let k2 = kk + 1, vn = '__e', ty = null, when = null; if (t[k2].v === '(') { const pc = matchClose(t, k2); const inner = t.slice(k2 + 1, pc); ty = inner[0] && inner[0].v; if (inner[1] && inner[1].k === 'id') vn = inner[1].v; k2 = pc + 1; }
          if (t[k2] && t[k2].v === 'when') { const wc = matchClose(t, k2 + 1); const sc2 = { cls: scope && scope.cls, locals: new Set([...(scope ? scope.locals : []), vn]), stat: scope && scope.stat }; when = `((${vn}) => ${expr(t.slice(k2 + 2, wc), ctx, sc2)})(__ex)`; k2 = wc + 1; }
          const bc = matchClose(t, k2); branches.push({ ty, vn, body: t.slice(k2 + 1, bc), when }); kk = bc + 1;
        }
        let js = 'catch (__ex) {\n__ex = __wrapEx(__ex);\n';
        branches.forEach((b, bi) => { const ty = b.ty || 'Exception'; js += `${bi ? 'else ' : ''}if (${ctx.user.has(ty) ? `__ex instanceof ${ty}` : `__isEx(__ex, ${JSON.stringify(ty)})`}${b.when ? ` && (${b.when})` : ''}) { let ${b.vn} = __ex;\n${block(b.body, ctx, scope)}\n}\n`; });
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
    const parts = splitTop(t);
    return parts.map(p => {
      const nm = p[0].v; if (DBL.has(tn)) ctx.dblVars.add(nm); if (tn === 'string') ctx.strVars.add(nm); if (tn === 'char') ctx.chrVars.add(nm);
      if (p[1] && p[1].v === '=') {
        let init = p.slice(2);
        const tdecl = tupNamesOf(tn);
        const savedT = ctx.tupNames; if (tdecl) ctx.tupNames = tdecl;
        try {
        if (init[0] && init[0].v === '{' && /\[,+\]$/.test(tn)) { const c = matchClose(init, 0); return nm + ' = ' + nested(init.slice(0, c + 1), ctx, scope); }
        if (init[0] && init[0].v === '{' && /\[\]$/.test(tn)) { const c = matchClose(init, 0); return nm + ' = [' + exprList(init.slice(1, c), ctx, scope) + ']'; }
        if (init[0] && init[0].v === '[' && /(\[\]|List<|IEnumerable<)/.test(tn)) { const c = matchClose(init, 0); return nm + ' = [' + exprList(init.slice(1, c), ctx, scope) + ']'; }
        if (init[0] && init[0].v === 'new' && init[1] && init[1].v === '(') { // hedef türlü new()
          const pc = matchClose(init, 1); const ttoks = lex(tn).filter(z => z.k !== 'ws');
          init = [init[0]].concat(ttoks, init.slice(1));
        }
        return nm + ' = ' + expr(init, ctx, scope);
        } finally { ctx.tupNames = savedT; }
      }
      return nm + (INTT.has(tn) || DBL.has(tn) ? ' = 0' : tn === 'bool' ? ' = false' : '');
    }).join(', ');
  }
  function tupNamesOf(tn) { const tt = sig(lex(String(tn || ''))); const o0 = tt.findIndex(y => y.v === '('); if (o0 < 0) return null; const c = matchClose(tt, o0); const ps = splitTop(tt.slice(o0 + 1, c)); return ps.length > 1 && ps.every(q => q.length >= 2 && q[q.length - 1].k === 'id') ? ps.map(q => q[q.length - 1].v) : null; }
  function exprList(t, ctx, scope) { const parts = splitTop(t).filter(p => p.length); return parts.map(p => expr(p, ctx, scope)).join(', '); }

  const CASTS = { int: '__toInt', long: '__toInt', short: '__toInt', byte: '__toInt', uint: '__toInt', ulong: '__toInt', double: '__dbl', float: '__dbl', decimal: '__dbl', string: 'String', char: '__chr', object: '', bool: 'Boolean' };
  // İfade dönüştürücü
  function expr(t, ctx, scope) {
    if (!t.length) return '';
    let o = [];
    for (let i = 0; i < t.length; i++) {
      const x = t[i], prev = o.length ? o[o.length - 1] : null, pt = t[i - 1];
      if (x.k === 'interp') { o.push({ v: '`' + x.v.map(p => p.s !== undefined ? p.s.replace(/\\(?!["\\nt0])/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${').replace(/\\"/g, '"') : '${__fmt(' + expr(sig(lex(p.e)), ctx, scope) + (p.f ? ', ' + JSON.stringify(p.f) : ', ""') + (p.a ? ', ' + p.a : '') + ')}').join('') + '`', str: true }); continue; }
      if (x.k === 'str' || x.k === 'chr') { o.push({ v: x.v, str: x.k === 'str', chr: x.k === 'chr' }); continue; }
      if (x.k === 'num') { o.push({ v: t[i + 1] && t[i + 1].v === '.' ? '(' + x.v + ')' : x.v, dbl: x.dbl, num: true }); continue; }
      // dizin: m[i, j] (çok boyutlu), s[^1], s[1..3]
      if (x.v === '[' && o.length && /[\w$\)\]"'`]$/.test(String(o[o.length - 1].v)) && !NOCALL.has(o[o.length - 1].v)) {
        const c = matchClose(t, i); const inner = t.slice(i + 1, c); const parts = splitTop(inner);
        const rg = topIdx(inner, '..');
        if (rg >= 0 || (inner[0] && inner[0].v === '^')) {
          const st = operandStart(o); const subj = joinToks(o.splice(st));
          const side = (a) => !a.length ? 'null' : a[0].v === '^' ? `{ e: ${expr(a.slice(1), ctx, scope)} }` : expr(a, ctx, scope);
          o.push({ v: rg >= 0 ? `__range(${subj}, ${side(inner.slice(0, rg))}, ${side(inner.slice(rg + 1))})` : `__at(${subj}, ${expr(inner.slice(1), ctx, scope)})` }); i = c; continue;
        }
        // sınır denetimi (yalnızca yan etkisiz basit adlarda: a[i], this.x[i], a[i][j])
        const st = operandStart(o); const subj = joinToks(o.slice(st));
        if (/^[\w$.]+$/.test(subj) && !/^(this|super)$/.test(subj)) {
          let acc = subj; const segs = parts.map(p => { const e2 = expr(p, ctx, scope); const r = `[__ck(${acc}, ${e2})]`; acc += `[${e2}]`; return r; });
          o.push({ v: segs.join('') }); i = c; continue;
        }
        if (parts.length > 1) { o.push({ v: parts.map(p => '[' + expr(p, ctx, scope) + ']').join('') }); i = c; continue; }
      }
      // cast: ( type ) operand
      if (x.v === '(' && t[i + 1] && t[i + 1].k === 'id' && !own(CASTS, t[i + 1].v) && (ctx.known.has(t[i + 1].v)) && t[i + 2] && t[i + 2].v === ')' && t[i + 3] && (t[i + 3].k === 'id' || t[i + 3].k === 'num' || t[i + 3].k === 'str' || t[i + 3].v === '(') && !(t[i + 3].k === 'id' && KW.has(t[i + 3].v) && !['new', 'this', 'base', 'null'].includes(t[i + 3].v))) {
        const { end } = primary(t, i + 3); const inner = expr(t.slice(i + 3, end), ctx, scope); const tn = t[i + 1].v;
        o.push({ v: ctx.enums.has(tn) ? `__enumOf(${tn}, ${inner})` : `(${inner})` }); i = end - 1; continue;
      }
      if (x.v === '(') {
        const prev = o.length ? o[o.length - 1].v : null; const c = matchClose(t, i);
        const callLike = prev && /[\w$\]\)]$/.test(prev) && !['return', 'in', 'else', 'case', 'throw', 'yield', 'await', 'when'].includes(prev);
        if (!callLike && t[c + 1] && t[c + 1].v === '=>') { // (int a, int b) => ...
          const ns = paramNames(t.slice(i + 1, c)); if (scope) ns.forEach(n => scope.locals.add(n)); o.push({ v: '(' + ns.join(', ') + ')' }); i = c; continue;
        }
        if (!callLike) {
          const parts = splitTop(t.slice(i + 1, c)).filter(p => p.length);
          if (parts.length > 1) { // demet: (1, "a") ya da (ad: "Ali", yas: 12)
            const expl = parts.map(p => p[0].k === 'id' && p[1] && p[1].v === ':' ? p[0].v : null);
            const names = expl.every(n => !n) && ctx.tupNames && ctx.tupNames.length === parts.length ? ctx.tupNames.slice() : expl;
            o.push({ v: `__tup([${parts.map((p, k) => expr(expl[k] ? p.slice(2) : p, ctx, scope)).join(', ')}], ${JSON.stringify(names)})` }); i = c; continue;
          }
        }
      }
      if (x.v === '(' && t[i + 1] && t[i + 1].k === 'id' && own(CASTS, t[i + 1].v) && t[i + 2] && t[i + 2].v === ')' && t[i + 3] && (t[i + 3].k !== 'op' || t[i + 3].v === '(' || t[i + 3].v === '-')) {
        const { end } = primary(t, i + 3); const inner = expr(t.slice(i + 3, end), ctx, scope); const fn = CASTS[t[i + 1].v];
        o.push({ v: fn ? `${fn}(${inner})` : `(${inner})`, dbl: DBL.has(t[i + 1].v), cast: t[i + 1].v }); i = end - 1; continue;
      }
      if (x.v === 'new') {
        // new TYPE[n] / new TYPE[] {..} / new List<T>(){..} / new Dictionary<..>{..} / new Cls(..) { Prop = v }
        const te = typeEnd(t, i + 1, ctx.known, true); let k = te > 0 ? te : i + 2;
        const tn = te > 0 ? baseType(t, i + 1, te) : (t[i + 1] ? t[i + 1].v : '');
        if (t[i + 1] && t[i + 1].v === '{') { // anonim tür: new { Ad = "x", y.Yas }
          const c = matchClose(t, i + 1); const ps = splitTop(t.slice(i + 2, c)).filter(p => p.length);
          o.push({ v: `__anon({${ps.map(p => { const eq = topIdx(p, '='); if (eq > 0) return p[eq - 1].v + ': ' + expr(p.slice(eq + 1), ctx, scope); return p[p.length - 1].v + ': ' + expr(p, ctx, scope); }).join(', ')}})` }); i = c; continue;
        }
        if (t[i + 1] && (t[i + 1].v === '[' )) { const c = matchClose(t, i + 1); const b = matchClose(t, c + 1); o.push({ v: '[' + exprList(t.slice(c + 2, b), ctx, scope) + ']' }); i = b; continue; } // new[] {..}
        // dizi: tür sonrası [ ifade ]
        const bi = te > 0 ? te : i + 2; const arrTokStart = (t[i + 1] && t[i + 1].k === 'id') ? (te > 0 ? te : i + 2) : -1;
        if (arrTokStart > 0 && t[arrTokStart - 1] && t[arrTokStart - 1].v === ']' && /\[\]$/.test(tn) && t[arrTokStart] && t[arrTokStart].v === '{') { const c = matchClose(t, arrTokStart); o.push({ v: '[' + exprList(t.slice(arrTokStart + 1, c), ctx, scope) + ']' }); i = c; continue; }
        let j = i + 2; while (t[j] && t[j].v === '.') j += 2; // Namespace.Tür
        if (t[i + 1] && t[i + 1].k === 'id' && t[j] && t[j].v === '[' && t[j + 1] && t[j + 1].v === ',') { // new int[,] { {..}, {..} }
          let c = matchClose(t, j); if (t[c + 1] && t[c + 1].v === '{') { const c2 = matchClose(t, c + 1); o.push({ v: nested(t.slice(c + 1, c2 + 1), ctx, scope) }); i = c2; continue; }
        }
        if (t[i + 1] && t[i + 1].k === 'id' && t[j] && t[j].v === '[' && t[j + 1] && t[j + 1].v !== ']') {
          const c = matchClose(t, j); const dims = splitTop(t.slice(j + 1, c)).map(p => expr(p, ctx, scope)); const el = t[i + 1].v;
          let k2 = c + 1; let jag = false; while (t[k2] && t[k2].v === '[' && t[k2 + 1] && t[k2 + 1].v === ']') { k2 += 2; jag = true; }
          if (t[k2] && t[k2].v === '{') { const c2 = matchClose(t, k2); o.push({ v: dims.length > 1 ? nested(t.slice(k2, c2 + 1), ctx, scope) : '[' + exprList(t.slice(k2 + 1, c2), ctx, scope) + ']' }); i = c2; continue; }
          const dv = jag ? 'null' : defVal(el);
          o.push({ v: dims.length > 1 ? `__arr2(${dims.join(', ')}, ${dv})` : `__arr(${dims[0]}, ${dv})` }); i = k2 - 1; continue;
        }
        if (/^(List|HashSet|Queue|Stack|IEnumerable)\b/.test(tn)) {
          let args = ''; if (t[k] && t[k].v === '(') { const c = matchClose(t, k); args = expr(t.slice(k + 1, c), ctx, scope); k = c + 1; }
          let items = null; if (t[k] && t[k].v === '{') { const c = matchClose(t, k); const sv = ctx.tupNames; const tnn = tupNamesOf(tn); if (tnn) ctx.tupNames = tnn; try { items = exprList(t.slice(k + 1, c), ctx, scope); } finally { ctx.tupNames = sv; } k = c + 1; }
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
        if (tn === 'string' || tn === 'String') { const c = matchClose(t, k); o.push({ v: `__string.new(${exprList(t.slice(k + 1, c), ctx, scope)})`, str: true }); i = c; continue; }
        if (/Exception$/.test(tn) && !ctx.user.has(tn)) { const c = matchClose(t, k); o.push({ v: `new __Ex(${JSON.stringify(tn)}${c > k + 1 ? ', ' + expr(t.slice(k + 1, c), ctx, scope) : ''})` }); i = c; continue; }
        if (tn === 'Random') { let c = k; let a = ''; if (t[k] && t[k].v === '(') { c = matchClose(t, k); a = expr(t.slice(k + 1, c), ctx, scope); } o.push({ v: `new __Random(${a})` }); i = c; continue; }
        if (tn === 'DateTime' || tn === 'TimeSpan') { const c = matchClose(t, k); o.push({ v: `new __${tn}(${exprList(t.slice(k + 1, c), ctx, scope)})` }); i = c; continue; }
        if (tn === 'StringBuilder') { const c = matchClose(t, k); o.push({ v: `new __SB(${expr(t.slice(k + 1, c), ctx, scope)})` }); i = c; continue; }
        if (t[i + 1] && t[i + 1].k === 'id') {
          let q = i + 1; while (t[q + 1] && t[q + 1].v === '.' && t[q + 2] && t[q + 2].k === 'id') q += 2;
          const cname = t[q].v; k = genSkip(t, q + 1);
          const c = t[k] && t[k].v === '(' ? matchClose(t, k) : k - 1; let js = `new ${cname}(${c > k ? exprList(t.slice(k + 1, c), ctx, scope) : ''})`;
          let k2 = c + 1; if (t[k2] && t[k2].v === '{') { const c2 = matchClose(t, k2); const inits = []; let cur = [], d = 0; t.slice(k2 + 1, c2).forEach(y => { if ('([{'.includes(y.v)) d++; if (')]}'.includes(y.v)) d--; if (y.v === ',' && !d) { inits.push(cur); cur = []; } else cur.push(y); }); if (cur.length) inits.push(cur); js = `__init(${js}, {${inits.map(p => p[0].v + ': ' + expr(p.slice(2), ctx, scope)).join(', ')}})`; k2 = c2 + 1; }
          o.push({ v: js }); i = k2 - 1; continue;
        }
      }
      if (x.k === 'id') {
        const nx = t[i + 1], afterDot = pt && (pt.v === '.' || pt.v === '?.');
        // jenerik çağrı: Ad<T>(...) -> Ad(...); Enum.Parse<T>(s) -> Enum.Parse(T, s)
        if (nx && nx.v === '<') { const g = genSkip(t, i + 1); if (g > i + 1 && t[g] && t[g].v === '(') { const targs = t.slice(i + 2, g - 1); if (afterDot && t[i - 2] && t[i - 2].v === 'Enum') o.push({ v: `${x.v}.bind(null, ${targs[0].v})` }); else o.push({ v: afterDot ? x.v : x.v, id: true }); i = g - 1; continue; } }
        if (x.v === 'typeof' && nx && nx.v === '(' && !afterDot) { const c = matchClose(t, i + 1); const tn = t[i + 2].v; o.push({ v: ctx.user.has(tn) ? tn : JSON.stringify(tn) }); i = c; continue; }
        if (x.v === 'with' && nx && nx.v === '{' && o.length) { const st = operandStart(o); const subj = joinToks(o.splice(st)); const c = matchClose(t, i + 1); const ps = splitTop(t.slice(i + 2, c)).filter(p => p.length); o.push({ v: `__with(${subj}, {${ps.map(p => p[0].v + ': ' + expr(p.slice(2), ctx, scope)).join(', ')}})` }); i = c; continue; }
        if (!afterDot && ctx.chrVars.has(x.v) && !(scope && scope.cls && memberOwner(ctx, scope.cls, x.v) && !scope.locals.has(x.v))) {
          if (nx && (nx.v === '++' || nx.v === '--')) { o.push({ v: `(${x.v} = __chrStep(${x.v}, ${nx.v === '++' ? 1 : -1}))` }); i++; continue; }
          if (pt && (pt.v === '++' || pt.v === '--') && o.length && o[o.length - 1].v === pt.v) { o.pop(); o.push({ v: `(${x.v} = __chrStep(${x.v}, ${pt.v === '++' ? 1 : -1}))` }); continue; }
          if (!(nx && (nx.v === '.' || nx.v === '(' || nx.v === '['))) { o.push({ v: x.v, chr: true }); continue; }
        }
        if (!afterDot && ctx.usingStatic.size && !(scope && scope.locals.has(x.v))) {
          if (ctx.usingStatic.has('Math') && /^(Abs|Sqrt|Pow|Max|Min|Round|Floor|Ceiling|Truncate|Sign|Clamp|Log|Log10|Log2|Exp|Sin|Cos|Tan|Asin|Acos|Atan|Atan2|Cbrt|PI|E)$/.test(x.v)) { o.push({ v: '__Math.' + x.v, dbl: !/^(Max|Min|Abs)$/.test(x.v) }); continue; }
          if (ctx.usingStatic.has('Console') && /^(WriteLine|Write|ReadLine)$/.test(x.v) && nx && nx.v === '(') { o.push({ v: x.v === 'WriteLine' ? '__wl' : x.v === 'Write' ? '__w' : '__rl' }); continue; }
        }
        if (afterDot) {
          const map = { Length: 'length', Count: nx && nx.v === '(' ? '__Count' : 'length' };
          o.push({ v: own(map, x.v) ? map[x.v] : x.v }); continue;
        }
        if (x.v === 'Console' && nx && nx.v === '.') { const m = t[i + 2].v; o.push({ v: m === 'WriteLine' ? '__wl' : m === 'Write' ? '__w' : m === 'ReadLine' ? '__rl' : '__console.' + m }); i += 2; continue; }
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
        if (x.v === 'is') {
          const st = operandStart(o); const subj = joinToks(o.splice(st));
          let e = i + 1, d = 0; while (e < t.length) { const v = t[e].v; if ('([{'.includes(v)) d++; else if (')]}'.includes(v)) { if (!d) break; d--; } else if (!d && ['&&', '||', '?', ',', ';', '==', '!=', ':', '=>', '??'].includes(v)) break; e++; }
          o.push({ v: `((__p) => ${patCond(t.slice(i + 1, e), '__p', ctx, scope)})(${subj})` }); i = e - 1; continue;
        }
        if (x.v === 'as') { const te = typeEnd(t, i + 1, ctx.known, true); i = te > 0 ? te - 1 : i + 1; continue; }
        if (x.v === 'switch' && nx && nx.v === '{') { // switch ifadesi
          const st = operandStart(o); const subj = joinToks(o.splice(st));
          const c = matchClose(t, i + 1); const arms = splitTop(t.slice(i + 2, c)).filter(a => a.length);
          let js = '((__s) => ';
          arms.forEach(a => {
            const ar = topIdx(a, '=>'); let pat = a.slice(0, ar); const res = a.slice(ar + 1); let when = null; const wi = topIdx(pat, 'when'); if (wi >= 0) { when = pat.slice(wi + 1); pat = pat.slice(0, wi); }
            js += `${patCond(pat, '__s', ctx, scope)}${when ? ' && (' + expr(when, ctx, scope) + ')' : ''} ? (${res[0] && res[0].v === 'throw' ? `__throw(${expr(res.slice(1), ctx, scope)})` : expr(res, ctx, scope)}) : `;
          });
          o.push({ v: js + `__swfail(__s))(${subj})` }); i = c; continue;
        }
        if (x.v === 'from' && nx && nx.k === 'id' && (t[i + 2] && t[i + 2].v === 'in' || t[i + 3] && t[i + 3].v === 'in')) { // LINQ sorgu sözdizimi
          let e = i, d = 0; while (e < t.length) { const v = t[e].v; if ('([{'.includes(v)) d++; else if (')]}'.includes(v)) { if (!d) break; d--; } else if (!d && v === ';') break; e++; }
          o.push({ v: query(t.slice(i, e), ctx, scope) }); i = e - 1; continue;
        }
        if (x.v === 'throw' && o.length) { let e = i + 1, d = 0; while (e < t.length) { const v = t[e].v; if ('([{'.includes(v)) d++; else if (')]}'.includes(v)) { if (!d) break; d--; } else if (!d && (v === ',' || v === ';')) break; e++; } o.push({ v: `__throw(${expr(t.slice(i + 1, e), ctx, scope)})` }); i = e - 1; continue; }
        if ((x.v === 'out' || x.v === 'ref') && nx) { // referans argümanı: { v } nesnesi olarak geçer
          let k = i + 1, target;
          const te = typeEnd(t, k, ctx.known, true);
          if (nx.v === '_' && (!t[k + 1] || [',', ')'].includes(t[k + 1].v))) { o.push({ v: '{ v: null }' }); i = k; continue; }
          if (te > 0 && t[te] && t[te].k === 'id') { target = t[te].v; if (target === '_') { o.push({ v: '{ v: null }' }); i = te; continue; } ctx.hoist.add(target); if (scope) scope.locals.add(target); k = te + 1; }
          else { const { end } = primary(t, k); target = expr(t.slice(k, end), ctx, scope); k = end; }
          o.push({ v: `{ get v() { return ${target}; }, set v(__v) { ${target} = __v; } }` }); i = k - 1; continue;
        }
        if (x.v === 'in') { continue; }
        if (nx && nx.v === '=>' && scope) scope.locals.add(x.v);
        if (scope && scope.refs && scope.refs.has(x.v) && !(nx && nx.v === '=>')) { o.push({ v: x.v + '.v' }); continue; }
        // sınıf üyesine çıplak erişim -> this.
        if (scope && scope.cls && !scope.locals.has(x.v) && !(ctx.enums.has(x.v) && nx && nx.v === '.')) {
          const cls = memberOwner(ctx, scope.cls, x.v);
          if (cls) { o.push({ v: (cls.stat ? cls.name : (scope.stat ? scope.cls.name : 'this')) + '.' + x.v, dbl: ctx.dblVars.has(x.v) }); continue; }
        }
        o.push({ v: x.v, id: true, dbl: ctx.dblVars.has(x.v) || (nx && nx.v === '(' && ctx.dblFns.has(x.v)), strv: ctx.strVars.has(x.v) });
        continue;
      }
      if (x.v === '>' && t[i + 1] && (t[i + 1].v === '>' || t[i + 1].v === '>=') && x.p !== undefined && t[i + 1].p === x.p + 1) { o.push({ v: t[i + 1].v === '>' ? '>>' : '>>=' }); i++; continue; }
      if (x.v === '/' ) { o.push({ v: '/', div: true }); continue; }
      if (x.v === '==') { o.push({ v: '===' }); continue; } if (x.v === '!=') { o.push({ v: '!==' }); continue; }
      o.push({ v: x.v });
    }
    // char aritmetiği: 'A' + 1 -> 66, c - 'a' -> sayı
    if (o.some(y => y.chr)) o = chrMath(o);
    // metin + bool/null: "x" + true -> "xTrue" (C# gibi)
    if (o.some(y => y.str || y.strv)) o = strCat(o);
    // tamsayı bölmesi: çarpımsal terimleri bul
    return intDiv(o);
  }
  // c + 1, c - 'a' gibi işlemlerde char işlenenlerini sayı koduna çevirir (metinle birleştirmede dokunmaz)
  function chrMath(o) {
    const OPN = (v) => /^(\+|-|\*|\/|%|<|>|<=|>=|===|!==|&&|\|\||\?|:|=|\+=|-=|\(|\[|,|return|=>)$/.test(v);
    for (let k = 1; k < o.length - 1; k++) {
      const v = o[k].v; if (v !== '+' && v !== '-') continue;
      if (OPN(String(o[k - 1].v)) && o[k - 1].v !== ')' && o[k - 1].v !== ']') continue; // tekli işlem
      const ls = operandStart(o.slice(0, k)); const L = o.slice(ls, k);
      let e = k + 1; if (o[e] && (o[e].v === '-' || o[e].v === '(')) { if (o[e].v === '(') { let d = 0; for (; e < o.length; e++) { if (o[e].v === '(') d++; else if (o[e].v === ')') { d--; if (!d) break; } } } else e++; }
      e++; const R = o.slice(k + 1, e);
      const lc = L.length === 1 && L[0].chr, rc = R.length === 1 && R[0].chr;
      if (!lc && !rc) continue;
      const strish = (a) => a.some(y => y.str || y.strv);
      if (v === '+' && (strish(L) || strish(R))) continue;
      if (v === '+' && !lc && !(R.length === 1 && R[0].num) && !rc) continue;
      if (v === '+' && !rc && !(L.length === 1 && L[0].num) && !lc) continue;
      const wrap = (a) => ({ v: `__ord(${joinToks(a)})`, num: true });
      if (lc || v === '-') { o.splice(ls, k - ls, wrap(L)); k = ls + 1; }
      if (rc || v === '-') { const s2 = k + 1; const len = R.length; o.splice(s2, len, wrap(R)); }
    }
    return o;
  }
  function strCat(o) {
    const OPN = (v) => /^(\+|-|\*|\/|%|<|>|<=|>=|===|!==|&&|\|\||\?|:|=|\+=|-=|\(|\[|,|return|=>)$/.test(v);
    for (let k = 1; k < o.length - 1; k++) {
      if (o[k].v === '+=' && k === 1 && (o[0].strv || o[0].str)) { const R = o.slice(2); if (!(R.length === 1 && (R[0].num || R[0].str || R[0].chr || R[0].strv))) o.splice(2, R.length, { v: `__s(${joinToks(R)})`, str: true }); break; }
      if (o[k].v !== '+' || (OPN(String(o[k - 1].v)) && o[k - 1].v !== ')' && o[k - 1].v !== ']')) continue;
      const ls = operandStart(o.slice(0, k)); const L = o.slice(ls, k);
      let e = k + 1; if (o[e] && o[e].v === '(') { let d = 0; for (; e < o.length; e++) { if (o[e].v === '(') d++; else if (o[e].v === ')') { d--; if (!d) break; } } e++; } else { const st2 = e; e++; while (o[e] && (o[e].v === '.' || o[e].v === '?.' || o[e].v === '(' || o[e].v === '[')) { if (o[e].v === '.' || o[e].v === '?.') e += 2; else { let d = 0; for (; e < o.length; e++) { if (o[e].v === '(' || o[e].v === '[') d++; else if (o[e].v === ')' || o[e].v === ']') { d--; if (!d) break; } } e++; } } if (e <= st2) e = st2 + 1; }
      const R = o.slice(k + 1, e);
      const strish = (a) => a.length === 1 && (a[0].str || a[0].strv);
      const plain = (a) => !a.length || (a.length === 1 && (a[0].num || a[0].str || a[0].chr || a[0].strv));
      if (strish(L) && !plain(R)) { o.splice(k + 1, R.length, { v: `__s(${joinToks(R)})`, str: true }); }
      else if (strish(R) && !plain(L)) { o.splice(ls, L.length, { v: `__s(${joinToks(L)})`, str: true }); k = ls + 1; }
    }
    return o;
  }
  // { {1,2}, {3,4} } -> [[1,2],[3,4]]
  function nested(t, ctx, scope) { if (t[0].v !== '{') return expr(t, ctx, scope); const c = matchClose(t, 0); return '[' + splitTop(t.slice(1, c)).filter(p => p.length).map(p => nested(p, ctx, scope)).join(', ') + ']'; }
  // Desenli switch ifadesi (case int n when ..., case >= 90, case null ...) -> etiketli if zinciri
  function patSwitch(t, i, ctx, scope) {
    const pc = matchClose(t, i + 1); if (!t[pc + 1] || t[pc + 1].v !== '{') return null; const bc = matchClose(t, pc + 1);
    const body = t.slice(pc + 2, bc); const secs = []; let k = 0, d = 0, cur = null;
    while (k < body.length) {
      const y = body[k];
      if (!d && (y.v === 'case' || (y.v === 'default' && body[k + 1] && body[k + 1].v === ':'))) {
        let e = k + 1; let dd = 0; while (e < body.length) { const v = body[e].v; if ('([{'.includes(v)) dd++; else if (')]}'.includes(v)) dd--; else if (!dd && v === ':') break; e++; }
        const lab = y.v === 'default' ? null : body.slice(k + 1, e);
        if (!cur || cur.body.length) { cur = { labels: [], body: [] }; secs.push(cur); }
        cur.labels.push(lab); k = e + 1; continue;
      }
      if ('([{'.includes(y.v)) d++; else if (')]}'.includes(y.v)) d--;
      if (cur) cur.body.push(y); k++;
    }
    const simple = (lab) => !lab || (lab.length === 1 && (lab[0].k === 'num' || lab[0].k === 'str' || lab[0].k === 'chr' || lab[0].v === 'true' || lab[0].v === 'false')) || (lab.length === 3 && lab[1].v === '.' && lab[0].k === 'id' && lab[2].k === 'id') || (lab.length === 2 && lab[0].v === '-' && lab[1].k === 'num') || (lab.length === 1 && lab[0].k === 'id' && !ctx.known.has(lab[0].v) && !PRIM.has(lab[0].v));
    if (secs.every(sc => sc.labels.every(simple))) return null;
    const N = '__sw' + (++ctx.swN);
    // yalnızca switch'e ait break'leri etikete yönlendir (döngü içindekiler değil)
    const fixBreaks = (b) => { const stack = []; return b.map((y, q) => { if (y.v === '{') { let kind = 'blk'; const p = b[q - 1]; if (p && p.v === 'do') kind = 'loop'; else if (p && p.v === ')') { let dd = 0, r = q - 1; for (; r >= 0; r--) { if (b[r].v === ')') dd++; else if (b[r].v === '(') { dd--; if (!dd) break; } } if (b[r - 1] && /^(for|foreach|while|switch)$/.test(b[r - 1].v)) kind = 'loop'; } stack.push(kind); } else if (y.v === '}') stack.pop(); else if (y.v === 'break' && !stack.includes('loop')) return { k: 'id', v: 'break ' + N }; return y; }); };
    let js = `${N}: { const __sv = ${expr(t.slice(i + 2, pc), ctx, scope)};\n`; let first = true; let def = null;
    secs.forEach(sc => {
      const conds = sc.labels.filter(l => l).map(l => { const wi = topIdx(l, 'when'); const pat = wi >= 0 ? l.slice(0, wi) : l; const c = simple(pat) ? `__eq(__sv, ${expr(pat, ctx, scope)})` : patCond(pat, '__sv', ctx, scope); return wi >= 0 ? `(${c} && (${expr(l.slice(wi + 1), ctx, scope)}))` : c; });
      const code = block0(fixBreaks(sc.body), ctx, scope);
      if (sc.labels.includes(null)) { def = { conds, code }; if (!conds.length) return; }
      js += `${first ? '' : 'else '}if (${conds.join(' || ')}) {\n${code}\n}\n`; first = false;
    });
    if (def) js += (first ? '' : 'else ') + `{\n${def.code}\n}\n`;
    return { js: js + '}', end: bc + 1 };
  }
  function topIdx(a, v) { let d = 0; for (let k = 0; k < a.length; k++) { const y = a[k].v; if ('([{'.includes(y)) d++; else if (')]}'.includes(y)) d--; else if (!d && y === v) return k; } return -1; }
  const NOCALL = new Set(['return', 'await', 'throw', 'new', 'typeof', 'case', 'in', 'else', 'yield', 'instanceof', 'when']);
  // o (çıktı belirteçleri) sonundaki birincil ifadenin başladığı konum
  function operandStart(o) {
    let j = o.length - 1;
    while (j >= 0) {
      const v = String(o[j].v);
      if (v.length > 1 && v[0] === '[' && v.endsWith(']')) { j--; continue; } // birleşik dizin belirteci: [__ck(a, i)]
      if (v === ')' || v === ']') { let d = 0; for (; j >= 0; j--) { const w = o[j].v; if (w === ')' || w === ']') d++; else if (w === '(' || w === '[') { d--; if (!d) break; } } j--; if (j >= 0 && /^[\w$]+$/.test(o[j].v) && !NOCALL.has(o[j].v)) j--; }
      else if ((/^[\w$"'`]/.test(v) || o[j].str || o[j].num) && !NOCALL.has(v)) j--;
      else break;
      if (j >= 0 && (o[j].v === '.' || o[j].v === '?.')) { j--; continue; }
      break;
    }
    return j + 1;
  }
  function splitKw(p, kw) { const parts = [[]]; let d = 0; p.forEach(y => { if ('([{'.includes(y.v)) d++; else if (')]}'.includes(y.v)) d--; if (!d && y.v === kw) parts.push([]); else parts[parts.length - 1].push(y); }); return parts; }
  function typeTest(tn, s, ctx) {
    if (INTT.has(tn)) return `Number.isInteger(${s})`;
    if (DBL.has(tn)) return `typeof ${s} === "number"`;
    if (tn === 'string') return `typeof ${s} === "string"`;
    if (tn === 'bool') return `typeof ${s} === "boolean"`;
    if (tn === 'char') return `(typeof ${s} === "string" && ${s}.length === 1)`;
    if (tn === 'object' || tn === 'var') return `${s} != null`;
    if (ctx.user.has(tn)) return `${s} instanceof ${tn}`;
    if (/Exception$/.test(tn)) return `(${s} instanceof __Ex && __isEx(${s}, ${JSON.stringify(tn)}))`;
    if (/^(List|IEnumerable|IList|ICollection)/.test(tn) || /\[\]$/.test(tn)) return `Array.isArray(${s})`;
    return `${s} != null`;
  }
  // C# deseni -> JS koşulu (s: sınanan değer, basit bir ad)
  function patCond(p, s, ctx, scope) {
    if (!p.length) return 'true';
    const bind = (n) => { ctx.hoist.add(n); if (scope) scope.locals.add(n); };
    let parts = splitKw(p, 'or'); if (parts.length > 1) return '(' + parts.map(q => patCond(q, s, ctx, scope)).join(' || ') + ')';
    parts = splitKw(p, 'and'); if (parts.length > 1) return '(' + parts.map(q => patCond(q, s, ctx, scope)).join(' && ') + ')';
    if (p[0].v === 'not') return '!(' + patCond(p.slice(1), s, ctx, scope) + ')';
    if (p[0].v === '(' && matchClose(p, 0) === p.length - 1) return patCond(p.slice(1, -1), s, ctx, scope);
    if (p.length === 1 && p[0].v === '_') return 'true';
    if (p.length === 1 && p[0].v === 'null') return `${s} == null`;
    if (p[0].v === 'var' && p[1] && p[1].k === 'id') { bind(p[1].v); return `((${p[1].v} = ${s}), true)`; }
    if (['<', '<=', '>', '>='].includes(p[0].v)) return `${s} ${p[0].v} ${expr(p.slice(1), ctx, scope)}`;
    const prop = (q) => { // { Ad: "x", Yas: > 3 }
      const c = matchClose(q, 0); return splitTop(q.slice(1, c)).filter(a => a.length).map(a => { const ci = topIdx(a, ':'); return patCond(a.slice(ci + 1), `${s}.${a[0].v}`, ctx, scope); }).concat([`${s} != null`]).reverse().join(' && ');
    };
    if (p[0].v === '{') return prop(p);
    const te = typeEnd(p, 0, ctx.known, false);
    if (te > 0 && (te === p.length || (p[te].k === 'id' && te === p.length - 1) || p[te].v === '{')) {
      let cond = typeTest(baseType(p, 0, te), s, ctx);
      if (p[te] && p[te].v === '{') cond += ' && ' + prop(p.slice(te));
      else if (p[te] && p[te].k === 'id' && p[te].v !== '_') { bind(p[te].v); cond = `(${cond} && ((${p[te].v} = ${s}), true))`; }
      return cond;
    }
    return `__eq(${s}, ${expr(p, ctx, scope)})`;
  }
  // LINQ sorgu sözdizimi -> metot zinciri
  function query(q, ctx, scope) {
    const KWQ = new Set(['from', 'where', 'orderby', 'select', 'group', 'let', 'join', 'into']);
    const segs = []; let d = 0;
    q.forEach(y => { if ('([{'.includes(y.v)) d++; else if (')]}'.includes(y.v)) d--; if (!d && KWQ.has(y.v) && y.k === 'id') segs.push({ kw: y.v, t: [] }); else if (segs.length) segs[segs.length - 1].t.push(y); });
    let vars = [], chain = '';
    const P = () => vars.length === 1 ? vars[0] : '[' + vars.join(', ') + ']';
    const sc = () => ({ cls: scope && scope.cls, stat: scope && scope.stat, refs: scope && scope.refs, locals: new Set([...(scope ? scope.locals : []), ...vars]) });
    const E = (tk) => expr(tk, ctx, sc());
    for (let k = 0; k < segs.length; k++) {
      const { kw, t } = segs[k];
      if (kw === 'from') {
        const inI = t.findIndex(y => y.v === 'in'); const v = t[inI - 1].v; const src = t.slice(inI + 1);
        if (!vars.length) { chain = `__q(${E(src)})`; vars = [v]; }
        else { const prev = vars.slice(); chain += `.SelectMany((${P()}) => __q(${E(src)}).Select((${v}) => [${prev.concat(v).join(', ')}]))`; vars.push(v); }
      } else if (kw === 'where') chain += `.Where((${P()}) => ${E(t)})`;
      else if (kw === 'let') { const n = t[0].v; chain += `.Select((${P()}) => [${vars.join(', ')}, ${E(t.slice(2))}])`; vars.push(n); }
      else if (kw === 'join') {
        const inI = t.findIndex(y => y.v === 'in'); const onI = t.findIndex(y => y.v === 'on'); const eqI = t.findIndex(y => y.v === 'equals');
        const v = t[inI - 1].v; const src = t.slice(inI + 1, onI); const A = t.slice(onI + 1, eqI), B = t.slice(eqI + 1);
        const intoNext = segs[k + 1] && segs[k + 1].kw === 'into';
        const prev = vars.slice(); const inner = (() => { vars.push(v); const r = `__q(${E(src)}).Where((${v}) => __eq(${E(A)}, ${E(B)}))`; vars.pop(); return r; })();
        if (intoNext) { const g = segs[k + 1].t[0].v; chain += `.Select((${P()}) => [${prev.join(', ')}, ${inner}])`; vars.push(g); k++; }
        else { chain += `.SelectMany((${P()}) => ${inner}.Select((${v}) => [${prev.concat(v).join(', ')}]))`; vars.push(v); }
      } else if (kw === 'orderby') {
        splitTop(t).filter(a => a.length).forEach((a, n) => { let dir = ''; const last = a[a.length - 1].v; if (last === 'descending' || last === 'ascending') { dir = last; a = a.slice(0, -1); } chain += `.${n ? 'ThenBy' : 'OrderBy'}${dir === 'descending' ? 'Descending' : ''}((${P()}) => ${E(a)})`; });
      } else if (kw === 'select') {
        const sel = E(t); chain += `.Select((${P()}) => ${sel})`;
        if (segs[k + 1] && segs[k + 1].kw === 'into') { vars = [segs[k + 1].t[0].v]; k++; }
      } else if (kw === 'group') {
        const byI = topIdx(t, 'by'); const el = t.slice(0, byI), key = t.slice(byI + 1);
        chain += `.GroupBy((${P()}) => ${E(key)}, (${P()}) => ${E(el)})`;
        if (segs[k + 1] && segs[k + 1].kw === 'into') { vars = [segs[k + 1].t[0].v]; k++; }
      }
    }
    return chain;
  }
  function refParams(ps) { const r = new Set(); splitTop(ps).forEach(p => { if (p.some(y => y.v === 'ref' || y.v === 'out')) { const id = p.filter(y => y.k === 'id' && !['ref', 'out', 'in', 'this', 'params'].includes(y.v)).pop(); if (id) r.add(id.v); } }); return r; }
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
    const named = (pre) => new Proxy({}, { get: (o, k) => typeof k === 'symbol' ? undefined : { __enum: pre, name: String(k), valueOf() { return 0; }, toString() { return String(k); } } });
    class ExBase extends Ex { constructor(msg, inner) { super(new.target.name, msg); this.InnerException = inner || null; } }
    g.__ExBase = ExBase;
    g.__throw = (e) => { throw e; };
    g.__ck = (a, i) => { if (typeof i === 'number' && (Array.isArray(a) || typeof a === 'string') && (i < 0 || i >= a.length || !Number.isInteger(i))) { if (a.__kind === 'list') throw new Ex('ArgumentOutOfRangeException', 'Index was out of range. Must be non-negative and less than the size of the collection.'); throw new Ex('IndexOutOfRangeException', 'Index was outside the bounds of the array.'); } return i; };
    g.__toInt = (x) => typeof x === 'string' && x.length === 1 ? x.charCodeAt(0) : x && x.__enum ? +x : Math.trunc(x);
    g.__ord = (x) => typeof x === 'string' && x.length === 1 ? x.charCodeAt(0) : x;
    g.__chrStep = (c, d) => String.fromCharCode(g.__ord(c) + d);
    const recStr = (o, name) => `${name} { ${Object.keys(o).filter(k => !k.startsWith('__')).map(k => `${k} = ${fmt(o[k])}`).join(', ')} }`;
    g.__recStr = (o, name) => { const ks = new Set(Object.keys(o)); let p = Object.getPrototypeOf(o); while (p && p !== Object.prototype) { Object.getOwnPropertyNames(p).forEach(k => { const d = Object.getOwnPropertyDescriptor(p, k); if (d && d.get && !k.startsWith('__')) ks.add(k); }); p = Object.getPrototypeOf(p); } return `${name} { ${[...ks].filter(k => !k.startsWith('__')).map(k => `${k} = ${fmt(o[k])}`).join(', ')} }`; };
    g.__anon = (o) => { Object.defineProperty(o, 'ToString', { value: () => '{ ' + Object.keys(o).map(k => `${k} = ${fmt(o[k])}`).join(', ') + ' }', enumerable: false }); return o; };
    g.__with = (o, props) => { const c = Object.assign(Object.create(Object.getPrototypeOf(o)), o); Object.keys(props).forEach(k => { const own2 = Object.prototype.hasOwnProperty.call(c, '__' + k) && !Object.prototype.hasOwnProperty.call(c, k); if (own2) c['__' + k] = props[k]; else c[k] = props[k]; }); return c; };
    g.__arr2 = (a, b, d) => { const r = Array.from({ length: a }, () => { const x = new Array(b).fill(d); x.__kind = 'array'; return x; }); r.__kind = 'array'; return r; };
    g.__at = (x, n) => { const len = x.length; if (n > len || n <= 0) throw new Ex('IndexOutOfRangeException', 'Index was outside the bounds of the array.'); return x[len - n]; };
    g.__range = (x, a, b) => { const len = x.length; const ix = (v, dflt) => v === null ? dflt : (typeof v === 'object' ? len - v.e : v); const s2 = ix(a, 0), e2 = ix(b, len); if (s2 < 0 || e2 > len || s2 > e2) throw new Ex('ArgumentOutOfRangeException', 'Specified argument was out of the range of valid values.'); const r = x.slice(s2, e2); if (Array.isArray(r)) r.__kind = x.__kind || 'array'; return r; };
    g.Enum = { GetValues: (E) => { const a = Object.values(E); a.__kind = 'array'; return a; }, GetNames: (E) => Object.keys(E), Parse: (E, s, ic) => { const k = Object.keys(E).find(n => ic ? n.toLowerCase() === String(s).toLowerCase() : n === String(s).trim()); if (k) return E[k]; const v = Object.values(E).find(x => String(+x) === String(s).trim()); if (v) return v; throw new Ex('ArgumentException', `Requested value '${s}' was not found.`); }, TryParse: (E, s, r) => { try { r.v = g.Enum.Parse(E, s); return true; } catch (e) { return false; } }, IsDefined: (E, v) => Object.values(E).some(x => +x === +v || x.name === v) };
    g.MidpointRounding = named('MidpointRounding'); g.StringSplitOptions = named('StringSplitOptions'); g.StringComparison = named('StringComparison');
    g.__swfail = (v) => { throw new Ex('InvalidOperationException', `The switch expression does not handle the value '${fmt(v)}'.`); };
    g.__eq = (a, b) => a === b || (a != null && b != null && typeof a === 'object' && a.__enum && b.__enum ? a.name === b.name && a.__enum === b.__enum : false) || (typeof a === 'number' && typeof b === 'object' && b && b.__enum ? a === +b : false);
    g.__enumOf = (E, n) => { if (n && n.__enum) return n; const v = Object.values(E).find(x => +x === +n); return v || n; };
    const tupStr = (a) => '(' + a.map(x => fmt(x)).join(', ') + ')';
    g.__tup = (vals, names) => { const a = vals.slice(); a.__tuple = true; vals.forEach((v, i) => { Object.defineProperty(a, 'Item' + (i + 1), { get() { return a[i]; }, set(x) { a[i] = x; }, enumerable: false }); if (names && names[i]) Object.defineProperty(a, names[i], { get() { return a[i]; }, set(x) { a[i] = x; }, enumerable: false }); }); Object.defineProperty(a, 'ToString', { value: () => tupStr(a), enumerable: false }); return a; };
    g.__untup = (v) => { if (Array.isArray(v)) return v; if (v && v.__kv) return [v.Key, v.Value]; if (v && typeof v.Deconstruct === 'function') { const r = [{ v: null }, { v: null }, { v: null }, { v: null }]; v.Deconstruct(...r); return r.map(x => x.v); } return [v]; };
    g.__q = (x) => { const a = Array.from(g.__it(x)); a.__kind = 'list'; return a; };
    const noop = () => { };
    g.__console = { ReadKey: () => ({ KeyChar: '', Key: '' }), Read: () => -1, Clear: noop, ResetColor: noop, Beep: noop, SetCursorPosition: noop, ForegroundColor: 'Gray', BackgroundColor: 'Black', Title: '', CursorVisible: true, WindowWidth: 80, WindowHeight: 25, OutputEncoding: null, InputEncoding: null, KeyAvailable: false };
    g.ConsoleColor = named('ConsoleColor'); g.ConsoleKey = named('ConsoleKey');
    const EXMAP = { FormatException: 'FormatException', DivideByZeroException: 'DivideByZeroException', IndexOutOfRangeException: 'IndexOutOfRangeException', KeyNotFoundException: 'KeyNotFoundException', InvalidOperationException: 'InvalidOperationException', ArgumentException: 'ArgumentException', NullReferenceException: 'NullReferenceException', OverflowException: 'OverflowException', ArgumentOutOfRangeException: 'ArgumentOutOfRangeException' };
    g.__wrapEx = (e) => { if (e instanceof Ex) return e; if (e && (e.__timeout || e === io.NEED)) throw e; if (e instanceof TypeError) return new Ex('NullReferenceException', 'Object reference not set to an instance of an object.'); return new Ex('Exception', String(e && e.message || e)); };
    const PARENT = { FormatException: 'SystemException', DivideByZeroException: 'ArithmeticException', OverflowException: 'ArithmeticException', ArithmeticException: 'SystemException', IndexOutOfRangeException: 'SystemException', KeyNotFoundException: 'SystemException', InvalidOperationException: 'SystemException', ArgumentOutOfRangeException: 'ArgumentException', ArgumentException: 'SystemException', NullReferenceException: 'SystemException', SystemException: 'Exception' };
    g.__isEx = (e, type) => { if (type === 'Exception') return true; let t = e.Type; while (t) { if (t === type) return true; t = own(PARENT, t) ? PARENT[t] : null; } return false; };
    const fmtNum = (v, f) => {
      if (!f) return numStr(v);
      const m = /^([FfNnDdCcPpEe])(\d*)$/.exec(f);
      if (m) { const k = m[1].toUpperCase(), p = m[2] === '' ? (k === 'D' ? 0 : 2) : +m[2];
        if (k === 'F') return round(v, p).toFixed(p);
        if (k === 'N') { const [ip, dp] = round(v, p).toFixed(p).split('.'); return ip.replace(/\B(?=(?:\d{3})+(?!\d))/g, ',') + (dp ? '.' + dp : ''); }
        if (k === 'D') return String(Math.trunc(v)).padStart(p, '0');
        if (k === 'P') return round(v * 100, p).toFixed(p) + ' %';
        if (k === 'C') return (v < 0 ? '-' : '') + '¤' + fmtNum(Math.abs(v), 'N' + p);
        if (k === 'E') return v.toExponential(p).toUpperCase().replace(/E([+-])(\d)$/, 'E$100$2').replace(/E([+-])(\d\d)$/, 'E$10$2');
      }
      if (/^[#0,]*\.?[#0]*%?$/.test(f) && /[#0]/.test(f)) { // özel biçim: 0.00, #,##0.0, 000, #.##
        const pct = f.endsWith('%'); if (pct) { v *= 100; f = f.slice(0, -1); }
        const [ip, dp = ''] = f.split('.'); const maxD = dp.length, minD = (dp.match(/0/g) || []).length, minI = (ip.match(/0/g) || []).length, grp = ip.includes(',');
        let str = Math.abs(round(v, maxD)).toFixed(maxD); let [a, b = ''] = str.split('.'); b = b.replace(/0+$/, ''); while (b.length < minD) b += '0';
        if (a === '0' && minI === 0) a = ''; a = a.padStart(minI, '0'); if (grp) a = a.replace(/\B(?=(?:\d{3})+(?!\d))/g, ',');
        const r = a + (b ? '.' + b : ''); return (v < 0 && +r.replace(/,/g, '') !== 0 ? '-' : '') + (r || '0') + (pct ? '%' : '');
      }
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
    const fmtArgs = (a) => a.length > 1 && typeof a[0] === 'string' ? g.__string.Format.apply(null, a) : a.length ? fmt(a[0]) : '';
    g.__wl = function () { io.write(fmtArgs(arguments) + '\n'); };
    g.__w = function () { io.write(fmtArgs(arguments)); };
    g.__rl = () => io.read();
    g.__enumVal = (type, name, i) => ({ __enum: type, name, valueOf() { return i; }, toString() { return name; }, [Symbol.toPrimitive](h) { return h === 'number' ? i : name; }, CompareTo(o) { return i - +o; }, HasFlag(f) { return (i & +f) === +f; } });
    g.__s = (v) => typeof v === 'boolean' ? (v ? 'True' : 'False') : v === null || v === undefined ? '' : v;
    g.__idiv = (a, b) => { if (typeof a === 'string' || typeof b === 'string') return a / b; if (b === 0) throw new Ex('DivideByZeroException', 'Attempted to divide by zero.'); return Math.trunc(a / b); };
    g.__dbl = (x) => +x; g.__chr = (x) => typeof x === 'number' ? String.fromCharCode(x) : x;
    const isInt = (s) => /^\s*[+-]?\d+\s*$/.test(String(s));
    g.__parseInt = (s) => { if (s === null || s === undefined) throw new Ex('ArgumentNullException', 'Value cannot be null.'); if (!isInt(s)) throw new Ex('FormatException', `The input string '${s}' was not in a correct format.`); return parseInt(s, 10); };
    g.__parseDbl = (s) => { if (typeof s === 'number') return s; if (!/^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?\s*$/.test(String(s))) throw new Ex('FormatException', `The input string '${s}' was not in a correct format.`); return parseFloat(s); };
    g.__parseBool = { Parse: (s) => { const v = String(s).trim().toLowerCase(); if (v === 'true') return true; if (v === 'false') return false; throw new Ex('FormatException', `String '${s}' was not recognized as a valid Boolean.`); } }.Parse;
    g.__Convert = { ToInt32: (x) => typeof x === 'number' ? round(x, 0) : typeof x === 'boolean' ? +x : g.__parseInt(x), ToDouble: (x) => typeof x === 'number' ? x : g.__parseDbl(x), ToString: (x) => fmt(x), ToBoolean: (x) => typeof x === 'string' ? g.__parseBool(x) : !!x, ToDecimal: (x) => typeof x === 'number' ? x : g.__parseDbl(x), ToInt64: (x) => typeof x === 'number' ? round(x, 0) : g.__parseInt(x), ToChar: (x) => String.fromCharCode(x) };
    g.__Math = { Max: Math.max, Min: Math.min, Abs: Math.abs, Sqrt: Math.sqrt, Pow: Math.pow, Floor: Math.floor, Ceiling: Math.ceil, Round: (v, p, m) => { if (p && p.__enum) { m = p; p = 0; } if (m && /AwayFromZero/.test(m.name)) { const f = Math.pow(10, p || 0); return Math.sign(v) * Math.round(Math.abs(v) * f) / f; } return round(v, p || 0); }, Cbrt: Math.cbrt, Exp: Math.exp, Tan: Math.tan, Asin: Math.asin, Acos: Math.acos, Atan: Math.atan, Atan2: Math.atan2, Log2: Math.log2, MaxMagnitude: (a, b) => Math.abs(a) >= Math.abs(b) ? a : b, Truncate: Math.trunc, PI: Math.PI, E: Math.E, Sign: Math.sign, Clamp: (v, a, b) => Math.min(Math.max(v, a), b), Log: Math.log, Log10: Math.log10, Sin: Math.sin, Cos: Math.cos };
    g.__string = { Join: (sep, xs, ...rest) => (rest.length ? [xs].concat(rest) : Array.from(__it(xs))).map(x => fmt(x)).join(sep), IsNullOrEmpty: (s) => s === null || s === undefined || s === '', IsNullOrWhiteSpace: (s) => s === null || s === undefined || !String(s).trim(), Concat: (...a) => a.map(x => fmt(x)).join(''), Format: (f, ...a) => { if (a.length === 1 && Array.isArray(a[0]) && a[0].__kind !== 'list') a = a[0]; return String(f).replace(/\{\{|\}\}|\{(\d+)(?:,\s*(-?\d+))?(?::([^}]+))?\}/g, (m, k, al, ff) => m === '{{' ? '{' : m === '}}' ? '}' : fmt(a[+k], ff, al)); }, Compare: (a, b, c) => { if (c === true || ic(c)) { a = String(a).toLowerCase(); b = String(b).toLowerCase(); } return a < b ? -1 : a > b ? 1 : 0; }, new: (c, n) => Array.isArray(c) ? c.join('') : String(c).repeat(n), Equals: (a, b) => a === b, Empty: '' };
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
        TryGetValue(k, r) { if (m.has(k)) { if (r) r.v = m.get(k); return true; } if (r) r.v = null; return false; },
        get Count() { return m.size; },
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
    class Rnd {
      constructor(seed) { this.s = seed === undefined ? null : (seed >>> 0) || 1; }
      r() { if (this.s === null) return Math.random(); this.s = (Math.imul(this.s, 1103515245) + 12345) >>> 0; return (this.s >>> 1) / 2147483648; }
      Next(a, b) { if (a === undefined) return Math.floor(this.r() * 2147483647); if (b === undefined) { b = a; a = 0; } if (b < a) throw new Ex('ArgumentOutOfRangeException', "'minValue' cannot be greater than maxValue."); return a + Math.floor(this.r() * (b - a)); }
      NextDouble() { return this.r(); }
      Shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } }
      GetItems(arr, n) { return Array.from({ length: n }, () => arr[Math.floor(this.r() * arr.length)]); }
    }
    Rnd.Shared = new Rnd();
    g.__Random = Rnd;
    class SB { constructor(s) { this.s = s ? String(s) : ''; } Append(x) { this.s += fmt(x); return this; } AppendLine(x) { this.s += (x === undefined ? '' : fmt(x)) + '\n'; return this; } Insert(i, x) { this.s = this.s.slice(0, i) + fmt(x) + this.s.slice(i); return this; } Clear() { this.s = ''; return this; } get length() { return this.s.length; } set length(n) { this.s = this.s.slice(0, Math.max(0, n)); } ToString() { return this.s; } toString() { return this.s; } }
    g.__SB = SB;
    const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const p2 = (n) => String(n).padStart(2, '0');
    class TS { constructor(a, b, c, d) { this.ms = d === undefined && c === undefined && b === undefined ? (a || 0) / 1e4 : d !== undefined ? (((a * 24 + b) * 60 + c) * 60 + d) * 1000 : ((a * 60 + b) * 60 + c) * 1000; }
      get TotalDays() { return this.ms / 864e5; } get TotalHours() { return this.ms / 36e5; } get TotalMinutes() { return this.ms / 6e4; } get TotalSeconds() { return this.ms / 1e3; } get TotalMilliseconds() { return this.ms; }
      get Days() { return Math.trunc(this.ms / 864e5); } get Hours() { return Math.trunc(this.ms / 36e5) % 24; } get Minutes() { return Math.trunc(this.ms / 6e4) % 60; } get Seconds() { return Math.trunc(this.ms / 1e3) % 60; } get Milliseconds() { return Math.trunc(this.ms) % 1000; }
      ToString() { const a = Math.abs(this.ms); return (this.ms < 0 ? '-' : '') + (a >= 864e5 ? Math.trunc(a / 864e5) + '.' : '') + p2(Math.trunc(a / 36e5) % 24) + ':' + p2(Math.trunc(a / 6e4) % 60) + ':' + p2(Math.trunc(a / 1e3) % 60); } }
    TS.FromDays = (n) => { const t = new TS(); t.ms = n * 864e5; return t; }; TS.FromHours = (n) => { const t = new TS(); t.ms = n * 36e5; return t; }; TS.FromMinutes = (n) => { const t = new TS(); t.ms = n * 6e4; return t; }; TS.FromSeconds = (n) => { const t = new TS(); t.ms = n * 1e3; return t; };
    class DT {
      constructor(y, mo, d, h, mi, s) { this.d = y instanceof Date ? y : y === undefined ? new Date(1, 0, 1) : new Date(y, (mo || 1) - 1, d || 1, h || 0, mi || 0, s || 0); if (!(y instanceof Date) && y !== undefined) this.d.setFullYear(y); }
      get Year() { return this.d.getFullYear(); } get Month() { return this.d.getMonth() + 1; } get Day() { return this.d.getDate(); } get Hour() { return this.d.getHours(); } get Minute() { return this.d.getMinutes(); } get Second() { return this.d.getSeconds(); } get Millisecond() { return this.d.getMilliseconds(); }
      get DayOfWeek() { const n = this.d.getDay(); return { __enum: 'DayOfWeek', name: DAYS[n], valueOf() { return n; }, toString() { return DAYS[n]; } }; }
      get DayOfYear() { return Math.floor((this.d - new Date(this.d.getFullYear(), 0, 0)) / 864e5); }
      get Date() { return new DT(new Date(this.d.getFullYear(), this.d.getMonth(), this.d.getDate())); } get Ticks() { return this.d.getTime() * 1e4; }
      AddDays(n) { const x = new Date(this.d); x.setDate(x.getDate() + n); return new DT(x); } AddHours(n) { return new DT(new Date(+this.d + n * 36e5)); } AddMinutes(n) { return new DT(new Date(+this.d + n * 6e4)); } AddSeconds(n) { return new DT(new Date(+this.d + n * 1e3)); }
      AddMonths(n) { const x = new Date(this.d); x.setMonth(x.getMonth() + n); return new DT(x); } AddYears(n) { const x = new Date(this.d); x.setFullYear(x.getFullYear() + n); return new DT(x); }
      Subtract(o) { const t = new TS(); if (o instanceof DT) { t.ms = this.d - o.d; return t; } return new DT(new Date(+this.d - o.ms)); }
      CompareTo(o) { return Math.sign(this.d - o.d); } valueOf() { return +this.d; }
      ToString(f) { const d = this.d; if (!f) return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`; return f.replace(/yyyy|yy|MM|M|dd|d|HH|H|mm|ss/g, (m) => ({ yyyy: d.getFullYear(), yy: p2(d.getFullYear() % 100), MM: p2(d.getMonth() + 1), M: d.getMonth() + 1, dd: p2(d.getDate()), d: d.getDate(), HH: p2(d.getHours()), H: d.getHours(), mm: p2(d.getMinutes()), ss: p2(d.getSeconds()) })[m]); }
      ToShortDateString() { return this.ToString('dd.MM.yyyy'); } ToLongTimeString() { return this.ToString('HH:mm:ss'); } ToShortTimeString() { return this.ToString('HH:mm'); }
    }
    DT.IsLeapYear = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; DT.DaysInMonth = (y, m) => new Date(y, m, 0).getDate(); DT.Parse = (s) => new DT(new Date(s));
    Object.defineProperty(DT, 'Now', { get() { return new DT(new Date()); } }); Object.defineProperty(DT, 'Today', { get() { return new DT(new Date()).Date; } }); Object.defineProperty(DT, 'UtcNow', { get() { return new DT(new Date()); } });
    g.__DateTime = DT; g.__TimeSpan = TS; g.DateTime = DT; g.TimeSpan = TS;
    const tryP = (f) => (s, r) => { try { const v = f(s); if (r) r.v = v; return true; } catch (e) { if (r) r.v = 0; return false; } };
    g.__tryParseInt = tryP((s) => g.__parseInt(s)); g.__tryParseDbl = tryP((s) => g.__parseDbl(s));
    // String
    const S = String.prototype, A = Array.prototype;
    def(S, 'ToUpper', function () { return this.toLocaleUpperCase('en-US'); }); def(S, 'ToLower', function () { return this.toLocaleLowerCase('en-US'); });
    def(S, 'ToUpperInvariant', function () { return this.toUpperCase(); }); def(S, 'ToLowerInvariant', function () { return this.toLowerCase(); });
    const ic = (c) => c && /IgnoreCase/.test(c.name || '');
    def(S, 'Contains', function (x, c) { return ic(c) ? this.toLowerCase().includes(String(x).toLowerCase()) : this.includes(x); }); def(S, 'StartsWith', function (x) { return this.startsWith(x); }); def(S, 'EndsWith', function (x) { return this.endsWith(x); });
    def(S, 'IndexOf', function (x, s) { return this.indexOf(x, s); }); def(S, 'LastIndexOf', function (x) { return this.lastIndexOf(x); });
    def(S, 'Substring', function (s, l) { if (s < 0 || s > this.length || (l !== undefined && (l < 0 || s + l > this.length))) throw new Ex('ArgumentOutOfRangeException', 'Index and length must refer to a location within the string.'); return l === undefined ? this.slice(s) : this.substr(s, l); });
    def(S, 'Replace', function (a, b) { return this.split(a).join(b); }); def(S, 'Trim', function () { return this.trim(); }); def(S, 'TrimStart', function () { return this.trimStart(); }); def(S, 'TrimEnd', function () { return this.trimEnd(); });
    def(S, 'Split', function (...args) {
      let opt = args.find(x => x && x.__enum === 'StringSplitOptions'); args = args.filter(x => !(x && x.__enum)); if (typeof args[args.length - 1] === 'number') args.pop();
      let seps = args.length ? args.flatMap(x => Array.isArray(x) ? x : [x]).filter(x => x !== null && x !== undefined) : [];
      let a; if (!seps.length) a = this.split(/\s/); else if (seps.length === 1) a = this.split(seps[0]); else a = this.split(new RegExp(seps.map(x => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')));
      if (opt && /RemoveEmptyEntries/.test(opt.name)) a = a.filter(x => x !== ''); if (opt && /TrimEntries/.test(opt.name)) a = a.map(x => x.trim()); a.__kind = 'array'; return a;
    }); def(S, 'PadLeft', function (n, c) { return this.padStart(n, c || ' '); }); def(S, 'PadRight', function (n, c) { return this.padEnd(n, c || ' '); });
    def(S, 'Insert', function (i, x) { return this.slice(0, i) + x + this.slice(i); }); def(S, 'Remove', function (i, n) { return n === undefined ? this.slice(0, i) : this.slice(0, i) + this.slice(i + n); });
    def(S, 'ToCharArray', function () { return this.split(''); }); def(S, 'Equals', function (x, c) { return ic(c) ? String(this).toLowerCase() === String(x).toLowerCase() : String(this) === x; }); def(S, 'CompareTo', function (x) { return this < x ? -1 : this > x ? 1 : 0; });
    def(S, 'ToString', function () { return String(this); }); def(S, 'Reverse', function () { return this.split('').reverse(); });
    def(S, '__Count', function (f) { return this.split('').filter(f || (() => true)).length; });
    def(Number.prototype, 'ToString', function (f) { return fmtNum(+this, f); }); def(Number.prototype, 'CompareTo', function (x) { return this < x ? -1 : this > x ? 1 : 0; }); def(Number.prototype, 'Equals', function (x) { return +this === x; });
    def(Boolean.prototype, 'ToString', function () { return this.valueOf() ? 'True' : 'False'; });
    // DateTime farkı (d2 - d1) milisaniye sayısıdır; TimeSpan özellikleri sayı üzerinde de çalışsın
    [['TotalDays', 864e5], ['TotalHours', 36e5], ['TotalMinutes', 6e4], ['TotalSeconds', 1e3]].forEach(([k, d]) => { try { Object.defineProperty(Number.prototype, k, { get() { return this / d; }, configurable: true }); } catch (e) { } });
    [['Days', 864e5, 1e9], ['Hours', 36e5, 24], ['Minutes', 6e4, 60], ['Seconds', 1e3, 60]].forEach(([k, d, m]) => { try { Object.defineProperty(Number.prototype, k, { get() { return Math.trunc(this / d) % m; }, configurable: true }); } catch (e) { } });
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
    const srt = (arr, keys) => { const r = L(arr.slice().sort((a, b) => { for (const [f, dir] of keys) { const c = cmp(f ? f(a) : a, f ? f(b) : b); if (c) return c * dir; } return 0; })); Object.defineProperty(r, '__keys', { value: keys, enumerable: false, writable: true, configurable: true }); return r; };
    def(A, 'OrderBy', function (f) { return srt(this, [[f, 1]]); }); def(A, 'OrderByDescending', function (f) { return srt(this, [[f, -1]]); });
    def(A, 'ThenBy', function (f) { return srt(this, (this.__keys || []).concat([[f, 1]])); }); def(A, 'ThenByDescending', function (f) { return srt(this, (this.__keys || []).concat([[f, -1]])); });
    def(A, 'First', function (f) { const r = f ? this.find(f) : this[0]; if (r === undefined) throw new Ex('InvalidOperationException', 'Sequence contains no matching element'); return r; });
    def(A, 'FirstOrDefault', function (f) { const r = f ? this.find(f) : this[0]; return r === undefined ? null : r; }); def(A, 'Last', function () { return this[this.length - 1]; });
    def(A, 'Any', function (f) { return f ? this.some(f) : this.length > 0; }); def(A, 'All', function (f) { return this.every(f); });
    def(A, '__Count', function (f) { return f ? this.filter(f).length : this.length; }); def(A, 'Distinct', function () { return L(Array.from(new Set(this))); });
    def(A, 'Take', function (n) { return L(this.slice(0, n)); }); def(A, 'Skip', function (n) { return L(this.slice(n)); });
    def(A, 'ToList', function () { return L(this.slice()); }); def(A, 'ToArray', function () { const a = this.slice(); a.__kind = 'array'; return a; });
    def(A, 'Enqueue', function (x) { this.push(x); }); def(A, 'Dequeue', function () { if (!this.length) throw new Ex('InvalidOperationException', 'Queue empty.'); return this.shift(); });
    def(A, 'Push', function (x) { this.push(x); }); def(A, 'Pop', function () { if (!this.length) throw new Ex('InvalidOperationException', 'Stack empty.'); return this.pop(); }); def(A, 'Peek', function () { return this.__kind === 'stack' ? this[this.length - 1] : this[0]; });
    def(A, 'ForEach', function (f) { this.forEach(x => f(x)); }); def(A, 'GroupBy', function (f, sel) { const m = new Map(); this.forEach(x => { const k = f(x); if (!m.has(k)) m.set(k, L([])); m.get(k).push(sel ? sel(x) : x); }); return L([...m].map(([k, v]) => Object.assign(v, { Key: k }))); });
    def(A, 'SelectMany', function (f) { const r = []; this.forEach(x => { for (const y of g.__it(f(x))) r.push(y); }); return L(r); });
    def(A, 'Concat', function (b) { return L(this.concat(Array.from(g.__it(b)))); }); def(A, 'Union', function (b) { return L(Array.from(new Set(this.concat(Array.from(g.__it(b)))))); });
    def(A, 'Intersect', function (b) { const s2 = new Set(g.__it(b)); return L(Array.from(new Set(this.filter(x => s2.has(x))))); }); def(A, 'Except', function (b) { const s2 = new Set(g.__it(b)); return L(this.filter(x => !s2.has(x))); });
    def(A, 'LastOrDefault', function (f) { const a = f ? this.filter(f) : this; return a.length ? a[a.length - 1] : null; }); def(A, 'Single', function (f) { const a = f ? this.filter(f) : this; if (a.length !== 1) throw new Ex('InvalidOperationException', 'Sequence contains more than one element'); return a[0]; });
    def(A, 'SkipWhile', function (f) { let i = 0; while (i < this.length && f(this[i])) i++; return L(this.slice(i)); }); def(A, 'TakeWhile', function (f) { let i = 0; while (i < this.length && f(this[i])) i++; return L(this.slice(0, i)); });
    def(A, 'ElementAt', function (i) { if (i < 0 || i >= this.length) throw new Ex('ArgumentOutOfRangeException', 'Index was out of range.'); return this[i]; }); def(A, 'Aggregate', function (a, b) { return b === undefined ? this.reduce(a) : this.reduce(b, a); });
    def(A, 'MaxBy', function (f) { return this.reduce((a, b) => cmp(f(a), f(b)) >= 0 ? a : b); }); def(A, 'MinBy', function (f) { return this.reduce((a, b) => cmp(f(a), f(b)) <= 0 ? a : b); }); def(A, 'DistinctBy', function (f) { const s2 = new Set(); return L(this.filter(x => { const k = f(x); if (s2.has(k)) return false; s2.add(k); return true; })); });
    def(A, 'ToDictionary', function (kf, vf) { return g.__dict(this.map(x => [kf(x), vf ? vf(x) : x])); }); def(A, 'ToHashSet', function () { return g.__coll('set', this); }); def(A, 'Zip', function (b, f) { const bb = Array.from(g.__it(b)); return L(this.slice(0, Math.min(this.length, bb.length)).map((x, i) => f ? f(x, bb[i]) : g.__tup([x, bb[i]]))); });
    def(A, 'Exists', function (f) { return this.some(f); }); def(A, 'Find', function (f) { const r = this.find(f); return r === undefined ? null : r; }); def(A, 'FindAll', function (f) { return L(this.filter(f)); }); def(A, 'FindIndex', function (f) { return this.findIndex(f); }); def(A, 'TrueForAll', function (f) { return this.every(f); });
    def(A, 'GetRange', function (i, n) { return L(this.slice(i, i + n)); }); def(A, 'CopyTo', function (b) { this.forEach((x, i) => { b[i] = x; }); }); def(A, 'Clone', function () { return this.slice(); }); def(A, 'BinarySearch', function (x) { return this.indexOf(x); }); def(A, 'LastIndexOf', function (x) { return this.lastIndexOf(x); });
    def(A, 'GetLength', function (d) { return d ? (this[0] ? this[0].length : 0) : this.length; }); def(A, 'Prepend', function (x) { return L([x].concat(this)); }); def(A, 'Append', function (x) { return L(this.concat([x])); }); def(A, 'DefaultIfEmpty', function (d) { return this.length ? this : L([d === undefined ? null : d]); });
    def(Object.prototype, 'ToString', function () { return this.constructor ? this.constructor.name : 'Object'; });
    def(Object.prototype, 'Equals', function (x) { return this === x; });
    def(Object.prototype, 'GetType', function () { const self = this; return { Name: self.constructor ? self.constructor.name : 'Object', ToString() { return this.Name; } }; });
  };
  // Dizi indeksi sınır denetimi için Proxy kullanmıyoruz (performans); dizinin dışı okunursa undefined -> IndexOutOfRange'a çevrilir
  CS.checkIndex = true;
})(typeof window !== 'undefined' ? window : (typeof self !== 'undefined' ? self : globalThis));
