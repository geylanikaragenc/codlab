/* QuaTro Codlab – uygulama (SQL, HTML, CSS, Python) */
{
  const { $, $$, h, esc, shuffle, IC, hl } = UI;

  /* =========================================================
     1. HESAPLAR VE İLERLEME (tamamı cihazda, localStorage)
     ========================================================= */
  const ACC_KEY = 'sqllab_accounts', OLD_KEY = 'sqllab_v1';
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { } }
  };
  let ACC = ls.get(ACC_KEY, { list: [], cur: null });
  const progKey = (id) => 'sqllab_p_' + id;
  const defProg = () => ({ track: 'sql', codeRuns: 0, projDone: {}, xp: 0, streak: 0, best: 0, lastDay: null, hearts: 5, heartTs: Date.now(), done: {}, labs: {}, todayXp: 0, today: null, perfect: 0, runs: 0, hist: [], gems: 50, freezes: 0, xpLog: {}, mistakes: [], q: null, qDone: 0, answered: 0, correct: 0, bestCombo: 0, labWins: 0, frozen: 0, quiz: {}, quizN: 0, trackXp: {}, v: 4 });
  const defSet = () => ({ sound: true, haptics: true, font: 100, rm: false, accent: 0, goal: 20, remind: '20:00', theme: 'dark', lang: 'tr' });
  let P = null, S = defProg();
  const saveAcc = () => ls.set(ACC_KEY, ACC);
  let saveWarned = false;
  const save = () => { if (!P) return; S.savedAt = Date.now(); if (!ls.set(progKey(P.id), S) && !saveWarned) { saveWarned = true; setTimeout(() => toast('Cihaz depolaması dolu: ilerleme kaydedilemedi.'), 0); } if (window.CLOUD) CLOUD.schedulePush(); };
  const curAcc = () => ACC.list.find(a => a.id === ACC.cur) || null;
  function loadAccount(id) {
    ACC.cur = id; saveAcc(); P = curAcc();
    P.set = Object.assign(defSet(), P.set || {});
    S = Object.assign(defProg(), ls.get(progKey(id), {}));
    applySettings(); applyFreeze();
    if (window.CLOUD) CLOUD.attach(P);
  }
  const uid = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  async function sha(txt) {
    try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sqllab:' + txt)); return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join(''); }
    catch (e) { let h1 = 5381; for (const c of 'sqllab:' + txt) h1 = (h1 * 33) ^ c.charCodeAt(0); return 'f' + (h1 >>> 0).toString(16); }
  }

  const dayStr = (d) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const today = () => dayStr(new Date());
  const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return dayStr(d); };
  const yesterday = () => daysAgo(1);
  const dayDiff = (a, b) => { const p = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((p(b) - p(a)) / 864e5); };
  const streakNow = () => (S.lastDay === today() || S.lastDay === yesterday() ? S.streak : 0);
  const todayXp = () => (S.today === today() ? S.todayXp : 0);
  function applyFreeze() {
    if (!S.lastDay || S.lastDay === today() || S.lastDay === yesterday()) return;
    const missed = dayDiff(S.lastDay, today()) - 1;
    if (missed > 0 && S.freezes >= missed) { S.freezes -= missed; S.frozen += missed; S.lastDay = yesterday(); save(); setTimeout(() => toast(`Seri dondurucu kullanıldı: ${missed} gün kaçırdın ama ${S.streak} günlük serin korundu.`), 900); }
  }
  const HEART_MS = 20 * 60e3;
  function refill() {
    if (S.hearts >= 5) { S.heartTs = Date.now(); return; }
    const n = Math.floor((Date.now() - S.heartTs) / HEART_MS);
    if (n > 0) { S.hearts = Math.min(5, S.hearts + n); S.heartTs = S.hearts >= 5 ? Date.now() : S.heartTs + n * HEART_MS; save(); }
  }
  function addXp(n) {
    const t = today();
    if (S.today !== t) { S.today = t; S.todayXp = 0; }
    S.xp += n; S.todayXp += n; S.xpLog[t] = (S.xpLog[t] || 0) + n; const tk = S.track || 'sql'; S.trackXp[tk] = (S.trackXp[tk] || 0) + n;
    if (S.lastDay !== t) { S.streak = S.lastDay === yesterday() ? S.streak + 1 : 1; S.lastDay = t; if (S.streak > 1 && [3, 7, 14, 30, 50, 100].includes(S.streak)) setTimeout(() => celebrate(`${S.streak} günlük seri!`, 'Her gün biraz kod. Böyle devam.'), 400); }
    S.best = Math.max(S.best, S.streak);
    const keys = Object.keys(S.xpLog); if (keys.length > 60) keys.sort((a, b) => dayDiff(b, a)).slice(60).forEach(k => delete S.xpLog[k]);
    quest('xp', n); save(); renderTop();
    if (window.CLOUD) CLOUD.queueXp(n, S.track || 'sql');
  }
  const addGems = (n) => { S.gems += n; save(); renderTop(); };

  const RANKS = [[0, 'Çaylak'], [100, 'Kod Çırağı'], [300, 'Hata Avcısı'], [700, 'Atölye Ustası'], [1200, 'Sistem Kurucu'], [2000, 'Mimar'], [3500, 'Codlab Efsanesi']];
  const rank = (xp) => RANKS.filter(r => (xp ?? S.xp) >= r[0]).pop()[1];
  const levelInfo = (xp) => { let lv = 1, need = 60, base = 0; while (xp >= base + need) { base += need; lv++; need = Math.round(need * 1.18); } return { lv, cur: xp - base, need }; };
  const perLab = (l) => Math.round(l.points / l.tasks.length);
  const labPoints = () => SQ.LABS.concat(SQ.WORLD_LABS || []).reduce((s, l) => s + ((S.labs[l.id] || []).length * perLab(l)), 0);
  const projPoints = () => Object.keys(S.projDone || {}).length;
  const GOALS = [['egitim', 'Eğitimim için', IC.school], ['kariyer', 'İş ve kariyer', IC.money], ['proje', 'Kendi projemi yapmak', IC.rocket], ['siber', 'Siber güvenlik', IC.shield], ['merak', 'Sadece merak', IC.bulb]];
  const LEVELS = [['Hiç bilmiyorum', 'Başlangıç seviyesinden başla.', 0], ['Biraz biliyorum', 'Başlangıç seviyesini geç.', 1], ['Temelleri biliyorum', 'Başlangıç ve Kolay seviyeleri geç.', 2], ['İyi biliyorum', 'Orta seviyeye kadar geç.', 3]];
  const DAILY = [[10, 'Rahat', '5 dk'], [20, 'Normal', '10 dk'], [30, 'Ciddi', '15 dk'], [50, 'Yoğun', '25 dk']];
  const ACCENTS = [['#7c5cff', '#5b3ee6', 'Mor'], ['#0ea5c6', '#0b7f99', 'Camgöbeği'], ['#ff7a45', '#e0531c', 'Mercan'], ['#16a34a', '#12803b', 'Yeşil'], ['#e5488f', '#c22f73', 'Pembe']];

  /* =========================================================
     2. AYARLAR, SES, KATMANLAR
     ========================================================= */
  function applySettings() {
    const st = P ? P.set : defSet(), r = document.documentElement;
    const [a1, a2] = ACCENTS[st.accent] || ACCENTS[0];
    r.style.setProperty('--pri', a1); r.style.setProperty('--pri2', a2);
    r.classList.toggle('rm', !!st.rm);
    const th = st.theme === 'system' ? (matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : st.theme;
    r.dataset.theme = th || 'dark';
    const mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = th === 'light' ? '#f5f6fa' : '#0c0d12';
    if (window.I18N) I18N.set(st.lang || 'tr');
    r.style.setProperty('--zoom', st.font / 100);
    document.body.style.zoom = st.font === 100 ? '' : st.font / 100;
  }
  let AC = null;
  function tone(seq) {
    if (P && !P.set.sound) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      let t = AC.currentTime;
      seq.forEach(([f, d, type]) => {
        const o = AC.createOscillator(), g = AC.createGain();
        o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02); t += d * 0.8;
      });
    } catch (e) { }
  }
  const buzz = (p) => { if (P && !P.set.haptics) return; try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
  const sndOk = () => { tone([[660, .12], [990, .2]]); buzz(15); };
  const sndBad = () => { tone([[220, .18, 'square'], [160, .25, 'square']]); buzz([30, 40, 30]); };
  const sndWin = () => tone([[523, .12], [659, .12], [784, .12], [1046, .3]]);
  const sndTap = () => tone([[560, .04]]);
  function toast(msg) {
    $$('.toast').forEach(t => t.remove());
    const t = h(`<div class="toast" role="status">${msg}</div>`);
    document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
  }
  const stack = []; let histOK = true, skipPop = 0;
  function pushLayer(close) { stack.push(close); if (histOK) { try { history.pushState({ l: stack.length }, ''); } catch (e) { histOK = false; } } }
  window.addEventListener('popstate', () => { if (skipPop > 0) { skipPop--; return; } const c = stack.pop(); if (c) c(); });
  function closeTop() { if (!stack.length) return; const c = stack.pop(); c(); if (histOK) { skipPop++; try { history.back(); } catch (e) { skipPop--; } } }
  function closeAll() { const n = stack.length; if (!n) return; while (stack.length) stack.pop()(); if (histOK) { skipPop++; try { history.go(-n); } catch (e) { skipPop--; } } }
  function sheet(inner, onClose) {
    const bg = h('<div class="sheet-bg"></div>'), sh = h(`<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><div class="in"></div></div>`);
    $('.in', sh).appendChild(typeof inner === 'string' ? h(`<div>${inner}</div>`) : inner);
    document.body.append(bg, sh);
    const close = () => { bg.remove(); sh.remove(); onClose && onClose(); };
    pushLayer(close); bg.addEventListener('click', closeTop);
    return { el: sh, close: closeTop };
  }
  function page(title, inner, opts) {
    opts = opts || {};
    const ov = h(`<div class="page"><div class="page-top"><button class="x" type="button" aria-label="Geri">${IC.back}</button><b>${esc(title)}</b><span></span></div><div class="page-body"><div class="wrap"></div></div></div>`);
    $('.wrap', ov).appendChild(inner); document.body.appendChild(ov);
    pushLayer(() => { ov.remove(); opts.onClose && opts.onClose(); });
    $('.x', ov).addEventListener('click', closeTop);
    return ov;
  }
  function celebrate(title, text, mood) {
    UI.confetti(); sndWin();
    const box = h(`<div style="text-align:center"><div class="q3d" style="margin:0 auto">${UI.mascot(mood || 'cheer', 120)}</div><h2 style="margin:6px 0">${esc(title)}</h2><p class="sub">${esc(text)}</p><button class="btn block" type="button">Süper</button></div>`);
    const s = sheet(box); $('.btn', box).addEventListener('click', s.close);
    quatro($('.q3d', box), { size: 150, mood: 'cheer', cheer: true });
  }
  function confirmSheet(title, text, okText, danger, onOk) {
    const box = h(`<div><h3 style="margin:0 0 6px">${esc(title)}</h3><p class="sub">${text}</p><div style="display:flex;gap:10px"><button class="btn ghost" style="flex:1" type="button">Vazgeç</button><button class="btn ${danger ? 'red' : ''}" style="flex:1" type="button">${esc(okText)}</button></div></div>`);
    const s = sheet(box); $('.ghost', box).addEventListener('click', s.close);
    $$('.btn', box)[1].addEventListener('click', () => { s.close(); onOk(); });
  }

  /* =========================================================
     3. GÜNLÜK GÖREVLER
     ========================================================= */
  const QUESTS = {
    lessons: { t: 'Ders tamamla', n: 2, g: 15 }, xp: { t: 'XP kazan', n: 30, g: 10 }, perfect: { t: 'Bir dersi hatasız bitir', n: 1, g: 20 },
    runs: { t: 'Konsolda kod çalıştır', n: 5, g: 10 }, lab: { t: 'Lab ya da proje görevi çöz', n: 1, g: 20 }, combo: { t: 'Arka arkaya doğru cevap', n: 5, g: 15 }, write: { t: 'Kod yazma alıştırması çöz', n: 3, g: 15 }
  };
  function quests() {
    const t = today();
    if (!S.q || S.q.day !== t) {
      let seed = 0; for (const c of t + (P ? P.id : '')) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
      const R = SQ.rng(seed); const ids = Object.keys(QUESTS); const pick = [];
      while (pick.length < 3) { const id = ids[Math.floor(R() * ids.length)]; if (!pick.includes(id)) pick.push(id); }
      S.q = { day: t, items: pick.map(id => ({ id, p: 0, c: false })), bonus: false }; save();
    }
    return S.q;
  }
  function quest(id, n) {
    if (!P) return;
    const q = quests(); const it = q.items.find(x => x.id === id); if (!it) return;
    const goal = QUESTS[id].n, before = it.p;
    it.p = id === 'combo' ? Math.max(it.p, n) : it.p + n;
    if (before < goal && it.p >= goal) setTimeout(() => toast(`Günlük görev tamam: ${QUESTS[id].t}. Ödülünü ana menüden al.`), 700);
    save();
  }

  /* =========================================================
     4. EDİTÖR (renklendirme + otomatik tamamlama)
     ========================================================= */
  let activeEditor = null, COLS = [];
  const CHIPS = {
    sql: ['SELECT', 'FROM', 'WHERE', '*', ',', '=', "'", '(', ')', 'AND', 'OR', 'JOIN', 'ON', 'GROUP BY', 'HAVING', 'ORDER BY', 'DESC', 'COUNT(', 'AVG(', 'LIKE', 'IS NULL', 'IN', 'BETWEEN', 'employees', 'departments', 'jobs', 'locations', 'countries', 'regions'],
    html: ['<', '>', '</', '/>', '=', '"', '<h1>', '<p>', '<a href="">', '<img src="" alt="">', '<ul>', '<li>', '<div>', '<span>', 'class=""', 'id=""', '<br>', '<strong>', '<form>', '<input>', '<label for="">', '<button>', '<table>', '<tr>', '<td>'],
    css: ['{', '}', ':', ';', '.', '#', 'color: ', 'background-color: ', 'font-size: ', 'padding: ', 'margin: ', 'border: ', 'border-radius: ', 'display: ', 'flex', 'grid', 'gap: ', 'width: ', 'px', '%', 'center', ':hover'],
    python: ['print(', ')', '"', '(', ':', '=', '==', 'input(', 'int(', 'if ', 'elif ', 'else:', 'for ', 'in ', 'range(', 'while ', 'def ', 'return ', 'True', 'False', '[', ']', 'len(', 'f"{', '}', '    '],
    js: ['console.log(', ')', '(', '"', "'", '`', '${', '}', '{', ';', '=', '===', '!==', 'let ', 'const ', 'if (', 'else ', 'for (', 'of ', 'while (', 'function ', 'return ', '=>', '[', ']', '.length', '.push(', 'true', 'false', 'prompt(', 'Number('],
    cs: ['Console.WriteLine(', ')', '(', '"', '$"', '{', '}', ';', '=', '==', 'int ', 'double ', 'string ', 'bool ', 'var ', 'if (', 'else ', 'for (', 'foreach (', ' in ', 'while (', 'return ', 'new ', '[', ']', '.Length', 'List<', '>', 'Console.ReadLine()', 'int.Parse(']
  };
  const POOL = {
    html: 'html head body title meta link h1 h2 h3 h4 p br hr a img ul ol li div span strong em header nav main section article footer form input label button select option textarea table thead tbody tr th td href src alt class id type for name value placeholder required target width height colspan lang charset'.split(' '),
    css: 'color background background-color font-size font-family font-weight text-align line-height padding padding-top padding-left padding-right padding-bottom margin margin-top margin-left margin-right margin-bottom border border-bottom border-radius width max-width height display flex grid inline-block block none justify-content align-items flex-direction gap grid-template-columns repeat transition text-decoration box-sizing border-box center space-between column bold solid dashed dotted'.split(' '),
    python: 'print input int float str len range list dict append sum max min sorted upper lower strip items get True False None return while break continue elif else import'.split(' '),
    js: 'console log let const function return if else for while of in true false null undefined length push pop map filter reduce forEach includes join split toUpperCase toLowerCase Math Number String parseInt prompt class constructor this new switch case break'.split(' '),
    cs: 'Console WriteLine Write ReadLine int double string bool var if else for foreach while return new List Dictionary Add Count Length Contains class public private static void Math int.Parse switch case break try catch'.split(' ')
  };
  function editor(host, initial, opts) {
    opts = opts || {}; const lang = opts.lang || 'sql';
    const el = h(`<div><div class="editor"><span class="ed-lang">${esc(lang === 'python' ? 'py' : lang === 'cs' ? 'c#' : lang)}</span><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="${lang === 'sql' ? 'SQL sorgusu' : 'Kod'}" rows="${opts.rows || 4}"></textarea></div><div class="chips" role="toolbar" aria-label="Hızlı ekle"></div></div>`);
    host.appendChild(el);
    const ta = $('textarea', el), pre = $('pre', el), chips = $('.chips', el);
    const paint = (v) => lang === 'sql' ? hl(v) : UI.hlLang(v, lang);
    const curWord = () => { const s = ta.selectionStart ?? ta.value.length; const m = ta.value.slice(0, s).match(lang === 'css' ? /([A-Za-z_-][\w-]*)$/ : /([A-Za-z_][\w.]*)$/); return m ? m[1] : ''; };
    const drawChips = () => {
      const w = curWord(); let list = CHIPS[lang] || CHIPS.sql, sugg = false;
      if (w.length >= 2) {
        const lw = w.toLowerCase().replace(/^\w+\./, '');
        const pool = lang === 'sql' ? [...new Set([...UI.KW, ...UI.FN, ...UI.TB, ...COLS])] : POOL[lang] || [];
        const m = pool.filter(x => x.startsWith(lw) && x !== lw).slice(0, 12);
        if (m.length) { list = m; sugg = true; }
      }
      chips.innerHTML = list.map(c => `<button class="chip ${sugg ? 'sg' : /^[A-Z]/.test(c) || /^<|^(if|for|def|while|print)/.test(c) ? 'k' : ''}" type="button" data-s="${sugg ? 1 : 0}" data-v="${esc(c)}">${esc(sugg && lang === 'sql' && UI.KW.has(c) ? c.toUpperCase() : c === '    ' ? '⇥ tab' : c)}</button>`).join('');
    };
    const sync = () => { pre.innerHTML = paint(ta.value) + '\n'; ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight, opts.min || 104) + 'px'; opts.onChange && opts.onChange(ta.value); drawChips(); };
    ta.addEventListener('input', sync); ta.addEventListener('click', drawChips); ta.addEventListener('keyup', (e) => { if (e.key.startsWith('Arrow')) drawChips(); });
    ta.addEventListener('focus', () => { activeEditor = api; });
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); opts.onRun && opts.onRun(); return; }
      if (e.key === 'Tab') { e.preventDefault(); const f = $('.chip[data-s="1"]', chips); if (f) f.click(); else insert(CON(lang) || lang === 'cs' ? '    ' : '  ', true); return; }
      if (e.key === 'Enter' && lang !== 'sql') { // otomatik girinti
        const s0 = ta.selectionStart, before = ta.value.slice(0, s0); const line = before.split('\n').pop();
        let ind = (line.match(/^\s*/) || [''])[0];
        if (lang === 'python' && /:\s*$/.test(line)) ind += '    ';
        if ((lang === 'html' && /<(?!\/)(?!br|img|input|meta|link|hr)[a-z][^>]*>\s*$/i.test(line)) || ((lang === 'css' || lang === 'js') && /\{\s*$/.test(line))) ind += '  ';
        if (lang === 'cs' && /\{\s*$/.test(line)) ind += '    ';
        e.preventDefault(); insert('\n' + ind, true);
      }
    });
    function insert(text, raw) {
      const s = ta.selectionStart ?? ta.value.length, e2 = ta.selectionEnd ?? s, v = ta.value;
      let t = text;
      if (!raw && lang === 'sql') {
        const prev = v.slice(0, s).slice(-1);
        const lead = !(prev === '' || /[\s(]/.test(prev) || /^[,)]/.test(t));
        t = (lead ? ' ' : '') + t + (/[('.]$/.test(t) ? '' : ' ');
      }
      ta.value = v.slice(0, s) + t + v.slice(e2);
      // HTML/CSS/Python: tırnak ve parantez çiftlerinde imleç içeride kalsın
      let p = s + t.length; const mid = !raw && lang !== 'sql' ? t.search(/""|\(\)|\{\}|\[\]/) : -1;
      if (mid >= 0 && lang !== 'sql') p = s + mid + 1;
      ta.setSelectionRange(p, p); sync(); ta.focus({ preventScroll: true });
    }
    function complete(word) {
      const s = ta.selectionStart ?? ta.value.length, v = ta.value; const w = curWord();
      const keepPrefix = (w.match(/^\w+\./) || [''])[0];
      const start = s - w.length; const t = keepPrefix + word + (lang === 'sql' ? ' ' : '');
      ta.value = v.slice(0, start) + t + v.slice(s); const p = start + t.length; ta.setSelectionRange(p, p); sync(); ta.focus({ preventScroll: true });
    }
    chips.addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; sndTap(); if (b.dataset.s === '1') complete(b.dataset.v); else insert(b.dataset.v); });
    const api = { get: () => ta.value, set: (v) => { ta.value = v; sync(); }, insert, focus: () => ta.focus(), el };
    api.set(initial || ''); activeEditor = api;
    return api;
  }

  /* =========================================================
     5. SONUÇ TABLOSU, ŞEMA, ER DİYAGRAMI
     ========================================================= */
  function resultHTML(r, max, title) {
    max = max || 100;
    if (!r) return '';
    if (!r.ok) return `<div class="result err"><div class="errbox"><b>Hata:</b> ${esc(r.hint || r.error)}${r.hint && r.hint !== r.error ? `<small>${esc(r.error)}</small>` : ''}</div></div>`;
    if (!r.columns.length) return `<div class="result"><div class="meta"><span><b>Tamam.</b> ${r.changes || 0} satır etkilendi</span><span>${r.ms ?? 0} ms</span></div></div>`;
    const rows = r.rows.slice(0, max); const isNum = (v) => typeof v === 'number';
    return `<div class="result"><div class="meta"><span>${title ? esc(title) + ' · ' : ''}<b>${r.rows.length}</b> satır${r.rows.length > max ? ` (ilk ${max})` : ''}</span><span>${r.ms ?? 0} ms</span></div>
      <div class="scroll"><table><thead><tr>${r.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(row => `<tr>${row.map(v => v === null ? '<td class="nul">NULL</td>' : `<td class="${isNum(v) ? 'num' : ''}">${esc(isNum(v) && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  }
  const toCSV = (r) => [r.columns].concat(r.rows).map(row => row.map(v => v === null ? '' : /[",\n;]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v).join(',')).join('\n');
  async function copyText(t, okMsg) { try { await navigator.clipboard.writeText(t); toast(okMsg || 'Kopyalandı'); } catch (e) { toast('Kopyalama bu ortamda engellendi.'); } }

  function erSVG(db) {
    const tabs = db.exec("select name from sqlite_master where type='table' and name not in ('dual') order by rowid")[0].values.map(r => r[0]);
    const fks = []; tabs.forEach(t => { (db.exec(`select "from", "table" from pragma_foreign_key_list('${t}')`)[0]?.values || []).forEach(([c, to]) => fks.push([t, c, to])); });
    const W = 200, RH = 19, HH = 30, GAP = 50; const colsX = [20, 270, 520]; const colY = [20, 20, 20]; const box = {};
    let svg = '';
    tabs.forEach((t, i) => {
      const cols = (db.exec(`select name, pk from pragma_table_info('${t}')`)[0]?.values || []);
      const c = i % 3; const x = colsX[c], y = colY[c]; const hgt = HH + cols.length * RH + 8; colY[c] += hgt + GAP; box[t] = { x, y, w: W, h: hgt };
      svg += `<g><rect x="${x}" y="${y}" width="${W}" height="${hgt}" rx="10" fill="#151e36" stroke="#2b3a5f"/><rect x="${x}" y="${y}" width="${W}" height="${HH}" rx="10" fill="#1d2a4d"/><rect x="${x}" y="${y + HH - 10}" width="${W}" height="10" fill="#1d2a4d"/>
        <text x="${x + 12}" y="${y + 20}" fill="#2ee59d" font-weight="800" font-size="13" font-family="ui-monospace,monospace">${esc(t.toUpperCase())}</text>
        ${cols.map(([n, pk], k) => { const fk = fks.some(f => f[0] === t && f[1] === n); return `<text x="${x + 12}" y="${y + HH + 15 + k * RH}" font-size="11.5" font-family="ui-monospace,monospace" fill="${pk ? '#ffc940' : fk ? '#4fc3f7' : '#c9d3ee'}">${pk ? 'PK ' : fk ? 'FK ' : ''}${esc(n)}</text>`; }).join('')}</g>`;
    });
    let lines = '';
    fks.forEach(([a, , b]) => {
      const A = box[a], B = box[b]; if (!A || !B) return;
      if (a === b) { lines += `<path d="M${A.x + A.w} ${A.y + 60} h22 v40 h-22" fill="none" stroke="#4fc3f7" stroke-width="2" opacity=".7"/>`; return; }
      const ac = [A.x + A.w / 2, A.y + A.h / 2], bc = [B.x + B.w / 2, B.y + B.h / 2];
      let p1, p2;
      if (Math.abs(ac[0] - bc[0]) > 150) { p1 = [ac[0] < bc[0] ? A.x + A.w : A.x, A.y + 40]; p2 = [ac[0] < bc[0] ? B.x : B.x + B.w, B.y + 15]; }
      else { p1 = [ac[0] + 30, ac[1] < bc[1] ? A.y + A.h : A.y]; p2 = [bc[0] + 30, ac[1] < bc[1] ? B.y : B.y + B.h]; }
      const mx = (p1[0] + p2[0]) / 2;
      lines += `<path d="M${p1[0]} ${p1[1]} C${mx} ${p1[1]}, ${mx} ${p2[1]}, ${p2[0]} ${p2[1]}" fill="none" stroke="#4fc3f7" stroke-width="2" opacity=".6"/><circle cx="${p2[0]}" cy="${p2[1]}" r="4" fill="#4fc3f7"/>`;
    });
    const H = Math.max(...Object.values(box).map(b => b.y + b.h)) + 20;
    return `<svg viewBox="0 0 760 ${H}" width="760" height="${H}" role="img" aria-label="ER">${lines}${svg}</svg>`;
  }
  function schemaSheet(db) {
    const tabs = db.exec("select name from sqlite_master where type in ('table','view') and name not in ('dual') order by type, name")[0].values.map(r => r[0]);
    const box = h(`<div><h3 style="margin:0 0 8px">Veritabanı şeması</h3><div class="seg2"><button class="on" data-k="t" type="button">Tablolar</button><button data-k="d" type="button">İlişki diyagramı</button></div><div class="sc"></div></div>`);
    const list = h('<div><p class="sub" style="margin:6px 0 0">Bir sütuna dokun, editöre eklensin.</p></div>');
    tabs.forEach(t => {
      const cols = db.exec(`select name, type, pk from pragma_table_info('${t}')`)[0]?.values || [];
      let cnt = ''; try { cnt = db.exec(`select count(*) from "${t}"`)[0].values[0][0] + ' satır'; } catch (e) { }
      const sec = h(`<div><div class="tbl-name"><span class="notr">${esc(t.toUpperCase())}</span><span>${esc((SQ.SCHEMA_INFO[t.toUpperCase()] || '') + (cnt ? ' · ' + cnt : ''))}</span></div><div class="cols"></div></div>`);
      cols.forEach(([n, ty, pk]) => { const b = h(`<button type="button" class="notr">${pk ? '<b style="color:var(--gold)">PK</b> ' : ''}${esc(n)} <i>${esc((ty || '').toLowerCase())}</i></button>`); b.addEventListener('click', () => { activeEditor && activeEditor.insert(n); toast(esc(n) + ' eklendi'); }); $('.cols', sec).appendChild(b); });
      list.appendChild(sec);
    });
    const dia = h(`<div><p class="sub" style="margin:6px 0 8px">Sarı PK = birincil anahtar, mavi FK = başka tabloya bakan yabancı anahtar. Kaydırarak gez.</p><div class="er">${erSVG(db)}</div></div>`);
    const sc = $('.sc', box); sc.appendChild(list);
    $$('.seg2 button', box).forEach(b => b.addEventListener('click', () => { $$('.seg2 button', box).forEach(x => x.classList.toggle('on', x === b)); sc.innerHTML = ''; sc.appendChild(b.dataset.k === 't' ? list : dia); }));
    sheet(box);
  }

  /* =========================================================
     6. ÜST ÇUBUK, SEKMELER, MAĞAZA
     ========================================================= */
  /* Kurslar (SQL + kod yolları) */
  const TRACK_IDS = ['sql', 'html', 'css', 'javascript', 'python', 'csharp'];
  const CON = (l) => l === 'python' || l === 'js' || l === 'cs';
  const SQL_TRACK = {
    id: 'sql', lang: 'sql', name: 'SQL', color: '#22d3ee', icon: 'db',
    title: { tr: 'SQL ile veri sorgulama', en: 'Querying data with SQL', de: 'Daten abfragen mit SQL' },
    tagline: { tr: '6 sanal veritabanı, 5 seviye, dedektif lablar.', en: '6 virtual databases, 5 levels, detective labs.', de: '6 virtuelle Datenbanken, 5 Level, Detektiv-Labs.' },
    story: { tr: 'Bir okul, bir otel, bir banka, bir hastane ve bir emlak ofisi Quatro’dan yardım istiyor. Sorgularla hepsinin sorununu çöz.', en: 'A school, a hotel, a bank, a hospital and an estate agency ask Quatro for help. Solve them all with queries.', de: 'Eine Schule, ein Hotel, eine Bank, ein Krankenhaus und ein Maklerbüro bitten Quatro um Hilfe. Löse alles mit Abfragen.' },
    get units() { return SQ.UNITS; }
  };
  const TRACK = (id) => id === 'sql' ? SQL_TRACK : (window.CODE && CODE.TRACKS[id]) || SQL_TRACK;
  const curTrack = () => TRACK(S.track || 'sql');
  const trackLessons = (id) => TRACK(id).units.flatMap(u => u.lessons.map(l => ({ u, l })));
  const trackDone = (id) => trackLessons(id).filter(x => S.done[x.l.id] && !S.done[x.l.id].skipped).length;
  const trackPct = (id) => { const all = trackLessons(id); return all.length ? all.filter(x => S.done[x.l.id]).length / all.length : 0; };
  function setTrack(id) { if (!TRACK_IDS.includes(id)) return; S.track = id; save(); if (window.CLOUD) CLOUD.setMainTrack && CLOUD.setMainTrack(id); }
  function energyHTML(n, inf) {
    if (inf) return `<span class="energy inf" aria-label="Sınırsız enerji">∞</span>`;
    return `<span class="energy ${n <= 1 ? 'low' : ''}" aria-label="Enerji ${n}/5">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? '' : 'off'}"></i>`).join('')}</span>`;
  }
  function renderTop() {
    if (!P) return; refill(); const tr = curTrack();
    $('#stats').innerHTML = `<button class="track-chip" type="button" data-a="track" style="--tc:${tr.color}" aria-label="Kursu değiştir">${IC[tr.icon]}<b>${esc(tr.name)}</b></button><button class="stat streak" type="button" data-a="streak" aria-label="Seri">${IC.pulse}${streakNow()}</button><button class="stat gem" type="button" data-a="shop" aria-label="Çip, mağaza">${IC.chip}${S.gems}</button><button class="stat heart ${S.hearts <= 1 ? 'low' : ''}" type="button" data-a="shop" aria-label="Enerji">${IC.energy}${S.hearts}</button><button class="me-btn" type="button" data-a="me" aria-label="Profil">${UI.avatar(P.avatar, 36)}</button>`;
  }
  function trackSheet() {
    const box = h(`<div><h3 style="margin:0 0 4px">Ne üzerinde çalışmak istersin?</h3><p class="sub">İlerlemen her kursta ayrı tutulur. İstediğin an geçiş yapabilirsin.</p><div class="tracks"></div></div>`);
    TRACK_IDS.forEach(id => box.querySelector('.tracks').appendChild(trackCard(id, () => { s.close(); setTrack(id); setTimeout(() => go('learn'), 60); })));
    const s = sheet(box);
  }
  const LVN = ['Başlangıç', 'Kolay', 'Orta', 'Zor', 'Uzman'];
  function trackCard(id, onClick) {
    const t = TRACK(id); const all = trackLessons(id).length, d = trackLessons(id).filter(x => S.done[x.l.id]).length;
    const b = h(`<button class="trk ${S.track === id ? 'cur' : ''}" type="button" style="--tc:${t.color}">${id !== 'sql' && !d ? '<span class="new">YENİ</span>' : ''}<span class="ti">${IC[t.icon]}</span><b>${esc(t.name)}</b><small>${esc(LT(t.tagline))}</small><span class="tn">${d}/${all} ders</span><span class="tp"><i style="width:${all ? d / all * 100 : 0}%"></i></span></button>`);
    b.addEventListener('click', () => { sndTap(); onClick(); });
    return b;
  }
  function streakSheet() {
    const days = []; for (let i = 6; i >= 0; i--) { const d = daysAgo(i); days.push([d, (S.xpLog[d] || 0) > 0]); }
    const names = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
    const box = h(`<div style="text-align:center"><div style="color:var(--sig);width:56px;margin:0 auto">${IC.pulse}</div><h2 style="margin:4px 0">${streakNow()} günlük seri</h2><p class="sub">En uzun serin: ${S.best} gün · Dondurucu: ${S.freezes}/2</p>
      <div class="week">${days.map(([d, on]) => { const [y, m, dd] = d.split('-').map(Number); return `<div class="${on ? 'on' : ''}"><i>${on ? IC.check : ''}</i><span>${names[new Date(y, m - 1, dd).getDay()]}</span></div>`; }).join('')}</div>
      <p class="sub" style="font-size:14px">Bir günü kaçırırsan seri dondurucu serini korur. Mağazadan alabilirsin.</p><button class="btn block" type="button">Mağaza</button></div>`);
    const s = sheet(box); $('.btn', box).addEventListener('click', () => { s.close(); setTimeout(shop, 60); });
  }
  function shop() {
    refill();
    const items = [
      ['hearts', 'Enerjiyi doldur', 'Beş enerji hücresinin hepsi dolar.', 40, IC.energy, 'var(--good)', () => S.hearts < 5, 'Enerjin zaten dolu.'],
      ['freeze', 'Seri dondurucu', 'Bir gün ders yapmazsan serin bozulmaz. En fazla 2 tane taşıyabilirsin.', 100, IC.ice, 'var(--sig)', () => S.freezes < 2, 'Zaten 2 dondurucun var.'],
      ['hint', 'Rehber tamamı', 'Tüm seviyelerin rehber kartları zaten ücretsiz. Çiplerin sende kalsın!', 0, IC.book, 'var(--gold)', () => false, 'Bu ücretsiz: seviyeye dokun, “Rehber”i aç.']
    ];
    const box = h(`<div><h3 style="margin:0 0 4px">Mağaza</h3><p class="sub">Çip: <b style="color:var(--gold)">${S.gems}</b>. Ders, görev, lab ve projelerden çip kazanırsın. Gerçek parayla satış yok.</p><div class="shop"></div></div>`);
    items.forEach(([id, t, d, price, ic, col, can, why]) => {
      const row = h(`<div class="shop-row"><div class="si" style="color:${col}">${ic}</div><div style="flex:1"><b>${t}</b><p>${d}</p></div>${price ? `<button class="btn small" type="button">${IC.chip}${price}</button>` : ''}</div>`);
      const b = $('button', row);
      b && b.addEventListener('click', () => {
        if (!can()) return toast(why);
        if (S.gems < price) return toast('Yeterli çipin yok. Görevleri tamamlayarak kazanabilirsin.');
        S.gems -= price; if (id === 'hearts') { S.hearts = 5; S.heartTs = Date.now(); } if (id === 'freeze') S.freezes++;
        save(); renderTop(); sndWin(); toast('Satın alındı!'); s.close();
      });
      $('.shop', box).appendChild(row);
    });
    const s = sheet(box);
  }

  let tab = 'home';
  const pct = n => (I18N.lang === 'tr' ? '%' + n : n + '%');
  const VIEWS = { home: viewHome, learn: viewLearn, labs: viewLabs, term: viewTerm, me: viewMe, league: (v) => { if (isGuest()) { requireAccount(I18('Haftalık lig ve arkadaşlar hesabı olan kullanıcılara açık.')); return viewHome(v); } return window.CLOUD ? CLOUD.leagueView(v) : null; } };
  function go(t) {
    if (!VIEWS[t]) t = 'home';
    tab = t; $$('.nav button').forEach(b => b.classList.toggle('on', b.dataset.t === t || (t === 'league' && b.dataset.t === 'home')));
    const v = $('#view'); v.innerHTML = ''; v.scrollTop = 0; VIEWS[t](v); renderTop();
    const tr = curTrack(); const lb = $('.nav button[data-t="labs"] span'), tb = $('.nav button[data-t="term"] span');
    if (lb) lb.textContent = I18(tr.id === 'sql' ? 'Lablar' : 'Projeler'); if (tb) tb.textContent = I18(tr.id === 'sql' ? 'Terminal' : 'Konsol');
  }
  const I18 = (s) => window.I18N ? I18N.t(s) : s;

  /* =========================================================
     7. HESAP OLUŞTURMA (ONBOARDING)
     ========================================================= */
  function avatarBuilder(a, onChange) {
    const AV = UI.AV;
    const el = h(`<div class="avb"><div class="avb-prev"></div><div class="avb-opts"></div></div>`);
    const draw = () => { $('.avb-prev', el).innerHTML = UI.avatar(a, 132); onChange && onChange(a); };
    const row = (label, key, vals, render) => {
      const r = h(`<div class="avb-row"><span>${label}</span><div class="avb-sw"></div></div>`);
      vals.forEach((v, i) => {
        const val = typeof v === 'string' && key !== 'bg' && key !== 'skin' && key !== 'hairC' ? v : i;
        const b = h(`<button type="button" class="${a[key] === val ? 'on' : ''}" aria-label="${esc(label)}">${render(v, i)}</button>`);
        b.addEventListener('click', () => { a[key] = val; $$('button', r).forEach(x => x.classList.toggle('on', x === b)); draw(); sndTap(); });
        $('.avb-sw', r).appendChild(b);
      });
      $('.avb-opts', el).appendChild(r);
    };
    row('Zemin', 'bg', AV.bg, (c) => `<i style="background:${c}"></i>`);
    row('Ten', 'skin', AV.skin, (c) => `<i style="background:${c}"></i>`);
    row('Saç', 'hair', AV.hair, (v) => `<em>${AV.hairN[v]}</em>`);
    row('Saç rengi', 'hairC', AV.hairC, (c) => `<i style="background:${c}"></i>`);
    row('Aksesuar', 'acc', AV.acc, (v) => `<em>${AV.accN[v]}</em>`);
    row('İfade', 'face', AV.face, (v) => `<em>${AV.faceN[v]}</em>`);
    row('Kıyafet', 'outfit', AV.outfit, (v) => `<em>${AV.outfitN[v]}</em>`);
    row('Sakal', 'beard', AV.beard, (v) => `<em>${AV.beardN[v]}</em>`);
    const rnd = h(`<button class="btn small ghost" type="button" style="margin-top:6px">${IC.shuffle} Rastgele</button>`);
    rnd.addEventListener('click', () => {
      const R = Math.random, p = (arr) => Math.floor(R() * arr.length);
      a.bg = p(AV.bg); a.skin = p(AV.skin); a.hair = AV.hair[p(AV.hair)]; a.hairC = p(AV.hairC); a.acc = AV.acc[p(AV.acc)]; a.face = AV.face[p(AV.face)]; a.outfit = AV.outfit[p(AV.outfit)]; a.beard = R() < .75 ? 'none' : AV.beard[p(AV.beard)];
      $('.avb-opts', el).innerHTML = ''; build(); draw();
    });
    const build = () => { row('Zemin', 'bg', AV.bg, (c) => `<i style="background:${c}"></i>`); row('Ten', 'skin', AV.skin, (c) => `<i style="background:${c}"></i>`); row('Saç', 'hair', AV.hair, (v) => `<em>${AV.hairN[v]}</em>`); row('Saç rengi', 'hairC', AV.hairC, (c) => `<i style="background:${c}"></i>`); row('Aksesuar', 'acc', AV.acc, (v) => `<em>${AV.accN[v]}</em>`); row('İfade', 'face', AV.face, (v) => `<em>${AV.faceN[v]}</em>`); row('Kıyafet', 'outfit', AV.outfit, (v) => `<em>${AV.outfitN[v]}</em>`); row('Sakal', 'beard', AV.beard, (v) => `<em>${AV.beardN[v]}</em>`); };
    $('.avb-prev', el).after(rnd);
    draw();
    return el;
  }
  /* Uygunsuz ad süzgeci (Google Play UGC + kullanım koşulları m.3). Kaba ama yanlış alarmı az: güçlü kökler her yerde,
     kısa kelimeler yalnızca tam parça olarak, sistem adları yalnızca kullanıcı adının tamamı olarak yakalanır. */
  const BAD_ROOT = ['orospu', 'yarrak', 'yarak', 'pezevenk', 'kahpe', 'siktir', 'sikis', 'amcik', 'fuck', 'nigger', 'nigga', 'cunt', 'motherf', 'kancik'];
  const BAD_TOKEN = new Set(['amk', 'aq', 'oc', 'pic', 'sik', 'got', 'gavat', 'ibne', 'yavsak', 'serefsiz', 'shit', 'bitch', 'whore', 'slut', 'dick', 'pussy', 'porn', 'porno', 'sex', 'seks', 'hitler', 'nazi', 'isis', 'daes']);
  const RESERVED = new Set(['admin', 'administrator', 'moderator', 'mod', 'codlab', 'quatro', 'quatrostudio', 'quatro_studio', 'support', 'destek', 'official', 'resmi', 'system', 'sistem', 'root']);
  const normName = (s) => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/@/g, 'a').replace(/\$/g, 's');
  function badName(s, isUser) {
    const n = normName(s); const flat = n.replace(/[^a-z]/g, '');
    if (BAD_ROOT.some(w => flat.includes(w))) return true;
    if (n.split(/[^a-z]+/).some(t => BAD_TOKEN.has(t))) return true;
    return !!isUser && RESERVED.has(String(s || '').toLowerCase());
  }
  const NAME_BAD_MSG = 'Bu ad kullanılamaz. Kullanım koşullarına uygun başka bir ad seç.';
  const userOk = (u, selfId) => /^[a-z0-9_.]{3,20}$/.test(u) && !badName(u, true) && !ACC.list.some(a => a.username === u && a.id !== selfId);
  const userMsg = (u, selfId) => !u ? '' : !/^[a-z0-9_.]{3,20}$/.test(u) ? '3–20 karakter; küçük harf, rakam, nokta ve alt çizgi.' : badName(u, true) ? NAME_BAD_MSG : ACC.list.some(a => a.username === u && a.id !== selfId) ? 'Bu kullanıcı adı bu cihazda kullanılıyor.' : '';
  const slug = (s) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 16);

  /* ---------- Karşılama, kayıt, giriş ---------- */
  const LANGS = [['tr', 'Türkçe'], ['en', 'English'], ['de', 'Deutsch']];
  let quatroLoading = null;
  // 3B Quatro: WebGL varsa three.js ile çizer, yoksa 2B SVG'de kalır
  function quatro(el, opts) {
    if (!el) return null; opts = opts || {};
    if (!el.innerHTML.trim()) el.innerHTML = UI.mascot(opts.mood || 'happy', Math.round((opts.size || 150) * .8));
    const ctl = { api: null, cheer() { this.api ? this.api.cheer() : 0; }, setMood(m) { this.api && this.api.setMood(m); } };
    const start = () => { if (!document.body.contains(el) || !window.Q3D) return; const api = Q3D.mount(el, opts); if (api) { ctl.api = api; if (opts.cheer) setTimeout(() => api.cheer(), 200); const obs = new MutationObserver(() => { if (!document.body.contains(el)) { obs.disconnect(); api.destroy(); } }); obs.observe(document.body, { childList: true, subtree: true }); } };
    if (window.Q3D) { setTimeout(start, 0); return ctl; }
    if (!quatroLoading) quatroLoading = new Promise((res) => { const sc = document.createElement('script'); sc.src = 'vendor/quatro3d.js'; sc.onload = res; sc.onerror = res; document.head.appendChild(sc); });
    quatroLoading.then(start);
    return ctl;
  }
  function authShell(inner, onBack) {
    const ov = h(`<div class="auth"><div class="auth-in"><div class="auth-top">${onBack ? `<button class="x" type="button" aria-label="Geri">${IC.back}</button>` : '<span></span>'}<span class="segm lang-row notr">${LANGS.map(([l, n]) => `<button type="button" data-l="${l}" class="${(SQ.lang || 'tr') === l ? 'on' : ''}">${n}</button>`).join('')}</span></div></div></div>`);
    $('.auth-in', ov).appendChild(inner); document.body.appendChild(ov);
    $$('.lang-row button', ov).forEach(b => b.addEventListener('click', () => { if (window.I18N) I18N.set(b.dataset.l); try { localStorage.setItem('codlab_lang', b.dataset.l); } catch (e) { } $$('.lang-row button', ov).forEach(x => x.classList.toggle('on', x === b)); }));
    const back = $('.auth-top .x', ov); back && back.addEventListener('click', () => { ov.remove(); onBack(); });
    return ov;
  }
  const CREDITS = 'Geylani “Maestro” Karagenç · Yusuf Muammer “Quax” Yıldız';
  const isGuest = () => !!(P && P.guest);
  const cloudOk = () => !!(window.CLOUD && CLOUD.available());
  function googleBtn(cls) { return `<button class="btn block google ${cls || ''}" type="button"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg> ${esc(I18('Google ile devam et'))}</button>`; }
  async function startGoogle() {
    if (!cloudOk()) return toast('Sunucuya bağlanılamadı. İnternet bağlantını kontrol et.');
    // Google yalnızca kayıtlı adrese geri döner: yayın adresi (github.io/codlab) ve yerel test. Önizlemede 404'e düşmesin.
    if (!/(^|\.)geylanikaragenc\.github\.io$|^localhost$|^127\.0\.0\.1$|(^|\.)quatrostudio\.com$/.test(location.hostname)) return toast(I18('Google ile giriş yalnızca uygulamanın yayın sürümünde çalışır. Bu önizlemede e-posta ya da misafir girişini kullan.'));
    try { localStorage.setItem('codlab_oauth', JSON.stringify({ guest: isGuest(), at: Date.now() })); } catch (e) { }
    try { await CLOUD.signInGoogle(); } catch (e) { toast(CLOUD.errText(e)); }
  }
  function startGuest() {
    let g = ACC.list.find(a => a.id === 'guest');
    if (!g) { g = { id: 'guest', guest: true, name: I18('Misafir'), username: 'misafir', avatar: UI.defaultAvatar(), goal: '', created: Date.now(), pin: null, set: Object.assign(defSet(), { lang: SQ.lang || 'tr' }) }; ACC.list.push(g); saveAcc(); ls.set(progKey('guest'), defProg()); }
    $$('.auth, .onb').forEach(x => x.remove()); closeAll(); loadAccount('guest'); startApp();
    setTimeout(() => toast(I18('Misafir modundasın: her dilde ilk 3 dersi deneyebilirsin.')), 500);
  }
  // Misafir sınırına gelindiğinde: hesap oluşturmaya davet
  function requireAccount(why) {
    const box = h(`<div style="text-align:center"><div class="q3d" style="width:120px;height:120px;margin:0 auto"></div><h3 style="margin:6px 0">${esc(I18('Devam etmek için ücretsiz hesap oluştur'))}</h3>
      <p class="sub">${esc(why || I18('Misafir modunda her dilde ilk 3 dersi deneyebilirsin. Hesap oluşturunca kalan dersler, projeler, lablar ve lig açılır; şimdiye kadarki ilerlemen yeni hesabına taşınır.'))}</p>
      <div style="display:grid;gap:10px;text-align:left">${googleBtn('gg')}<button class="btn block ghost su" type="button">${IC.mail} ${esc(I18('E-postayla kayıt ol'))}</button><button class="btn block ghost si" type="button">${IC.login} ${esc(I18('Giriş yap'))}</button></div></div>`);
    const s = sheet(box); quatro($('.q3d', box), { size: 120, mood: 'wink' });
    $('.gg', box).addEventListener('click', () => { s.close(); startGoogle(); });
    $('.su', box).addEventListener('click', () => { s.close(); setTimeout(() => authPage('up', { overlay: true }), 60); });
    $('.si', box).addEventListener('click', () => { s.close(); setTimeout(() => authPage('in', { overlay: true }), 60); });
  }
  function welcome() {
    $$('.auth, .onb').forEach(x => x.remove()); $('#app').hidden = true;
    const inner = h(`<div style="display:flex;flex-direction:column;flex:1"><div class="welcome"><div class="q3d lg"></div>
      <div class="wordmark">QuaTro <em>Codlab</em></div>
      <p>Kod yazmayı oynayarak öğren: SQL, HTML, CSS, JavaScript, Python ve C#. Her dilde 5 seviye, gerçek kod, sanal lablar.</p>
      <div class="track-dots notr">${TRACK_IDS.map(id => { const t = TRACK(id); return `<span style="--c:${t.color}">${IC[t.icon]}${esc(t.name)}</span>`; }).join('')}</div></div>
      <div class="auth-actions">${googleBtn('gg')}<button class="btn block ghost su" type="button">${IC.mail} E-postayla kayıt ol</button><button class="btn block ghost si" type="button">${IC.login} Giriş yap</button>
      <div class="or">ya da</div><button class="link gu" type="button" style="justify-content:center">Misafir olarak dene · her dilde ilk 3 ders</button></div>
      <p class="auth-foot">Devam ederek <a class="link" style="min-height:0;padding:0" href="kosullar.html" target="_blank" rel="noopener">kullanım koşullarını</a> ve <a class="link" style="min-height:0;padding:0" href="gizlilik.html" target="_blank" rel="noopener">gizlilik politikasını</a> kabul etmiş olursun.</p>
      <p class="credits">${esc(I18('Geliştiriciler'))}: <span class="notr">${esc(CREDITS)}</span></p></div>`);
    const ov = authShell(inner, null);
    quatro($('.q3d', inner), { size: 230, mood: 'happy' });
    $('.gg', inner).addEventListener('click', startGoogle);
    $('.su', inner).addEventListener('click', () => { ov.remove(); authPage('up'); });
    $('.si', inner).addEventListener('click', () => { ov.remove(); authPage('in'); });
    $('.gu', inner).addEventListener('click', startGuest);
    if (window.CLOUD && CLOUD.lastError) { toast(esc(CLOUD.lastError)); CLOUD.lastError = null; }
  }
  function authPage(mode, pre) {
    pre = pre || {};
    const draftKey = 'codlab_draft';
    const box = h(`<div style="display:flex;flex-direction:column;flex:1"></div>`);
    const ov = authShell(box, () => { if (!pre.overlay) welcome(); });
    const draw = () => {
      box.innerHTML = '';
      if (mode === 'up') {
        box.appendChild(h(`<div><div class="kicker">Yeni hesap</div><h1>Hesabını oluştur</h1><p class="sub" style="margin:0">İlerlemen hesabında saklanır, ligde yarışırsın ve başka cihazdan devam edebilirsin.</p>
          <div style="margin:16px 0 4px">${googleBtn('gg')}</div><div class="or">ya da e-postayla</div>
          <form novalidate><label class="fl">Adın<input id="a-name" maxlength="30" autocomplete="given-name" placeholder="Örn. Emre" required></label>
          <label class="fl">Kullanıcı adı<div class="prefix"><span>@</span><input id="a-user" maxlength="20" autocapitalize="off" autocomplete="username" spellcheck="false" placeholder="emre_kod"></div><small class="um"></small></label>
          <label class="fl">E-posta<input id="a-mail" type="email" autocomplete="email" inputmode="email" placeholder="ornek@eposta.com" required></label>
          <label class="fl pw">Şifre (en az 8 karakter)<input id="a-pw" type="password" autocomplete="new-password" minlength="8" required><button type="button" class="eye" aria-label="Şifreyi göster">${IC.eye}</button></label>
          <label class="ck"><input type="checkbox" id="a-age"><span>13 yaşından büyüğüm; 18 yaşından küçüksem velimin izni var.</span></label>
          <label class="ck"><input type="checkbox" id="a-ok"><span><a class="link" style="min-height:0;padding:0" href="kosullar.html" target="_blank" rel="noopener">Kullanım koşullarını</a> ve <a class="link" style="min-height:0;padding:0" href="gizlilik.html" target="_blank" rel="noopener">gizlilik politikasını</a> okudum; adımın, kullanıcı adımın ve avatarımın diğer kullanıcılara görünmesini kabul ediyorum.</span></label>
          <small class="err" role="alert"></small><button class="btn block go" type="submit" style="margin-top:8px">Devam et</button></form>
          <p class="auth-foot">Zaten hesabın var mı? <button class="link sw" type="button" style="min-height:0;padding:0">Giriş yap</button></p></div>`));
        $('.gg', box).addEventListener('click', startGoogle);
        const n = $('#a-name', box), u = $('#a-user', box), um = $('.um', box), er = $('.err', box);
        let touched = false, availT = null, avail = null;
        const checkUser = () => {
          const v = u.value; avail = null; um.className = 'um';
          const m = userMsg(v); if (m || !v) { um.textContent = m; um.classList.add('err'); return; }
          um.textContent = '…'; clearTimeout(availT);
          availT = setTimeout(async () => { if (!cloudOk()) { um.textContent = ''; return; } const r = await CLOUD.usernameAvailable(v); if (u.value !== v) return; avail = r; um.textContent = r === false ? 'Bu kullanıcı adı alınmış.' : r === true ? 'Kullanılabilir.' : ''; um.classList.add(r === false ? 'err' : 'okm'); }, 400);
        };
        n.addEventListener('input', () => { if (!touched) { u.value = slug(n.value); checkUser(); } });
        u.addEventListener('input', () => { touched = true; u.value = u.value.toLowerCase().replace(/\s/g, ''); checkUser(); });
        $('.eye', box).addEventListener('click', () => { const i = $('#a-pw', box); i.type = i.type === 'password' ? 'text' : 'password'; });
        $('.sw', box).addEventListener('click', () => { mode = 'in'; draw(); });
        $('form', box).addEventListener('submit', async (ev) => {
          ev.preventDefault(); er.textContent = '';
          const name = n.value.trim(), username = u.value, email = $('#a-mail', box).value.trim(), pw = $('#a-pw', box).value;
          if (name.length < 2) return (er.textContent = 'Adın en az 2 harf olmalı.');
          if (badName(name)) return (er.textContent = NAME_BAD_MSG);
          if (userMsg(username) || !username) return (er.textContent = userMsg(username) || 'Bir kullanıcı adı seç.');
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return (er.textContent = 'Geçerli bir e-posta yaz.');
          if (pw.length < 8) return (er.textContent = 'Şifre en az 8 karakter olmalı.');
          if (!$('#a-age', box).checked || !$('#a-ok', box).checked) return (er.textContent = 'Devam etmek için iki onayı da işaretle.');
          if (!cloudOk()) return (er.textContent = 'Sunucuya bağlanılamadı. İnternetini kontrol et.');
          if (avail === false) return (er.textContent = 'Bu kullanıcı adı alınmış.');
          const btn = $('.go', box); btn.disabled = true;
          try {
            if (await CLOUD.usernameAvailable(username) === false) { er.textContent = 'Bu kullanıcı adı alınmış.'; return; }
            const r = await CLOUD.signUp(email, pw);
            try { localStorage.setItem(draftKey, JSON.stringify({ email: email.toLowerCase(), name, username, guest: isGuest() })); } catch (e) { }
            if (r.session) { ov.remove(); onboarding(true, { cloud: { email, uid: r.user.id }, id: 'u_' + r.user.id, name, username, consented: true }); }
            else { mode = 'sent'; pre.email = email; draw(); }
          } catch (e) { er.textContent = CLOUD.errText(e); } finally { btn.disabled = false; }
        });
        setTimeout(() => n.focus(), 200);
      } else if (mode === 'sent') {
        box.appendChild(h(`<div class="mailsent"><div class="mi">${IC.mail}</div><h1>E-postanı onayla</h1><p class="sub"><b>${esc(pre.email || '')}</b> adresine bir onay bağlantısı gönderdik. Bağlantıya dokun, sonra buradan giriş yap.</p>
          <div style="display:grid;gap:10px"><button class="btn block in" type="button">${IC.login} Giriş yap</button><button class="btn block ghost again" type="button">Bağlantıyı tekrar gönder</button></div>
          <div class="note">${IC.bulb}<span>E-posta gelmediyse spam klasörüne bak ya da Google ile devam et.</span></div></div>`));
        $('.in', box).addEventListener('click', () => { mode = 'in'; draw(); });
        $('.again', box).addEventListener('click', async () => { const r = await CLOUD.resend(pre.email); toast(r ? CLOUD.errText(r) : 'Onay bağlantısı tekrar gönderildi.'); });
      } else if (mode === 'in') {
        box.appendChild(h(`<div><div class="kicker">Tekrar hoş geldin</div><h1>Giriş yap</h1><p class="sub" style="margin:0">İlerlemen, ligin ve arkadaşların hesabında seni bekliyor.</p>
          <div style="margin:16px 0 4px">${googleBtn('gg')}</div><div class="or">ya da e-postayla</div>
          <form novalidate><label class="fl">E-posta<input id="a-mail" type="email" autocomplete="email" inputmode="email" required></label>
          <label class="fl pw">Şifre<input id="a-pw" type="password" autocomplete="current-password" required><button type="button" class="eye" aria-label="Şifreyi göster">${IC.eye}</button></label>
          <small class="err" role="alert"></small><button class="btn block go" type="submit" style="margin-top:6px">${IC.login} Giriş yap</button>
          <button class="link fp" type="button" style="justify-content:center">Şifremi unuttum</button></form>
          <p class="auth-foot">Hesabın yok mu? <button class="link sw" type="button" style="min-height:0;padding:0">Hesap oluştur</button></p></div>`));
        $('.gg', box).addEventListener('click', startGoogle);
        if (pre.email) $('#a-mail', box).value = pre.email;
        $('.eye', box).addEventListener('click', () => { const i = $('#a-pw', box); i.type = i.type === 'password' ? 'text' : 'password'; });
        $('.sw', box).addEventListener('click', () => { mode = 'up'; draw(); });
        $('.fp', box).addEventListener('click', () => { pre.email = $('#a-mail', box).value.trim(); mode = 'reset'; draw(); });
        $('form', box).addEventListener('submit', async (ev) => {
          ev.preventDefault(); const er = $('.err', box); er.textContent = '';
          const email = $('#a-mail', box).value.trim(), pw = $('#a-pw', box).value;
          if (!email || !pw) return (er.textContent = 'E-posta ve şifreni yaz.');
          if (!cloudOk()) return (er.textContent = 'Sunucuya bağlanılamadı. İnternetini kontrol et.');
          const btn = $('.go', box); btn.disabled = true;
          try {
            const r = await CLOUD.signIn(email, pw);
            const remote = await CLOUD.fetchMine();
            ov.remove();
            loginWithCloud(r.user, email, remote, true);
          } catch (e) { er.textContent = CLOUD.errText(e); } finally { btn.disabled = false; }
        });
        setTimeout(() => $('#a-mail', box).focus(), 200);
      } else if (mode === 'reset') {
        box.appendChild(h(`<div><div class="kicker">Şifre sıfırlama</div><h1>Şifreni mi unuttun?</h1><p class="sub">E-postanı yaz; yeni şifre belirlemen için bir bağlantı gönderelim.</p>
          <form novalidate><label class="fl">E-posta<input id="a-mail" type="email" autocomplete="email" required></label><small class="err" role="alert"></small><button class="btn block go" type="submit">Bağlantı gönder</button></form>
          <p class="auth-foot"><button class="link sw" type="button" style="min-height:0;padding:0">${IC.back} Girişe dön</button></p></div>`));
        $('#a-mail', box).value = pre.email || '';
        $('.sw', box).addEventListener('click', () => { mode = 'in'; draw(); });
        $('form', box).addEventListener('submit', async (ev) => { ev.preventDefault(); const er = $('.err', box); const em = $('#a-mail', box).value.trim(); if (!em) return (er.textContent = 'Önce e-postanı yaz.'); if (!cloudOk()) return (er.textContent = 'Sunucuya bağlanılamadı.'); const e2 = await CLOUD.resetPassword(em); er.className = e2 ? 'err' : 'okm'; er.textContent = e2 ? CLOUD.errText(e2) : 'Şifre sıfırlama bağlantısı gönderildi. E-postanı kontrol et.'; });
      }
    };
    draw();
  }
  // Misafir ilerlemesini yeni hesaba taşı
  function takeGuest(prog, freshAccount) {
    const g = ACC.list.find(a => a.id === 'guest'); if (!g) return prog;
    const gp = ls.get(progKey('guest'), null);
    if (gp) {
      prog.done = Object.assign({}, gp.done || {}, prog.done || {});
      prog.projDone = Object.assign({}, gp.projDone || {}, prog.projDone || {});
      if (freshAccount) { ['xp', 'gems', 'streak', 'best', 'lastDay', 'todayXp', 'today', 'perfect', 'runs', 'codeRuns', 'xpLog', 'trackXp', 'track', 'mistakes', 'hist', 'pg'].forEach(k => { if (gp[k] !== undefined) prog[k] = gp[k]; }); }
    }
    ls.del(progKey('guest')); ACC.list = ACC.list.filter(a => a.id !== 'guest'); saveAcc();
    return prog;
  }
  // Girişten sonra yerel hesabı hazırla (yerel hesap kimliği = 'u_' + sunucu kimliği)
  function loginWithCloud(user, email, remote, consented) {
    email = email || user.email || '';
    const id = 'u_' + user.id;
    $$('.auth, .onb').forEach(x => x.remove()); closeAll();
    const existing = ACC.list.find(a => a.id === id);
    if (existing) {
      let prog = Object.assign(defProg(), ls.get(progKey(id), {}));
      if (remote && remote.progress && (remote.progress.xp || 0) > (prog.xp || 0)) prog = Object.assign(defProg(), remote.progress);
      ls.set(progKey(id), takeGuest(prog, false));
      loadAccount(id); startApp(); toast(`Merhaba ${esc(existing.name)}!`); return;
    }
    if (remote && remote.profile && remote.profile.username) {
      const pf = remote.profile;
      const acc = { id, name: pf.display_name, username: pf.username, avatar: pf.avatar && Object.keys(pf.avatar).length ? pf.avatar : UI.defaultAvatar(), goal: pf.goal || '', created: Date.parse(pf.created_at) || Date.now(), pin: null, set: Object.assign(defSet(), { lang: pf.lang || SQ.lang || 'tr' }), cloud: { email, uid: user.id } };
      let prog = Object.assign(defProg(), remote.progress || {}); if (!remote.progress && pf.main_track) prog.track = pf.main_track;
      prog = takeGuest(prog, !remote.progress);
      ACC.list.push(acc); saveAcc(); ls.set(progKey(id), prog);
      loadAccount(id); startApp();
      setTimeout(() => celebrate(`Tekrar hoş geldin, ${acc.name}!`, 'İlerlemen hesabından yüklendi.'), 300); return;
    }
    let d = null; try { d = JSON.parse(localStorage.getItem('codlab_draft') || 'null'); } catch (e) { }
    const mine = d && d.email === String(email).toLowerCase() ? d : null;
    const meta = user.user_metadata || {};
    const nm = mine ? mine.name : String(meta.full_name || meta.name || '').split(' ')[0];
    onboarding(true, { cloud: { email, uid: user.id }, id, name: nm, username: mine ? mine.username : '', consented: consented || !!mine });
  }
  // Yeni hesap için kısa kurulum (ad/kullanıcı adı, avatar, dil, amaç, seviye, günlük hedef, onay)
  function onboarding(first, opts) {
    opts = opts || {};
    const cloud = opts.cloud || null;
    const D = { name: opts.name || '', username: opts.username || '', avatar: UI.defaultAvatar(), goal: '', track: (isGuest() && S.track) || 'sql', level: 0, daily: 20, remind: '20:00', lang: SQ.lang || 'tr', ok: !!opts.consented, age: !!opts.consented };
    const steps = (D.name && D.username ? [] : ['name']).concat(['avatar', 'track', 'goal', 'level', 'daily']).concat(opts.consented ? [] : ['consent']);
    let i = 0;
    const ov = h(`<div class="onb"><div class="onb-top"><button class="x" type="button" aria-label="Geri">${IC.back}</button><div class="bar"><i></i></div></div><div class="onb-body"></div><div class="onb-foot"><button class="btn block" type="button">Devam</button></div></div>`);
    document.body.appendChild(ov);
    const body = $('.onb-body', ov), btn = $('.onb-foot .btn', ov);
    $('.x', ov).addEventListener('click', () => { if (i > 0) { i--; draw(); } else { ov.remove(); if (window.CLOUD) CLOUD.signOut(); welcome(); } });
    let avail = null;
    const valid = () => {
      switch (steps[i]) {
        case 'name': return D.name.trim().length >= 2 && !badName(D.name) && userOk(D.username) && avail !== false;
        case 'goal': return !!D.goal;
        case 'consent': return D.ok && D.age;
        default: return true;
      }
    };
    const upd = () => { btn.disabled = !valid(); };
    const ask = (mood, text) => `<div class="onb-q">${UI.mascot(mood, 70)}<div class="bubble">${text}</div></div>`;
    function draw() {
      $('.bar i', ov).style.width = ((i + 1) / steps.length * 100) + '%';
      body.innerHTML = ''; body.scrollTop = 0; btn.textContent = i === steps.length - 1 ? 'Hesabımı oluştur' : 'Devam';
      const st = steps[i];
      if (st === 'name') {
        const f = h(`<div>${ask('wink', 'Merhaba! Ben Quatro. Sana nasıl hitap edeyim?')}
          <label class="fl">Adın<input id="f-name" maxlength="30" autocomplete="given-name" placeholder="Örn. Emre"></label>
          <label class="fl">Kullanıcı adı<div class="prefix"><span>@</span><input id="f-user" maxlength="20" autocapitalize="off" autocomplete="username" spellcheck="false" placeholder="emre_kod"></div><small class="err"></small></label>
          <p class="sub" style="font-size:13px">Kullanıcı adın profilinde, ligde ve sertifikanda görünür.</p></div>`);
        body.appendChild(f);
        const n = $('#f-name', f), u = $('#f-user', f), er = $('.err', f);
        n.value = D.name; u.value = D.username || slug(D.name); D.username = u.value;
        let touched = !!opts.username, t = null;
        const check = () => { avail = null; er.textContent = userMsg(D.username) || (badName(D.name) ? NAME_BAD_MSG : ''); upd(); if (er.textContent || !D.username || !cloudOk()) return; clearTimeout(t); t = setTimeout(async () => { const r = await CLOUD.usernameAvailable(D.username); avail = r; if (r === false) er.textContent = 'Bu kullanıcı adı alınmış.'; upd(); }, 400); };
        n.addEventListener('input', () => { D.name = n.value; if (!touched) { D.username = slug(n.value); u.value = D.username; } check(); });
        u.addEventListener('input', () => { touched = true; u.value = u.value.toLowerCase().replace(/\s/g, ''); D.username = u.value; check(); });
        check(); setTimeout(() => n.focus(), 250);
      } else if (st === 'avatar') {
        body.appendChild(h(ask('happy', `${esc(D.name.trim() || '')}${D.name.trim() ? ', a' : 'A'}vatarını oluştur. Sonra istediğin zaman değiştirebilirsin.`)));
        body.appendChild(avatarBuilder(D.avatar));
      } else if (st === 'track') {
        body.appendChild(h(ask('think', 'Hangi dille başlamak istersin? Diğerlerine istediğin zaman ana menüden geçebilirsin.')));
        const g = h('<div class="trk-pick"></div>');
        TRACK_IDS.forEach(id => { const t = TRACK(id); const b = h(`<button class="trk ${D.track === id ? 'cur' : ''}" type="button" style="--tc:${t.color}"><span class="ti">${IC[t.icon]}</span><b>${esc(t.name)}</b></button>`); b.addEventListener('click', () => { D.track = id; $$('.trk', g).forEach(x => x.classList.toggle('cur', x === b)); sndTap(); }); g.appendChild(b); });
        body.appendChild(g);
      } else if (st === 'goal') {
        body.appendChild(h(ask('think', 'Kod öğrenmekteki amacın ne?')));
        const o = h('<div class="opts"></div>');
        GOALS.forEach(([id, t, ic]) => { const b = h(`<button class="opt row ${D.goal === id ? 'sel' : ''}" type="button"><span class="oi">${ic}</span>${t}</button>`); b.addEventListener('click', () => { D.goal = id; $$('.opt', o).forEach(x => x.classList.toggle('sel', x === b)); sndTap(); upd(); }); o.appendChild(b); });
        body.appendChild(o);
      } else if (st === 'level') {
        body.appendChild(h(ask('think', `${esc(TRACK(D.track).name)} konusunda ne kadar iyisin?`)));
        const o = h('<div class="opts"></div>');
        LEVELS.forEach(([t, d], k) => { const b = h(`<button class="opt row ${D.level === k ? 'sel' : ''}" type="button"><span class="lvl">${'▮'.repeat(k + 1)}${'▯'.repeat(3 - k)}</span><span><b>${t}</b><small>${d}</small></span></button>`); b.addEventListener('click', () => { D.level = k; $$('.opt', o).forEach(x => x.classList.toggle('sel', x === b)); sndTap(); }); o.appendChild(b); });
        body.appendChild(o);
      } else if (st === 'daily') {
        body.appendChild(h(ask('happy', 'Günlük hedefin ne olsun?')));
        const o = h('<div class="opts"></div>');
        DAILY.forEach(([xp, t, m]) => { const b = h(`<button class="opt row ${D.daily === xp ? 'sel' : ''}" type="button"><span style="flex:1"><b>${t}</b></span><span class="mute">${m} / gün · ${xp} XP</span></button>`); b.addEventListener('click', () => { D.daily = xp; $$('.opt', o).forEach(x => x.classList.toggle('sel', x === b)); sndTap(); }); o.appendChild(b); });
        body.appendChild(o);
        const r = h(`<label class="fl" style="margin-top:18px">Hatırlatma saati (uygulama açıldığında hatırlatırım)<input type="time" id="f-rem"></label>`);
        body.appendChild(r); const ti = $('#f-rem', r); ti.value = D.remind; ti.addEventListener('input', () => { D.remind = ti.value; });
      } else if (st === 'consent') {
        const f = h(`<div>${ask('think', 'Son adım: birkaç onay.')}
          <div class="kvkk"><b>Gizlilik özeti</b><ul><li>Hesabında adın, kullanıcı adın, avatarın, e-postan ve ilerlemen saklanır (Supabase, AB/Frankfurt).</li><li>Adın, kullanıcı adın, avatarın ve lig XP’n diğer kullanıcılara görünür; e-postan görünmez.</li><li>Reklam ya da analiz servisi yok.</li><li>Hesabını istediğin an Profil → Hesabım → Hesabımı sil ile tamamen silebilirsin.</li></ul></div>
          <label class="ck"><input type="checkbox" id="f-age"><span>13 yaşından büyüğüm; 18 yaşından küçüksem velimin izni var.</span></label>
          <label class="ck"><input type="checkbox" id="f-ok"><span><a class="link" style="min-height:0;padding:0" href="kosullar.html" target="_blank" rel="noopener">Kullanım koşullarını</a> ve <a class="link" style="min-height:0;padding:0" href="gizlilik.html" target="_blank" rel="noopener">gizlilik politikasını</a> okudum, kabul ediyorum.</span></label></div>`);
        body.appendChild(f);
        const a1 = $('#f-age', f), a2 = $('#f-ok', f); a1.checked = D.age; a2.checked = D.ok;
        a1.addEventListener('change', () => { D.age = a1.checked; upd(); }); a2.addEventListener('change', () => { D.ok = a2.checked; upd(); });
      }
      upd();
    }
    btn.addEventListener('click', async () => {
      if (!valid()) return;
      if (i < steps.length - 1) { i++; sndTap(); draw(); return; }
      btn.disabled = true;
      const id = opts.id;
      const acc = { id, name: D.name.trim(), username: D.username, avatar: D.avatar, goal: D.goal, level: D.level, created: Date.now(), pin: null, set: Object.assign(defSet(), { goal: D.daily, remind: D.remind, lang: SQ.lang || D.lang }), cloud: cloud ? { email: cloud.email, uid: cloud.uid, at: Date.now() } : undefined };
      let prog = defProg(); prog.track = D.track;
      prog = takeGuest(prog, true); prog.track = D.track;
      const skipN = D.level;
      TRACK(D.track).units.slice(0, skipN).forEach(u => u.lessons.forEach(l => { if (!prog.done[l.id]) prog.done[l.id] = { at: Date.now(), skipped: true }; }));
      ACC.list = ACC.list.filter(a => a.id !== id); ACC.list.push(acc); saveAcc(); ls.set(progKey(id), prog);
      try { localStorage.removeItem('codlab_draft'); } catch (e) { }
      ov.remove(); closeAll(); loadAccount(id); startApp();
      if (cloud && window.CLOUD) CLOUD.afterSignup().catch((e) => { if (e && e.taken) toast('Bu kullanıcı adı alınmış; Profil’den yenisini seç.'); });
      setTimeout(() => celebrate(`Hoş geldin, ${acc.name}!`, skipN ? `Seviyene göre ilk ${skipN} seviyeyi açtım. İstersen onları da tekrar edebilirsin.` : 'İlk dersin hazır. Haydi başlayalım!'), 300);
    });
    draw();
  }
  // Hesap silindikten sonra yerel veriyi temizle
  function forgetAccount() { if (P) { ls.del(progKey(P.id)); ACC.list = ACC.list.filter(a => a.id !== P.id); } ACC.cur = null; saveAcc(); closeAll(); P = null; welcome(); }

  /* =========================================================
     8. KİLİT EKRANI VE HESAP DEĞİŞTİRME
     ========================================================= */
  function lockScreen(acc, onOk) {
    let pin = '';
    const ov = h(`<div class="lock">${UI.avatar(acc.avatar, 96)}<h2>${esc(acc.name)}</h2><p class="sub">@${esc(acc.username)} · PIN kodunu gir</p><div class="dots"></div>
      <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button type="button" data-k="${k}">${k}</button>`).join('')}</div>
      <div class="lock-foot"><button class="link sw" type="button">${IC.users} Başka hesap</button><button class="link ok" type="button" hidden>Aç</button></div></div>`);
    document.body.appendChild(ov);
    const dots = () => { $('.dots', ov).innerHTML = Array.from({ length: Math.max(4, pin.length) }, (_, k) => `<i class="${k < pin.length ? 'on' : ''}"></i>`).join(''); $('.ok', ov).hidden = pin.length < 4; };
    const tryPin = async (final) => {
      if (pin.length < 4) return;
      if (await sha(pin) === acc.pin) { ov.remove(); onOk(); }
      else if (final || pin.length >= 6) { sndBad(); ov.classList.add('shake'); setTimeout(() => ov.classList.remove('shake'), 400); pin = ''; dots(); }
    };
    $('.pad', ov).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; sndTap();
      if (b.dataset.k === '⌫') pin = pin.slice(0, -1); else if (pin.length < 6) pin += b.dataset.k;
      dots(); tryPin(false);
    });
    $('.ok', ov).addEventListener('click', () => tryPin(true));
    $('.sw', ov).addEventListener('click', () => { ov.remove(); accountPicker(true); });
    dots();
  }
  function switchTo(acc) {
    const done = () => { $$('.auth, .onb').forEach(x => x.remove()); closeAll(); loadAccount(acc.id); startApp(); toast(`Merhaba ${esc(acc.name)}!`); };
    if (acc.pin) { closeAll(); lockScreen(acc, done); } else done();
  }
  function accountPicker(locked) {
    const box = h(`<div><h3 style="margin:0 0 10px">Hesaplar</h3><div class="acc-list"></div>${P ? '<button class="btn block ghost add" type="button" style="margin-top:12px">+ Yeni hesap oluştur</button><button class="btn block ghost out" type="button" style="margin-top:8px">' + IC.logout + ' Çıkış yap (karşılama ekranı)</button>' : '<button class="add" hidden></button>'}<button class="link imp" type="button" style="margin-top:12px">${IC.upload} Yedekten geri yükle</button></div>`);
    ACC.list.forEach(a => {
      const p = ls.get(progKey(a.id), {});
      const b = h(`<button class="acc ${a.id === ACC.cur && P ? 'cur' : ''}" type="button">${UI.avatar(a.avatar, 46)}<span><b>${esc(a.name)}</b><small>@${esc(a.username)} · ${p.xp || 0} XP${a.pin ? ' · PIN' : ''}${a.cloud ? ' · ' + I18('bulut') : ''}</small></span>${a.id === ACC.cur && P ? '<em>Açık</em>' : ''}</button>`);
      b.addEventListener('click', () => { if (a.id === ACC.cur && !locked && P) { s.close(); return; } s.close(); setTimeout(() => switchTo(a), 60); });
      $('.acc-list', box).appendChild(b);
    });
    const s = sheet(box);
    $('.add', box).addEventListener('click', () => { s.close(); if (!P) return; setTimeout(() => onboarding(false), 60); });
    $('.imp', box).addEventListener('click', () => { s.close(); setTimeout(() => importSheet(!P), 60); });
    const out = $('.out', box); out && out.addEventListener('click', () => { s.close(); setTimeout(logout, 60); });
  }

  /* =========================================================
     9. YEDEK (DIŞA / İÇE AKTARMA)
     ========================================================= */
  function backupObj() { return { app: 'quatro-sql-lab', v: 2, at: new Date().toISOString(), account: P, progress: S }; }
  function exportSheet() {
    const json = JSON.stringify(backupObj());
    const code = btoa(unescape(encodeURIComponent(json)));
    const box = h(`<div><h3 style="margin:0 0 6px">Yedek al</h3><p class="sub">Yedek dosyası; hesabını, avatarını ve tüm ilerlemeni içerir. Başka bir telefona taşımak ya da uygulamayı silmeden önce saklamak için kullan.</p>
      <div style="display:grid;gap:10px"><button class="btn dl" type="button">${IC.download} Yedek dosyasını indir</button><button class="btn ghost cp" type="button">${IC.copy} Yedek kodunu kopyala</button></div>
      <p class="sub" style="font-size:12px;margin-top:12px">PIN kodun yedekte şifrelenmiş hâlde durur. Yedek kodunu kimseyle paylaşma.</p></div>`);
    sheet(box);
    $('.dl', box).addEventListener('click', () => {
      try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = `codlab-yedek-${P.username}.json`; document.body.appendChild(a); a.click(); a.remove(); toast('Yedek indirildi.'); }
      catch (e) { toast('İndirme bu ortamda engellendi; kodu kopyala.'); }
    });
    $('.cp', box).addEventListener('click', () => copyText(code, 'Yedek kodu kopyalandı.'));
  }
  function importSheet(first) {
    const box = h(`<div><h3 style="margin:0 0 6px">Yedekten geri yükle</h3><p class="sub">Yedek dosyasını seç ya da yedek kodunu yapıştır.</p>
      <label class="btn ghost block file">${IC.upload} Dosya seç<input type="file" accept=".json,application/json" hidden></label>
      <label class="fl" style="margin-top:12px">Yedek kodu<textarea rows="3" placeholder="Kodu buraya yapıştır"></textarea></label>
      <button class="btn block go" type="button">Geri yükle</button><small class="err"></small></div>`);
    const s = sheet(box);
    const apply = (txt) => {
      let o; try { o = JSON.parse(txt.trim().startsWith('{') ? txt : decodeURIComponent(escape(atob(txt.trim())))); } catch (e) { $('.err', box).textContent = 'Yedek okunamadı. Dosyayı ya da kodu kontrol et.'; return; }
      if (!o || o.app !== 'quatro-sql-lab' || !o.account || !o.progress) { $('.err', box).textContent = 'Bu bir Codlab yedeği değil.'; return; }
      const acc = o.account; const ex = ACC.list.findIndex(a => a.id === acc.id);
      if (ex < 0 && ACC.list.some(a => a.username === acc.username)) acc.username = acc.username.slice(0, 16) + '_' + Math.floor(Math.random() * 90 + 10);
      if (ex >= 0) ACC.list[ex] = acc; else ACC.list.push(acc);
      saveAcc(); ls.set(progKey(acc.id), o.progress); s.close();
      setTimeout(() => { $$('.onb, .auth').forEach(x => x.remove()); switchTo(acc); }, 80);
    };
    $('input[type=file]', box).addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => apply(String(r.result)); r.readAsText(f); });
    $('.go', box).addEventListener('click', () => apply($('textarea', box).value));
  }

  /* =========================================================
     10. ÖĞREN
     ========================================================= */
  const allLessons = () => SQ.UNITS.flatMap(u => u.lessons.map(l => ({ u, l })));
  const greetText = () => { const hr = new Date().getHours(); return hr < 6 ? 'İyi geceler' : hr < 12 ? 'Günaydın' : hr < 18 ? 'İyi günler' : 'İyi akşamlar'; };
  function goalRing(pct) { return `<svg class="ring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="none" style="stroke:var(--track)" stroke-width="4.5"/><circle cx="18" cy="18" r="15" fill="none" stroke="url(#gr)" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="${(pct * 94.2).toFixed(1)} 94.2" transform="rotate(-90 18 18)"/><defs><linearGradient id="gr"><stop offset="0" stop-color="#7c5cff"/><stop offset="1" stop-color="#5ef2ff"/></linearGradient></defs></svg>`; }
  function nextLessonOf(id) { const list = trackLessons(id); return list.find(x => !S.done[x.l.id]) || null; }
  // ANA MENÜ: kurs seçimi, devam et, günlük hedef, görevler, lig
  function viewHome(v) {
    const goal = P.set.goal; const pct = Math.min(1, todayXp() / goal);
    const [rh, rm] = (P.set.remind || '20:00').split(':').map(Number); const hr = new Date().getHours();
    const remindNow = todayXp() === 0 && (hr > rh || (hr === rh && new Date().getMinutes() >= rm));
    const tr = curTrack(); const nx = nextLessonOf(tr.id);
    const w = h(`<div class="wrap">
      <div class="home-hero"><div><div class="kicker">${esc(greetText())}, ${esc(P.name)}</div><h1>Bugün ne kodluyoruz?</h1><p>${esc(LT(tr.story))}</p></div><div class="q3d"></div></div>
      ${remindNow ? `<div class="remind">${UI.mascot('sad', 46)}<span>Hatırlatma saatin geçti ve bugün henüz ders yapmadın. Serini korumak için bir ders yeter!</span></div>` : ''}
      <div class="cont-slot"></div>
      <div class="sec-title" style="margin-top:6px">Ne üzerinde çalışmak istersin?</div>
      <div class="ltiles"></div>
      <div class="card goal-strip">${goalRing(pct)}<div style="flex:1"><b>Günlük hedef: ${todayXp()} / ${goal} XP</b><span>${pct >= 1 ? 'Bugünkü hedef tamam!' : 'Bir ders ≈ 10–15 XP.'} · ${streakNow()} günlük seri</span></div></div>
      <div class="quests card"></div>
      <div class="mini-row"><button class="mini lg" type="button" style="--c:var(--gold)">${IC.trophy}<span><b>Haftalık lig</b><small>${window.CLOUD && CLOUD.user ? 'Sıralamanı gör' : 'Katıl ve yarış'}</small></span></button><button class="mini rv" type="button" style="--c:var(--sig)">${IC.target}<span><b>Hatalarım</b><small>${S.mistakes.length ? S.mistakes.length + ' soru bekliyor' : 'Hata yok'}</small></span></button></div></div>`);
    quatro($('.q3d', w), { size: 150, mood: 'happy' });
    if (nx) {
      const cb = h(`<button class="continue" type="button" style="--tc:${tr.color}"><span class="ci">${IC[tr.icon]}</span><span style="flex:1"><small>${esc(tr.name)} · ${esc(LT(nx.u.title))}</small><b>${esc(LT(nx.l.title))}</b></span>${IC.next}</button>`);
      cb.addEventListener('click', () => lessonIntro(nx.u, nx.l, false)); $('.cont-slot', w).appendChild(cb);
    }
    TRACK_IDS.forEach(id => { const t = TRACK(id); const b = h(`<button class="ltile ${S.track === id ? 'cur' : ''}" type="button" style="--tc:${t.color}"><span class="li">${IC[t.icon]}</span><b class="notr">${esc(t.name)}</b></button>`); b.addEventListener('click', () => { sndTap(); setTrack(id); go('learn'); }); $('.ltiles', w).appendChild(b); });
    questsCard($('.quests', w));
    $('.lg', w).addEventListener('click', () => go('league'));
    $('.rv', w).addEventListener('click', () => { if (!S.mistakes.length) return toast('Tekrar edilecek soru yok.'); startReview('mistakes'); });
    v.appendChild(w);
  }
  function questsCard(qb) {
    const q = quests();
    qb.innerHTML = `<div class="q-head"><b>Günlük görevler</b><span>${IC.chest}</span></div>`;
    q.items.forEach(it => {
      const Q = QUESTS[it.id], p = Math.min(it.p, Q.n), done = p >= Q.n;
      const row = h(`<div class="q-row"><div style="flex:1"><div class="q-t">${esc(Q.t)} <span>${p}/${Q.n}</span></div><div class="q-bar"><i style="width:${p / Q.n * 100}%"></i></div></div>${it.c ? `<span class="q-ok">${IC.check}</span>` : `<button class="btn small ${done ? '' : 'ghost'}" type="button" ${done ? '' : 'disabled'}>${IC.chip}${Q.g}</button>`}</div>`);
      const b = $('button', row);
      b && b.addEventListener('click', () => {
        it.c = true; S.qDone++; addGems(Q.g); sndWin(); toast(`+${Q.g} çip`);
        if (q.items.every(x => x.c) && !q.bonus) { q.bonus = true; save(); setTimeout(() => { addGems(25); celebrate('Tüm günlük görevler tamam!', 'Ödül sandığından 25 çip çıktı.'); }, 300); }
        save(); go(tab);
      });
      qb.appendChild(row);
    });
  }
  // ÖĞREN: seçili kursun devre hattı
  function viewLearn(v) {
    const tr = curTrack(); const list = trackLessons(tr.id);
    const firstOpen = list.findIndex(x => !S.done[x.l.id]);
    const w = h(`<div class="wrap"><div class="learn-head" style="--tc:${tr.color}"><span class="ti">${IC[tr.icon]}</span><div><b>${esc(LT(tr.title))}</b><small>${list.filter(x => S.done[x.l.id]).length}/${list.length} ders · ${S.trackXp[tr.id] || 0} XP</small></div><button class="btn small ghost switch" type="button">${IC.shuffle} Kurs</button></div>
      <div class="story-card">${UI.mascot('wink', 46)}<span>${esc(LT(tr.story))}</span></div>
      <div class="practice-row"></div></div>`);
    $('.switch', w).addEventListener('click', trackSheet);
    const pr = $('.practice-row', w);
    const mk = (ic, t, d, fn, dis) => { const b = h(`<button class="pr-card" type="button" ${dis ? 'disabled' : ''}><span>${ic}</span><b>${t}</b><small>${d}</small></button>`); b.addEventListener('click', fn); pr.appendChild(b); };
    const doneHere = list.some(x => S.done[x.l.id] && !S.done[x.l.id].skipped);
    mk(IC.target, 'Hatalarım', S.mistakes.length ? `${S.mistakes.length} soru bekliyor` : 'Hata yok', () => startReview('mistakes'), !S.mistakes.length);
    mk(IC.shuffle, 'Karışık tekrar', 'Bitirdiğin derslerden', () => startReview('mix'), !doneHere);
    if (tr.id === 'sql') { mk(IC.db, 'Veritabanları', `${SQ.WORLDS.length} dünya: okul, hastane, banka…`, () => go('term'), false); }
    else { mk(IC.rocket, 'Projeler', `${tr.units.length} mini proje`, () => go('labs'), false); mk(IC.term, 'Konsol', CON(tr.lang) ? 'Serbest ' + tr.name : 'Canlı önizleme', () => go('term'), false); }
    let idx = 0;
    tr.units.forEach((u, ui) => {
      const doneN = u.lessons.filter(l => S.done[l.id]).length; const uc = u.color || tr.color;
      const unitLocked = firstOpen !== -1 && list.findIndex(x => x.u === u) > firstOpen;
      const sec = h(`<section class="unit" style="--uc:${uc}"><div class="unit-head ${unitLocked ? 'locked' : ''}"><div><div class="no">${esc(I18('Seviye'))} ${ui + 1} · ${esc(I18(LVN[u.level !== undefined ? u.level : ui] || ''))} · ${doneN}/${u.lessons.length}</div><h2>${esc(LT(u.title))}</h2><p>${esc(LT(u.desc))}</p></div><button class="guide" type="button" aria-label="Rehber">${IC.book}<span>Rehber</span></button><div class="meter">${u.lessons.map(l => `<i class="${S.done[l.id] ? 'on' : ''}"></i>`).join('')}</div></div><div class="path"></div></section>`);
      $('.guide', sec).addEventListener('click', () => guidebook(u, ui));
      const rows = u.lessons.map(l => ({ l })); if (u.project) rows.push({ l: u.project, proj: true });
      rows.forEach(({ l, proj }, k) => {
        const i = proj ? -1 : idx++;
        const allDone = doneN === u.lessons.length;
        let state = proj ? (S.projDone[l.id] ? 'done' : allDone ? 'open' : 'locked') : S.done[l.id] ? 'done' : (i === firstOpen ? 'cur' : (firstOpen !== -1 && i > firstOpen ? 'locked' : 'done'));
        const steps = l.ex.length + (!proj && tr.id === 'sql' ? 2 : 0);
        const row = h(`<div class="ln ${state} ${proj ? 'proj' : ''} ${k === 0 ? 'first' : ''} ${k === rows.length - 1 ? 'last' : ''}"><div class="rail"><span class="pin">${state === 'done' ? IC.check : state === 'locked' ? '' : proj ? IC.rocket : ''}</span></div>
          <button class="lcard" type="button"><span class="lt"><small>${proj ? I18('Proje') : I18('Ders') + ' ' + (k + 1)} · ${steps} ${I18('adım')}</small><b>${esc(LT(l.title))}</b></span>${state === 'cur' ? `<span class="go-pill">${IC.play}${I18('Başla')}</span>` : state === 'done' ? `<span class="st">${S.done[l.id] && S.done[l.id].acc !== undefined ? pct(S.done[l.id].acc) : '✓'}</span>` : state === 'locked' ? IC.lock : proj ? `<span class="go-pill" style="background:var(--gold)">${IC.rocket}</span>` : IC.next}</button></div>`);
        $('.lcard', row).addEventListener('click', () => { if (state === 'locked') { toast(proj ? 'Projeyi açmak için seviyenin derslerini bitir.' : 'Önce önceki dersleri bitir.'); return; } if (proj) startProject(u, l); else lessonIntro(u, l, state === 'done'); });
        $('.path', sec).appendChild(row);
      });
      if (doneN === u.lessons.length) $('.path', sec).appendChild(h(`<div class="unit-done">${IC.crown}<span>Seviye tamamlandı</span></div>`));
      w.appendChild(sec);
    });
    if (firstOpen === -1) w.appendChild(h(`<div class="card" style="text-align:center">${UI.mascot('cheer', 90)}<h3>Bu dilin tüm seviyeleri tamam!</h3><p class="sub">Profil sekmesinde sertifikan seni bekliyor. Başka bir kursa geçmeye ne dersin?</p></div>`));
    v.appendChild(w);
    const cur = $('.ln.cur', v); if (cur) setTimeout(() => cur.scrollIntoView({ block: 'center' }), 60);
  }
  function lessonIntro(u, l, done) {
    const tr = curTrack(); const n = l.ex.filter(e => e.t !== 'info').length; const d = S.done[l.id]; const uc = u.color || tr.color;
    const extra = tr.id === 'sql' ? 2 : 0;
    const box = h(`<div style="--uc:${uc}"><div class="li-head"><span class="li-ic" style="background:${uc}">${IC[tr.icon]}</span><div><small>${esc(LT(u.title))}</small><h3>${esc(LT(l.title))}</h3></div></div>
      ${l.story ? `<div class="li-story">${UI.mascot('happy', 44)}<span>${esc(LT(l.story))}</span></div>` : ''}
      <p class="sub">${l.ex.length + extra} adım · ${n + extra} soru${done ? ` · ${d && d.skipped ? 'seviyene göre geçildi' : 'tamamlandı' + (d && d.acc !== undefined ? `, doğruluk ${pct(d.acc)}` : '')}` : ''}</p>
      <div style="display:grid;gap:10px"><button class="btn block go" type="button">${done ? 'Pratik yap (+5 XP, enerji harcamaz)' : 'Derse başla (+10 XP)'}</button><button class="btn block ghost gb" type="button">${IC.book} Ünite rehberi</button></div></div>`);
    const s = sheet(box);
    $('.go', box).addEventListener('click', () => { s.close(); setTimeout(() => startLesson(u, l), 60); });
    $('.gb', box).addEventListener('click', () => { s.close(); setTimeout(() => guidebook(u, tr.units.indexOf(u)), 60); });
  }
  function guidebook(u, ui) {
    const tr = curTrack(); const lang = tr.lang; const hx = (c) => lang === 'sql' ? hl(c) : UI.hlLang(c, lang);
    const cards = u.lessons.flatMap(l => l.ex.filter(e => e.t === 'info').map(e => ({ l, e })));
    const key = u.lessons.flatMap(l => l.ex.filter(e => e.t === 'write' || e.t === 'code').slice(0, 1).map(e => ({ l, e })));
    const box = h(`<div><div class="gb-hero" style="--uc:${u.color || tr.color}"><small>Seviye ${ui + 1} rehberi</small><h2>${esc(LT(u.title))}</h2><p>${esc(LT(u.desc))}</p></div>
      ${cards.map(({ e }) => `<div class="gb-card"><h4>${esc(LT(e.title))}</h4><div>${LT(e.body)}</div>${e.code ? `<pre class="codeblock">${hx(e.code)}</pre>` : ''}</div>`).join('')}
      <h4 style="margin:18px 0 8px">Örnek çözümler</h4>${key.map(({ l, e }) => `<div class="gb-card"><small class="mute">${esc(LT(l.title))}</small><p style="margin:4px 0 0">${LT(e.q)}</p><pre class="codeblock">${hx(lang === 'sql' ? UI.format(e.sol) : e.sol)}</pre></div>`).join('')}</div>`);
    page('Rehber', box);
  }

  /* =========================================================
     11. DERS MOTORU
     ========================================================= */
  const allUnitsAll = () => TRACK_IDS.flatMap(id => TRACK(id).units.map(u => ({ u, tr: TRACK(id) })));
  function startReview(kind) {
    const byId = {}; allUnitsAll().forEach(({ u, tr }) => u.lessons.forEach(l => { byId[l.id] = { u, l, tr }; }));
    const trId = curTrack().id;
    let ex = [];
    if (kind === 'mistakes') ex = S.mistakes.slice(-10).map(m => byId[m.l] && byId[m.l].l.ex[m.i] ? { e: byId[m.l].l.ex[m.i], ref: m, lang: byId[m.l].tr.lang } : null).filter(Boolean);
    else { const done = Object.keys(S.done).filter(k => byId[k] && byId[k].tr.id === trId && !S.done[k].skipped); const pool = done.flatMap(k => byId[k].l.ex.map((e, i) => ({ e, ref: { l: k, i }, lang: byId[k].tr.lang })).filter(x => x.e.t !== 'info' && x.e.t !== 'dml')); ex = shuffle(pool).slice(0, 8); }
    if (!ex.length) return toast('Tekrar edilecek soru yok.');
    const u = { id: 'rev', title: kind === 'mistakes' ? 'Hatalarım' : 'Karışık tekrar', color: kind === 'mistakes' ? '#ff7a45' : '#a78bfa', lessons: [] };
    const l = { id: 'rev', title: u.title, ex: ex.map(x => x.e), refs: ex.map(x => x.ref), langs: ex.map(x => x.lang) };
    startLesson(u, l, kind);
  }
  // Misafir: her dilde ilk 3 ders serbest; projeler, lablar ve lig hesap ister
  const FREE_N = 3;
  const freeLesson = (id) => trackLessons(curTrack().id).findIndex(x => x.l.id === id) < FREE_N;
  function startLesson(u, l, review) {
    if (isGuest() && review !== 'mistakes' && review !== 'mixed' && (review === 'project' || !freeLesson(l.id))) { requireAccount(); return; }
    refill();
    const tr = curTrack();
    const practice = !!S.done[l.id] || !!review;
    if (!practice && S.hearts <= 0) { noHearts(); return; }
    let ex = l.ex.slice();
    const L = { u, l, review, tr, lang: tr.lang, ex, queue: ex.map((e, i) => ({ e, i })), solved: 0, total: ex.length, mistakes: 0, practice, t0: Date.now(), cur: null, combo: 0, maxCombo: 0, hints: 0 };
    const ov = h(`<div class="lesson" style="--c:${u.color || tr.color}"><div class="l-top"><button class="x" aria-label="Dersi kapat">${IC.x}</button><div class="steps">${ex.map(() => '<i></i>').join('')}</div><span class="combo" hidden></span><span class="en-slot">${energyHTML(S.hearts, practice)}</span></div><div class="l-body"></div><div class="l-foot"><div class="in"><button class="btn block" disabled>Kontrol et</button></div></div></div>`);
    document.body.appendChild(ov);
    L.ov = ov; L.body = $('.l-body', ov); L.btn = $('.l-foot .btn', ov);
    pushLayer(() => { ov.remove(); $$('.fb').forEach(x => x.remove()); go(tab); });
    $('.x', ov).addEventListener('click', () => {
      if (L.solved > 0 && L.solved < L.total) confirmSheet('Dersten çıkılsın mı?', 'Bu dersteki ilerlemen kaybolur.', 'Çık', true, () => setTimeout(closeTop, 60));
      else closeTop();
    });
    L.btn.addEventListener('click', () => onCheck(L));
    nextEx(L);
  }
  function noHearts() {
    const m = Math.max(1, Math.ceil((HEART_MS - (Date.now() - S.heartTs)) / 60e3));
    const box = h(`<div style="text-align:center">${UI.mascot('sad', 100)}<h2>Enerjin bitti</h2><p class="sub">Yeni enerji hücresi ${m} dakika içinde dolar. Bitirdiğin bir dersi ya da “Hatalarım”ı tekrar ederek de enerji kazanırsın (pratik enerji harcamaz).</p><div style="display:grid;gap:10px"><button class="btn shop-b" type="button">${IC.chip} 40 çiple doldur</button><button class="btn ghost ok" type="button">Tamam</button></div></div>`);
    const s = sheet(box); $('.ok', box).addEventListener('click', s.close);
    $('.shop-b', box).addEventListener('click', () => { if (S.gems < 40) return toast('Yeterli çipin yok.'); S.gems -= 40; S.hearts = 5; S.heartTs = Date.now(); save(); renderTop(); s.close(); toast('Enerji doldu!'); });
  }
  function setProgress(L) {
    const st = $$('.steps i', L.ov); st.forEach((x, k) => { x.classList.toggle('on', k < L.solved); x.classList.toggle('now', k === L.solved && L.solved < L.total); });
    $('.en-slot', L.ov).innerHTML = energyHTML(S.hearts, L.practice);
    const c = $('.combo', L.ov); if (L.combo >= 3) { c.hidden = false; c.textContent = `${L.combo}× seri`; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } else c.hidden = true;
  }
  const PRAISE = ['Harika!', 'Süper!', 'Tam isabet!', 'Mükemmel!', 'Aynen böyle!', 'Çok iyi!', 'Derlendi, çalıştı!', 'Kusursuz!'];
  const exLang = (L) => (L.l.langs && L.l.langs[L.cur.i]) || L.lang;
  const hlx = (code, lang) => lang === 'sql' ? hl(code) : UI.hlLang(code, lang);
  function nextEx(L) {
    setProgress(L);
    if (!L.queue.length) return finish(L);
    const item = L.queue.shift(); L.cur = item;
    const e = item.e; const B = L.body; window.__cx = { e, L }; B.innerHTML = ''; B.scrollTop = 0; const lang = exLang(L);
    L.btn.disabled = true; L.btn.textContent = 'Kontrol et'; L.answer = null; L.usedHint = false;
    const KIND = { info: 'YENİ KAVRAM', mc: 'SEÇ', fill: 'BOŞLUĞU DOLDUR', build: 'SORGUYU KUR', write: 'SORGUYU YAZ', count: 'TAHMİN ET', dml: 'VERİYİ DEĞİŞTİR', order: 'SIRALA', code: CON(lang) ? 'KODU YAZ' : lang === 'css' ? 'STİLİ YAZ' : 'KODU YAZ' };
    B.appendChild(h(`<div class="kind">${KIND[e.t]}${e.extra ? ' · ' + I18('EK PRATİK') : ''}${item.retry ? ' · TEKRAR' : ''}</div>`));
    if (e.t === 'info') {
      B.appendChild(h(`<div class="info-wrap"><div class="info-m">${UI.mascot('happy', 60)}</div><div class="info-card"><h3>${esc(LT(e.title))}</h3><div>${LT(e.body)}</div>${e.code ? `<pre class="codeblock">${hlx(e.code, lang)}</pre>` : ''}</div></div>`));
      if (e.code && lang === 'sql' && /^\s*select/i.test(e.code)) {
        const tb = h(`<button class="btn small ghost" type="button" style="margin-top:12px">${IC.play} Örneği çalıştır</button>`); const out = h('<div></div>');
        tb.addEventListener('click', () => { const db = e.world ? SQ.openWorld(e.world) : SQ.newDB(); out.innerHTML = resultHTML(SQ.run(db, e.code.split(/\n\n/)[0]), 8); db.close(); });
        B.append(tb, out);
      } else if (e.code && (lang === 'html' || lang === 'css')) {
        const pv = h(`<div class="preview-wrap"><div class="preview-bar"><i></i><i></i><i></i><span>${I18('Önizleme')}</span></div><iframe class="preview" title="Önizleme"></iframe></div>`);
        B.appendChild(pv); const isHtml = /^\s*</.test(e.code); CODE.preview($('iframe', pv), isHtml ? 'html' : 'css', isHtml ? e.code : e.code, isHtml ? '' : '<h1>QuaTro Kafe</h1><p class="fiyat">Latte 75 TL</p><div class="kart"><h2>Latte</h2><p>Taze</p><a class="btn" href="#">Sipariş</a></div>');
      } else if (e.code && CON(lang)) {
        const tb = h(`<button class="btn small ghost" type="button" style="margin-top:12px">${IC.play} Örneği çalıştır</button>`); const out = h('<div></div>');
        tb.addEventListener('click', async () => { out.innerHTML = '<div class="running">…</div>'; const r = await CODE.run(lang, e.code, []); out.innerHTML = consoleHTML(r); });
        B.append(tb, out);
      }
      L.btn.disabled = false; L.btn.textContent = 'Devam';
    } else if (e.t === 'mc' || e.t === 'count') {
      let opts = e.opts;
      if (e.t === 'count') {
        const db = e.world ? SQ.openWorld(e.world) : SQ.newDB(); const n = SQ.run(db, e.code).rows.length; db.close();
        const set = new Set([n]); const cand = [n + 1, n - 1, n + 2, n * 2, n + 5, Math.max(0, n - 3), n + 10, Math.round(n / 2)];
        for (const c of shuffle(cand)) { if (c >= 0 && set.size < 4) set.add(c); }
        opts = shuffle([...set]).map(String); L.correct = opts.indexOf(String(n));
      } else L.correct = e.a;
      B.appendChild(h(`<div class="qtext">${LT(e.q)}</div>`));
      if (e.code) B.appendChild(h(`<pre class="codeblock" style="margin:0 0 16px">${hlx(e.code, lang)}</pre>`));
      const o = h('<div class="opts"></div>');
      const optHTML = (t) => { const v = LT(t); return lang !== 'sql' && typeof t === 'string' && /[<>]|^[\w.#:-]+\(?/.test(t) && !/<code|<b>/.test(t) ? `<code class="qopt">${esc(v)}</code>` : v; };
      opts.forEach((t, i) => { const b = h(`<button class="opt" type="button"><span class="key">${i + 1}</span><span>${optHTML(t)}</span></button>`); b.addEventListener('click', () => { $$('.opt', o).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); L.answer = i; L.btn.disabled = false; sndTap(); }); o.appendChild(b); });
      L.opts = opts.map(optHTML); B.appendChild(o);
    } else if (e.t === 'fill') {
      B.appendChild(h(`<div class="qtext">${LT(e.q)}</div>`));
      const pre = h(`<pre class="codeblock" style="margin:0 0 18px"></pre>`);
      const draw = (v) => { pre.innerHTML = e.code.split('___').map(c => hlx(c, lang)).join(`<span class="blank">${v ? esc(v) : '&nbsp;'}</span>`); };
      draw(''); B.appendChild(pre);
      const tl = h('<div class="tiles"></div>');
      e.opts.forEach((t, i) => { const b = h(`<button class="tile" type="button">${esc(t)}</button>`); b.addEventListener('click', () => { $$('.tile', tl).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); L.answer = i; draw(t); L.btn.disabled = false; sndTap(); }); tl.appendChild(b); });
      B.appendChild(tl);
    } else if (e.t === 'build') {
      B.appendChild(h(`<div class="qtext">${LT(e.q)}</div>`));
      const line = h('<div class="answer-line" aria-label="Cevap"></div>'), bank = h('<div class="tiles" style="justify-content:center"></div>');
      const picked = []; const toks = shuffle(e.tokens.concat(e.extra || []).map((t, i) => ({ t, i })));
      const redraw = () => { line.innerHTML = ''; picked.forEach((p, k) => { const b = h(`<button class="tile" type="button">${esc(p.t)}</button>`); b.addEventListener('click', () => { picked.splice(k, 1); p.btn.classList.remove('used'); redraw(); }); line.appendChild(b); }); L.answer = picked.map(p => p.t); L.btn.disabled = !picked.length; };
      toks.forEach(p => { const b = h(`<button class="tile" type="button">${esc(p.t)}</button>`); p.btn = b; b.addEventListener('click', () => { if (b.classList.contains('used')) return; b.classList.add('used'); picked.push(p); redraw(); sndTap(); }); bank.appendChild(b); });
      B.append(line, bank);
    } else if (e.t === 'order') {
      B.appendChild(h(`<div class="qtext">${LT(e.q)}</div>`));
      const list = h(`<div class="order-list" data-empty="${esc(I18('Satırlara sırayla dokun.'))}"></div>`), bank = h('<div class="order-bank"></div>');
      let lines = shuffle(e.lines.map((t, k) => ({ t, k }))); let g = 0; while (lines.every((x, k) => x.k === k) && g++ < 5) lines = shuffle(lines);
      const picked = [];
      const redraw = () => { list.innerHTML = ''; picked.forEach((p, k) => { const b = h(`<button class="oline" type="button"><i>${k + 1}</i><span>${hlx(p.t, lang)}</span></button>`); b.addEventListener('click', () => { picked.splice(k, 1); p.btn.classList.remove('used'); redraw(); }); list.appendChild(b); }); L.answer = picked.map(p => p.t); L.btn.disabled = picked.length !== e.lines.length; };
      lines.forEach(p => { const b = h(`<button class="oline" type="button"><i>+</i><span>${hlx(p.t, lang)}</span></button>`); p.btn = b; b.addEventListener('click', () => { b.classList.add('used'); picked.push(p); redraw(); sndTap(); }); bank.appendChild(b); });
      B.append(list, bank);
    } else if (e.t === 'code') {
      codeExercise(L, e, lang);
    } else if (e.t === 'write' || e.t === 'dml') {
      B.appendChild(h(`<div class="qtext">${LT(e.q)}</div>`));
      const host = h('<div></div>'); B.appendChild(host);
      const out = h('<div></div>');
      const ed = editor(host, e.starter || '', { onChange: (v) => { L.btn.disabled = !v.trim(); }, onRun: () => run() });
      const tools = h(`<div class="ed-tools"><button class="btn small sig" type="button">${IC.play} Çalıştır</button><button class="btn small ghost" type="button">${IC.eye} Beklenen</button><button class="btn small ghost" type="button">${IC.bulb} İpucu</button><button class="btn small ghost" type="button">${IC.table} Şema</button></div>`);
      const hintBox = h('<div></div>');
      const run = async () => {
        out.innerHTML = '<div class="running">…</div>';
        const rs = await SQ.W.fresh(e.t === 'dml' ? [ed.get(), e.verify] : [ed.get()], e.world);
        const r = rs[0]; let extra = '';
        if (e.t === 'dml' && r.ok) extra = resultHTML(rs[1], 20, 'Kontrol: ' + e.verify.slice(0, 40));
        out.innerHTML = resultHTML(r, 50, 'Senin sonucun') + extra;
      };
      const bs = $$('button', tools);
      bs[0].addEventListener('click', run);
      bs[1].addEventListener('click', () => {
        const db = SQ.openWorld(e.world); let r;
        if (e.t === 'dml') { SQ.run(db, e.sol); r = SQ.run(db, e.verify); } else r = SQ.run(db, e.sol);
        db.close(); out.innerHTML = resultHTML(r, 6, 'Beklenen çıktı') + `<p class="sub" style="font-size:12px;margin:6px 0 0">Aynı satırları üreten bir sorgu yaz. Sütun adları farklı olabilir.</p>`;
      });
      bs[2].addEventListener('click', () => { L.usedHint = true; L.hints++; hintBox.innerHTML = `<div class="hintbox">${IC.bulb}<div><b>Sorgunun iskeleti</b><pre class="codeblock">${hl(UI.skeleton(UI.format(e.sol)))}</pre></div></div>`; });
      bs[3].addEventListener('click', () => { const wd = e.world || 'hr'; const db = schemaDbFor(wd); schemaSheet(db, wd); });
      B.append(tools, hintBox, out);
      L.ed = ed; L.btn.disabled = !ed.get().trim();
    }
  }
  // HTML / CSS / Python kod alıştırması
  let L0 = null;
  function consoleHTML(r, title) {
    const body = r ? esc(r.console || r.out || '') : '';
    const lg = (L0 && L0.lang) || curTrack().lang; const err = r && !r.ok ? `<span class="err">${esc(r.timeout ? r.error : lg === 'python' ? CODE.pyError(r.error) : String(r.error || ''))}</span>` : '';
    return `<div class="console"><div class="cb"><span>${esc(I18(title || 'Çıktı'))}</span><span>${r && r.ok ? '✓' : r ? '✗' : ''}</span></div><pre>${body || (err ? '' : `<span class="dimc">${esc(I18('(çıktı yok)'))}</span>`)}${err}</pre></div>`;
  }
  function codeExercise(L, e, lang) {
    const B = L.body;
    B.appendChild(h(`<div class="qtext">${LT(e.q)}</div>`));
    if (lang === 'css' && e.html) B.appendChild(h(`<details class="html-ref"><summary>${esc(I18('HTML işaretlemesini göster'))}</summary><pre class="codeblock" style="margin-top:0">${UI.hlLang(e.html.replace(/></g, '>\n<'), 'html')}</pre></details>`));
    const host = h('<div></div>'); B.appendChild(host);
    const out = h('<div></div>'); const hintBox = h('<div></div>');
    let pv = null, timer = null, inputsBox = null;
    const refresh = () => { if (!pv) return; clearTimeout(timer); timer = setTimeout(() => CODE.preview($('iframe', pv), lang, ed.get(), e.html), 250); };
    const ed = editor(host, e.starter || '', { lang, min: 120, onChange: (v) => { L.btn.disabled = !v.trim(); refresh(); }, onRun: () => run() });
    const tools = h(`<div class="ed-tools">${CON(lang) ? `<button class="btn small sig run" type="button">${IC.play} Çalıştır</button>` : ''}<button class="btn small ghost hb" type="button">${IC.bulb} İpucu</button><button class="btn small ghost sb" type="button">${IC.eye} Çözümü gör</button>${e.starter ? `<button class="btn small ghost rs" type="button">${IC.reset} Baştan</button>` : ''}</div>`);
    B.append(tools);
    if (CON(lang)) {
      const ins = (e.runs && e.runs[0]) || [];
      inputsBox = h(`<div class="inputs" ${ins.length ? '' : 'hidden'}><label>${esc(I18(lang === 'js' ? 'Girdiler (her satır bir prompt())' : lang === 'cs' ? 'Girdiler (her satır bir Console.ReadLine())' : 'Girdiler (her satır bir input())'))}</label><textarea spellcheck="false" autocapitalize="off">${esc(ins.join('\n'))}</textarea></div>`);
      B.appendChild(inputsBox);
      if (/input\s*\(/.test(e.sol)) inputsBox.hidden = false;
    } else {
      pv = h(`<div class="preview-wrap"><div class="preview-bar"><i></i><i></i><i></i><span>${esc(I18('Canlı önizleme'))}</span></div><iframe class="preview" title="Önizleme"></iframe></div>`);
      B.appendChild(pv); CODE.preview($('iframe', pv), lang, ed.get(), e.html);
    }
    B.append(hintBox, out);
    const run = async () => {
      if (!CON(lang)) return refresh();
      out.innerHTML = '<div class="running">…</div>';
      const inputs = inputsBox ? $('textarea', inputsBox).value.split('\n').filter((x, k, a) => k < a.length - 1 || x !== '') : [];
      const r = await CODE.run(lang, ed.get(), inputs); S.codeRuns = (S.codeRuns || 0) + 1; quest('runs', 1); save();
      out.innerHTML = consoleHTML(r);
    };
    const rb = $('.run', tools); rb && rb.addEventListener('click', run);
    $('.hb', tools).addEventListener('click', () => {
      L.usedHint = true; L.hints++;
      const skel = CON(lang) ? e.sol.split('\n').map(x => x.replace(/(["'])(?:(?!\1).)*\1/g, '"…"').replace(/(=\s*)[^=\n].*$/, (m, a) => /\b(def|for|foreach|while|if|elif|else|function|class|static|switch|try|catch|return)\b|^\s*[{}]\s*$/.test(x) ? m : a + '…')).join('\n') : lang === 'css' ? e.sol.replace(/:\s*[^;{}]+;/g, ': …;') : e.sol.replace(/>([^<]+)</g, '>…<').replace(/="[^"]*"/g, '="…"');
      hintBox.innerHTML = `<div class="hintbox">${IC.bulb}<div><b>${esc(I18('İskelet'))}</b><pre class="codeblock">${hlx(skel, lang)}</pre></div></div>`;
    });
    $('.sb', tools).addEventListener('click', () => confirmSheet(I18('Çözüm gösterilsin mi?'), I18('Çözümü görürsen bu soru doğru sayılmaz ama yanlış da sayılmaz; tekrar etmen için sona eklenir.'), I18('Göster'), false, () => {
      L.usedHint = true; L.hints++; L.peeked = true;
      hintBox.innerHTML = `<div class="hintbox">${IC.eye}<div><b>${esc(I18('Örnek çözüm'))}</b><pre class="codeblock">${hlx(e.sol, lang)}</pre><button class="btn small ghost use" type="button" style="margin-top:8px">${IC.copy} ${esc(I18('Editöre koy'))}</button></div></div>`;
      $('.use', hintBox).addEventListener('click', () => ed.set(e.sol));
    }));
    const rs = $('.rs', tools); rs && rs.addEventListener('click', () => ed.set(e.starter || ''));
    L.ed = ed; L.btn.disabled = !ed.get().trim();
  }
  async function onCheck(L) {
    if (L.busy) return;
    const e = L.cur.e; const lang = exLang(L);
    if (e.t === 'info') { L.solved++; return nextEx(L); }
    let ok = false, msg = '', sol = '', extraHTML = '';
    if (e.t === 'mc' || e.t === 'count') { ok = L.answer === L.correct; const why = e.why ? LT(e.why) : ''; msg = ok ? why : `Doğru cevap: <b>${(L.opts || e.opts)[L.correct]}</b>. ${why}`; }
    else if (e.t === 'fill') { ok = L.answer === e.a; const why = e.why ? LT(e.why) : ''; msg = ok ? why : `Doğru cevap: <code>${esc(e.opts[e.a])}</code>. ${why}`; }
    else if (e.t === 'order') { ok = L.answer.join('\n') === e.lines.join('\n'); if (!ok) { sol = e.lines.join('\n'); msg = 'Doğru sıralama:'; } }
    else if (e.t === 'build') {
      const n = (a) => a.join(' ').toLowerCase().replace(/\s+,/g, ',').replace(/\s+/g, ' ').trim();
      ok = n(L.answer) === n(e.tokens);
      if (!ok) { const c = SQ.check(L.answer.join(' '), e.sol); ok = c.ok; }
      if (!ok) { sol = e.tokens.join(' ').replace(/ ,/g, ','); msg = 'Doğru sıralama:'; }
    } else if (e.t === 'write') { L.busy = true; L.btn.disabled = true; const c = await SQ.checkAsync(L.ed.get(), e.sol, e.world); L.busy = false; ok = c.ok; msg = SQ.whyText(c); if (!ok) sol = UI.format(e.sol); }
    else if (e.t === 'dml') { L.busy = true; L.btn.disabled = true; const c = await SQ.checkDMLAsync(L.ed.get(), e.sol, e.verify, e.world); L.busy = false; ok = c.ok; msg = ok ? `${c.user.changes} satır etkilendi.` : (c.why === 'error' ? SQ.whyText(c) : 'Sonuç beklenenle aynı değil.'); if (!ok) sol = e.sol; }
    else if (e.t === 'code') {
      L.busy = true; L.btn.disabled = true; L.btn.textContent = '…';
      const code = L.ed.get(); let c;
      try { c = lang === 'html' ? CODE.checkHTML(code, e) : lang === 'css' ? await CODE.checkCSS(code, e) : await CODE.checkRun(lang, code, e); } catch (x) { c = { ok: false, msg: String(x) }; }
      L.busy = false; L.btn.textContent = 'Kontrol et';
      ok = c.ok; msg = c.msg || '';
      if (CON(lang)) { S.codeRuns = (S.codeRuns || 0) + 1; if (c.run) { const o = $('.l-body > div:last-child', L.ov); if (o) o.innerHTML = consoleHTML(c.run); } if (!ok && c.want !== undefined && c.run) extraHTML = `<div class="diffbox"><div><b>${esc(I18('Senin çıktın'))}</b><pre>${esc(c.run.out || '')}</pre></div><div><b>${esc(I18('Beklenen'))}</b><pre>${esc(c.want)}</pre></div></div>`; }
      if (ok && L.peeked) { ok = false; L.noPenalty = true; msg = I18('Çözümü gördüğün için bu soru doğru sayılmadı. Sona ekledim; bir de kendin yaz!'); L.peeked = false; L.peekRetry = true; }
    }
    S.answered++;
    const ref = L.l.refs ? L.l.refs[L.cur.i] : { l: L.l.id, i: L.cur.i };
    const counts = !e.extra && !L.l.project;
    if (ok) {
      L.solved++; S.correct++; L.combo++; L.maxCombo = Math.max(L.maxCombo, L.combo); S.bestCombo = Math.max(S.bestCombo, L.combo); sndOk();
      quest('combo', L.combo); if (e.t === 'write' || e.t === 'dml' || e.t === 'code') quest('write', 1);
      if (L.review === 'mistakes' || L.cur.retry) S.mistakes = S.mistakes.filter(m => !(m.l === ref.l && m.i === ref.i));
      if (!msg || msg === 'Doğru!') msg = '';
    } else {
      L.codeFail = L.codeFail || new Set();
      const penal = !L.noPenalty && !(e.t === 'code' && L.codeFail.has(L.cur.i)); L.noPenalty = false;
      if (e.t === 'code') L.codeFail.add(L.cur.i);
      if (penal) L.mistakes++; L.combo = 0; sndBad();
      L.wrong = L.wrong || new Set(); L.wrong.add(L.cur.i);
      if (counts && L.review !== 'quiz' && !S.mistakes.some(m => m.l === ref.l && m.i === ref.i)) S.mistakes.push(ref);
      if (S.mistakes.length > 40) S.mistakes.shift();
      if (!L.practice && penal) { S.hearts = Math.max(0, S.hearts - 1); if (S.hearts === 4) S.heartTs = Date.now(); renderTop(); }
      L.queue.push({ e, i: L.cur.i, retry: true });
    }
    save(); setProgress(L);
    const title = ok ? PRAISE[Math.floor(Math.random() * PRAISE.length)] : 'Henüz değil';
    const fb = h(`<div class="fb ${ok ? 'good' : 'bad'}" role="alert"><div class="in"><div class="fb-row">${UI.mascot(ok ? (L.combo >= 3 ? 'cheer' : 'happy') : 'sad', 54)}<div style="flex:1"><h4>${esc(title)}</h4>${msg ? `<p>${msg}</p>` : ''}</div></div>${extraHTML}${sol ? `<pre class="codeblock" style="margin:0 0 12px">${hlx(sol, lang)}</pre>` : ''}<button class="btn" type="button">${ok ? 'Devam' : e.t === 'code' ? I18('Düzeltip tekrar dene') : 'Devam'}</button></div></div>`);
    document.body.appendChild(fb);
    L.btn.disabled = true;
    // Kod sorusunda yanlışta aynı soruda kalıp düzeltmeye izin ver (sorudan çıkmadan)
    if (!ok && e.t === 'code' && !L.peekRetry) {
      $('.btn', fb).addEventListener('click', () => { fb.remove(); if (!L.practice && S.hearts <= 0) return failLesson(L); L.queue.pop(); L.cur.retry = true; L.btn.disabled = !L.ed.get().trim(); });
    } else { L.peekRetry = false; $('.btn', fb).addEventListener('click', () => { fb.remove(); if (!L.practice && S.hearts <= 0) return failLesson(L); nextEx(L); }); }
    $('.btn', fb).focus({ preventScroll: true });
  }
  function endBtn(L, txt) { const nb = L.btn.cloneNode(true); L.btn.replaceWith(nb); L.btn = nb; nb.disabled = false; nb.textContent = txt; nb.addEventListener('click', closeTop); nb.focus({ preventScroll: true }); }
  function failLesson(L) {
    L.body.innerHTML = `<div class="done-screen">${UI.mascot('sad', 120)}<div class="big" style="color:var(--bad)">Enerjin bitti</div><p class="sub">Enerji hücreleri 20 dakikada bir dolar. Mağazadan çiple doldurabilir ya da bitirdiğin dersleri tekrar ederek enerji kazanabilirsin. Yanlış yaptığın sorular “Hatalarım”a eklendi.</p></div>`;
    endBtn(L, 'Yola dön');
  }
  function finish(L) {
    const secs = Math.round((Date.now() - L.t0) / 1000);
    const graded = L.ex.filter(e => e.t !== 'info').length;
    const acc = Math.round(Math.max(0, graded - L.mistakes) / Math.max(1, graded) * 100);
    const comboBonus = Math.floor(L.maxCombo / 5) * 2;
    let xp = L.practice ? 5 : 10 + (L.mistakes === 0 ? 5 : 0); xp += comboBonus;
    let gems = L.practice ? 2 : 5 + (L.mistakes === 0 ? 5 : 0);
    let quizScore = null;
    if (L.l.project) { const first = !S.projDone[L.l.id]; xp = first ? 25 + (L.mistakes === 0 ? 10 : 0) : 8; gems = first ? 30 : 3; S.projDone[L.l.id] = { at: Date.now(), acc }; quest('lab', 1); }
    const wasNew = !L.practice;
    if (wasNew) { S.done[L.l.id] = { at: Date.now(), acc }; } else if (!L.review && !L.l.project && S.done[L.l.id]) { S.done[L.l.id].acc = Math.max(S.done[L.l.id].acc || 0, acc); delete S.done[L.l.id].skipped; }
    if (L.mistakes === 0) { S.perfect++; quest('perfect', 1); }
    if (L.practice && S.hearts < 5) { S.hearts++; L.gotHeart = true; }
    quest('lessons', 1); addXp(xp); S.gems += gems; save(); renderTop(); sndWin(); UI.confetti();
    const unitDone = wasNew && L.u.lessons && L.u.lessons.length && L.u.lessons.every(x => S.done[x.id]);
    if (unitDone) { S.gems += 20; save(); }
    L.body.innerHTML = `<div class="done-screen"><div class="q3d" style="margin:0 auto">${UI.mascot(L.mistakes ? 'happy' : 'cheer', 130)}</div>
      <div class="big">${L.l.quiz ? `Quiz: ${quizScore}/${graded}` : L.l.project ? I18('Proje tamamlandı!') : L.review ? 'Tekrar tamam!' : L.practice ? 'Pratik tamam!' : unitDone ? 'Seviye tamamlandı!' : 'Ders tamamlandı!'}</div><p class="sub">${esc(LT(L.l.title))}${L.gotHeart ? ' · +1 enerji' : ''}${unitDone ? ' · ' + I18('ünite ödülü +20 çip') + (L.u.project && !S.projDone[L.u.project.id] ? ' · ' + I18('proje açıldı') : '') : ''}</p>
      <div class="done-stats"><div style="--c:var(--gold)"><b>XP</b><span>+${xp}</span></div><div style="--c:var(--good)"><b>${esc(I18('DOĞRULUK'))}</b><span>${pct(acc)}</span></div><div style="--c:var(--sig)"><b>${esc(I18('ÇİP'))}</b><span>+${gems}</span></div><div style="--c:var(--violet)"><b>${esc(I18('SÜRE'))}</b><span>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</span></div></div>
      ${L.maxCombo >= 3 ? `<p class="sub">En uzun serin: ${L.maxCombo} doğru${comboBonus ? ` (+${comboBonus} XP bonus)` : ''}</p>` : ''}${L.hints ? `<p class="sub" style="font-size:13px">${L.hints} kez ipucu kullandın.</p>` : ''}</div>`;
    quatro($('.q3d', L.body), { size: 170, mood: 'cheer', cheer: true });
    setProgress(L);
    endBtn(L, 'Devam');
  }
  function startProject(u, p) {
    const l = Object.assign({}, p, { project: true });
    startLesson(Object.assign({}, u, { lessons: [] , color: u.color }), l, 'project');
  }

  /* =========================================================
     12. LABLAR (tüm dünyalar)
     ========================================================= */
  const LT = (x) => (x && typeof x === 'object' && !Array.isArray(x)) ? (x[SQ.lang] || x.tr) : x;
  const allLabs = () => SQ.LABS.map(l => Object.assign({ world: 'hr' }, l)).concat(SQ.WORLD_LABS);
  const levelT = (lv) => ({ Kolay: 'Kolay', Orta: 'Orta', Zor: 'Zor' })[lv] || lv;
  function labText(lab) {
    const ov = SQ['LABS_' + String(SQ.lang || 'tr').toUpperCase()]; const en = SQ.lang !== 'tr' && ov && ov[lab.id];
    return {
      title: en ? en.title : LT(lab.title), story: en ? en.story : LT(lab.story),
      q: (i) => en ? en.tasks[i] : LT(lab.tasks[i].q),
      hint: (i) => (en && en.hints && en.hints[i]) || lab.tasks[i].hint,
      choices: (i) => (en && en.choices && lab.tasks[i].choices) ? en.choices : lab.tasks[i].choices
    };
  }
  function viewLabs(v) { if (curTrack().id !== 'sql') return viewProjects(v); return viewSqlLabs(v); }
  function viewProjects(v) {
    const tr = curTrack(); const ps = tr.units.map((u, ui) => ({ u, ui, p: u.project })).filter(x => x.p);
    const doneN = ps.filter(x => S.projDone[x.p.id]).length;
    const w = h(`<div class="wrap"><div class="kicker">${esc(tr.name)}</div><div class="h1">Projeler</div><p class="sub">Her seviyenin sonunda gerçek bir mini proje var. Seviyenin derslerini bitir, projeyi aç, adım adım kur.</p>
      <div class="lab-sum card"><div><b>${doneN}/${ps.length}</b><span>tamamlanan proje</span></div><div><b>${trackDone(tr.id)}</b><span>bitirilen ders</span></div><div><b>${S.trackXp[tr.id] || 0}</b><span>kurs XP</span></div></div></div>`);
    ps.forEach(({ u, ui, p }) => {
      const open = u.lessons.every(l => S.done[l.id]); const d = S.projDone[p.id];
      const b = h(`<button class="lab-card" style="--c:${u.color || tr.color}" type="button"><div class="lab-ico">${open ? IC.rocket : IC.lock}</div><div style="flex:1"><div class="lv">Seviye ${ui + 1} · ${p.ex.length} adım${d ? ' · TAMAMLANDI' : open ? '' : ' · KİLİTLİ'}</div><h3>${esc(LT(p.title))}</h3><p class="sub" style="margin:4px 0 0;font-size:13px">${esc(LT(p.story))}</p></div></button>`);
      b.addEventListener('click', () => { if (!open) return toast('Projeyi açmak için seviyenin derslerini bitir.'); startProject(u, p); });
      w.appendChild(b);
    });
    v.appendChild(w);
  }
  function viewSqlLabs(v) {
    const labs = allLabs();
    const solvedAll = labs.filter(l => (S.labs[l.id] || []).length === l.tasks.length).length;
    const w = h(`<div class="wrap"><div class="h1">Lablar</div><p class="sub">Gerçek senaryolar, sanal makineler. Terminalde sorgu yaz, ipuçlarını topla, cevapları gönder.</p>
      <div class="lab-sum card"><div><b>${labPoints()}</b><span>lab puanı</span></div><div><b>${solvedAll}/${labs.length}</b><span>tamamlanan lab</span></div><div><b>${labs.reduce((s, l) => s + (S.labs[l.id] || []).length, 0)}</b><span>çözülen görev</span></div></div></div>`);
    SQ.WORLDS.forEach(wd => {
      const list = labs.filter(l => l.world === wd.id); if (!list.length) return;
      w.appendChild(h(`<div class="world-head"><span class="wh-av" style="background:${wd.color}">${UI.host(wd, 44)}</span><div><b>${esc(LT(wd.title))}</b><small>${esc(LT(wd.place))} · ${esc(LT(wd.people))}</small></div></div>`));
      list.forEach(lab => {
        const n = (S.labs[lab.id] || []).length; const tx = labText(lab);
        const b = h(`<button class="lab-card" style="--c:${lab.color}" type="button"><div class="lab-ico">${UI.LAB_ICON[lab.id] || IC.flag}</div><div style="flex:1"><div class="lv">${esc(levelT(lab.level))} · ${lab.points} puan · ${lab.tasks.length} görev${n === lab.tasks.length ? ' · TAMAMLANDI' : n ? ` · ${n}/${lab.tasks.length}` : ''}</div><h3>${esc(tx.title)}</h3><div class="prog"><i style="width:${n / lab.tasks.length * 100}%"></i></div></div></button>`);
        b.addEventListener('click', () => openLab(lab)); w.appendChild(b);
      });
    });
    v.appendChild(w);
  }
  const normAns = (s) => String(s ?? '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/[$,'"\s₺]/g, '').trim();
  function ansMatch(input, expected) {
    const a = normAns(input), b = normAns(expected);
    if (!a) return false; if (a === b) return true;
    if (!isNaN(+a) && !isNaN(+b) && Math.abs(+a - +b) < 0.01) return true;
    const words = String(input).toLocaleLowerCase('tr').split(/\s+/).map(normAns);
    return isNaN(+b) && words.includes(b);
  }
  function openLab(lab) {
    if (isGuest()) { requireAccount(I18('Lablar hesabı olan kullanıcılara açık. Ücretsiz hesap oluştur; ilerlemen yeni hesabına taşınır.')); return; }
    const tx = labText(lab); const world = lab.world || 'hr'; const session = 'lab:' + lab.id;
    const ip = '10.10.' + (20 + lab.id.length * 7) + '.' + (100 + lab.tasks.length * 11);
    SQ.W.open(session, world, lab.id);
    const ref = SQ.openWorld(world, lab.extra ? lab.extra() : '');
    const expected = lab.tasks.map(t => { if (t.answer !== undefined) return t.answer; const r = SQ.run(ref, t.ans); return r.ok && r.rows[0] ? r.rows[0][0] : null; });
    const schemaDb = ref; // görev sonuna kadar şema için tutulur
    const solved = new Set(S.labs[lab.id] || []); const per = perLab(lab);
    const segs = [['tasks', 'Görevler'], ['term', 'Terminal']].concat(lab.webapp ? [['portal', 'QPortal']] : []);
    const ov = h(`<div class="lab-screen" style="--c:${lab.color}"><div class="l-top"><button class="x" aria-label="Labı kapat">${IC.x}</button><div style="flex:1;font-weight:900;line-height:1.2">${esc(tx.title)}<div style="font-size:12px;color:var(--c)">${esc(levelT(lab.level))} · <span class="pts"></span></div></div></div>
      <div class="seg">${segs.map(([k, t]) => `<button data-k="${k}" type="button">${t}</button>`).join('')}</div><div class="l-body"></div></div>`);
    document.body.appendChild(ov);
    pushLayer(() => { ov.remove(); schemaDb.close(); SQ.W.close(session); go(tab); });
    $('.x', ov).addEventListener('click', closeTop);
    const body = $('.l-body', ov);
    const pts = () => { $('.pts', ov).textContent = `${solved.size}/${lab.tasks.length} · ${solved.size * per} puan`; };
    pts();
    const wd = SQ.worldById(world);
    const panes = {};
    panes.tasks = h(`<div><div class="machine"><span class="dot"></span><span>Makine çalışıyor · IP ${ip}</span></div><div class="card story" style="margin-bottom:14px"><div class="story-host">${UI.host(wd, 52)}<b>${esc(wd.host && wd.host.name ? wd.host.name : 'Quatro')}</b></div>${tx.story}</div><div class="tl"></div><div class="wu"></div>
      <button class="btn small ghost rs" type="button" style="margin-top:6px">${IC.reset} Makineyi sıfırla</button></div>`);
    const writeup = () => {
      if (solved.size !== lab.tasks.length) { $('.wu', panes.tasks).innerHTML = ''; return; }
      $('.wu', panes.tasks).innerHTML = `<div class="card writeup"><h3 style="margin:0 0 6px">${IC.cert} Çözüm notları</h3><p class="sub" style="margin:0 0 10px">Her görevi çözen örnek sorgular. Kendi çözümünle karşılaştır.</p>${lab.tasks.map((t, i) => `<div class="wu-i"><b>Görev ${i + 1}</b>${t.ans ? `<pre class="codeblock">${hl(UI.format(t.ans))}</pre>` : t.writeup ? `<pre class="codeblock">${esc(t.writeup)}</pre>` : ''}</div>`).join('')}</div>`;
    };
    lab.tasks.forEach((t, i) => {
      const done = solved.has(i);
      const el = h(`<div class="task ${done ? 'solved' : ''}"><div class="tn"><span class="tt">GÖREV ${i + 1}${done ? ' · ÇÖZÜLDÜ' : ''}</span><span>${per} puan</span></div><p>${tx.q(i)}</p></div>`);
      if (t.choices) {
        const o = h('<div class="opts"></div>'); const ch = tx.choices(i); const ci = t.choices.indexOf(t.answer);
        ch.forEach((c, k) => { const b = h(`<button class="opt ${done && k === ci ? 'sel' : ''}" type="button">${esc(c)}</button>`); b.addEventListener('click', () => { if (solved.has(i)) return; if (k === ci) { b.classList.add('sel'); win(i, el); } else { sndBad(); b.style.borderColor = 'var(--bad)'; } }); o.appendChild(b); });
        el.appendChild(o);
      } else {
        const a = h(`<form class="ans"><input placeholder="Cevap" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Görev ${i + 1}" ${done ? `value="${esc(expected[i])}" readonly` : ''}><button class="btn small" type="submit" ${done ? 'disabled' : ''}>Gönder</button></form>`);
        a.addEventListener('submit', (ev) => {
          ev.preventDefault(); if (solved.has(i)) return;
          const inp = $('input', a);
          if (ansMatch(inp.value, expected[i])) { inp.value = expected[i]; inp.readOnly = true; $('button', a).disabled = true; win(i, el); }
          else { sndBad(); inp.style.borderColor = 'var(--bad)'; setTimeout(() => { inp.style.borderColor = ''; }, 900); toast('Yanlış cevap. Terminalde tekrar dene.'); }
        });
        el.appendChild(a);
      }
      const hint = tx.hint(i);
      if (hint && !done) { const hb = h(`<button class="hint" type="button">${IC.bulb} İpucu göster</button>`); hb.addEventListener('click', () => { hb.outerHTML = `<div class="hint"><span>İpucu:</span> <code>${esc(hint)}</code></div>`; }); el.appendChild(hb); }
      $('.tl', panes.tasks).appendChild(el);
    });
    function win(i, el) {
      solved.add(i); S.labs[lab.id] = [...solved]; sndOk(); addXp(per >= 30 ? 8 : 5); quest('lab', 1); S.gems += 3; save(); renderTop();
      el.classList.add('solved'); $('.tt', el).textContent = `GÖREV ${i + 1} · ÇÖZÜLDÜ`; const hn = $('.hint', el); hn && hn.remove();
      pts();
      if (solved.size === lab.tasks.length) { S.labWins++; S.gems += 30; save(); writeup(); setTimeout(() => celebrate('Lab tamamlandı!', `+${lab.points} puan, +30 çip. Çözüm notları açıldı.`), 300); }
      else toast(`+${per} puan`);
    }
    $('.rs', panes.tasks).addEventListener('click', async () => { await SQ.W.open(session, world, lab.id); toast('Makine sıfırlandı: tablolar ilk hâline döndü.'); });
    writeup();
    panes.term = h(`<div><div class="machine"><span class="dot"></span><span>${esc('analyst@' + ip + ':~$')} sql</span></div><div class="eh"></div><div class="ed-tools"><button class="btn small sig" type="button">${IC.play} Çalıştır</button><button class="btn small ghost" type="button">${IC.wand} Biçimlendir</button><button class="btn small ghost" type="button">${IC.table} Şema</button></div><div class="out"></div></div>`);
    const startSql = lab.id === 'bordro' ? 'select * from payroll' : lab.id === 'gece' ? 'select * from access_logs' : lab.id === 'not' ? 'select * from grade_audit' : 'select * from ' + (wd.tables[0] || 'user_tables');
    const ed = editor($('.eh', panes.term), startSql, { onRun: () => run() });
    const run = async () => { const out = $('.out', panes.term); out.innerHTML = '<div class="running">…</div>'; const r = await SQ.W.run(session, ed.get()); out.innerHTML = resultHTML(r, 100); S.runs++; quest('runs', 1); save(); };
    const tb = $$('.ed-tools button', panes.term);
    tb[0].addEventListener('click', run); tb[1].addEventListener('click', () => ed.set(UI.format(ed.get()))); tb[2].addEventListener('click', () => schemaSheet(schemaDb));
    if (lab.webapp) {
      panes.portal = h(`<div><div class="portal"><div class="ph"><span>QPortal · Personel Girişi</span><span style="opacity:.6">v0.9</span></div>
        <form class="pb lg"><label for="pu">Kullanıcı adı</label><input id="pu" autocomplete="off" autocapitalize="off" spellcheck="false"><label for="pp">Şifre</label><input id="pp" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="pbtn" type="submit">Giriş yap</button><div class="lmsg"></div></form>
        <div class="ph" style="background:#3a4775"><span>Ürün kataloğu</span></div>
        <form class="pb sr"><label for="ps">Ürün ara</label><input id="ps" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ör. Kulak"><button class="pbtn" type="submit">Ara</button><div class="smsg"></div></form></div>
        <div class="srvlog" aria-live="polite"><b>[sunucu günlüğü]</b> Çalıştırılan sorgular burada görünür.</div>
        <p class="sub" style="font-size:13px;margin-top:10px">Bu portal yalnızca bu uygulamanın içindeki sahte verilerle çalışır. Öğrendiklerini yalnızca izin verilen test ortamlarında kullan.</p></div>`);
      const log = $('.srvlog', panes.portal);
      const addLog = (q2) => { log.innerHTML = `<b>[sunucu günlüğü]</b>\n${esc(q2)}\n\n` + log.innerHTML.replace(/^<b>\[sunucu günlüğü\]<\/b>\n?/, ''); };
      $('.lg', panes.portal).addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const u = $('#pu', panes.portal).value, p = $('#pp', panes.portal).value;
        const q2 = `SELECT * FROM app_users WHERE username = '${u}' AND password = '${p}'`;
        addLog(q2); const r = await SQ.W.run(session, q2, true); const m = $('.lmsg', panes.portal);
        if (!r.ok) { m.innerHTML = `<div class="msg no">Veritabanı hatası: ${esc(r.error)}</div>`; return; }
        if (!r.rows.length) { m.innerHTML = '<div class="msg no">Kullanıcı adı veya şifre hatalı.</div>'; return; }
        const cols = r.columns.map(c => c.toLowerCase()); const row = r.rows[0];
        const uname = row[cols.indexOf('username')], role = row[cols.indexOf('role')];
        m.innerHTML = role === 'admin' ? `<div class="msg ok"><b>Hoş geldin, ${esc(uname)} (yönetici).</b><br>Yönetim paneli bayrağı: <code>${SQ.SQLI_ADMIN_FLAG}</code></div>` : `<div class="msg ok">Hoş geldin, ${esc(uname)}. Bu hesapta yönetici yetkisi yok.</div>`;
        if (role === 'admin') sndWin();
      });
      $('.sr', panes.portal).addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const s = $('#ps', panes.portal).value;
        const q2 = `SELECT name, price FROM products WHERE name LIKE '%${s}%'`;
        addLog(q2); const r = await SQ.W.run(session, q2, true); const m = $('.smsg', panes.portal);
        if (!r.ok) { m.innerHTML = `<div class="msg no">Veritabanı hatası: ${esc(r.error)}</div>`; return; }
        m.innerHTML = r.rows.length ? `<div style="display:grid;gap:6px">${r.rows.map(x => `<div class="msg" style="background:#e8ecf7;display:flex;justify-content:space-between;gap:10px"><span style="overflow-wrap:anywhere">${esc(x[0])}</span><b>${esc(x[1])} ₺</b></div>`).join('')}</div>` : '<div class="msg no">Ürün bulunamadı.</div>';
      });
    }
    const show = (k) => { $$('.seg button', ov).forEach(b => b.classList.toggle('on', b.dataset.k === k)); body.innerHTML = ''; body.appendChild(panes[k]); body.scrollTop = 0; };
    $$('.seg button', ov).forEach(b => b.addEventListener('click', () => show(b.dataset.k)));
    const boot = h(`<div class="boot"></div>`); body.appendChild(boot);
    $$('.seg button', ov).forEach(b => { b.disabled = true; });
    const lines = ['[*] Sanal makine başlatılıyor…', `[*] ${LT(wd.title)} veritabanı yükleniyor`, lab.extra ? '[*] Vaka tabloları bağlanıyor…' : '[*] Kullanıcı yetkileri ayarlanıyor…', `[+] Makine hazır: ${ip}`, '[+] Bağlantı kuruldu. İyi avlar.'];
    let k = 0;
    const tick = () => { if (!document.body.contains(ov)) return; if (k < lines.length) { boot.innerHTML += `<div>${esc(lines[k++])}</div>`; setTimeout(tick, 200); } else { $$('.seg button', ov).forEach(b => { b.disabled = false; }); show('tasks'); } };
    tick();
  }

  /* =========================================================
     13. TERMİNAL (çoklu veritabanı) VE KOD ATÖLYESİ
     ========================================================= */
  let termWorld = 'hr', termReady = null;
  const schemaCache = {};
  const schemaDbFor = (world) => { if (!schemaCache[world]) schemaCache[world] = SQ.openWorld(world); return schemaCache[world]; };
  function viewTerm(v) { if (curTrack().id !== 'sql') return viewPlayground(v); return viewSqlTerm(v); }
  const PG_START = {
    html: '<!DOCTYPE html>\n<html lang="tr">\n<head>\n  <title>Benim sayfam</title>\n  <style>\n    body { font-family: sans-serif; }\n    h1 { color: #7c5cff; }\n  </style>\n</head>\n<body>\n  <h1>Merhaba!</h1>\n  <p>Burada istediğini dene.</p>\n</body>\n</html>',
    css: '.kart {\n  max-width: 280px;\n  padding: 20px;\n  border-radius: 16px;\n  background: #fff8ef;\n  border: 1px solid #e5d5c5;\n}\n.btn {\n  display: inline-block;\n  padding: 10px 18px;\n  border-radius: 8px;\n  background: #c2410c;\n  color: white;\n  text-decoration: none;\n}',
    python: '# Python konsolu: istediğini dene\nad = input("Adın ne? ")\nfor i in range(3):\n    print(f"{i + 1}. Merhaba {ad}!")'
  };
  const PG_HTML = '<div class="kart"><h2>Latte</h2><p class="fiyat">75 TL</p><a class="btn" href="#">Sipariş ver</a></div>';
  function viewPlayground(v) {
    const tr = curTrack(); const lang = tr.lang; const key = 'pg_' + lang;
    S.pg = S.pg || {};
    const w = h(`<div class="wrap"><div class="kicker">${esc(tr.name)}</div><div class="h1">${CON(lang) ? esc(tr.name) + ' ' + I18('konsolu') : 'Canlı atölye'}</div><p class="sub">${CON(lang) ? 'Kodunu yaz, girdileri alttaki kutuya satır satır gir ve çalıştır. Kodun cihazında çalışır.' : 'Yazdıkça önizleme güncellenir. Kodun yalnızca bu cihazda, yalıtılmış bir pencerede çalışır.'}</p>
      ${lang === 'css' ? `<details class="html-ref"><summary>${esc(I18('HTML işaretlemesini göster'))}</summary><pre class="codeblock" style="margin-top:0">${UI.hlLang(PG_HTML.replace(/></g, '>\n<'), 'html')}</pre></details>` : ''}
      <div class="eh"></div><div class="ed-tools"><button class="btn small sig run" type="button">${IC.play} ${CON(lang) ? 'Çalıştır' : 'Önizle'}</button><button class="btn small ghost cp" type="button">${IC.copy} Kopyala</button><button class="btn small ghost rs" type="button">${IC.reset} Örneğe dön</button></div>
      ${CON(lang) ? `<div class="inputs"><label>${esc(I18(lang === 'js' ? 'Girdiler (her satır bir prompt())' : lang === 'cs' ? 'Girdiler (her satır bir Console.ReadLine())' : 'Girdiler (her satır bir input())'))}</label><textarea class="pin" spellcheck="false" autocapitalize="off">Ece</textarea></div><div class="out"></div>` : `<div class="preview-wrap"><div class="preview-bar"><i></i><i></i><i></i><span>${esc(I18('Canlı önizleme'))}</span></div><iframe class="preview tall" title="Önizleme"></iframe></div>`}</div>`);
    v.appendChild(w);
    let t = null;
    const pvUpdate = () => { if (CON(lang)) return; clearTimeout(t); t = setTimeout(() => CODE.preview($('iframe', w), lang, ed.get(), PG_HTML), 250); };
    const ed = editor($('.eh', w), S.pg[key] || PG_START[lang], { lang, min: 220, onChange: (val) => { S.pg[key] = val; clearTimeout(w._sv); w._sv = setTimeout(save, 800); pvUpdate(); }, onRun: () => run() });
    const run = async () => {
      S.codeRuns = (S.codeRuns || 0) + 1; quest('runs', 1); save();
      if (!CON(lang)) { CODE.preview($('iframe', w), lang, ed.get(), PG_HTML); return; }
      const out = $('.out', w); out.innerHTML = '<div class="running">…</div>';
      const inputs = $('.pin', w).value.split('\n'); const r = await CODE.run(lang, ed.get(), inputs); out.innerHTML = consoleHTML(r);
    };
    $('.run', w).addEventListener('click', run);
    $('.cp', w).addEventListener('click', () => copyText(ed.get(), 'Kod kopyalandı.'));
    $('.rs', w).addEventListener('click', () => { ed.set(PG_START[lang]); toast('Örnek kod geri yüklendi.'); });
    pvUpdate();
  }
  function viewSqlTerm(v) {
    const wd = SQ.worldById(termWorld);
    if (!termReady || termReady.world !== termWorld) termReady = { world: termWorld, p: SQ.W.open('term', termWorld) };
    const w = h(`<div class="wrap"><div class="h1">Serbest terminal</div><p class="sub">Bir veritabanı seç ve istediğini dene. Oracle sözdizimi desteklenir; yazarken öneriler çıkar, Tab ile tamamla.</p>
      <div class="worlds" role="tablist" aria-label="Veritabanı"></div>
      <div class="world-card" style="--c:${wd.color}"><span class="wh-av" style="background:${wd.color}">${UI.host(wd, 48)}</span><div><b>${esc(LT(wd.title))}</b><small>${esc(LT(wd.place))} · ${esc(LT(wd.people))}</small><div class="wt">${wd.tables.map(t => `<code>${t}</code>`).join(' ')}</div></div></div>
      <div class="eh"></div><div class="ed-tools"><button class="btn small sig" type="button">${IC.play} Çalıştır</button><button class="btn small ghost" type="button">${IC.wand} Biçimlendir</button><button class="btn small ghost" type="button">${IC.table} Şema</button><button class="btn small ghost" type="button">${IC.copy} CSV</button><button class="btn small ghost" type="button">${IC.reset} Sıfırla</button></div><div class="out"></div>
      <div class="sec-title">Son sorgular</div><div class="card hist" style="padding:0"></div></div>`);
    v.appendChild(w);
    SQ.WORLDS.forEach(x => { const b = h(`<button class="wchip ${x.id === termWorld ? 'on' : ''}" style="--c:${x.color}" type="button" role="tab" aria-selected="${x.id === termWorld}">${esc(LT(x.title))}</button>`); b.addEventListener('click', () => { if (x.id === termWorld) return; termWorld = x.id; sndTap(); go('term'); }); $('.worlds', w).appendChild(b); });
    let last = null;
    const hist = (S.hist || []).filter(x => typeof x === 'string' || x.w === termWorld).map(x => typeof x === 'string' ? x : x.q);
    const ed = editor($('.eh', w), termWorld === 'hr' ? (hist[0] || wd.sample) : (hist[0] || wd.sample), { onRun: () => run() });
    const drawHist = () => { const hb = $('.hist', w); const hs = (S.hist || []).filter(x => typeof x === 'string' ? termWorld === 'hr' : x.w === termWorld).map(x => typeof x === 'string' ? x : x.q); hb.innerHTML = hs.length ? '' : '<p class="sub" style="padding:12px 14px;margin:0">Henüz sorgu yok.</p>'; hs.slice(0, 10).forEach(q2 => { const b = h(`<button class="list-btn" type="button"><small>${esc(q2.replace(/\s+/g, ' '))}</small></button>`); b.addEventListener('click', () => { ed.set(q2); $('#view').scrollTop = 0; }); hb.appendChild(b); }); };
    const run = async () => {
      const q2 = ed.get(); const out = $('.out', w); out.innerHTML = '<div class="running">…</div>';
      await termReady.p; const r = await SQ.W.run('term', q2); last = r; out.innerHTML = resultHTML(r, 200);
      S.runs++; quest('runs', 1); if (r.ok) { S.hist = [{ w: termWorld, q: q2 }].concat((S.hist || []).filter(x => !(x === q2 || (x.q === q2 && x.w === termWorld)))).slice(0, 30); } save(); drawHist();
    };
    const bs = $$('.ed-tools button', w);
    bs[0].addEventListener('click', run);
    bs[1].addEventListener('click', () => ed.set(UI.format(ed.get())));
    bs[2].addEventListener('click', () => schemaSheet(schemaDbFor(termWorld), termWorld));
    bs[3].addEventListener('click', () => { if (!last || !last.ok || !last.columns.length) return toast('Önce sonuç döndüren bir sorgu çalıştır.'); copyText(toCSV(last), 'Sonuç CSV olarak kopyalandı.'); });
    bs[4].addEventListener('click', async () => { termReady = { world: termWorld, p: SQ.W.open('term', termWorld) }; await termReady.p; $('.out', w).innerHTML = ''; toast('Veritabanı ilk hâline döndü.'); });
    drawHist();
  }

  /* =========================================================
     14. PROFİL
     ========================================================= */
  const cdone = (id, k) => { const u = TRACK(id).units[k]; return !!u && u.lessons.every(l => S.done[l.id] && !S.done[l.id].skipped); };
  function badges() {
    const lessons = Object.keys(S.done).filter(k => !S.done[k].skipped).length, total = allLessons().length;
    const unitDone = (id) => SQ.UNITS.find(u => u.id === id).lessons.every(l => S.done[l.id]);
    const labDone = (id) => (S.labs[id] || []).length === SQ.LABS.find(l => l.id === id).tasks.length;
    return [
      ['İlk adım', 'İlk dersini bitir.', lessons >= 1, IC.star], ['3 gün seri', '3 gün üst üste ders yap.', S.best >= 3, IC.pulse], ['7 gün seri', 'Bir hafta boyunca her gün ders yap.', S.best >= 7, IC.pulse],
      ['Kusursuz 5', '5 dersi hiç hata yapmadan bitir.', S.perfect >= 5, IC.check], ['Kombo ustası', 'Arka arkaya 10 doğru cevap ver.', S.bestCombo >= 10, IC.bolt], ['Görev avcısı', '15 günlük görev ödülü topla.', S.qDone >= 15, IC.chest],
      ['JOIN ustası', 'SQL’de Zor seviyeyi (JOIN) bitir.', cdone('sql', 3), IC.compass], ['Grup lideri', 'SQL’de Orta seviyeyi (GROUP BY) bitir.', cdone('sql', 2), IC.money], ['SQL uzmanı', 'SQL’de bütün seviyeleri bitir.', SQ.UNITS.every(u => u.lessons.every(l => S.done[l.id])), IC.crown], ['Altı dilli', 'Altı dilin hepsinde en az bir ders bitir.', TRACK_IDS.every(id => trackDone(id) > 0), IC.globe], ['Uzman', 'Herhangi bir dilde Uzman seviyesini bitir.', TRACK_IDS.some(id => cdone(id, 4)), IC.crown],
      ['İlk lab', 'Bir lab görevini çöz.', Object.values(S.labs).some(a => a.length), IC.flag], ['Bordro avcısı', 'Bordro Skandalı labını bitir.', labDone('bordro'), IC.money], ['Dedektif', 'Gece Yarısı Girişleri labını bitir.', labDone('gece'), IC.door],
      ['Kapı kırıcı', 'SQL Injection labını bitir.', labDone('sqli'), IC.bug], ['Adalet', 'Maaş Adaleti Raporu labını bitir.', labDone('adalet'), IC.scale], ['1000 XP', '1000 XP topla.', S.xp >= 1000, IC.bolt],
      ['Terminal kurdu', 'Terminalde 50 sorgu çalıştır.', S.runs >= 50, IC.term], ['Hata avcısı', '100 soruyu doğru cevapla.', S.correct >= 100, IC.target], ['Koleksiyoncu', '500 çipe ulaş.', S.gems >= 500, IC.chip],
      ['İlk sayfa', 'HTML’de Başlangıç seviyesini bitir.', cdone('html', 0), IC.html], ['Stil sahibi', 'CSS’te Başlangıç seviyesini bitir.', cdone('css', 0), IC.css], ['Merhaba Python', 'Python’da ilk dersini bitir.', !!S.done.p1l1, IC.py], ['Flexbox ustası', 'CSS yerleşim modülünü bitir.', cdone('css', 2), IC.puzzle], ['Döngü kurdu', 'Python döngüler modülünü bitir.', cdone('python', 3), IC.reset],
      ['Proje kurucu', 'İlk mini projeni tamamla.', Object.keys(S.projDone || {}).length >= 1, IC.rocket], ['Konsol kurdu', 'Konsolda 30 kez kod çalıştır.', (S.codeRuns || 0) >= 30, IC.code], ['Gezgin', 'Altı veritabanının hepsinde lab bitir.', SQ.WORLDS.every(w => allLabs().some(l => l.world === w.id && (S.labs[l.id] || []).length === l.tasks.length)), IC.map]
    ];
  }
  function viewMe(v) {
    const lessons = Object.keys(S.done).filter(k => !S.done[k].skipped).length;
    const tr = curTrack(); const tl = trackLessons(tr.id);
    const L = levelInfo(S.xp); const goal = GOALS.find(g => g[0] === P.goal);
    const accRate = S.answered ? Math.round(S.correct / S.answered * 100) : 0;
    const days = []; for (let i = 6; i >= 0; i--) { const d = daysAgo(i); days.push([d, S.xpLog[d] || 0]); }
    const maxD = Math.max(P.set.goal, ...days.map(d => d[1]));
    const names = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
    const weekXp = days.reduce((s, d) => s + d[1], 0);
    const B = badges(); const allDone = tl.every(x => S.done[x.l.id]);
    const joined = new Date(P.created || Date.now()).toLocaleDateString({ tr: 'tr-TR', en: 'en-GB', de: 'de-DE' }[SQ.lang] || 'tr-TR', { month: 'long', year: 'numeric' });
    const cloudOn = !!(window.CLOUD && CLOUD.user);
    const w = h(`<div class="wrap">
      <div class="pcard"><button class="pav" type="button" aria-label="Avatarı düzenle">${UI.avatar(P.avatar, 88)}<span>${IC.edit}</span></button>
        <div class="pinfo"><h2>${esc(P.name)}</h2><div class="mute">@${esc(P.username)}</div><div class="tags">${goal ? `<span>${goal[2]}${esc(goal[1])}</span>` : ''}<span>${IC.calendar}${esc(joined)}</span><span>${isGuest() ? IC.shield + esc(I18('Misafir')) : cloudOn ? IC.cloud + esc(I18('Senkron açık')) : IC.cloud + esc(I18('Çevrimdışı'))}</span></div></div>
        <div class="lvbox"><div class="lvl-top"><b>Seviye ${L.lv} · ${esc(rank())}</b><span>${L.cur}/${L.need} XP</span></div><div class="q-bar big"><i style="width:${L.cur / L.need * 100}%"></i></div></div>
        <div class="pbtns"><button class="btn small ghost ed" type="button">${IC.edit} Düzenle</button><button class="btn small ghost sw" type="button">${IC.users} ${isGuest() ? 'Hesap oluştur' : 'Hesabım'}</button><button class="btn small ghost lgb" type="button">${IC.trophy} Lig</button></div></div>
      <div class="track-xp">${TRACK_IDS.map(id => { const t = TRACK(id); return `<div style="--c:${t.color}"><b>${S.trackXp[id] || 0}</b><small>${esc(t.name)} XP</small></div>`; }).join('')}</div>
      <div class="stats">
        <div class="card" style="color:var(--sig)">${IC.pulse}<div><b>${streakNow()}</b><span>seri · en uzun ${S.best}</span></div></div>
        <div class="card" style="color:var(--gold)">${IC.bolt}<div><b>${S.xp}</b><span>toplam XP</span></div></div>
        <div class="card" style="color:var(--gold)">${IC.chip}<div><b>${S.gems}</b><span>çip</span></div></div>
        <div class="card" style="color:var(--good)">${IC.learn}<div><b>${lessons}</b><span>ders</span></div></div>
        <div class="card" style="color:var(--violet)">${IC.flag}<div><b>${labPoints()}</b><span>lab puanı</span></div></div>
        <div class="card" style="color:var(--coral)">${IC.rocket}<div><b>${projPoints()}</b><span>proje</span></div></div>
        <div class="card" style="color:#ff7a90">${IC.target}<div><b>${pct(accRate)}</b><span>doğruluk</span></div></div>
        <div class="card" style="color:var(--blue)">${IC.code}<div><b>${S.runs + (S.codeRuns || 0)}</b><span>çalıştırma</span></div></div>
      </div>
      <div class="sec-title">Bu hafta <span class="mute" style="font:600 13px var(--mono)">${weekXp} XP</span></div>
      <div class="card chart">${days.map(([d, x]) => { const [y, m, dd] = d.split('-').map(Number); return `<div class="col"><span class="v">${x || ''}</span><div class="bar-v"><i style="height:${Math.max(x ? 6 : 0, x / maxD * 100)}%" class="${x >= P.set.goal ? 'hit' : ''}"></i></div><span>${names[new Date(y, m - 1, dd).getDay()]}</span></div>`; }).join('')}<div class="goal-line" style="bottom:calc(${P.set.goal / maxD * 110}px + 26px)"><span>hedef</span></div></div>
      <div class="sec-title">${esc(tr.name)} · seviyeler</div><div class="card units">${tr.units.map((u, i) => { const n = u.lessons.filter(l => S.done[l.id]).length; const c = u.color || tr.color; return `<div class="u-row"><span class="u-dot" style="background:${c}">${i + 1}</span><div style="flex:1"><div class="u-t">${esc(LT(u.title))}<span>${n}/${u.lessons.length}</span></div><div class="q-bar"><i style="width:${n / u.lessons.length * 100}%;background:${c}"></i></div></div></div>`; }).join('')}</div>
      <div class="sec-title">Sertifikalar</div><div class="card certs"></div>
      <div class="sec-title">Rozetler <span class="mute" style="font:600 13px var(--mono)">${B.filter(b => b[2]).length}/${B.length}</span></div><div class="badges"></div>
      <div class="sec-title">Ayarlar</div><div class="card settings"></div>
      <div class="sec-title">Hesap ve veriler</div><div class="card data"></div>
      <div class="sec-title">Hakkında</div><div class="card"><p style="margin:0 0 8px"><b>QuaTro Codlab</b> · sürüm 2.1.0 · QuaTro Studio</p><p class="sub" style="margin:0 0 8px">${esc(I18('Geliştiriciler'))}: <b class="notr">${esc(CREDITS)}</b></p><p class="sub" style="margin:0">Dersler ve kod çalıştırma cihazında çalışır. Hesabın; ilerleme yedeği, lig ve arkadaşlar içindir. Veritabanlarındaki kişiler ve kurumlar hayalidir.</p><p style="margin:10px 0 0;display:flex;gap:14px;flex-wrap:wrap"><a href="kosullar.html" class="link" style="min-height:0;padding:0">Kullanım koşulları</a><a href="gizlilik.html" class="link" style="min-height:0;padding:0">Gizlilik politikası</a><a href="lisanslar.html" class="link" style="min-height:0;padding:0">Açık kaynak lisansları</a></p><p class="sub" style="margin:10px 0 0;font-size:12px">SQL, Python, JavaScript, C# ve diğer adlar sahiplerinin markalarıdır; QuaTro Codlab bu kuruluşlarla bağlantılı değildir.</p></div></div>`);
    v.appendChild(w);
    $('.pav', w).addEventListener('click', () => editProfile(true));
    $('.ed', w).addEventListener('click', () => editProfile(false));
    $('.sw', w).addEventListener('click', () => window.CLOUD ? CLOUD.accountSheet() : requireAccount());
    $('.lgb', w).addEventListener('click', () => go('league'));
    TRACK_IDS.forEach(id => {
      const t = TRACK(id); const l2 = trackLessons(id); const dn = l2.filter(x => S.done[x.l.id]).length; const ok = dn === l2.length;
      const row = h(`<div class="cert-card" style="--c:${t.color}">${IC.cert}<div style="flex:1"><b>${esc(t.name)}</b><p class="sub" style="margin:2px 0 0;font-size:13.5px">${ok ? 'Sertifikan hazır!' : `${dn}/${l2.length} ders tamam.`}</p></div><button class="btn small ${ok ? '' : 'ghost'}" type="button" ${ok ? '' : 'disabled'}>Gör</button></div>`);
      $('button', row).addEventListener('click', () => certificate(id)); $('.certs', w).appendChild(row);
    });
    B.forEach(([n, d, on, ic]) => { const b = h(`<button class="badge ${on ? 'on' : ''}" type="button"><div class="b">${ic}</div>${esc(n)}</button>`); b.addEventListener('click', () => { const box = h(`<div style="text-align:center"><div class="badge ${on ? 'on' : ''}" style="border:0;background:none"><div class="b" style="width:80px;height:80px">${ic}</div></div><h3 style="margin:6px 0">${esc(n)}</h3><p class="sub">${esc(d)}</p><b style="color:${on ? 'var(--good)' : 'var(--dim)'}">${on ? 'Kazanıldı' : 'Henüz kazanılmadı'}</b></div>`); sheet(box); }); $('.badges', w).appendChild(b); });
    // Ayarlar
    const st = $('.settings', w); const set = P.set;
    const tog = (label, key, desc) => { const r = h(`<div class="toggle"><span>${label}${desc ? `<small>${desc}</small>` : ''}</span><button class="sw-t ${set[key] ? 'on' : ''}" type="button" role="switch" aria-checked="${!!set[key]}" aria-label="${esc(label)}"><i></i></button></div>`); $('button', r).addEventListener('click', () => { set[key] = !set[key]; saveAcc(); applySettings(); go('me'); }); st.appendChild(r); };
    const seg = (label, key, vals) => { const r = h(`<div class="toggle"><span class="notr">${label}</span><span class="segm">${vals.map(([v, t]) => `<button class="${set[key] === v ? 'on' : ''}" data-v="${v}" type="button">${t}</button>`).join('')}</span></div>`); $$('button', r).forEach(b => b.addEventListener('click', () => { set[key] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v; saveAcc(); applySettings(); if (key === 'lang' && window.CLOUD) CLOUD.pushProfile().catch(() => { }); go('me'); })); st.appendChild(r); };
    tog('Ses efektleri', 'sound'); tog('Titreşim', 'haptics'); tog('Hareketi azalt', 'rm', 'Animasyonları, 3B maskotu ve konfetiyi sadeleştirir.');
    seg('Dil / Language / Sprache', 'lang', LANGS);
    seg(I18('Tema'), 'theme', [['dark', I18('Koyu')], ['light', I18('Aydınlık')], ['system', I18('Sistem')]]);
    seg(I18('Yazı boyutu'), 'font', [[100, I18('Normal')], [112, I18('Büyük')], [125, I18('Çok büyük')]]);
    seg(I18('Günlük hedef'), 'goal', DAILY.map(d => [d[0], d[0] + ' XP']));
    const ac = h(`<div class="toggle"><span>Vurgu rengi</span><span class="accents">${ACCENTS.map(([c, , n], i) => `<button class="${set.accent === i ? 'on' : ''}" style="background:${c}" data-i="${i}" aria-label="${n}" type="button"></button>`).join('')}</span></div>`);
    $$('button', ac).forEach(b => b.addEventListener('click', () => { set.accent = +b.dataset.i; saveAcc(); applySettings(); go('me'); })); st.appendChild(ac);
    const rem = h(`<div class="toggle" style="border:0"><span>Hatırlatma saati<small>Uygulamayı açtığında hedefin eksikse hatırlatır.</small></span><input type="time" class="time" value="${esc(set.remind)}" aria-label="Hatırlatma saati"></div>`);
    $('input', rem).addEventListener('change', (e) => { set.remind = e.target.value; saveAcc(); toast('Hatırlatma saati kaydedildi.'); }); st.appendChild(rem);
    // Veri
    const dt = $('.data', w);
    const act = (ic, t, d, fn, cls) => { const b = h(`<button class="list-btn act ${cls || ''}" type="button"><span class="ai">${ic}</span><span style="flex:1">${t}<small style="font-family:var(--sans)">${d}</small></span></button>`); b.addEventListener('click', fn); dt.appendChild(b); };
    if (isGuest()) {
      act(IC.sparkle, 'Ücretsiz hesap oluştur', 'Tüm dersler, projeler, lablar ve lig açılır; ilerlemen yeni hesabına taşınır.', () => requireAccount());
    act(IC.reset, 'İlerlemeyi sıfırla', 'XP, seri, dersler, lablar ve projeler silinir; hesap kalır.', () => confirmSheet('İlerleme silinsin mi?', 'XP, seri, dersler, çipler, lab ve proje puanların silinir. Geri alınamaz.', 'Sıfırla', true, () => { const t0 = S.track; S = defProg(); S.track = t0; save(); renderTop(); go('me'); toast('İlerleme sıfırlandı.'); }));
    act(IC.bug, 'Hata günlüğü', 'Bir sorun yaşarsan bu kaydı kopyalayıp bize iletebilirsin.', () => { let log = []; try { log = JSON.parse(localStorage.getItem('sqllab_errlog') || '[]'); } catch (e) { } const box = h(`<div><h3 style="margin:0 0 6px">Hata günlüğü</h3><p class="sub">${log.length ? log.length + ' kayıt' : 'Kayıt yok. Her şey yolunda görünüyor.'}</p>${log.length ? `<pre class="codeblock" style="max-height:40vh;overflow:auto">${esc(log.join('\n'))}</pre><button class="btn block" type="button">Kopyala</button>` : ''}</div>`); sheet(box); const b = $('.btn', box); b && b.addEventListener('click', () => copyText('Codlab ' + navigator.userAgent + '\n' + log.join('\n'))); });
      act(IC.logout, 'Misafir modundan çık', 'Karşılama ekranına dön. Misafir ilerlemen bu cihazda kalır.', logout);
    } else {
      act(IC.cloud, 'Hesabım', `${esc((P.cloud && P.cloud.email) || '')} · senkron, çıkış ve hesap silme`, () => window.CLOUD && CLOUD.accountSheet());
    act(IC.reset, 'İlerlemeyi sıfırla', 'XP, seri, dersler, lablar ve projeler silinir; hesap kalır.', () => confirmSheet('İlerleme silinsin mi?', 'XP, seri, dersler, çipler, lab ve proje puanların silinir. Geri alınamaz.', 'Sıfırla', true, () => { const t0 = S.track; S = defProg(); S.track = t0; save(); renderTop(); go('me'); toast('İlerleme sıfırlandı.'); }));
    act(IC.bug, 'Hata günlüğü', 'Bir sorun yaşarsan bu kaydı kopyalayıp bize iletebilirsin.', () => { let log = []; try { log = JSON.parse(localStorage.getItem('sqllab_errlog') || '[]'); } catch (e) { } const box = h(`<div><h3 style="margin:0 0 6px">Hata günlüğü</h3><p class="sub">${log.length ? log.length + ' kayıt' : 'Kayıt yok. Her şey yolunda görünüyor.'}</p>${log.length ? `<pre class="codeblock" style="max-height:40vh;overflow:auto">${esc(log.join('\n'))}</pre><button class="btn block" type="button">Kopyala</button>` : ''}</div>`); sheet(box); const b = $('.btn', box); b && b.addEventListener('click', () => copyText('Codlab ' + navigator.userAgent + '\n' + log.join('\n'))); });
      act(IC.logout, 'Çıkış yap', 'Karşılama ekranına dön. Tekrar giriş yaptığında ilerlemen hesabından yüklenir.', logout);
      act(IC.trash, 'Hesabımı sil', 'Hesabın ve tüm verilerin sunucudan ve bu cihazdan kalıcı olarak silinir.', () => window.CLOUD ? CLOUD.deleteAccount() : deleteAccount(), 'danger');
    }
  }
  function editProfile(avatarOnly) {
    const D = JSON.parse(JSON.stringify(P));
    const box = h(`<div class="edit"></div>`);
    box.appendChild(avatarBuilder(D.avatar));
    if (!avatarOnly) {
      box.appendChild(h(`<div class="ef">
        <label class="fl">Adın<input id="e-name" maxlength="30"></label>
        <label class="fl">Kullanıcı adı<div class="prefix"><span>@</span><input id="e-user" maxlength="20" autocapitalize="off" spellcheck="false"></div><small class="err"></small></label>
        <label class="fl">Hedef<select id="e-goal">${GOALS.map(g => `<option value="${g[0]}">${g[1]}</option>`).join('')}</select></label></div>`));
    }
    const sv = h(`<button class="btn block" type="button" style="margin-top:16px">Kaydet</button>`); box.appendChild(sv);
    const pg = page(avatarOnly ? 'Avatarı düzenle' : 'Profili düzenle', box);
    if (!avatarOnly) {
      const bind = (id, k) => { const e = $(id, box); e.value = D[k] || ''; e.addEventListener('input', () => { D[k] = e.value; chk(); }); };
      const chk = () => { const m = userMsg(D.username, P.id) || (badName(D.name) ? NAME_BAD_MSG : ''); $('.err', box).textContent = m; sv.disabled = !!m || (D.name || '').trim().length < 2; };
      bind('#e-name', 'name'); bind('#e-user', 'username'); bind('#e-goal', 'goal');
      $('#e-user', box).addEventListener('input', (e) => { e.target.value = e.target.value.toLowerCase().replace(/\s/g, ''); D.username = e.target.value; chk(); });
    }
    sv.addEventListener('click', () => {
      ['name', 'username', 'goal', 'avatar'].forEach(k => { if (D[k] !== undefined) P[k] = typeof D[k] === 'string' ? D[k].trim() : D[k]; });
      delete P.bio; delete P.dialect;
      const i = ACC.list.findIndex(a => a.id === P.id); ACC.list[i] = P; saveAcc(); closeTop(); toast('Profil kaydedildi.'); go('me');
      if (window.CLOUD && CLOUD.user) CLOUD.pushProfile().then((e) => { if (e) toast(e); }).catch(() => { });
    });
    return pg;
  }
  function pinSheet() {
    const box = h(`<div><h3 style="margin:0 0 6px">PIN kilidi</h3><p class="sub">${P.pin ? 'Yeni bir PIN gir ya da kaldır.' : '4–6 rakamlı bir PIN belirle. Uygulama her açılışta sorar.'}</p>
      <label class="fl">${P.pin ? 'Mevcut PIN' : 'Yeni PIN'}<input id="p1" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></label>
      ${P.pin ? '<label class="fl">Yeni PIN (boş bırakırsan PIN kaldırılır)<input id="p2" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></label>' : '<label class="fl">PIN tekrar<input id="p2" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></label>'}
      <small class="err"></small><button class="btn block" type="button" style="margin-top:12px">Kaydet</button></div>`);
    const s = sheet(box);
    $$('input', box).forEach(i => i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, ''); }));
    $('.btn', box).addEventListener('click', async () => {
      const a = $('#p1', box).value, b = $('#p2', box).value, er = $('.err', box);
      if (P.pin) {
        if (await sha(a) !== P.pin) { er.textContent = 'Mevcut PIN yanlış.'; sndBad(); return; }
        if (b && !/^\d{4,6}$/.test(b)) { er.textContent = 'Yeni PIN 4–6 rakam olmalı.'; return; }
        P.pin = b ? await sha(b) : null;
      } else {
        if (!/^\d{4,6}$/.test(a)) { er.textContent = 'PIN 4–6 rakam olmalı.'; return; }
        if (a !== b) { er.textContent = 'PIN’ler eşleşmiyor.'; return; }
        P.pin = await sha(a);
      }
      saveAcc(); s.close(); toast(P.pin ? 'PIN kaydedildi.' : 'PIN kaldırıldı.'); setTimeout(() => go('me'), 60);
    });
  }
  function deleteAccount() {
    const box = h(`<div><h3 style="margin:0 0 6px">Hesabı sil</h3><p class="sub">“${esc(P.name)}” hesabı ve tüm ilerlemesi bu cihazdan kalıcı olarak silinir. Onaylamak için kullanıcı adını yaz: <b>${esc(P.username)}</b></p>
      <input class="search" autocapitalize="off" spellcheck="false" aria-label="Kullanıcı adı"><div style="display:flex;gap:10px;margin-top:12px"><button class="btn ghost" style="flex:1" type="button">Vazgeç</button><button class="btn red" style="flex:1" type="button" disabled>Sil</button></div></div>`);
    const s = sheet(box); const inp = $('input', box), del = $('.red', box);
    inp.addEventListener('input', () => { del.disabled = inp.value.trim() !== P.username; });
    $('.ghost', box).addEventListener('click', s.close);
    del.addEventListener('click', () => {
      ls.del(progKey(P.id)); ACC.list = ACC.list.filter(a => a.id !== P.id); ACC.cur = ACC.list[0] ? ACC.list[0].id : null; saveAcc();
      s.close(); closeAll(); P = null;
      setTimeout(() => { if (ACC.cur) { switchTo(curAcc()); } else { $('#app').hidden = true; welcome(); } }, 80);
    });
  }
  const CERT = {
    sql: ['“SQL ile Veri Sorgulama”', 'SELECT · WHERE · ORDER BY · GROUP BY · HAVING · JOIN · Alt sorgular · CASE · Pencere fonksiyonları · DML'],
    html: ['“HTML ile Web Sayfası”', 'Etiketler · Bağlantılar · Görseller · Semantik yapı · Formlar · Tablolar'],
    css: ['“CSS ile Tasarım”', 'Seçiciler · Renk ve yazı · Kutu modeli · Flexbox · Grid · Duyarlı tasarım'],
    python: ['“Python ile Programlama”', 'Değişkenler · Girdi · Koşullar · Döngüler · Listeler · Fonksiyonlar · Sözlükler'],
    javascript: ['“JavaScript ile Programlama”', 'Değişkenler · Kararlar · Döngüler · Diziler · Fonksiyonlar · Nesneler · Sınıflar · Hata yönetimi'],
    csharp: ['“C# ile Programlama”', 'Türler · Kararlar · Döngüler · Diziler · Metotlar · Koleksiyonlar · Sınıflar · Kalıtım · LINQ']
  };
  function certificate(id) {
    id = id || curTrack().id; const t = TRACK(id); const name = I18(CERT[id][0]), topics = I18(CERT[id][1]);
    const date = new Date().toLocaleDateString({ tr: 'tr-TR', en: 'en-GB', de: 'de-DE' }[SQ.lang] || 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const cid = 'QCL-' + id.slice(0, 2).toUpperCase() + '-' + (P.id.slice(-6) + (S.trackXp[id] || S.xp)).toUpperCase();
    const L2 = trackLessons(id).length, U2 = t.units.length;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 850" width="1200" height="850"><rect width="1200" height="850" fill="#0c0d12"/><g opacity=".08" fill="#ffffff">${Array.from({ length: 24 }, (_, i) => Array.from({ length: 17 }, (_, j) => `<circle cx="${30 + i * 50}" cy="${25 + j * 50}" r="2"/>`).join('')).join('')}</g>
      <rect x="30" y="30" width="1140" height="790" rx="28" fill="none" stroke="${t.color}" stroke-width="4"/><rect x="48" y="48" width="1104" height="754" rx="20" fill="none" stroke="#272c3a" stroke-width="2"/>
      <text x="600" y="140" text-anchor="middle" fill="${t.color}" font-family="Arial,Helvetica,sans-serif" font-size="28" font-weight="700" letter-spacing="8">QUATRO CODLAB · ${esc(t.name.toUpperCase())}</text>
      <text x="600" y="230" text-anchor="middle" fill="#eef0f6" font-family="Georgia,serif" font-size="62">${esc(I18('Tamamlama Belgesi'))}</text>
      <text x="600" y="310" text-anchor="middle" fill="#9ba2b6" font-family="Arial,Helvetica,sans-serif" font-size="26">${esc(I18('Bu belge'))}</text>
      <text x="600" y="400" text-anchor="middle" fill="#ffb020" font-family="Georgia,serif" font-size="70">${esc(P.name)}</text>
      <text x="600" y="460" text-anchor="middle" fill="#9ba2b6" font-family="Arial,Helvetica,sans-serif" font-size="24">@${esc(P.username)}</text>
      <text x="600" y="535" text-anchor="middle" fill="#eef0f6" font-family="Arial,Helvetica,sans-serif" font-size="26">${esc(I18('yolunun tüm seviyelerini tamamladığını gösterir.').replace(/^/, name + ' · ' + U2 + ' / ' + L2 + ' · '))}</text>
      <text x="600" y="585" text-anchor="middle" fill="#9ba2b6" font-family="Arial,Helvetica,sans-serif" font-size="21">${esc(topics)}</text>
      <text x="200" y="720" fill="#eef0f6" font-family="Arial,Helvetica,sans-serif" font-size="22">${esc(date)}</text><line x1="200" y1="735" x2="460" y2="735" stroke="#272c3a" stroke-width="2"/><text x="200" y="765" fill="#9ba2b6" font-family="Arial,Helvetica,sans-serif" font-size="18">${esc(I18('Tarih'))}</text>
      <text x="1000" y="720" text-anchor="end" fill="#eef0f6" font-family="Arial,Helvetica,sans-serif" font-size="22">${S.trackXp[id] || 0} XP</text><line x1="740" y1="735" x2="1000" y2="735" stroke="#272c3a" stroke-width="2"/><text x="1000" y="765" text-anchor="end" fill="#9ba2b6" font-family="Arial,Helvetica,sans-serif" font-size="18">${esc(I18('Belge no'))}: ${cid}</text></svg>`;
    const box = h(`<div><div class="cert">${svg}</div><p class="sub" style="font-size:13px;margin-top:10px">Bu belge uygulama içi bir başarı belgesidir; resmî bir sertifika değildir.</p><button class="btn block" type="button">${IC.download} PNG olarak indir</button></div>`);
    page('Sertifika', box);
    $('.btn', box).addEventListener('click', () => {
      try {
        const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = 1200; c.height = 850; c.getContext('2d').drawImage(img, 0, 0); c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `codlab-${id}-${P.username}.png`; document.body.appendChild(a); a.click(); a.remove(); toast('Sertifika indirildi.'); }); };
        img.onerror = () => toast('İndirme bu ortamda engellendi.');
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      } catch (e) { toast('İndirme bu ortamda engellendi.'); }
    });
  }

  /* =========================================================
     15. BAŞLAT
     ========================================================= */
  // Diğer modüller (bulut, lig) için dışa açılan yardımcılar
  window.APP = {
    get S() { return S; }, get P() { return P; }, h, $, $$, esc, IC, sheet, page, toast, go, VIEWS, save, saveAcc, addGems, celebrate, confirmSheet, sndOk, sndBad, sndTap, sndWin,
    levelInfo, rank, closeTop, closeAll, renderTop, streakNow, get tab() { return tab; }, LT: (x) => LT(x), I18, TRACK, TRACK_IDS, quatro, welcome, logout, userMsg, badName, requireAccount, forgetAccount, isGuest
  };
  let navBound = false;
  function startApp() {
    $('#app').hidden = false;
    if (!navBound) {
      navBound = true;
      $$('.nav button').forEach(b => { b.insertAdjacentHTML('afterbegin', IC[b.dataset.i]); b.addEventListener('click', () => { closeAll(); go(b.dataset.t); sndTap(); }); });
      $('#stats').addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'shop') shop(); else if (a === 'streak') streakSheet(); else if (a === 'track') trackSheet(); else if (a === 'me') { closeAll(); go('me'); } });
      $('.brand').addEventListener('click', () => { closeAll(); go('home'); });
      setInterval(renderTop, 60e3);
    }
    renderTop(); go('home');
    if (window.CODE && CON(curTrack().lang)) setTimeout(() => CODE.warm(curTrack().lang), 1500);
  }
  async function logout() { closeAll(); if (window.CLOUD && P && P.cloud) await CLOUD.signOut(); P = null; ACC.cur = null; saveAcc(); welcome(); }
  const ERRLOG = [];
  window.addEventListener('error', (e) => { ERRLOG.push(new Date().toISOString() + ' ' + (e.message || '') + ' @' + (e.filename || '').split('/').pop() + ':' + (e.lineno || '')); if (ERRLOG.length > 30) ERRLOG.shift(); try { localStorage.setItem('sqllab_errlog', JSON.stringify(ERRLOG)); } catch (x) { } });
  window.addEventListener('unhandledrejection', (e) => { ERRLOG.push(new Date().toISOString() + ' promise: ' + String(e.reason && e.reason.message || e.reason)); if (ERRLOG.length > 30) ERRLOG.shift(); try { localStorage.setItem('sqllab_errlog', JSON.stringify(ERRLOG)); } catch (x) { } });
  SQ.onWorkerReset = () => toast('Sorgu çok uzun sürdü ve durduruldu; çalışma ortamı yeniden başlatıldı.');
  async function boot() {
    const st = $('#loadmsg');
    const say = (t) => { if (st) st.innerHTML += `<div>${esc(t)}</div>`; };
    try {
      say('[*] Codlab motorları yükleniyor…');
      try { await SQ.init(window.initSqlJs, { locateFile: (f) => 'vendor/' + f }); }
      catch (e) {
        say('[!] WebAssembly yok, yedek motor yükleniyor…');
        await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/sql-asm.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
        await SQ.init(window.initSqlJs);
      }
      const d = SQ.newDB(); COLS = [...new Set(d.exec("select p.name from sqlite_master m, pragma_table_info(m.name) p where m.type='table'")[0].values.map(r => r[0].toLowerCase()))]; d.close();
      say('[+] Veritabanları hazır. Kod atölyesi açılıyor…');
    } catch (e) { say('[x] Motor başlatılamadı: ' + e.message); return; }
    $('#loading').remove();
    $('#logo').innerHTML = UI.mascot('happy', 32);
    if ('serviceWorker' in navigator && location.protocol === 'https:') { try { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(() => { }); navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('Uygulama güncellendi. Yeni sürüm bir sonraki açılışta tam devreye girer.'); }); } catch (e) { } }
    SQ.W.warm();
    try { const lg = localStorage.getItem('codlab_lang'); if (lg && window.I18N) I18N.set(lg); } catch (e) { }
    // Oturum: Google dönüşü ya da kayıtlı oturum varsa hesabı yükle
    let sess = null;
    if (cloudOk()) { try { sess = await CLOUD.init(); } catch (e) { } }
    if (sess && sess.user) {
      const id = 'u_' + sess.user.id; let pend = null;
      try { pend = JSON.parse(localStorage.getItem('codlab_oauth') || 'null'); localStorage.removeItem('codlab_oauth'); } catch (e) { }
      if (ACC.list.some(a => a.id === id) && !pend && ACC.cur === id) { loadAccount(id); startApp(); return; }
      let remote = null; try { remote = await CLOUD.fetchMine(); } catch (e) { }
      loginWithCloud(sess.user, sess.user.email, remote, false); return;
    }
    const acc = curAcc();
    if (acc && (acc.guest || acc.cloud)) { loadAccount(acc.id); startApp(); return; }
    welcome();
  }
  boot();
}
