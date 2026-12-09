/* Robotik: Quatro ızgara simülatörü.
   Öğrencinin kodu gerçek Python'dur (Skulpt, pyworker). Başına eklenen küçük bir Python katmanı robot komutlarını
   (ileri, saga_don, engel_var, cizgi, isik, ses, led …) haritada yürütür; her eylem çıktıya bir iz satırı olarak yazılır.
   Ekran bu izi canlandırır, kontrol de aynı izden hedefleri doğrular. Haritalar ders dosyasında metinle çizilir:
   '.' zemin  '#' engel  '~' karanlık zemin  '-' çizgi  'R' başlangıç  'S' çizgi üstünde başlangıç
   'G' hedef bayrağı  'F' çizgi üstünde hedef  '*' pil  'o' çizgi üstünde pil  'A'…'E' işaretli zemin (soru için) */
(function (G) {
  'use strict';
  const R = G.ROBOT = {};
  const DIR = { N: 0, E: 1, S: 2, W: 3 }, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const MAX_STEPS = 500, MARK = '\x1e';
  const COLORS = { kirmizi: '#ff4d5e', yesil: '#3ee07a', mavi: '#4d8dff', sari: '#ffd43b', beyaz: '#f4f6ff', mor: '#b06bff', kapali: null };
  const NOTES = { do: 523.25, re: 587.33, mi: 659.25, fa: 698.46, sol: 783.99, la: 880, si: 987.77, do2: 1046.5 };
  R.COLORS = COLORS; R.NOTES = NOTES;
  const k = (x, y) => x + ',' + y;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const T = (o) => (o && typeof o === 'object' && !Array.isArray(o)) ? (o[(G.SQ && G.SQ.lang) || 'tr'] || o.tr) : o;

  /* ---------- Harita ---------- */
  R.parse = function (w) {
    if (w && w._p) return w._p;
    const rows = w.map, H = rows.length, W = Math.max(...rows.map(r => r.length));
    const o = { W, H, walls: new Set(), line: new Set(), dark: new Set(), items: new Set(), marks: {}, goal: null, x: 0, y: 0, d: DIR[w.dir || 'E'] ?? 1, matrix: !!w.matrix, theme: w.theme || null };
    rows.forEach((r, y) => {
      for (let x = 0; x < W; x++) {
        const c = r[x] || '#', p = k(x, y);
        if (c === '#') o.walls.add(p);
        if ('-SFo'.includes(c)) o.line.add(p);
        if (c === '~') o.dark.add(p);
        if (c === '*' || c === 'o') o.items.add(p);
        if (c === 'R' || c === 'S') { o.x = x; o.y = y; }
        if (c === 'G' || c === 'F') o.goal = [x, y];
        if (/[A-E]/.test(c)) o.marks[p] = c;
      }
    });
    Object.defineProperty(w, '_p', { value: o, enumerable: false });
    return o;
  };
  const pySet = (s) => s.size ? '{' + [...s].map(p => '(' + p + ')').join(', ') + '}' : 'set()';

  /* ---------- Python katmanı ---------- */
  function prelude(p) {
    return [
      'class RobotDurdu(Exception):',
      '    pass',
      `_W = ${p.W}`,
      `_H = ${p.H}`,
      `_engel = ${pySet(p.walls)}`,
      `_cizgi = ${pySet(p.line)}`,
      `_karanlik = ${pySet(p.dark)}`,
      `_pil = ${pySet(p.items)}`,
      `_hedef = ${p.goal ? '(' + p.goal.join(', ') + ')' : 'None'}`,
      `_r = [${p.x}, ${p.y}, ${p.d}, 0]`,
      '_DX = [0, 1, 0, -1]',
      '_DY = [-1, 0, 1, 0]',
      'def _iz(s):',
      '    print("\\x1e" + s)',
      'def _adim():',
      '    _r[3] += 1',
      `    if _r[3] > ${MAX_STEPS}:`,
      '        _iz("X cok")',
      '        raise RobotDurdu("cok fazla adim")',
      'def _bos(x, y):',
      '    return 0 <= x and x < _W and 0 <= y and y < _H and (x, y) not in _engel',
      'def _git(dx, dy):',
      '    _adim()',
      '    nx = _r[0] + dx',
      '    ny = _r[1] + dy',
      '    if not _bos(nx, ny):',
      '        _iz("X carp " + str(nx) + " " + str(ny))',
      '        raise RobotDurdu("Quatro carpti")',
      '    _r[0] = nx',
      '    _r[1] = ny',
      '    _iz("M " + str(nx) + " " + str(ny))',
      'def ileri(adim=1):',
      '    for _k in range(int(adim)):',
      '        _git(_DX[_r[2]], _DY[_r[2]])',
      'def geri(adim=1):',
      '    for _k in range(int(adim)):',
      '        _git(-_DX[_r[2]], -_DY[_r[2]])',
      'def sola_don():',
      '    _adim()',
      '    _r[2] = (_r[2] + 3) % 4',
      '    _iz("T " + str(_r[2]))',
      'def saga_don():',
      '    _adim()',
      '    _r[2] = (_r[2] + 1) % 4',
      '    _iz("T " + str(_r[2]))',
      'def engel_var():',
      '    return not _bos(_r[0] + _DX[_r[2]], _r[1] + _DY[_r[2]])',
      'def mesafe():',
      '    n = 0',
      '    x = _r[0] + _DX[_r[2]]',
      '    y = _r[1] + _DY[_r[2]]',
      '    while _bos(x, y) and n < 99:',
      '        n += 1',
      '        x += _DX[_r[2]]',
      '        y += _DY[_r[2]]',
      '    return n',
      'def hedefte():',
      '    return _hedef is not None and _r[0] == _hedef[0] and _r[1] == _hedef[1]',
      'def cizgi(yon="alt"):',
      '    y = str(yon).lower().replace("ğ", "g").replace("ö", "o")',
      '    if y == "alt":',
      '        return (_r[0], _r[1]) in _cizgi',
      '    if y == "on":',
      '        d = _r[2]',
      '    elif y == "sol":',
      '        d = (_r[2] + 3) % 4',
      '    elif y == "sag":',
      '        d = (_r[2] + 1) % 4',
      '    else:',
      '        raise ValueError(\'cizgi() yönü "alt", "on", "sol" ya da "sag" olmalı\')',
      '    return (_r[0] + _DX[d], _r[1] + _DY[d]) in _cizgi',
      'def isik_seviyesi():',
      '    if (_r[0], _r[1]) in _karanlik:',
      '        return 10',
      '    return 80',
      'def pil_var():',
      '    return (_r[0], _r[1]) in _pil',
      'def pil_al():',
      '    _adim()',
      '    p = (_r[0], _r[1])',
      '    if p in _pil:',
      '        _pil.remove(p)',
      '        _iz("P " + str(p[0]) + " " + str(p[1]))',
      '        return True',
      '    _iz("B")',
      '    return False',
      '_RENK = {"kirmizi": "kirmizi", "kırmızı": "kirmizi", "yesil": "yesil", "yeşil": "yesil", "mavi": "mavi", "sari": "sari", "sarı": "sari", "beyaz": "beyaz", "mor": "mor", "kapali": "kapali", "kapalı": "kapali"}',
      'def isik(renk="beyaz"):',
      '    _adim()',
      '    r = str(renk).strip()',
      '    if r not in _RENK:',
      '        raise ValueError("isik() rengi kirmizi, yesil, mavi, sari, beyaz, mor ya da kapali olmalı")',
      '    _iz("L " + _RENK[r])',
      'def ses(nota="do", sure=1):',
      '    _adim()',
      '    n = str(nota).strip()',
      '    if n not in ["do", "re", "mi", "fa", "sol", "la", "si", "do2"]:',
      '        raise ValueError("ses() notası do, re, mi, fa, sol, la, si ya da do2 olmalı")',
      '    _iz("S " + n + " " + str(sure))',
      'def bekle(saniye=1):',
      '    _adim()',
      '    _iz("W " + str(saniye))',
      'def ekran(metin):',
      '    _adim()',
      '    _iz("E " + str(metin).replace("\\n", " ")[:24])',
      'def led(x, y, durum=1):',
      '    _adim()',
      '    if not (0 <= x <= 4 and 0 <= y <= 4):',
      '        raise ValueError("led(x, y): x ve y 0 ile 4 arasında olmalı")',
      '    _iz("D " + str(int(x)) + " " + str(int(y)) + " " + ("1" if durum else "0"))',
      'def led_temizle():',
      '    _adim()',
      '    _iz("C")',
      ''
    ].join('\n');
  }
  R.API = ['ileri', 'geri', 'sola_don', 'saga_don', 'engel_var', 'mesafe', 'hedefte', 'cizgi', 'isik_seviyesi', 'pil_var', 'pil_al', 'isik', 'ses', 'bekle', 'ekran', 'led', 'led_temizle'];

  /* ---------- Çalıştır: iz → durum ---------- */
  R.exec = async function (code, world) {
    const p = R.parse(world), pre = prelude(p), off = pre.split('\n').length - 1;
    const r = await G.CODE.runPy(pre + String(code), []);
    const ops = [], user = [];
    String(r.out || '').replace(/\r/g, '').split('\n').forEach((ln) => { if (ln.startsWith(MARK)) ops.push(ln.slice(1).split(' ')); else user.push(ln); });
    while (user.length && user[user.length - 1] === '') user.pop();
    // Durumu izden yeniden kur
    const st = { x: p.x, y: p.y, d: p.d, items: new Set(p.items), got: 0, lights: [], notes: [], turns: 0, moves: 0, screen: null, led: Array.from({ length: 5 }, () => [0, 0, 0, 0, 0]), visited: new Set([k(p.x, p.y)]), color: null, darkOk: true, crash: null, tooMany: false };
    for (const o of ops) {
      if (o[0] === 'M') { const cur = k(st.x, st.y); if (p.dark.has(cur) !== !!st.color) st.darkOk = false; st.x = +o[1]; st.y = +o[2]; st.moves++; st.visited.add(k(st.x, st.y)); }
      else if (o[0] === 'T') { st.d = +o[1]; st.turns++; }
      else if (o[0] === 'P') { st.items.delete(k(o[1], o[2])); st.got++; }
      else if (o[0] === 'L') { st.color = COLORS[o[1]] ? o[1] : null; st.lights.push(o[1]); }
      else if (o[0] === 'S') st.notes.push(o[1]);
      else if (o[0] === 'E') st.screen = o.slice(1).join(' ');
      else if (o[0] === 'D') st.led[+o[2]][+o[1]] = +o[3];
      else if (o[0] === 'C') st.led.forEach(row => row.fill(0));
      else if (o[0] === 'X') { if (o[1] === 'cok') st.tooMany = true; else st.crash = [+o[2], +o[3]]; }
    }
    if (p.dark.has(k(st.x, st.y)) !== !!st.color && !st.crash) st.darkOk = false;
    const stopped = !!(st.crash || st.tooMany);
    let err = null, errLine = 0;
    if (!r.ok && !stopped) {
      if (r.timeout || /TimeLimitError/.test(String(r.error))) err = r.error && !/TimeLimitError/.test(String(r.error)) ? r.error : G.CODE.msg('py_timeout');
      else {
        const s = String(r.error || '').replace(/on line (\d+)/, (m, n) => { const v = +n - off; errLine = v > 0 ? v : 0; return v > 0 ? 'on line ' + v : ''; });
        err = G.CODE.pyError(s);
      }
    }
    return { ops, out: user.join('\n'), ok: r.ok || stopped, err, errLine, st, world, p };
  };

  /* ---------- Hedef kontrolü ---------- */
  const M = {
    empty: { tr: 'Önce Quatro için bir kod yaz.', en: 'Write some code for Quatro first.', de: 'Schreib zuerst Code für Quatro.' },
    crash: { tr: 'Quatro bir engele çarptı! Çalıştır’a basıp nerede yanlış döndüğünü izle.', en: 'Quatro hit an obstacle! Press Run and watch where it went wrong.', de: 'Quatro ist gegen ein Hindernis gefahren! Drück auf Ausführen und schau, wo es falsch abgebogen ist.' },
    many: { tr: 'Quatro çok fazla adım attı. Döngün hiç bitmiyor olabilir mi?', en: 'Quatro took too many steps. Could your loop never end?', de: 'Quatro hat zu viele Schritte gemacht. Endet deine Schleife vielleicht nie?' },
    at: { tr: 'Quatro bayrağa ulaşmadı.', en: 'Quatro didn’t reach the flag.', de: 'Quatro hat die Flagge nicht erreicht.' },
    items: { tr: (n) => `Toplanmamış ${n} pil kaldı.`, en: (n) => `${n} battery(s) left behind.`, de: (n) => `${n} Batterie(n) liegen noch da.` },
    lights: { tr: (a, b) => `Işık sırası farklı. Sende: ${a || '—'}. Olması gereken: ${b}.`, en: (a, b) => `The light order is off. Yours: ${a || '—'}. Expected: ${b}.`, de: (a, b) => `Die Lichtfolge stimmt nicht. Bei dir: ${a || '—'}. Erwartet: ${b}.` },
    notes: { tr: (a, b) => `Nota sırası farklı. Sende: ${a || '—'}. Olması gereken: ${b}.`, en: (a, b) => `The note order is off. Yours: ${a || '—'}. Expected: ${b}.`, de: (a, b) => `Die Notenfolge stimmt nicht. Bei dir: ${a || '—'}. Erwartet: ${b}.` },
    turns: { tr: (a, b) => `Quatro ${a} kez döndü; ${b} kez dönmesi gerekiyordu.`, en: (a, b) => `Quatro turned ${a} times; it should turn ${b} times.`, de: (a, b) => `Quatro hat sich ${a}-mal gedreht; ${b}-mal wäre richtig.` },
    wall: { tr: 'Quatro duvarın hemen önünde durmalıydı.', en: 'Quatro should stop right in front of the wall.', de: 'Quatro sollte direkt vor der Wand anhalten.' },
    gap: { tr: (n) => `Quatro’nun önünde tam ${n} boş kare kalmalıydı.`, en: (n) => `Exactly ${n} free square(s) should be left in front of Quatro.`, de: (n) => `Vor Quatro sollten genau ${n} freie Felder bleiben.` },
    home: { tr: 'Quatro başladığı kareye geri dönmedi.', en: 'Quatro didn’t return to its starting square.', de: 'Quatro ist nicht zum Startfeld zurückgekehrt.' },
    visit: { tr: 'Quatro gitmesi gereken bütün köşelere uğramadı.', en: 'Quatro didn’t visit every corner it should.', de: 'Quatro hat nicht alle nötigen Ecken besucht.' },
    out: { tr: (a, b) => `Yazdırdığın sonuç farklı. Sende: ${a || '—'}. Olması gereken: ${b}.`, en: (a, b) => `Your printed result is different. Yours: ${a || '—'}. Expected: ${b}.`, de: (a, b) => `Deine Ausgabe stimmt nicht. Bei dir: ${a || '—'}. Erwartet: ${b}.` },
    screen: { tr: (a, b) => `Quatro’nun ekranında “${a || '—'}” yazıyor; “${b}” olmalıydı.`, en: (a, b) => `Quatro’s screen shows “${a || '—'}”; it should be “${b}”.`, de: (a, b) => `Quatros Bildschirm zeigt „${a || '—'}“; richtig wäre „${b}“.` },
    led: { tr: 'LED ekrandaki desen beklenenden farklı.', en: 'The LED pattern is different from what’s expected.', de: 'Das LED-Muster weicht vom erwarteten ab.' },
    dark: { tr: 'Far, karanlık karelerde açık, aydınlık karelerde kapalı olmalı.', en: 'The headlight must be on in dark squares and off in bright ones.', de: 'Das Licht muss auf dunklen Feldern an und auf hellen aus sein.' },
    last: { tr: (b) => `En son yanan ışık ${b} olmalıydı.`, en: (b) => `The last light should be ${b}.`, de: (b) => `Das letzte Licht sollte ${b} sein.` },
    has: { tr: (b) => `Yolda ${b} ışığı da yanmalıydı.`, en: (b) => `The ${b} light should also turn on along the way.`, de: (b) => `Unterwegs sollte auch das Licht ${b} angehen.` },
    lines: { tr: (n) => `Kodun en fazla ${n} satır olmalı. Döngü kullanarak kısalt.`, en: (n) => `Your code should be at most ${n} lines. Shorten it with a loop.`, de: (n) => `Dein Code darf höchstens ${n} Zeilen haben. Kürze ihn mit einer Schleife.` },
    map: { tr: (i) => `${i}. haritada: `, en: (i) => `On map ${i}: `, de: (i) => `Auf Karte ${i}: ` },
    ok: { tr: 'Görev tamam!', en: 'Mission complete!', de: 'Mission erfüllt!' }
  };
  const m = (key, ...a) => { const v = T(M[key]); return typeof v === 'function' ? v(...a) : v; };
  R.msg = m;
  function goalFail(res, gl) {
    const st = res.st, p = res.p;
    if (res.err) return res.err;
    if (st.crash) return m('crash');
    if (st.tooMany) return m('many');
    if (gl.at && !(p.goal && st.x === p.goal[0] && st.y === p.goal[1])) return m('at');
    if (gl.items && st.items.size) return m('items', st.items.size);
    if (gl.lights && st.lights.join(',') !== gl.lights.join(',')) return m('lights', st.lights.join(', '), gl.lights.join(', '));
    if (gl.notes && st.notes.join(',') !== gl.notes.join(',')) return m('notes', st.notes.join(', '), gl.notes.join(', '));
    if (gl.turns !== undefined && st.turns !== gl.turns) return m('turns', st.turns, gl.turns);
    if (gl.stopAtWall) { const nx = st.x + DX[st.d], ny = st.y + DY[st.d]; if (nx >= 0 && nx < p.W && ny >= 0 && ny < p.H && !p.walls.has(k(nx, ny))) return m('wall'); }
    if (gl.gap !== undefined) { let n = 0, x = st.x + DX[st.d], y = st.y + DY[st.d]; while (x >= 0 && x < p.W && y >= 0 && y < p.H && !p.walls.has(k(x, y))) { n++; x += DX[st.d]; y += DY[st.d]; } if (n !== gl.gap) return m('gap', gl.gap); }
    if (gl.visit && !gl.visit.every(([x, y]) => st.visited.has(k(x, y)))) return m('visit');
    if (gl.home && !(st.x === p.x && st.y === p.y)) return m('home');
    if (gl.headlight && !st.darkOk) return m('dark');
    if (gl.lastLight && st.lights[st.lights.length - 1] !== gl.lastLight) return m('last', gl.lastLight);
    if (gl.hasLights) { const miss = gl.hasLights.find(c => !st.lights.includes(c)); if (miss) return m('has', miss); }
    if (gl.screen !== undefined) { const want = gl.screen === 'items' ? String(st.got) : String(gl.screen); if ((st.screen || '').trim() !== want) return m('screen', st.screen, want); }
    if (gl.out !== undefined) { const want = gl.out === 'items' ? String(p.items.size) : String(gl.out); if (res.out.trim() !== want) return m('out', res.out.trim().split('\n').slice(-1)[0], want); }
    if (gl.led) { const got = st.led.map(r => r.join('')).join('/'); if (got !== gl.led.join('/')) return m('led'); }
    return null;
  }
  R.worldsOf = (ex) => (ex.worlds || [ex.world]).filter(Boolean);
  R.check = async function (code, ex) {
    if (!String(code).trim()) return { ok: false, msg: m('empty') };
    for (const h of ex.has || []) if (!h.re.test(code)) return { ok: false, msg: esc(T(h.msg)) };
    if (ex.maxLines && String(code).split('\n').filter(l => l.trim() && !l.trim().startsWith('#')).length > ex.maxLines) return { ok: false, msg: m('lines', ex.maxLines) };
    const ws = R.worldsOf(ex); let first = null;
    for (let i = 0; i < ws.length; i++) {
      const res = await R.exec(code, ws[i]); if (!first) first = res;
      const f = goalFail(res, Object.assign({}, ex.goal || {}, ws[i].goal || {}));
      if (f) return { ok: false, msg: (ws.length > 1 ? m('map', i + 1) : '') + f, res, wi: i };
    }
    return { ok: true, msg: '', res: first, wi: 0 };
  };

  /* ---------- Çözüm notu: robot komutlarına kısa açıklama ---------- */
  const NOTE = {
    tr: { ileri: (a) => `${a || 1} kare ileri git`, geri: (a) => `${a || 1} kare geri git`, sola_don: () => '90° sola dön', saga_don: () => '90° sağa dön', isik: (a) => `LED: ${a}`, ses: (a) => `${a} notasını çal`, bekle: (a) => `${a || 1} sn bekle`, ekran: () => 'yüz ekranına yaz', led: () => 'LED ekranda bir nokta yak', led_temizle: () => 'LED ekranı temizle', pil_al: () => 'bulunduğun karedeki pili al', 'while not hedefte()': () => 'bayrağa varana kadar tekrarla', 'while not engel_var()': () => 'önünde engel olmadığı sürece', 'if engel_var()': () => 'önünde engel varsa', 'if pil_var()': () => 'bu karede pil varsa' },
    en: { ileri: (a) => `move ${a || 1} square(s) forward`, geri: (a) => `move ${a || 1} square(s) back`, sola_don: () => 'turn 90° left', saga_don: () => 'turn 90° right', isik: (a) => `LED: ${a}`, ses: (a) => `play the note ${a}`, bekle: (a) => `wait ${a || 1} s`, ekran: () => 'write on the face screen', led: () => 'light one dot on the LED screen', led_temizle: () => 'clear the LED screen', pil_al: () => 'pick up the battery here', 'while not hedefte()': () => 'repeat until the flag', 'while not engel_var()': () => 'while nothing is in front', 'if engel_var()': () => 'if something is in front', 'if pil_var()': () => 'if there is a battery here' },
    de: { ileri: (a) => `${a || 1} Feld(er) vorwärts`, geri: (a) => `${a || 1} Feld(er) zurück`, sola_don: () => '90° nach links drehen', saga_don: () => '90° nach rechts drehen', isik: (a) => `LED: ${a}`, ses: (a) => `Note ${a} spielen`, bekle: (a) => `${a || 1} s warten`, ekran: () => 'auf den Gesichtsbildschirm schreiben', led: () => 'einen Punkt auf dem LED-Bildschirm einschalten', led_temizle: () => 'LED-Bildschirm löschen', pil_al: () => 'Batterie hier aufheben', 'while not hedefte()': () => 'wiederholen bis zur Flagge', 'while not engel_var()': () => 'solange vorne frei ist', 'if engel_var()': () => 'wenn vorne etwas ist', 'if pil_var()': () => 'wenn hier eine Batterie liegt' }
  };
  R.annotate = function (code) {
    const N = NOTE[(G.SQ && G.SQ.lang) || 'tr'] || NOTE.tr;
    let base = String(code);
    try { base = G.NOTE ? G.NOTE.annotate(code, 'python') : code; } catch (e) { base = String(code); }
    return base.split('\n').map((line) => {
      if (/#/.test(line)) return line;
      const t = line.trim().replace(/:\s*$/, '');
      if (N[t]) return line + '  # ' + N[t]();
      const mm = t.match(/^(\w+)\((.*)\)$/);
      if (mm && N[mm[1]]) return line + '  # ' + N[mm[1]](mm[2].replace(/["']/g, ''));
      return line;
    }).join('\n');
  };

  /* ---------- Görünüm: SVG ızgara + Quatro ---------- */
  const CS = 40;
  function robotSVG() {
    // Kuşbakışı: burun ve yüz önde (yukarı = baktığı yön), ışık gövdenin arkasında; bütün grup yöne göre döner
    return `<g class="rb-bot"><g class="rb-rot">
      <rect x="-17" y="-10" width="5" height="20" rx="2.5" class="rb-wheel"/><rect x="12" y="-10" width="5" height="20" rx="2.5" class="rb-wheel"/>
      <rect x="-13" y="-13" width="26" height="27" rx="8" class="rb-body"/>
      <rect x="-9" y="-11" width="18" height="10" rx="4" class="rb-face"/>
      <circle cx="-4" cy="-6" r="2.3" class="rb-eye"/><circle cx="4" cy="-6" r="2.3" class="rb-eye"/>
      <path d="M-5 -15 L5 -15 L0 -21 Z" class="rb-nose"/>
      <circle r="4.2" cx="0" cy="6.5" class="rb-led"/>
      <path d="M-7 -17 L-17 -44 L17 -44 L7 -17 Z" class="rb-beam"/>
    </g></g>`;
  }
  // 2B sahne (SVG): WebGL yoksa ya da 3B paket henüz yüklenmediyse
  function svgStage(box, p) {
    const cx = (x) => x * CS + CS / 2, cy = (y) => y * CS + CS / 2;
    const cells = [];
    for (let y = 0; y < p.H; y++) for (let x = 0; x < p.W; x++) {
      const key = k(x, y);
      if (p.walls.has(key)) cells.push(`<g class="rb-wall"><rect x="${x * CS + 2}" y="${y * CS + 2}" width="${CS - 4}" height="${CS - 4}" rx="7"/><path d="M${x * CS + 9} ${y * CS + 31}l22-22M${x * CS + 9} ${y * CS + 20}l11-11M${x * CS + 20} ${y * CS + 31}l11-11"/></g>`);
      else if (p.dark.has(key)) cells.push(`<rect x="${x * CS + 1}" y="${y * CS + 1}" width="${CS - 2}" height="${CS - 2}" rx="6" class="rb-cell dark"/><path d="M${x * CS + 30} ${y * CS + 7}a6 6 0 1 0 5 9a5 5 0 1 1-5-9z" class="rb-moon"/>`);
      else cells.push(`<rect x="${x * CS + 1}" y="${y * CS + 1}" width="${CS - 2}" height="${CS - 2}" rx="6" class="rb-cell"/>`);
    }
    const seg = [];
    p.line.forEach((key) => { const [x, y] = key.split(',').map(Number); seg.push(`<circle cx="${cx(x)}" cy="${cy(y)}" r="6" class="rb-line-dot"/>`); [[1, 0], [0, 1]].forEach(([dx, dy]) => { if (p.line.has(k(x + dx, y + dy))) seg.push(`<line x1="${cx(x)}" y1="${cy(y)}" x2="${cx(x + dx)}" y2="${cy(y + dy)}" class="rb-line"/>`); }); });
    const marks = Object.entries(p.marks).map(([key, c]) => { const [x, y] = key.split(',').map(Number); return `<text x="${cx(x)}" y="${cy(y) + 6}" class="rb-mark">${c}</text>`; });
    const items = () => [...p.items].map((key) => { const [x, y] = key.split(',').map(Number); return `<g class="rb-item" data-k="${key}" transform="translate(${cx(x)} ${cy(y)})"><rect x="-6" y="-9" width="12" height="18" rx="3"/><rect x="-3" y="-12" width="6" height="3" rx="1"/><path d="M1 -5 L-3 1 L0 1 L-1 6 L3 -1 L0 -1 Z" class="bolt"/></g>`; }).join('');
    const goal = p.goal ? `<g class="rb-goal" transform="translate(${cx(p.goal[0])} ${cy(p.goal[1])})"><line x1="-6" y1="12" x2="-6" y2="-12"/><path d="M-6 -12 L10 -7 L-6 -2 Z"/></g>` : '';
    box.innerHTML = `<svg viewBox="0 0 ${p.W * CS} ${p.H * CS}" class="rb-svg" style="max-width:${Math.max(110, p.W * 64)}px" role="img" aria-label="${esc(T({ tr: 'Robot haritası', en: 'Robot map', de: 'Roboterkarte' }))}">${cells.join('')}${seg.join('')}${marks.join('')}<g class="rb-items">${items()}</g>${goal}${robotSVG()}</svg>`;
    const bot = box.querySelector('.rb-bot');
    return {
      kind: '2d',
      pose(x, y, a) { bot.setAttribute('transform', `translate(${cx(x)} ${cy(y)})`); bot.querySelector('.rb-rot').setAttribute('transform', `rotate(${a})`); },
      led(c) { const l = bot.querySelector('.rb-led'); l.style.fill = c && COLORS[c] ? COLORS[c] : ''; l.classList.toggle('on', !!(c && COLORS[c])); bot.classList.toggle('beam', c === 'beyaz'); },
      pick(key) { const it = box.querySelector(`.rb-item[data-k="${key}"]`); if (it) it.classList.add('got'); },
      crash() { }, win() { },
      reset() { box.querySelector('.rb-items').innerHTML = items(); },
      destroy() { }
    };
  }
  R.view = function (host, world, opts) {
    opts = opts || {};
    const el = document.createElement('div'); el.className = 'rb-view'; host.appendChild(el);
    let p = null, stage = null, timer = null, run = 0, playing = false, curWorld = null;
    const cur = { x: 0, y: 0, a: 0 };
    const want3d = () => !opts.flat && G.R3D && G.R3D.supported();
    function mountStage() {
      const box = el.querySelector('.rb-scene');
      if (stage) stage.destroy();
      stage = null;
      if (want3d()) { try { stage = G.R3D.mount(box, p); } catch (e) { stage = null; } }
      if (!stage) stage = svgStage(box, p);
      el.classList.toggle('is3d', stage.kind === '3d');
    }
    function home() { cur.x = p.x; cur.y = p.y; cur.a = p.d * 90; stage.pose(cur.x, cur.y, cur.a, 0); stage.led(null); say(''); el.classList.remove('crash', 'win'); const mx = el.querySelectorAll('.rb-matrix i'); mx.forEach(i => i.classList.remove('on')); }
    function draw(w) {
      curWorld = w; p = R.parse(w); stop();
      el.innerHTML = `<div class="rb-scene"></div><div class="rb-hud"><span class="rb-say" hidden></span><span class="rb-note" hidden></span></div>${p.matrix ? '<div class="rb-matrix" aria-label="LED 5×5">' + '<i></i>'.repeat(25) + '</div>' : ''}${opts.flat ? '' : `<div class="rb-hint" hidden>${esc(T({ tr: 'Sürükleyerek çevir', en: 'Drag to rotate', de: 'Zum Drehen ziehen' }))}</div>`}`;
      mountStage(); home();
      const hint = el.querySelector('.rb-hint'); if (hint) hint.hidden = stage.kind !== '3d';
      // 3B paket henüz yüklenmediyse önce 2B çizilir; paket gelince sahne 3B'ye geçer
      if (stage.kind !== '3d' && !opts.flat && !G.R3D && G.UI && G.UI.load3d) G.UI.load3d().then(() => { if (el.isConnected && !playing && curWorld === w && want3d()) draw(w); });
    }
    function tween(from, to, ms, fn, done) { const t0 = performance.now(); const id = run; const step = (t) => { if (id !== run) return; const q = Math.min(1, (t - t0) / ms); const e = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2; fn(from + (to - from) * e, q); if (q < 1) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); }
    function stop() { run++; clearTimeout(timer); playing = false; }
    function say(t) { const s = el.querySelector('.rb-say'); if (!s) return; s.hidden = !t; s.textContent = t || ''; }
    function note(n) { const s = el.querySelector('.rb-note'); if (!s) return; s.hidden = false; s.textContent = '♪ ' + n; clearTimeout(s._t); s._t = setTimeout(() => { s.hidden = true; }, 500); if (opts.onNote && NOTES[n]) opts.onNote(NOTES[n], 0.28); }
    function matrix(led) { const mx = el.querySelectorAll('.rb-matrix i'); led.forEach((row, y) => row.forEach((v, x) => mx[y * 5 + x] && mx[y * 5 + x].classList.toggle('on', !!v))); }
    // İzi canlandır
    function play(res, done) {
      if (res.world !== curWorld || !stage || (want3d() && stage.kind !== '3d')) draw(res.world);
      else { stop(); stage.reset(); home(); }
      const id = ++run; const ops = res.ops; let i = 0; playing = true;
      const k3 = stage.kind === '3d' ? 1.35 : 1; // 3B'de yürüyüş biraz daha yavaş, adımlar görünsün
      const sp = Math.max(0.25, Math.min(1, 60 / Math.max(1, ops.length))) * k3;
      const led = Array.from({ length: 5 }, () => [0, 0, 0, 0, 0]);
      const next = () => {
        if (id !== run) return;
        if (i >= ops.length) {
          playing = false; stage.pose(cur.x, cur.y, cur.a, 0);
          const st = res.st; const atGoal = p.goal && st.x === p.goal[0] && st.y === p.goal[1];
          if (atGoal && !st.crash) { el.classList.add('win'); stage.win(); opts.onWin && opts.onWin(); }
          return done && done();
        }
        const o = ops[i++];
        if (o[0] === 'M') { const x = +o[1], y = +o[2], x0 = cur.x, y0 = cur.y; tween(0, 1, 300 * sp, (q, lin) => stage.pose(x0 + (x - x0) * q, y0 + (y - y0) * q, cur.a, lin), () => { cur.x = x; cur.y = y; next(); }); }
        else if (o[0] === 'T') { const nd = +o[1]; const a0 = cur.a; const delta = ((nd * 90 - a0) % 360 + 540) % 360 - 180; tween(a0, a0 + delta, 220 * sp, (a) => stage.pose(cur.x, cur.y, a, 0), () => { cur.a = a0 + delta; next(); }); }
        else if (o[0] === 'P') { stage.pick(o[1] + ',' + o[2]); timer = setTimeout(next, 180 * sp); }
        else if (o[0] === 'L') { stage.led(o[1]); timer = setTimeout(next, 200 * sp); }
        else if (o[0] === 'S') { note(o[1]); timer = setTimeout(next, 320 * sp); }
        else if (o[0] === 'W') { timer = setTimeout(next, Math.min(900, 380 * (parseFloat(o[1]) || 1)) * sp); }
        else if (o[0] === 'E') { say(o.slice(1).join(' ')); timer = setTimeout(next, 420 * sp); }
        else if (o[0] === 'D') { led[+o[2]][+o[1]] = +o[3]; matrix(led); timer = setTimeout(next, 70 * sp); }
        else if (o[0] === 'C') { led.forEach(r => r.fill(0)); matrix(led); timer = setTimeout(next, 120 * sp); }
        else if (o[0] === 'X') {
          if (o[1] === 'carp') { const x = +o[2], y = +o[3], x0 = cur.x, y0 = cur.y; tween(0, 1, 180, (q) => { const b = q < .5 ? q : 1 - q; stage.pose(x0 + (x - x0) * b * .7, y0 + (y - y0) * b * .7, cur.a, q); }, () => { el.classList.add('crash'); stage.crash(); opts.onCrash && opts.onCrash(); next(); }); }
          else next();
        } else next();
      };
      next();
    }
    draw(world);
    return { el, draw, play, stop, get parsed() { return p; }, get kind() { return stage && stage.kind; } };
  };

  /* ---------- Komut kartı (ders içinde açılır) ---------- */
  R.helpHTML = function () {
    const rows = [
      ['ileri(n)', { tr: 'n kare ileri', en: 'n squares forward', de: 'n Felder vor' }], ['geri(n)', { tr: 'n kare geri', en: 'n squares back', de: 'n Felder zurück' }],
      ['sola_don() / saga_don()', { tr: '90° dön', en: 'turn 90°', de: '90° drehen' }], ['engel_var()', { tr: 'önde engel var mı?', en: 'obstacle ahead?', de: 'Hindernis vorne?' }],
      ['mesafe()', { tr: 'öndeki boş kare sayısı', en: 'free squares ahead', de: 'freie Felder vorne' }], ['hedefte()', { tr: 'bayrakta mı?', en: 'on the flag?', de: 'auf der Flagge?' }],
      ['cizgi("on"/"sol"/"sag"/"alt")', { tr: 'o yönde çizgi var mı?', en: 'line in that direction?', de: 'Linie in der Richtung?' }], ['isik_seviyesi()', { tr: 'ışık 0–100', en: 'light 0–100', de: 'Licht 0–100' }],
      ['pil_var() / pil_al()', { tr: 'pil var mı? / pili al', en: 'battery here? / pick it up', de: 'Batterie hier? / aufheben' }], ['isik("yesil")', { tr: 'LED rengi ya da "kapali"', en: 'LED color or "kapali" (off)', de: 'LED-Farbe oder "kapali" (aus)' }],
      ['ses("do")', { tr: 'nota çal: do re mi fa sol la si', en: 'play a note: do re mi fa sol la si', de: 'Note spielen: do re mi fa sol la si' }], ['bekle(1) · ekran("Merhaba")', { tr: 'bekle · yüz ekranına yaz', en: 'wait · write on the face screen', de: 'warten · auf den Bildschirm schreiben' }],
      ['led(x, y) · led_temizle()', { tr: '5×5 LED ekran', en: '5×5 LED screen', de: '5×5-LED-Bildschirm' }]
    ];
    return `<div class="rb-help notr">${rows.map(([c, d]) => `<div><code>${esc(c)}</code><span>${esc(T(d))}</span></div>`).join('')}</div>`;
  };
})(window);
