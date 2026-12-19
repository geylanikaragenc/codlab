/* QuaTro CodLab – uygulama (SQL, HTML, CSS, Python) */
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
  const defProg = () => ({ track: 'sql', codeRuns: 0, projDone: {}, tlabs: {}, bdg: {}, xp: 0, streak: 0, best: 0, lastDay: null, hearts: 5, heartTs: Date.now(), done: {}, labs: {}, todayXp: 0, today: null, perfect: 0, runs: 0, hist: [], gems: 50, freezes: 0, xpLog: {}, mistakes: [], q: null, qDone: 0, answered: 0, correct: 0, bestCombo: 0, labWins: 0, frozen: 0, quiz: {}, quizN: 0, trackXp: {}, v: 4 });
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
  // Seri tatili: yılda en fazla 14 gün; tatildeki günler seriyi bozmaz ve dondurucu harcamaz
  const VAC_MAX = 14;
  const vacLeft = () => { const y = new Date().getFullYear(); return VAC_MAX - ((S.vacUsed && S.vacUsed[y]) || 0); };
  function vacText() { const d = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5); return S.vac && S.vac.to >= d ? I18('Tatildesin') + ': ' + (S.vac.to - d + 1) + ' ' + I18('gün kaldı') : I18('Ara vermen gerekirse serin korunur. Bu yıl kalan') + ': ' + vacLeft() + ' ' + I18('gün'); }
  function vacSheet() {
    const d = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
    if (S.vac && S.vac.to >= d) { const used = d - S.vac.from; const y = new Date().getFullYear(); S.vacUsed = S.vacUsed || {}; S.vacUsed[y] = Math.max(0, (S.vacUsed[y] || 0) - (S.vac.to - d)); S.vac = null; save(); toast('Seri tatili bitti. Tekrar hoş geldin!'); return go('me'); }
    const left = vacLeft(); if (left <= 0) return toast('Bu yılki tatil hakkını kullandın.');
    const box = h(`<div><h3 style="margin:0 0 6px">Seri tatili</h3><p class="sub">${esc(I18('Tatil boyunca ders yapmasan da serin bozulmaz. Lig puanları etkilenmez. Bu yıl kalan hakkın:') + ' ' + left + ' ' + I18('gün') + '.')}</p><div class="segm" style="display:flex;gap:8px;margin:12px 0">${[3, 7, 14].filter(n => n <= left).map(n => `<button class="btn small ghost" data-n="${n}" type="button">${n} ${esc(I18('gün'))}</button>`).join('')}</div></div>`);
    const sh = sheet(box);
    $$('[data-n]', box).forEach(b => b.addEventListener('click', () => { const n = +b.dataset.n, y = new Date().getFullYear(); S.vac = { from: d, to: d + n - 1 }; S.vacUsed = S.vacUsed || {}; S.vacUsed[y] = (S.vacUsed[y] || 0) + n; save(); sh.close(); toast('İyi tatiller! Serin korunuyor.'); go('me'); }));
  }
  function applyFreeze() {
    if (!S.lastDay || S.lastDay === today() || S.lastDay === yesterday()) return;
    let missed = dayDiff(S.lastDay, today()) - 1;
    if (S.vac && missed > 0) { const dn = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5), first = dn - missed; let cov = 0; for (let k = first; k < dn; k++) if (k >= S.vac.from && k <= S.vac.to) cov++; if (cov) { missed -= cov; if (missed <= 0) { S.lastDay = yesterday(); save(); return; } } }
    if (missed > 0 && S.freezes >= missed) { S.freezes -= missed; S.frozen += missed; S.lastDay = yesterday(); save(); setTimeout(() => toast(`Seri dondurucu kullanıldı: ${missed} gün kaçırdın ama ${S.streak} günlük serin korundu.`), 900); }
  }
  const HEART_MS = 20 * 60e3;
  function refill() {
    if (S.hearts >= 5) { S.heartTs = Date.now(); return; }
    const n = Math.floor((Date.now() - S.heartTs) / HEART_MS);
    if (n > 0) { S.hearts = Math.min(5, S.hearts + n); S.heartTs = S.hearts >= 5 ? Date.now() : S.heartTs + n * HEART_MS; save(); }
  }
  function addXp(n) {
    if (n > 0 && (S.xp2Until || 0) > Date.now()) n *= 2; // çip dükkânından alınan Çift XP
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

  const RANKS = [[0, 'Çaylak'], [100, 'Kod Çırağı'], [300, 'Hata Avcısı'], [700, 'Atölye Ustası'], [1200, 'Sistem Kurucu'], [2000, 'Mimar'], [3500, 'CodLab Efsanesi']];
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
    if (st.music === undefined) st.music = true; if (st.mvol === undefined) st.mvol = 0.5;
    try { window.MUSIC && MUSIC.configure(st.music, st.mvol); } catch (e) { }
    const [a1, a2] = ACCENTS[st.accent] || ACCENTS[0];
    r.style.setProperty('--pri', a1); r.style.setProperty('--pri2', a2);
    r.classList.toggle('rm', !!st.rm);
    const th = st.theme === 'system' ? (matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : st.theme;
    r.dataset.theme = th || 'dark';
    const mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = th === 'light' ? '#f5f6fa' : '#0c0d12';
    if (window.I18N) I18N.set(st.lang || 'tr');
    r.style.setProperty('--zoom', st.font / 100);
    document.body.style.zoom = st.font === 100 ? '' : st.font / 100;
    applySkin();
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
  /* Önizleme penceresi: tarayıcı gibi açılır (sekmede <title>, adres çubuğu, yenile). getCode her yenilemede güncel kodu verir. */
  function browserWin(lang, getCode, html) {
    const pageTitle = () => {
      const src = lang === 'html' ? getCode() : (html || '');
      let t = ''; try { t = new DOMParser().parseFromString(src, 'text/html').title.trim(); } catch (x) { }
      return t || I18(lang === 'css' ? 'QuaTro Kafe' : 'Adsız sayfa');
    };
    const ov = h(`<div class="bw-ov" role="dialog" aria-modal="true" aria-label="${esc(I18('Önizleme'))}"><div class="bw">
      <div class="bw-top"><span class="bw-dots"><i></i><i></i><i></i></span><div class="bw-tab"><span class="bw-fav">${IC.globe}</span><span class="bw-tt"></span></div><button class="bw-x" type="button" aria-label="${esc(I18('Kapat'))}">${IC.x}</button></div>
      <div class="bw-bar"><button class="bw-rl" type="button" aria-label="${esc(I18('Yenile'))}">${IC.refresh}</button><div class="bw-url notr"><span>🔒</span> codlab.quatro/${lang === 'css' ? 'stil' : 'index'}.html</div></div>
      <iframe class="bw-frame" title="${esc(I18('Önizleme'))}"></iframe></div></div>`);
    const draw = () => { const tt = pageTitle(); $('.bw-tt', ov).textContent = tt; $('.bw-tt', ov).title = tt; CODE.preview($('iframe', ov), lang, getCode(), html); };
    document.body.appendChild(ov); draw(); sndTap();
    pushLayer(() => ov.remove());
    $('.bw-x', ov).addEventListener('click', closeTop);
    $('.bw-rl', ov).addEventListener('click', () => { sndTap(); draw(); });
    ov.addEventListener('click', (e) => { if (e.target === ov) closeTop(); });
    setTimeout(() => $('.bw-x', ov).focus(), 30);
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
      let seed = 0; for (const c of t + (P ? P.id : '') + (S.qRerollDay === t && S.qSeed ? ':r' + S.qSeed : '')) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
      const R = SQ.rng(seed); const ids = Object.keys(QUESTS); const pick = [];
      while (pick.length < 3) { const id = ids[Math.floor(R() * ids.length)]; if (!pick.includes(id)) pick.push(id); }
      S.q = { day: t, items: pick.map(id => ({ id, p: 0, c: false })), bonus: false }; save();
    }
    return S.q;
  }
  // Haftalık görevler: XP ve aktif gün xpLog'dan, ders sayısı sayaçtan; hafta pazartesi başlar
  const WQUESTS = [['xp', 'Bu hafta 300 XP kazan', 300, 60], ['days', 'Haftada 5 gün çalış', 5, 60], ['lessons', 'Bu hafta 12 ders bitir', 12, 60]];
  function wquests() {
    const dow = (new Date().getDay() + 6) % 7, wk = daysAgo(dow);
    if (!S.wq || S.wq.wk !== wk) S.wq = { wk, lessons: 0, claimed: [] };
    const ds = []; for (let k = 0; k <= dow; k++) ds.push(daysAgo(k));
    return { q: S.wq, p: { xp: ds.reduce((a, d) => a + (S.xpLog[d] || 0), 0), days: ds.filter(d => (S.xpLog[d] || 0) > 0).length, lessons: S.wq.lessons }, left: 7 - dow };
  }
  function quest(id, n) {
    if (!P) return;
    if (id === 'lessons') wquests().q.lessons += n;
    const q = quests(); const it = q.items.find(x => x.id === id); if (!it) return;
    const goal = QUESTS[id].n, before = it.p;
    it.p = id === 'combo' ? Math.max(it.p, n) : it.p + n;
    if (before < goal && it.p >= goal) setTimeout(() => toast(`Günlük görev tamam: ${QUESTS[id].t}. Ödülünü Görevler'den al.`), 700);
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
    robot: ['ileri(', 'saga_don()', 'sola_don()', ')', '(', ':', 'for ', 'in ', 'range(', 'while ', 'not ', 'if ', 'else:', 'elif ', 'engel_var()', 'hedefte()', 'cizgi("', 'isik("', 'ses("', 'pil_var()', 'pil_al()', '"', '=', 'def ', '    '],
    cs: ['Console.WriteLine(', ')', '(', '"', '$"', '{', '}', ';', '=', '==', 'int ', 'double ', 'string ', 'bool ', 'var ', 'if (', 'else ', 'for (', 'foreach (', ' in ', 'while (', 'return ', 'new ', '[', ']', '.Length', 'List<', '>', 'Console.ReadLine()', 'int.Parse(']
  };
  /* SQL editörü: açılır başlıklar altında gruplu ifadeler; tablolar/sütunlar seçili veritabanından gelir */
  const SQLG = [
    ['cmd', 'Komutlar', ['SELECT', 'FROM', 'WHERE', 'DISTINCT', 'AS', 'ORDER BY', 'ASC', 'DESC', 'GROUP BY', 'HAVING', 'FETCH FIRST 5 ROWS ONLY', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM']],
    ['join', 'Birleştirme', ['JOIN', 'LEFT JOIN', 'ON', 'UNION', 'EXISTS']],
    ['cond', 'Koşullar', ['AND', 'OR', 'NOT', '=', '<>', '<', '>', '<=', '>=', 'IN', 'BETWEEN', 'LIKE', "'%", 'IS NULL', 'IS NOT NULL', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END']],
    ['fn', 'Fonksiyonlar', ['COUNT(', 'SUM(', 'AVG(', 'MIN(', 'MAX(', 'ROUND(', 'UPPER(', 'LOWER(', 'LENGTH(', 'NVL(', 'ROW_NUMBER() OVER (', 'RANK() OVER (', 'PARTITION BY']],
    ['sym', 'Semboller', ['*', ',', "'", '(', ')', '.', ';']]
  ];
  /* Diğer diller için de gruplu (filtreli) ifade çubuğu: başlığa dokununca yalnızca o gruptaki ifadeler açılır */
  const LANGG = {
    html: [['yap', 'Sayfa yapısı', ['<!DOCTYPE html>', '<html lang="tr">', '<head>', '<title>', '<meta charset="UTF-8">', '<meta name="viewport" content="width=device-width, initial-scale=1">', '<link rel="stylesheet" href="">', '<style>', '<body>']],
      ['txt', 'Metin', ['<h1>', '<h2>', '<h3>', '<p>', '<strong>', '<em>', '<br>', '<hr>', '<span>', '<blockquote>', '<!--  -->']],
      ['med', 'Bağlantı ve medya', ['<a href="">', '<img src="" alt="">', '<figure>', '<figcaption>', '<video controls>', '<audio controls>', '<source src="">', '<iframe src="">']],
      ['lst', 'Liste ve tablo', ['<ul>', '<ol>', '<li>', '<table>', '<caption>', '<thead>', '<tbody>', '<tr>', '<th>', '<td>']],
      ['frm', 'Form', ['<form>', '<label for="">', '<input type="text">', '<input type="email">', '<input type="checkbox">', '<textarea>', '<select>', '<option>', '<button type="submit">']],
      ['sec', 'Bölümler', ['<header>', '<nav>', '<main>', '<section>', '<article>', '<aside>', '<footer>', '<div>']],
      ['att', 'Öznitelikler', ['class=""', 'id=""', 'href=""', 'src=""', 'alt=""', 'type=""', 'name=""', 'placeholder=""', 'required', 'target="_blank"', 'lang=""']],
      ['sym', 'Semboller', ['</>', '<', '>', '</', '/>', '=', '"']]],
    css: [['sel', 'Seçiciler', ['.', '#', '*', ':root', ':hover', ':focus', '::before', '>', ',', '@media (max-width: 600px)']],
      ['txt', 'Renk ve yazı', ['color: ', 'background-color: ', 'background: ', 'font-size: ', 'font-family: ', 'font-weight: ', 'text-align: ', 'line-height: ', 'text-decoration: ']],
      ['box', 'Kutu modeli', ['padding: ', 'margin: ', 'border: ', 'border-radius: ', 'width: ', 'max-width: ', 'height: ', 'box-sizing: border-box;']],
      ['lay', 'Yerleşim', ['display: ', 'flex', 'grid', 'gap: ', 'justify-content: ', 'align-items: ', 'flex-direction: ', 'grid-template-columns: ', 'position: ', 'top: ', 'left: ', 'z-index: ']],
      ['fx', 'Efektler', ['transition: ', 'transform: ', 'opacity: ', 'box-shadow: ', 'animation: ', '@keyframes ', 'var(--']],
      ['unit', 'Değerler', ['px', '%', 'rem', 'em', 'vh', 'fr', 'auto', 'center', 'none', 'solid', '#']],
      ['sym', 'Semboller', ['{', '}', ':', ';', '(', ')']]],
    python: [['io', 'Girdi ve çıktı', ['print(', 'input(', 'int(', 'float(', 'str(', 'f"{', 'round(']],
      ['cond', 'Koşullar', ['if ', 'elif ', 'else:', '==', '!=', '>=', '<=', 'and ', 'or ', 'not ']],
      ['loop', 'Döngüler', ['for ', ' in ', 'range(', 'while ', 'break', 'continue']],
      ['fn', 'Fonksiyonlar', ['def ', 'return ', 'len(', 'sum(', 'max(', 'min(', 'sorted(', 'class ', 'self']],
      ['data', 'Veri', ['[', ']', '{', '}', '.append(', '.items()', '.get(', '.upper()', '.lower()', '.split(', 'True', 'False', 'None']],
      ['sym', 'Semboller', ['(', ')', ':', '=', '"', ',', '    ']]],
    js: [['io', 'Çıktı ve girdi', ['console.log(', 'prompt(', 'Number(', 'String(', '`${', '.toFixed(']],
      ['var', 'Değişkenler', ['let ', 'const ', '=', '===', '!==', 'true', 'false', 'null', 'undefined']],
      ['cond', 'Koşullar', ['if (', 'else ', '&&', '||', '!', 'switch (', 'case ', 'break;']],
      ['loop', 'Döngüler', ['for (', ' of ', 'while (', 'break', 'continue']],
      ['fn', 'Fonksiyonlar', ['function ', 'return ', '=>', '.map(', '.filter(', '.forEach(', '.reduce(', '.push(', '.length', '.includes(', 'Math.']],
      ['sym', 'Semboller', ['(', ')', '{', '}', '[', ']', ';', '"', "'", '`', ',']]],
    cs: [['io', 'Çıktı ve girdi', ['Console.WriteLine(', 'Console.Write(', 'Console.ReadLine()', 'int.Parse(', 'double.Parse(', '$"{']],
      ['type', 'Türler', ['int ', 'double ', 'string ', 'bool ', 'var ', 'new ', 'List<', 'Dictionary<', 'true', 'false']],
      ['cond', 'Koşullar', ['if (', 'else ', '==', '!=', '&&', '||', 'switch (', 'case ', 'break;']],
      ['loop', 'Döngüler', ['for (', 'foreach (', ' in ', 'while (', 'break', 'continue']],
      ['fn', 'Metotlar ve sınıflar', ['static ', 'void ', 'return ', 'class ', 'public ', 'private ', '.Length', '.Count', '.Add(', 'Math.']],
      ['sym', 'Semboller', [';', '{', '}', '(', ')', '[', ']', '"', '=', '    ']]],
    robot: [['move', 'Hareket', ['ileri(', 'geri(', 'saga_don()', 'sola_don()']],
      ['sense', 'Sensörler', ['engel_var()', 'hedefte()', 'cizgi("', 'isik_seviyesi()', 'pil_var()', 'mesafe()']],
      ['act', 'Eylemler', ['pil_al()', 'isik("', 'ses("', 'led(', 'led_temizle()', 'ekran("', 'bekle(']],
      ['flow', 'Akış', ['for ', ' in ', 'range(', 'while ', 'not ', 'if ', 'elif ', 'else:', 'def ', 'return ', 'break']],
      ['sym', 'Semboller', ['(', ')', ':', '=', '"', '    ']]]
  };
  const POOL = {
    html: 'html head body title meta link h1 h2 h3 h4 p br hr a img ul ol li div span strong em header nav main section article footer form input label button select option textarea table thead tbody tr th td href src alt class id type for name value placeholder required target width height colspan lang charset'.split(' '),
    css: 'color background background-color font-size font-family font-weight text-align line-height padding padding-top padding-left padding-right padding-bottom margin margin-top margin-left margin-right margin-bottom border border-bottom border-radius width max-width height display flex grid inline-block block none justify-content align-items flex-direction gap grid-template-columns repeat transition text-decoration box-sizing border-box center space-between column bold solid dashed dotted'.split(' '),
    python: 'print input int float str len range list dict append sum max min sorted upper lower strip items get True False None return while break continue elif else import'.split(' '),
    js: 'console log let const function return if else for while of in true false null undefined length push pop map filter reduce forEach includes join split toUpperCase toLowerCase Math Number String parseInt prompt class constructor this new switch case break'.split(' '),
    robot: 'ileri geri sola_don saga_don engel_var mesafe hedefte cizgi isik_seviyesi pil_var pil_al isik ses bekle ekran led led_temizle print range while for if elif else not True False def break return'.split(' '),
    cs: 'Console WriteLine Write ReadLine int double string bool var if else for foreach while return new List Dictionary Add Count Length Contains class public private static void Math int.Parse switch case break try catch'.split(' ')
  };
  function editor(host, initial, opts) {
    opts = opts || {}; const lang = opts.lang || 'sql';
    const el = h(`<div><div class="editor"><span class="ed-lang">${esc(lang === 'python' ? 'py' : lang === 'cs' ? 'c#' : lang)}</span><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="${lang === 'sql' ? 'SQL sorgusu' : 'Kod'}" rows="${opts.rows || 4}"></textarea></div><div class="chips" role="toolbar" aria-label="Hızlı ekle"></div></div>`);
    host.appendChild(el);
    const ta = $('textarea', el), pre = $('pre', el), chips = $('.chips', el);
    const paint = (v) => lang === 'sql' ? hl(v) : UI.hlLang(v, lang);
    const curWord = () => { const s = ta.selectionStart ?? ta.value.length; const m = ta.value.slice(0, s).match(lang === 'css' ? /([A-Za-z_-][\w-]*)$/ : /([A-Za-z_][\w.]*)$/); return m ? m[1] : ''; };
    let openG = null; const grouped = lang === 'sql' || !!LANGG[lang];
    if (grouped) chips.classList.add('grouped');
    const dbTables = () => { const t = typeof opts.tables === 'function' ? opts.tables() : opts.tables; return (t && t.length ? t : ['employees', 'departments', 'jobs', 'locations', 'countries', 'regions']).slice(); };
    const dbCols = () => { const db = typeof opts.db === 'function' ? opts.db() : opts.db; if (!db) return []; const out = new Set(); dbTables().forEach(t => { try { (db.exec(`select name from pragma_table_info('${t}')`)[0]?.values || []).forEach(r => out.add(String(r[0]).toLowerCase())); } catch (e) { } }); return [...out]; };
    const groups = () => lang !== 'sql' ? LANGG[lang] : [['tbl', 'Tablolar', dbTables()]].concat(opts.db ? [['col', 'Sütunlar', dbCols()]] : []).concat(SQLG);
    const drawChips = () => {
      const w = curWord(); let list = CHIPS[lang] || CHIPS.sql, sugg = false;
      if (w.length >= 2) {
        const lw = w.toLowerCase().replace(/^\w+\./, '');
        const pool = lang === 'sql' ? [...new Set([...UI.KW, ...UI.FN, ...UI.TB, ...COLS])] : POOL[lang] || [];
        const m = pool.filter(x => x.startsWith(lw) && x !== lw).slice(0, 12);
        if (m.length) { list = m; sugg = true; }
      }
      if (grouped) {
        const G = groups(); const chip = (c, cls, s1) => `<button class="chip ${cls}" type="button" data-s="${s1}" data-v="${esc(c)}"${c === '</>' ? ` aria-label="${esc(I18('Son açılan etiketi kapat'))}"` : ''}>${esc(c === '    ' ? '⇥ tab' : c)}</button>`;
        const sg = sugg ? `<div class="cg-row sg">${list.map(c => chip(lang === 'sql' && UI.KW.has(c) ? c.toUpperCase() : c, 'sg', 1)).join('')}</div>` : '';
        const g = G.find(x => x[0] === openG);
        chips.innerHTML = sg + `<div class="cg-heads">${G.map(([id, t, l]) => `<button class="cg-h ${openG === id ? 'on' : ''}" type="button" data-g="${id}" aria-expanded="${openG === id}">${esc(I18(t))}<small>${l.length}</small>${IC.chev || '▾'}</button>`).join('')}</div>` + (g ? `<div class="cg-row">${g[2].map(c => chip(c, g[0] === 'tbl' || g[0] === 'col' ? 'tb notr' : g[0] === 'sym' || g[0] === 'unit' ? '' : 'k notr', 0)).join('')}</div>` : '');
        return;
      }
      chips.innerHTML = list.map(c => `<button class="chip ${sugg ? 'sg' : /^[A-Z]/.test(c) || /^<|^(if|for|def|while|print)/.test(c) ? 'k' : ''}" type="button" data-s="${sugg ? 1 : 0}" data-v="${esc(c)}">${esc(sugg && lang === 'sql' && UI.KW.has(c) ? c.toUpperCase() : c === '    ' ? '⇥ tab' : c)}</button>`).join('');
    };
    let errLine = 0;
    // Satır numaraları: her mantıksal satır ayrı boyanır (uzun satır kayarsa numara ilk görsel satırda kalır)
    const paintLines = (v) => v.split('\n').map((ln, k) => `<span class="l${errLine === k + 1 ? ' err' : ''}">${paint(ln) || '\u200b'}</span>`).join('');
    const sync = () => { pre.innerHTML = paintLines(ta.value); ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight, opts.min || 104) + 'px'; opts.onChange && opts.onChange(ta.value); drawChips(); };
    ta.addEventListener('input', () => { errLine = 0; sync(); }); ta.addEventListener('click', drawChips); ta.addEventListener('keyup', (e) => { if (e.key.startsWith('Arrow')) drawChips(); });
    ta.addEventListener('focus', () => { activeEditor = api; });
    let escOut = false; ta.setAttribute('aria-describedby', 'ed-kb-help');
    if (!document.getElementById('ed-kb-help')) document.body.appendChild(h(`<p id="ed-kb-help" class="sr-only">${esc(I18('Tab girinti ekler. Editörden çıkmak için önce Esc, sonra Tab tuşuna bas. Çalıştırmak için Ctrl+Enter.'))}</p>`));
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); opts.onRun && opts.onRun(); return; }
      if (e.key === 'Escape') { escOut = true; return; }
      if (e.key === 'Tab' && escOut) { escOut = false; return; } // Esc sonra Tab: odak editörden çıkar (klavye tuzağı olmasın)
      if (e.key !== 'Shift') escOut = false;
      if (e.key === 'Tab') { e.preventDefault(); const f = $('.chip[data-s="1"]', chips); if (f) f.click(); else insert(CON(lang) || lang === 'cs' ? '    ' : '  ', true); return; }
      if (e.key === 'Enter' && lang !== 'sql') { // otomatik girinti
        const s0 = ta.selectionStart, before = ta.value.slice(0, s0); const line = before.split('\n').pop();
        let ind = (line.match(/^\s*/) || [''])[0];
        if ((lang === 'python' || lang === 'robot') && /:\s*$/.test(line)) ind += '    ';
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
    const openTag = () => { const st = []; const v = ta.value.slice(0, ta.selectionStart ?? ta.value.length).replace(/<!--[\s\S]*?-->/g, ''); const re = /<(\/?)([a-zA-Z][\w-]*)[^<>]*?(\/?)>/g; let m; while ((m = re.exec(v))) { const n = m[2].toLowerCase(); if (/^(br|img|input|meta|link|hr|source|area|col|wbr|track|base|embed)$/.test(n) || m[3]) continue; if (m[1]) { const k = st.lastIndexOf(n); if (k >= 0) st.length = k; } else st.push(n); } return st.pop(); };
    chips.addEventListener('click', (e) => { const gh = e.target.closest('.cg-h'); if (gh) { openG = openG === gh.dataset.g ? null : gh.dataset.g; sndTap(); drawChips(); return; } const b = e.target.closest('.chip'); if (!b) return; sndTap(); if (b.dataset.s === '1') complete(b.dataset.v); else if (b.dataset.v === '</>') { const t = openTag(); if (t) insert('</' + t + '>', true); else toast(I18('Kapatılacak açık etiket yok.')); } else insert(b.dataset.v); });
    const api = { get: () => ta.value, set: (v) => { ta.value = v; errLine = 0; sync(); }, insert, focus: () => ta.focus(), el, mark: (n) => { errLine = n > 0 && n <= ta.value.split('\n').length ? n : 0; pre.innerHTML = paintLines(ta.value); } };
    api.set(initial || ''); activeEditor = api;
    return api;
  }

  /* =========================================================
     5. SONUÇ TABLOSU, ŞEMA, ER DİYAGRAMI
     ========================================================= */
  // Hata mesajından satır numarasını çıkar (Python: "line 3", JS: ":3:", C#: "(3,", TR çeviri: "satır 3")
  const errLineOf = (msg) => { const m = String(msg || '').match(/(?:line|satır|Zeile)\s+(\d+)|<anonymous>:(\d+)|\((\d+),\d+\)/i); return m ? +(m[1] || m[2] || m[3]) : 0; };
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
    const box = h(`<div><h3 style="margin:0 0 4px">İlişki diyagramı</h3><p class="sub" style="margin:0 0 10px">Sarı PK = birincil anahtar, mavi FK = başka tabloya bakan yabancı anahtar. Çizgiler tabloların nasıl bağlandığını gösterir; kaydırarak gez.</p><div class="er">${erSVG(db)}</div></div>`);
    sheet(box);
  }

  /* =========================================================
     6. ÜST ÇUBUK, SEKMELER, MAĞAZA
     ========================================================= */
  /* Kurslar (SQL + kod yolları) */
  const TRACK_IDS = ['sql', 'html', 'css', 'javascript', 'python', 'csharp', 'robotik'];
  const LANG_IDS = TRACK_IDS.filter(x => x !== 'robotik'); // 'Altı dilli' rozeti yalnızca programlama dillerini sayar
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
  /* Kullanıcının seçtiği diller: ana menüde yalnızca bunlar görünür (eski hesaplar ve misafir: hepsi) */
  const myTracks = () => { const t = (S.tracks || []).filter(x => TRACK_IDS.includes(x)); return t.length ? TRACK_IDS.filter(x => t.includes(x)) : TRACK_IDS.slice(); };
  function setMyTracks(list) { list = TRACK_IDS.filter(x => list.includes(x)); if (!list.length) return; S.tracks = list; if (!list.includes(S.track)) S.track = list[0]; save(); if (window.CLOUD) CLOUD.setMainTrack && CLOUD.setMainTrack(S.track); }
  function setTrack(id) { if (!TRACK_IDS.includes(id)) return; if (S.tracks && S.tracks.length && !S.tracks.includes(id)) S.tracks = TRACK_IDS.filter(x => x === id || S.tracks.includes(x)); S.track = id; save(); if (window.CLOUD) CLOUD.setMainTrack && CLOUD.setMainTrack(id); }
  function trackPicker(sel, onChange) {
    const g = h('<div class="trk-pick multi"></div>');
    TRACK_IDS.forEach(id => { const t = TRACK(id); const b = h(`<button class="trk ${sel.has(id) ? 'cur' : ''}" type="button" aria-pressed="${sel.has(id)}" style="--tc:${t.color}"><span class="ti">${IC[t.icon]}</span><b class="notr">${esc(t.name)}</b><span class="tck" aria-hidden="true">${IC.check}</span></button>`);
      b.addEventListener('click', () => { if (sel.has(id)) sel.delete(id); else sel.add(id); b.classList.toggle('cur', sel.has(id)); b.setAttribute('aria-pressed', sel.has(id)); sndTap(); onChange && onChange(); }); g.appendChild(b); });
    return g;
  }
  function tracksSheet() {
    const sel = new Set(myTracks());
    const box = h(`<div><h3 style="margin:0 0 4px">Öğrendiğin diller</h3><p class="sub">Ana menüde yalnızca seçtiğin diller görünür. Bir dili kaldırmak ilerlemeni silmez; sonra geri ekleyebilirsin.</p></div>`);
    const sv = h(`<button class="btn block" type="button" style="margin-top:14px">Kaydet</button>`);
    box.appendChild(trackPicker(sel, () => { sv.disabled = !sel.size; })); box.appendChild(sv);
    const s = sheet(box);
    sv.addEventListener('click', () => { if (!sel.size) return toast('En az bir dil seç.'); setMyTracks([...sel]); s.close(); renderTop(); toast('Dillerin güncellendi.'); setTimeout(() => go(tab === 'me' ? 'me' : 'home'), 60); });
  }
  function energyHTML(n, inf) {
    if (inf) return `<span class="energy inf" aria-label="Sınırsız enerji">∞</span>`;
    return `<span class="energy ${n <= 1 ? 'low' : ''}" aria-label="Enerji ${n}/5">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? '' : 'off'}"></i>`).join('')}</span>`;
  }
  const SHORT = { sql: 'SQL', html: 'HTML', css: 'CSS', python: 'Py', javascript: 'JS', csharp: 'C#', robotik: 'Robo' };
  function renderTop() {
    if (!P) return; refill(); testerBoost(); const tr = curTrack();
    UI.avatarMine = UI.avKey0(P.avatar);
    $('#stats').innerHTML = `<button class="track-chip" type="button" data-a="track" style="--tc:${tr.color}" aria-label="${esc(I18('Kursu değiştir') + ': ' + tr.name)}">${IC[tr.icon]}<b>${esc(tr.name)}</b><i class="sn notr">${esc(SHORT[tr.id] || tr.name)}</i></button><button class="stat streak" type="button" data-a="streak" aria-label="${esc(I18('Seri') + ': ' + streakNow() + ' ' + I18('gün'))}">${IC.pulse}${streakNow()}</button><button class="stat gem" type="button" data-a="shop" aria-label="${esc(S.gems + ' ' + I18('çip') + ', ' + I18('mağaza'))}">${IC.chip}${S.gems}</button><button class="stat heart ${S.hearts <= 1 ? 'low' : ''}" type="button" data-a="shop" aria-label="${esc(I18('Enerji') + ': ' + S.hearts + '/5')}">${IC.energy}${S.hearts}</button><button class="me-btn" type="button" data-a="me" aria-label="Profil">${UI.avatar(P.avatar, 36)}</button>`;
  }
  function trackSheet() {
    const box = h(`<div><h3 style="margin:0 0 4px">Ne üzerinde çalışmak istersin?</h3><p class="sub">İlerlemen her kursta ayrı tutulur. İstediğin an geçiş yapabilirsin.</p><div class="tracks"></div></div>`);
    myTracks().forEach(id => box.querySelector('.tracks').appendChild(trackCard(id, () => { s.close(); setTrack(id); setTimeout(() => go('learn'), 60); })));
    const ed = h(`<button class="btn block ghost" type="button" style="margin-top:12px">${IC.plus || '+'} Dil ekle ya da kaldır</button>`); box.appendChild(ed);
    const s = sheet(box);
    ed.addEventListener('click', () => { s.close(); setTimeout(tracksSheet, 80); });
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
      <p class="sub" style="font-size:14px">Bir günü kaçırırsan seri dondurucu serini korur. Market’ten alabilirsin.</p><div style="display:flex;gap:10px"><button class="btn shp" style="flex:1" type="button">Mağaza</button>${streakNow() > 0 ? `<button class="btn ghost shr" style="flex:1" type="button">${IC.share} ${esc(I18('Paylaş'))}</button>` : ''}</div></div>`);
    const s = sheet(box); $('.shp', box).addEventListener('click', () => { s.close(); setTimeout(shop, 60); });
    const sh = $('.shr', box); sh && sh.addEventListener('click', () => shareText('QuaTro CodLab', I18('QuaTro CodLab’da {n} günlük serim var! Sen de kodlamayı her gün biraz öğren.').replace('{n}', streakNow()), SITE));
  }
  /* ---------- Market: Premium (Google Play ile; satın alım sunucuda doğrulanınca etkinleşir) + Çip dükkânı ---------- */
  const PREMIUM = [
    { id: 'vip_monthly', kind: 'vip', name: 'CodLab VIP · Aylık', price: '149,99 ₺', per: 'ay', tag: '' },
    { id: 'vip_yearly', kind: 'vip', name: 'CodLab VIP · Yıllık', price: '1.199,99 ₺', per: 'yıl', tag: '%33 indirim' },
    { id: 'remove_ads', kind: 'ads', name: 'Reklamsız', price: '79,99 ₺', per: 'tek seferlik', tag: '' }
  ];
  const CHIP_PACKS = [['chips_500', 500, 0, '49,99 ₺'], ['chips_1200', 1200, 100, '109,99 ₺'], ['chips_3000', 3000, 450, '254,99 ₺'], ['chips_7000', 7000, 1400, '559,99 ₺']];
  // Gerçek parayla alınan takviyeler (Play Faturalandırma ile etkinleşir); çiple satılmaz
  const BOOSTS = [['refill_energy', 'Enerjiyi doldur', 'Beş enerji hücresinin hepsi anında dolar.', '49,99 ₺', 'energy', 'var(--good)'], ['streak_freeze', 'Seri dondurucu', 'Bir gün ders yapmazsan serin bozulmaz. En fazla 2 tane taşıyabilirsin.', '99,99 ₺', 'ice', 'var(--sig)']];
  const VIP_PERKS = ['Sınırsız enerji: hata yapınca ders kesilmez', 'Her ay 2 seri dondurucu hediye', 'Özel VIP teması, profil çerçevesi ve rozeti', 'Reklamsız kullanım', 'Her gün ek çip ödülü'];
  function premiumInfo(name) {
    const box = h(`<div style="text-align:center"><div style="color:var(--gold);width:52px;margin:0 auto">${IC.crown}</div><h3 style="margin:6px 0">${esc(I18(name))}</h3>
      <p class="sub">${esc(I18('Premium satın alımlar CodLab Google Play’de yayınlandığında, Play Faturalandırma üzerinden açılacak. Ödeme Google tarafından alınır; kart bilgin bize ulaşmaz.'))}</p>
      <p class="sub" style="font-size:12.5px">${esc(I18('18 yaşından küçüksen satın almadan önce ebeveyninden izin al.'))}</p></div>`);
    sheet(box);
  }
  function shop(tab0) {
    refill();
    const w = h(`<div class="mkt"><div class="segm ach-seg" role="tablist"><button type="button" role="tab">${IC.crown} ${esc(I18('Premium'))}</button><button type="button" role="tab">${IC.chip} ${esc(I18('Çip dükkânı'))}</button></div><div class="mkt-body"></div></div>`);
    page(I18('Market'), w);
    let tab = tab0 || 0; const body = $('.mkt-body', w);
    const premium = () => {
      if (isTester()) body.appendChild(h(`<div class="card mkt-active">${IC.shield}<span>${esc(I18('Test hesabı: tüm dersler, lablar, ödüller ve VIP ayrıcalıkları açık; enerji ve çip sınırsız.'))}</span></div>`));
      // Örnek VIP profili: VIP teması, altın arka plan, VIP çerçevesi, unvan ve rozet bir arada
      const vs = (SKINS.find(x => x[0] === 'vip') || [])[2] || {};
      const demo = h(`<div class="vip-demo" style="--vp:${vs.pri};--vbg:${vs.bg};--vcard:${vs.card};--vline:${vs.line};--vsig:${vs.sig}">
        <div class="vd-lbl">${esc(I18('Örnek VIP profili'))}</div>
        <div class="pcard pbg-vip vd-card"><i class="pbg-fx" aria-hidden="true"></i><span class="pfr fr-vip vd-av">${UI.avatar(P.avatar, 68)}</span>
          <div class="pinfo"><h2>${esc(P.name || 'Ece')} <span class="vip-chip">${IC.crown}VIP</span></h2><div class="mute">@${esc(P.username || 'ece_kod')}</div><div class="ptitle">${IC.crown}${esc(I18('CodLab VIP'))}</div></div></div>
        <div class="vd-items"><span><i class="vd-sw" style="background:linear-gradient(135deg,${vs.bg},${vs.card} 55%,${vs.pri})"></i>${esc(I18('VIP altın gece teması'))}</span><span><i class="vd-sw pbg-vip"></i>${esc(I18('VIP altın arka plan'))}</span><span><i class="vd-sw vd-fr"></i>${esc(I18('VIP çerçevesi'))}</span><span><i class="vd-sw vd-badge">${IC.crown}</i>${esc(I18('VIP rozeti ve unvanı'))}</span></div></div>`);
      body.appendChild(h(`<div class="card mkt-vip"><div class="mkt-vh">${IC.crown}<div><b>CodLab VIP</b><small>${esc(I18('Öğrenmeyi hızlandıran ayrıcalıklar'))}</small></div></div>
        <ul>${VIP_PERKS.map(x => `<li>${IC.check}${esc(I18(x))}</li>`).join('')}</ul><div class="mkt-plans"></div></div>`));
      { const vc = body.lastElementChild; vc.insertBefore(demo, $('.mkt-plans', vc)); }
      PREMIUM.filter(p => p.kind === 'vip').forEach(p => {
        const b = h(`<button type="button" class="mkt-plan">${p.tag ? `<em>${esc(I18(p.tag))}</em>` : ''}<b>${esc(I18(p.per === 'ay' ? 'Aylık' : 'Yıllık'))}</b><span>${esc(p.price)}</span><small>/ ${esc(I18(p.per))}</small></button>`);
        b.addEventListener('click', () => premiumInfo(p.name)); $('.mkt-plans', body).appendChild(b);
      });
      const ad = PREMIUM.find(p => p.kind === 'ads');
      const ar = h(`<div class="shop-row"><div class="si" style="color:var(--sig)">${IC.shield}</div><div style="flex:1"><b>${esc(I18(ad.name))}</b><p>${esc(I18('Tek seferlik alım; uygulamadaki tüm reklamları kalıcı olarak kapatır. Şu an CodLab’de reklam yok; reklam eklenirse bu paket etkinleşir.'))}</p></div><button class="btn small ghost" type="button">${esc(ad.price)}</button></div>`);
      $('button', ar).addEventListener('click', () => premiumInfo(ad.name));
      body.appendChild(h(`<div class="sec-title">${esc(I18('Reklamsız kullanım'))}</div>`)); body.appendChild(ar);
      body.appendChild(h(`<div class="sec-title">${esc(I18('Çip paketleri'))}</div>`));
      const g = h('<div class="mkt-packs"></div>');
      CHIP_PACKS.forEach(([id, n, bonus, price], i) => {
        const b = h(`<button type="button" class="mkt-pack">${bonus ? `<em>+${bonus} ${esc(I18('hediye'))}</em>` : ''}<span class="mkt-gems">${IC.chip}${'<i></i>'.repeat(i)}</span><b>${n.toLocaleString('tr-TR')}</b><small>${esc(I18('çip'))}</small><span class="mkt-price">${esc(price)}</span></button>`);
        b.addEventListener('click', () => premiumInfo(`${n} ${I18('çip')}`)); g.appendChild(b);
      });
      body.appendChild(g);
      body.appendChild(h(`<div class="sec-title">${esc(I18('Takviyeler'))}</div>`));
      BOOSTS.forEach(([id, t, d, price, ic, col]) => {
        const r = h(`<div class="shop-row"><div class="si" style="color:${col}">${IC[ic]}</div><div style="flex:1"><b>${esc(I18(t))}</b><p>${esc(I18(d))}</p></div><button class="btn small ghost" type="button">${esc(price)}</button></div>`);
        $('button', r).addEventListener('click', () => premiumInfo(t)); body.appendChild(r);
      });
      body.appendChild(h(`<p class="sub mkt-legal">${esc(I18('Fiyatlara KDV dahildir. Abonelikler Google Play hesabından istediğin an iptal edilebilir; iptal, dönem sonunda geçerli olur. Dijital içerik anında teslim edildiği için, onayınla cayma hakkı kullanılamaz. Ayrıntılar Kullanım Koşulları’nda.'))}</p>`));
    };
    const chips = () => {
      const xpLeft = () => Math.max(0, Math.ceil(((S.xp2Until || 0) - Date.now()) / 60e3));
      const items = [
        ['xp15', 'Çift XP · 15 dakika', 'Sonraki 15 dakika boyunca kazandığın XP iki katına çıkar.', 100, IC.bolt || IC.star, 'var(--gold)', () => true, ''],
        ['xp60', 'Çift XP · 1 saat', 'Bir saat boyunca kazandığın XP iki katına çıkar.', 300, IC.bolt || IC.star, 'var(--gold)', () => true, ''],
        ['qreset', 'Görevleri yenile', 'Bugünün günlük görevleri yeni görevlerle değişir.', 60, IC.shuffle, 'var(--sig)', () => !(S.qRerollDay === today()), 'Görevleri bugün zaten yeniledin.']
      ];
      body.appendChild(h(`<div class="card ach-top"><div class="si" style="color:var(--gold);width:40px">${IC.chip}</div><div style="flex:1"><b class="big">${S.gems}</b><p class="sub" style="margin:2px 0 0">${esc(I18('çipin var. Ders, görev, lab, proje ve rozetlerden kazanırsın.'))}</p></div></div>`));
      const box = h('<div class="shop"></div>'); body.appendChild(box);
      if (xpLeft()) box.appendChild(h(`<div class="card mkt-active">${IC.bolt || IC.star}<span>${esc(I18('Çift XP etkin'))} · ${xpLeft()} ${esc(I18('dk'))}</span></div>`));
      box.appendChild(h(`<div class="sec-title" style="margin:4px 0 6px">${esc(I18('Güçlendiriciler'))}</div>`));
      items.forEach(([id, t, d, price, ic, col, can, why]) => {
        const row = h(`<div class="shop-row"><div class="si" style="color:${col}">${ic}</div><div style="flex:1"><b>${esc(I18(t))}</b><p>${esc(I18(d))}</p></div><button class="btn small" type="button">${IC.chip}${price}</button></div>`);
        $('button', row).addEventListener('click', () => {
          if (!can()) return toast(I18(why));
          if (S.gems < price) return toast(I18('Yeterli çipin yok. Görevleri tamamlayarak kazanabilirsin.'));
          S.gems -= price;
          if (id === 'xp15' || id === 'xp60') S.xp2Until = Math.max(Date.now(), S.xp2Until || 0) + (id === 'xp15' ? 15 : 60) * 60e3;
          if (id === 'qreset') { S.qRerollDay = today(); S.qSeed = (S.qSeed || 0) + 1; S.q = null; }
          save(); renderTop(); sndWin(); toast(I18('Satın alındı!')); render();
        });
        box.appendChild(row);
      });
      const cosRow = (key, name, price, prevHTML) => {
        const own = (S.unlock || []).includes(key);
        const row = h(`<div class="shop-row"><div class="si cos-si">${prevHTML}</div><div style="flex:1"><b>${esc(I18(name))}</b><p>${own ? esc(I18('Sende var · Ödüller’den seç')) : esc(I18('Ödüller sayfasından kullanılır'))}</p></div>${own ? `<span class="q-ok">${IC.check}</span>` : `<button class="btn small" type="button">${IC.chip}${price}</button>`}</div>`);
        const b = $('button', row); b && b.addEventListener('click', () => cosBuy(key, render)); box.appendChild(row);
      };
      const secT = (t) => box.appendChild(h(`<div class="sec-title" style="margin:14px 0 6px">${esc(I18(t))}</div>`));
      secT('Uygulama temaları');
      SKINS.filter(x => CHIP_COS['skin:' + x[0]]).forEach(([id, nm, c]) => cosRow('skin:' + id, nm, CHIP_COS['skin:' + id], `<span class="skin-sw mini" style="background:${c.bg}"><i style="background:${c.card}"></i><i style="background:${c.pri}"></i><i style="background:${c.sig}"></i></span>`));
      secT('Profil arka planları');
      PBG.filter(x => CHIP_COS['bg:' + x[0]]).forEach(([id, nm]) => cosRow('bg:' + id, nm, CHIP_COS['bg:' + id], `<span class="pbg-sw mini pbg-${id}"></span>`));
      secT('Profil çerçeveleri');
      FRAMES.filter(x => CHIP_COS['frame:' + x[0]]).forEach(([id, nm]) => cosRow('frame:' + id, nm, CHIP_COS['frame:' + id], `<span class="pfr fr-${id}">${UI.avatar(P.avatar, 34)}</span>`));
      secT('Unvanlar');
      TITLES.filter(x => CHIP_COS['title:' + x[0]]).forEach(([id, nm]) => cosRow('title:' + id, nm, CHIP_COS['title:' + id], `<span style="color:var(--gold)">${IC.crown}</span>`));
      box.appendChild(h(`<div class="sec-title" style="margin:14px 0 6px">${esc(I18('Robot parçaları'))}</div>`));
      AV_SHOP.forEach(([k, v, t, price]) => {
        const own = avOwned(k, v);
        const row = h(`<div class="shop-row"><div class="si av-si">${UI.avatar(Object.assign(P && P.avatar ? UI.avNorm(P.avatar) : UI.defaultAvatar(), { [k]: v }), 44, ['move', 'extra', 'deco', 'arms'].includes(k))}</div><div style="flex:1"><b>${esc(I18(t))}</b><p>${own ? esc(I18('Sende var · robot atölyesinde tak')) : esc(I18('Robot atölyesinde kullanılabilir'))}</p></div>${own ? '' : `<button class="btn small" type="button">${IC.chip}${price}</button>`}</div>`);
        const b = $('button', row); b && b.addEventListener('click', () => avBuy(k, v, render));
        box.appendChild(row);
      });
    };
    const render = () => { body.innerHTML = ''; $$('.mkt .ach-seg button', w).forEach((b, i) => { b.classList.toggle('on', i === tab); b.setAttribute('aria-selected', i === tab); }); (tab ? chips : premium)(); };
    $$('.mkt .ach-seg button', w).forEach((b, i) => b.addEventListener('click', () => { tab = i; render(); sndTap(); }));
    render();
  }


  let tab = 'home';
  const pct = n => (I18N.lang === 'tr' ? '%' + n : n + '%');
  const VIEWS = { home: viewHome, learn: viewLearn, labs: viewLabs, term: viewTerm, me: viewMe, league: (v) => { if (isGuest()) { requireAccount(I18('Haftalık lig ve arkadaşlar hesabı olan kullanıcılara açık.')); return viewHome(v); } return window.CLOUD ? CLOUD.leagueView(v) : null; } };
  function go(t) {
    if (!VIEWS[t]) t = 'home';
    tab = t; $$('.nav button').forEach(b => b.classList.toggle('on', b.dataset.t === t || (t === 'league' && b.dataset.t === 'home')));
    const v = $('#view'); v.innerHTML = ''; v.scrollTop = 0; VIEWS[t](v); renderTop();
    const tr = curTrack(); const lb = $('.nav button[data-t="labs"] span'), tb = $('.nav button[data-t="term"] span');
    if (lb) lb.textContent = I18(tr.id === 'sql' || tlabsOf(tr.id).length ? 'Lablar' : 'Projeler'); if (tb) tb.textContent = I18(tr.id === 'sql' ? 'Terminal' : 'Konsol');
    setTimeout(flushAwards, 700);
  }
  const I18 = (s) => window.I18N ? I18N.t(s) : s;

  /* =========================================================
     7. HESAP OLUŞTURMA (ONBOARDING)
     ========================================================= */
  const avDesc = (a) => { const n = UI.avNorm(a), N = UI.AV3.N; return I18('Robot yoldaş') + ': ' + [N.body[n.body] + ' ' + I18('gövde'), N.head[n.head] + ' ' + I18('kafa'), N.face[n.face], N.move[n.move]].concat(n.hat !== 'none' ? [N.hat[n.hat]] : [], n.extra !== 'none' ? [N.extra[n.extra]] : []).map(x => I18(x)).join(', '); };
  // Çiple açılan avatar parçaları (mağaza). Hâlihazırda kullanılan parça sahiplenilmiş sayılır.
  const AV_SHOP = [['hat', 'crown', 'Taç', 150], ['head', 'tv', 'Televizyon kafa', 60], ['move', 'hover', 'Jet', 90], ['ant', 'propeller', 'Pervane anten', 70], ['extra', 'jetpack', 'Jetpack', 120], ['c1', 10, 'Altın gövde', 100], ['face', 'pixel', 'Piksel yüz', 40], ['deco', 'gear', 'Dişli çıkartma', 30], ['arms', 'tool', 'Anahtar kol', 50]];
  const avPrice = (k, v) => { const it = AV_SHOP.find(x => x[0] === k && x[1] === v); return it ? it[3] : 0; };
  /* ---------- Ödüller: robot parçaları, profil arka planı, uygulama teması, profil çerçevesi, unvan ----------
     Bunlar çiple alınmaz; her biri belirli bir başarımla açılır (RW: rozet adı → ödül anahtarları). */
  const PBG = [['none', 'Varsayılan'], ['xmas', 'Noel'], ['newyear', 'Yeni yıl'], ['halloween', 'Cadılar'], ['night', 'Gece kuşu'], ['sunrise', 'Gün doğumu'], ['matrix', 'Matrix'], ['space', 'Uzay'], ['ocean', 'Okyanus'], ['gold', 'Altın'],
    ['aurora', 'Kutup ışıkları'], ['sakura', 'Sakura'], ['lava', 'Lav'], ['forest', 'Orman'], ['circuit', 'Devre kartı'], ['galaxy', 'Galaksi'], ['desert', 'Çöl'], ['ice', 'Buzul'], ['neon', 'Neon'], ['rainbow', 'Gökkuşağı'],
    ['waves', 'Dalgalar'], ['grid', 'Izgara'], ['stars', 'Yıldızlı gece'], ['dusk', 'Alacakaranlık'], ['candyb', 'Pamuk şeker'], ['vip', 'VIP altın']];
  // Uygulama temaları: koyu modda bütün yüzeyleri, aydınlık modda vurgu rengini değiştirir
  const SKINS = [['none', 'Gece atölyesi'],
    ['ocean', 'Okyanus', { pri: '#0ea5c6', pri2: '#0b7f99', sig: '#7dd3fc', bg: '#071419', bg2: '#0a1a21', card: '#0e222b', card2: '#132c37', line: '#1c3a47', line2: '#25495a' }],
    ['forest', 'Orman', { pri: '#22c55e', pri2: '#15803d', sig: '#a3e635', bg: '#08120c', bg2: '#0b1810', card: '#102016', card2: '#15291d', line: '#1e3a28', line2: '#284a34' }],
    ['sunset', 'Gün batımı', { pri: '#ff7a45', pri2: '#e0531c', sig: '#ffd166', bg: '#150c0e', bg2: '#1b1013', card: '#22151a', card2: '#2b1b21', line: '#3a2530', line2: '#4a2f3c' }],
    ['retro', 'Retro terminal', { pri: '#34d399', pri2: '#1f9e72', sig: '#5ef2ff', bg: '#020a05', bg2: '#04100a', card: '#07160e', card2: '#0b1f14', line: '#12321f', line2: '#1a432a' }],
    ['candy', 'Şeker', { pri: '#f472b6', pri2: '#db2777', sig: '#a5f3fc', bg: '#140c16', bg2: '#1a101d', card: '#211526', card2: '#2a1b31', line: '#3a2742', line2: '#4a3254' }],
    ['midnight', 'Gece mavisi', { pri: '#4d8dff', pri2: '#2f6ae0', sig: '#93c5fd', bg: '#060a16', bg2: '#09101f', card: '#0e1629', card2: '#131d34', line: '#1d2a48', line2: '#27365a' }],
    ['lava', 'Lav', { pri: '#ef4444', pri2: '#b91c1c', sig: '#fbbf24', bg: '#120707', bg2: '#180a09', card: '#200e0d', card2: '#2a1311', line: '#3d1c19', line2: '#4f2420' }],
    ['royal', 'Kraliyet', { pri: '#c9a227', pri2: '#9c7a12', sig: '#c4b5fd', bg: '#0d0a14', bg2: '#120e1b', card: '#191325', card2: '#21192f', line: '#30254a', line2: '#3d2f5c' }],
    ['mint', 'Nane', { pri: '#2dd4bf', pri2: '#0f9f8f', sig: '#a7f3d0', bg: '#061311', bg2: '#081917', card: '#0d211e', card2: '#122a26', line: '#1b3c36', line2: '#244b44' }],
    ['coffee', 'Kahve', { pri: '#c08552', pri2: '#94603a', sig: '#f3d9b1', bg: '#110c09', bg2: '#16100c', card: '#1e1611', card2: '#261c16', line: '#3a2b21', line2: '#48362a' }],
    ['berry', 'Böğürtlen', { pri: '#a855f7', pri2: '#7e22ce', sig: '#f0abfc', bg: '#0f0716', bg2: '#140a1d', card: '#1b0f27', card2: '#231431', line: '#341f48', line2: '#422a5b' }],
    ['steel', 'Çelik', { pri: '#94a3b8', pri2: '#64748b', sig: '#e2e8f0', bg: '#0a0c10', bg2: '#0d1015', card: '#13171e', card2: '#191e27', line: '#262d39', line2: '#323b4a' }],
    ['vip', 'VIP altın gece', { pri: '#e8b84a', pri2: '#b8862a', sig: '#fff1c1', bg: '#0b0906', bg2: '#110d08', card: '#19140c', card2: '#211a10', line: '#3a2e18', line2: '#4a3a1e' }]];
  const FRAMES = [['none', 'Çerçevesiz'], ['bronze', 'Bronz'], ['silver', 'Gümüş'], ['gold', 'Altın'], ['diamond', 'Elmas'], ['neon', 'Neon'], ['fire', 'Alev'], ['rainbow', 'Gökkuşağı'], ['circuit', 'Devre'], ['mint', 'Nane'], ['violet', 'Mor ışık'], ['pixel', 'Piksel'], ['sun', 'Güneş'], ['vip', 'VIP']];
  const TITLES = [['none', 'Unvan yok'], ['sorgu', 'Sorgu ustası'], ['web', 'Web mimarı'], ['stil', 'Stil gurusu'], ['js', 'Script büyücüsü'], ['py', 'Pythonist'], ['cs', 'C# ustası'], ['robot', 'Robot terbiyecisi'],
    ['seri', 'Seri canavarı'], ['lab', 'Lab dedektifi'], ['gece', 'Gece kodcusu'], ['hata', 'Hata avcısı'], ['kombo', 'Kombo kralı'], ['efsane', 'CodLab efsanesi'],
    ['merak', 'Meraklı kodcu'], ['hizli', 'Hızlı parmaklar'], ['kahve', 'Kahve ve kod'], ['mimar', 'Küçük mimar'], ['bug', 'Böcek avcısı'], ['vip', 'CodLab VIP']];
  const RW = {
    // robot parçaları
    'Yılbaşı gecesi': ['bg:xmas', 'hat:santa'], 'Yeni yıl': ['bg:newyear', 'hat:party'], 'Cadılar bayramı': ['bg:halloween', 'hat:wizard'], 'Kış ruhu': ['extra:scarf', 'bg:ice'],
    'Gece kuşu': ['bg:night', 'face:sleepy', 'title:gece'], 'Erken kalkan': ['bg:sunrise', 'deco:leaf'], '7 gün seri': ['ant:spring'], '14 gün seri': ['bg:aurora'], '30 gün seri': ['bg:gold', 'hat:halo'],
    '50 gün seri': ['skin:lava'], '100 gün seri': ['frame:fire', 'title:seri'], 'Terminal kurdu': ['bg:matrix', 'face:cool'], '200 SQL sorgusu': ['skin:retro'], 'SQL uzmanı': ['hat:grad', 'title:sorgu'],
    'Gezgin': ['extra:backpack'], 'Uzman avcısı': ['head:visor'], 'İki sunucu': ['bg:ocean', 'ant:dish'], 'Altı dilli': ['bg:space', 'extra:cape'], 'Kapı kırıcı': ['ant:horns'],
    'Konsol kurdu': ['extra:headset'], '100 kod çalıştırma': ['deco:code'], 'Kusursuz 10': ['extra:bowtie'], 'Kusursuz 25': ['skin:forest'], 'Haftanın yıldızı': ['face:heart'], '2500 XP': ['face:star'],
    'Kombo 15': ['frame:neon'], 'Kombo 25': ['face:wow'], 'Kombo 40': ['bg:lava', 'title:kombo'], '1000 XP': ['c1:11', 'skin:sunset'], '10000 XP': ['bg:galaxy'], '25000 XP': ['skin:royal'],
    '25 ders': ['skin:ocean'], '50 ders': ['move:spring'], 'Robotik Orta': ['move:treads'], 'Seviye 10': ['skin:midnight'], '30 görev ödülü': ['skin:candy'], '23 Nisan': ['bg:sakura'], 'Programcılar günü': ['bg:desert'],
    'HTML uzmanı': ['title:web'], 'CSS uzmanı': ['title:stil'], 'JavaScript uzmanı': ['bg:neon', 'title:js'], 'Python uzmanı': ['bg:forest', 'title:py'], 'C# uzmanı': ['title:cs'], 'Robotik uzmanı': ['bg:circuit', 'title:robot'],
    'Robotik lab ustası': ['frame:circuit'], '25 SQL labı': ['title:lab'], '1000 doğru cevap': ['title:hata'], '7 sertifika': ['title:efsane'], '7 alanda ders': ['bg:rainbow'],
    '10 rozet': ['frame:bronze'], '25 rozet': ['frame:silver'], '50 rozet': ['frame:gold'], '100 rozet': ['frame:diamond'], '200 rozet': ['frame:rainbow']
  };
  const RW_BY = {}; Object.entries(RW).forEach(([b, list]) => list.forEach(k => { RW_BY[k] = b; }));
  let _bc = null, _bt = 0; const badgesC = () => { const t = Date.now(); if (!_bc || t - _bt > 800) { _bc = badges(); _bt = t; } return _bc; };
  const badgeOn = (name) => { const b = badgesC().find(x => x[0] === name); return !!(b && b[2]); };
  // Çip dükkânında satılan kozmetikler (başarımla açılanlardan ayrı); alınınca S.unlock'a yazılır
  const CHIP_COS = { 'skin:mint': 250, 'skin:coffee': 250, 'skin:berry': 300, 'skin:steel': 200, 'bg:waves': 150, 'bg:grid': 120, 'bg:stars': 180, 'bg:dusk': 150, 'bg:candyb': 160,
    'frame:mint': 120, 'frame:violet': 160, 'frame:pixel': 140, 'frame:sun': 180, 'title:merak': 60, 'title:hizli': 90, 'title:kahve': 80, 'title:mimar': 120, 'title:bug': 100 };
  // VIP üyelere özel görünüm: tema, profil arka planı, çerçeve ve unvan (Play Faturalandırma ile VIP alınca açılır)
  const VIP_COS = new Set(['skin:vip', 'bg:vip', 'frame:vip', 'title:vip']);
  const isVip = () => isTester() || (S.vipUntil || 0) > Date.now();
  const rwOwned = (key) => isTester() || (VIP_COS.has(key) ? isVip() : ((!RW_BY[key] || badgeOn(RW_BY[key])) && (!CHIP_COS[key] || (S.unlock || []).includes(key))));
  function cosBuy(key, done) {
    const price = CHIP_COS[key]; if (!price || (S.unlock || []).includes(key)) return;
    const [k, id] = key.split(':'); const L0 = { skin: SKINS, bg: PBG, frame: FRAMES, title: TITLES }[k] || []; const nm = I18((L0.find(x => x[0] === id) || [, id])[1]);
    if (S.gems < price) return toast(`${nm}: ${price} ${I18('çip gerekir')}. ${I18('Görevleri tamamlayarak kazanabilirsin.')}`);
    confirmSheet(nm, `${price} ${esc(I18('çip karşılığında açılsın mı? Ödüller sayfasından istediğin zaman seçebilirsin.'))}`, I18('Aç'), false, () => {
      S.gems -= price; S.unlock = (S.unlock || []).concat(key); save(); renderTop(); sndWin(); toast(I18('Açıldı!')); done && done();
    });
  }
  const rwName = (key) => {
    const [k, v] = key.split(':');
    if (k === 'bg') return I18((PBG.find(x => x[0] === v) || [, v])[1]) + ' ' + I18('arka planı');
    if (k === 'skin') return I18((SKINS.find(x => x[0] === v) || [, v])[1]) + ' ' + I18('teması');
    if (k === 'frame') return I18((FRAMES.find(x => x[0] === v) || [, v])[1]) + ' ' + I18('çerçeve');
    if (k === 'title') return I18('Unvan') + ': ' + I18((TITLES.find(x => x[0] === v) || [, v])[1]);
    return I18((UI.AV3.N[k] && UI.AV3.N[k][v]) || v);
  };
  const TIER = [['Bronz', 10, '#d08a4c'], ['Gümüş', 25, '#c3cad6'], ['Altın', 60, '#ffb020'], ['Elmas', 150, '#5ef2ff']];
  // Zaman/olay başarımları ve kazanılan rozetlerin ödülleri. kind: open | tick | lesson | lab
  function awards(kind) {
    if (!P || !S) return;
    const d = new Date(), m = d.getMonth(), day = d.getDate(), hr = d.getHours(), dow = d.getDay(); S.ach = S.ach || {}; let ch = false;
    const set = (id) => { if (!S.ach[id]) { S.ach[id] = today(); ch = true; } };
    if (m === 11 && day === 31 && hr === 23) set('yilbasi');           // 31 Aralık 23:00–00:00 arası uygulamada olmak
    if (m === 9 && day === 31) set('cadilar');
    if (kind === 'lesson') {
      if (m === 0 && day === 1) set('yeniyil');
      if (m === 3 && day === 23) set('nisan23'); if (m === 4 && day === 19) set('mayis19'); if (m === 9 && day === 29) set('ekim29'); if (m === 2 && day === 14) set('pi');
      const doy = Math.round((new Date(d.getFullYear(), m, day) - new Date(d.getFullYear(), 0, 0)) / 864e5); if (doy === 256) set('prog');
      if (hr < 5) set('gecekusu'); else if (hr >= 5 && hr < 8) set('erkenkus'); else if (hr >= 12 && hr < 14) set('ogle');
      const y = d.getFullYear();
      if (m === 11) { S.decL = S.decL || {}; S.decL[y] = (S.decL[y] || 0) + 1; if (S.decL[y] >= 10) set('kisruhu'); ch = true; }
      if (m === 6) { S.julL = S.julL || {}; S.julL[y] = (S.julL[y] || 0) + 1; if (S.julL[y] >= 20) set('yaz'); ch = true; }
      const mon = new Date(d); mon.setDate(day - ((dow + 6) % 7)); const wk = mon.toISOString().slice(0, 10);
      if (dow === 6) { S.wkSat = wk; ch = true; } else if (dow === 0 && S.wkSat === wk) set('hsonu');
    }
    const A = badges();
    const fresh = A.filter(b => b[2] && !S.bdg[b[0]]);
    if (fresh.length) {
      let g = 0; fresh.forEach(b => { S.bdg[b[0]] = today(); g += TIER[b[4].tier][1]; });
      S.gems += g; ch = true; _bc = null;
      const rw = fresh.filter(b => RW[b[0]]).map(b => b[0]); if (rw.length) S.rwQ = (S.rwQ || []).concat(rw);
      S.bdgQ = (S.bdgQ || []).concat([[fresh.length, g, fresh[0][0]]]);
    }
    if (ch) { save(); renderTop(); }
    flushAwards();
  }
  // Duyurular ders, lab ya da açık pencere üstüne çıkmaz; ana ekrana dönünce gösterilir
  function flushAwards() {
    if (!S) return;
    if (document.querySelector('.lesson, .lab-screen, .sheet, .page, .loading')) return;
    if (S.bdgQ && S.bdgQ.length) { const q = S.bdgQ.splice(0); save(); const n = q.reduce((a, x) => a + x[0], 0), g = q.reduce((a, x) => a + x[1], 0); toast(`${IC.trophy} ${n === 1 ? esc(I18(q[0][2])) : n + ' ' + esc(I18('yeni rozet'))} · +${g} ${esc(I18('çip'))}`); }
    if (!S.rwQ || !S.rwQ.length) return;
    const n = S.rwQ.shift(); save(); if (!RW[n]) return flushAwards();
    celebrate(`${I18('Yeni başarım')}: ${I18(n)}`, `${I18('Açıldı')}: ${RW[n].map(k => rwName(k)).join(', ')}. ${I18('Başarımlar sayfasındaki Ödüller bölümünden kullanabilirsin.')}`, 'cheer');
  }
  // Uygulama teması (koyu modda tüm yüzeyler, aydınlıkta vurgu)
  function applySkin() {
    const r = document.documentElement, sk = (SKINS.find(x => x[0] === (P && P.set.skin)) || SKINS[0])[2];
    ['bg', 'bg2', 'card', 'card2', 'line', 'line2', 'sig'].forEach(k => r.style.removeProperty('--' + k));
    if (!sk) return;
    r.style.setProperty('--pri', sk.pri); r.style.setProperty('--pri2', sk.pri2);
    if (r.dataset.theme !== 'light') ['bg', 'bg2', 'card', 'card2', 'line', 'line2', 'sig'].forEach(k => r.style.setProperty('--' + k, sk[k]));
    const mt = document.querySelector('meta[name=theme-color]'); if (mt && r.dataset.theme !== 'light') mt.content = sk.bg;
  }
  const avOwned = (k, v) => isTester() || ((!avPrice(k, v) || (S.unlock || []).includes(k + ':' + v)) && rwOwned(k + ':' + v));
  function avBuy(k, v, done) {
    const it = AV_SHOP.find(x => x[0] === k && x[1] === v); if (!it) return;
    if (S.gems < it[3]) return toast(`${I18(it[2])}: ${it[3]} ${I18('çip gerekir')}. ${I18('Görevleri tamamlayarak kazanabilirsin.')}`);
    confirmSheet(I18(it[2]), `${it[3]} ${esc(I18('çip karşılığında açılsın mı? Avatarında her zaman kullanabilirsin.'))}`, I18('Aç'), false, () => {
      S.gems -= it[3]; S.unlock = (S.unlock || []).concat(k + ':' + v); save(); renderTop(); sndWin(); toast(I18('Açıldı!')); done && done();
    });
  }
  /* Robot atölyesi: robot yoldaşı parça parça kurulur. Seçenekler yazıyla değil, robotun o parçayla küçük önizlemesiyle gösterilir. */
  function avatarBuilder(a, onChange) {
    const V = UI.AV3; Object.assign(a, UI.avNorm(a));
    // Sahip olunmayan (çipli ya da başarımla açılan) parça takılıysa varsayılana döner; ücretsiz açılmaz
    Object.keys(UI.defaultAvatar()).forEach(k => { if (k !== 'v' && k !== 'bg' && !avOwned(k, a[k])) a[k] = UI.defaultAvatar()[k]; });
    const el = h(`<div class="avb"><div class="avb-prev"><div class="avb-plat"><div class="avb-stage"></div></div><p class="avb-hint">${esc(I18('Döndürmek için sürükle · el sallaması için dokun'))}</p></div><div class="avb-tabs" role="tablist"></div><div class="avb-opts"></div></div>`);
    const live = UI.avatarLive($('.avb-stage', el), a, 230, { full: true, label: avDesc(a) });
    const rot = h(`<div class="avb-rot"><button class="btn small ghost" type="button" aria-label="${esc(I18('Sola döndür'))}">${IC.back}</button><button class="btn small ghost" type="button" aria-label="${esc(I18('El salla'))}">👋</button><button class="btn small ghost rnd" type="button">${IC.shuffle} ${esc(I18('Rastgele'))}</button><button class="btn small ghost" type="button" aria-label="${esc(I18('Sağa döndür'))}">${IC.next}</button></div>`);
    const rb = $$('button', rot); rb[0].addEventListener('click', () => live.rotate(-.6)); rb[1].addEventListener('click', () => live.wave()); rb[3].addEventListener('click', () => live.rotate(.6));
    $('.avb-prev', el).insertBefore(rot, $('.avb-hint', el));
    const draw = () => { live.update(a); $('.avb-stage', el).setAttribute('aria-label', avDesc(a)); onChange && onChange(a); };
    const sw = (c, ring) => `<i class="${ring ? 'ring' : ''}" style="background:${c}"></i>`;
    const FULL = { body: 1, move: 1, arms: 1, extra: 1, deco: 1 };
    const pic = (k) => (v) => `${UI.avatar(Object.assign({}, a, { [k]: v }), 58, !!FULL[k])}<em>${esc(I18(V.N[k][v]))}</em>`;
    const TABS = [
      ['Gövde', IC.robot, [['Gövde', 'body', V.body, pic('body')], ['Hareket', 'move', V.move, pic('move')], ['Kollar', 'arms', V.arms, pic('arms')], ['Göğüs çıkartması', 'deco', V.deco, pic('deco')]]],
      ['Kafa', IC.chip, [['Kafa', 'head', V.head, pic('head')], ['Anten', 'ant', V.ant, pic('ant')]]],
      ['Yüz', IC.sparkle, [['LED ifade', 'face', V.face, pic('face')], ['LED rengi', 'faceC', V.faceC, (c) => sw(c, 1)]]],
      ['Renk', IC.wand, [['Ana renk', 'c1', V.c1, (c) => sw(c, 1)], ['Vurgu rengi', 'c2', V.c2, (c) => sw(c, 1)], ['Zemin', 'bg', V.bg, (c) => sw(c)]]],
      ['Aksesuar', IC.crown, [['Başlık', 'hat', V.hat, pic('hat')], ['Ek parça', 'extra', V.extra, pic('extra')]]]
    ];
    let tab = 0;
    const row = (label, key, vals, render) => {
      const big = render.length && vals.some(v => typeof v === 'string' && v[0] !== '#');
      const r = h(`<div class="avb-row"><span>${esc(I18(label))}</span><div class="avb-sw${big ? ' pics' : ''}"></div></div>`);
      vals.forEach((v, i) => {
        const val = typeof a[key] === 'number' ? i : v;
        const lk = !avOwned(key, val); const price = avPrice(key, val);
        const b = h(`<button type="button" class="${a[key] === val ? 'on' : ''}${lk ? ' lk' : ''}" aria-label="${esc(I18(label))}: ${esc(I18((V.N[key] || {})[v] || (V.N[key] || {})[i] || String(i + 1)))}${lk ? ' · ' + esc(I18('kilitli')) + ', ' + (price ? price + ' ' + esc(I18('çip')) : esc(I18('Başarımla açılır'))) : ''}" aria-pressed="${a[key] === val}">${render(v, i)}${lk ? `<b class="lk-b${price ? '' : ' ach'}">${IC.lock}${price || IC.crown}</b>` : ''}</button>`);
        b.addEventListener('click', () => {
          if (!rwOwned(key + ':' + val)) { const bd = badges().find(x => x[0] === RW_BY[key + ':' + val]); return toast(`${I18('Başarımla açılır')} · ${I18(RW_BY[key + ':' + val])}: ${bd ? I18(bd[1]) : ''}`); }
          if (!avOwned(key, val)) return avBuy(key, val, build);
          a[key] = val; draw(); sndTap(); build();
        });
        $('.avb-sw', r).appendChild(b);
      });
      $('.avb-opts', el).appendChild(r);
    };
    const build = () => { const y = $('.avb-opts', el).scrollTop; $('.avb-opts', el).innerHTML = ''; TABS[tab][2].forEach(x => row(...x)); $('.avb-opts', el).scrollTop = y; $$('.avb-tabs button', el).forEach((b, i) => { b.classList.toggle('on', i === tab); b.setAttribute('aria-selected', i === tab); }); };
    TABS.forEach(([t, ic], i) => { const b = h(`<button type="button" role="tab">${ic}<span>${esc(I18(t))}</span></button>`); b.addEventListener('click', () => { tab = i; build(); sndTap(); }); $('.avb-tabs', el).appendChild(b); });
    $('.rnd', rot).addEventListener('click', () => {
      const R = Math.random, p = (arr) => Math.floor(R() * arr.length), pv = (arr) => arr[p(arr)];
      Object.assign(a, { bg: p(V.bg), body: pv(V.body), head: pv(V.head), face: pv(V.face), faceC: p(V.faceC), ant: pv(V.ant), arms: pv(V.arms), move: pv(V.move), c1: p(V.c1), c2: p(V.c2), deco: R() < .5 ? 'none' : pv(V.deco), hat: R() < .65 ? 'none' : pv(V.hat), extra: R() < .6 ? 'none' : pv(V.extra) });
      if (a.c2 === a.c1) a.c2 = (a.c1 + 3) % V.c2.length;
      Object.keys(UI.defaultAvatar()).forEach(k => { if (k !== 'v' && !avOwned(k, a[k])) a[k] = UI.defaultAvatar()[k]; });
      build(); draw(); live.wave(); sndTap();
    });
    build(); onChange && onChange(a);
    return el;
  }
  /* Uygunsuz ad süzgeci (Google Play UGC + kullanım koşulları m.3). Kaba ama yanlış alarmı az: güçlü kökler her yerde,
     kısa kelimeler yalnızca tam parça olarak, sistem adları yalnızca kullanıcı adının tamamı olarak yakalanır. */
  const BAD_ROOT = ['orospu', 'yarrak', 'yarak', 'pezevenk', 'kahpe', 'siktir', 'sikis', 'amcik', 'fuck', 'nigger', 'nigga', 'cunt', 'motherf', 'kancik', 'fotze', 'wichser', 'hurensohn', 'arschloch', 'schlampe', 'missgeburt'];
  const BAD_TOKEN = new Set(['amk', 'aq', 'oc', 'pic', 'sik', 'got', 'gavat', 'ibne', 'yavsak', 'serefsiz', 'shit', 'bitch', 'whore', 'slut', 'dick', 'pussy', 'porn', 'porno', 'sex', 'seks', 'hitler', 'nazi', 'isis', 'daes', 'hure', 'arsch', 'fick', 'ficken', 'nutte', 'spast', 'schwuchtel', 'penner']);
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
    // 3B paket ilk ekranı geciktirmesin: önce SVG maskot, paket tarayıcı boşa çıkınca yüklenir
    if (!quatroLoading) quatroLoading = new Promise((res) => { const go = () => UI.load3d().then(res); if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 600); });
    quatroLoading.then(start);
    return ctl;
  }
  function authShell(inner, onBack) {
    const ov = h(`<main class="auth"><div class="auth-in"><div class="auth-top">${onBack ? `<button class="x" type="button" aria-label="Geri">${IC.back}</button>` : '<span></span>'}<span class="segm lang-row notr">${LANGS.map(([l, n]) => `<button type="button" data-l="${l}" class="${(SQ.lang || 'tr') === l ? 'on' : ''}">${n}</button>`).join('')}</span></div></div></main>`);
    $('.auth-in', ov).appendChild(inner); document.body.appendChild(ov);
    $$('.lang-row button', ov).forEach(b => b.addEventListener('click', () => { if (window.I18N) I18N.set(b.dataset.l); try { localStorage.setItem('CodLab_lang', b.dataset.l); } catch (e) { } $$('.lang-row button', ov).forEach(x => x.classList.toggle('on', x === b)); }));
    const back = $('.auth-top .x', ov); back && back.addEventListener('click', () => { ov.remove(); onBack(); });
    return ov;
  }
  const CREDITS = 'Geylani “Maestro” Karagenç · Yusuf Muammer “Quax” Yıldız';
  const isGuest = () => !!(P && P.guest);
  /* Test hesabı: bu e-postayla giriş yapan hesapta her şey açık (dersler, lablar, projeler, ödüller, sınırsız enerji ve çip).
     Yalnızca uygulamayı denemek içindir; sunucudaki lig ve sertifika kuralları değişmez. */
  const TESTERS = ['iletisim@quatrostudios.com'];
  const isTester = () => !!(P && !P.guest && P.cloud && TESTERS.includes(String(P.cloud.email || '').trim().toLowerCase()));
  function testerBoost() { if (!isTester()) return; S.hearts = 5; S.heartTs = Date.now(); if (S.gems < 50000) S.gems = 99999; S.freezes = Math.max(S.freezes || 0, 2); }
  const cloudOk = () => !!(window.CLOUD && CLOUD.available());
  function googleBtn(cls) { return `<button class="btn block google ${cls || ''}" type="button"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg> ${esc(I18('Google ile devam et'))}</button>`; }
  async function startGoogle() {
    if (!cloudOk()) return toast('Sunucuya bağlanılamadı. İnternet bağlantını kontrol et.');
    // Google yalnızca kayıtlı adrese geri döner: yayın adresi (github.io/CodLab) ve yerel test. Önizlemede 404'e düşmesin.
    if (!/(^|\.)geylanikaragenc\.github\.io$|(^|\.)geylanikaragenc\.com$|^localhost$|^127\.0\.0\.1$|(^|\.)quatrostudios?\.com$/.test(location.hostname)) return toast(I18('Google ile giriş yalnızca uygulamanın yayın sürümünde çalışır. Bu önizlemede e-posta ya da misafir girişini kullan.'));
    try { localStorage.setItem('CodLab_oauth', JSON.stringify({ guest: isGuest(), at: Date.now() })); } catch (e) { }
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
      <div class="wordmark">QuaTro <em>CodLab</em></div>
      <p>Kod yazmayı oynayarak öğren: SQL, HTML, CSS, JavaScript, Python, C# ve robotik. Her alanda 5 seviye, gerçek kod, sanal lablar.</p>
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
    const draftKey = 'CodLab_draft';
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
          if (!$('#a-ok', box).checked) return (er.textContent = 'Devam etmek için kullanım koşullarını onayla.');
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
    let d = null; try { d = JSON.parse(localStorage.getItem('CodLab_draft') || 'null'); } catch (e) { }
    const mine = d && d.email === String(email).toLowerCase() ? d : null;
    const meta = user.user_metadata || {};
    const nm = mine ? mine.name : String(meta.full_name || meta.name || '').split(' ')[0];
    onboarding(true, { cloud: { email, uid: user.id }, id, name: nm, username: mine ? mine.username : '', consented: consented || !!mine });
  }
  // Yeni hesap için kısa kurulum (ad/kullanıcı adı, avatar, dil, amaç, seviye, günlük hedef, onay)
  function onboarding(first, opts) {
    opts = opts || {};
    const cloud = opts.cloud || null;
    const D = { name: opts.name || '', username: opts.username || '', avatar: UI.defaultAvatar(), goal: '', track: (isGuest() && S.track) || 'sql', tracks: [], age: null, parent: false, levels: {}, daily: 20, remind: '20:00', lang: SQ.lang || 'tr', ok: !!opts.consented };
    // Seviye sorusu seçilen her dil için ayrı bir adım: 'level:sql', 'level:python' ... (dil seçimi değişince adımlar yeniden kurulur)
    const buildSteps = () => (D.name && D.username ? [] : ['name']).concat(['avatar', 'age', 'track']).concat(D.tracks.map(t => 'level:' + t)).concat(['daily']).concat(opts.consented ? [] : ['consent']);
    let steps = buildSteps();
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
        case 'age': return D.age !== null && D.age >= 13 && (D.age >= 16 || D.parent);
        case 'track': return D.tracks.length > 0;
        case 'consent': return D.ok;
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
        body.appendChild(h(ask('happy', `${esc(D.name.trim() || '')}${D.name.trim() ? ', r' : 'R'}obot yoldaşını kur. Parçaları istediğin zaman değiştirebilirsin.`)));
        body.appendChild(avatarBuilder(D.avatar));
      } else if (st === 'age') {
        body.appendChild(h(ask('happy', 'Kaç yaşındasın?')));
        // Tarafsız yaş ekranı: hiçbir yaş önceden seçili gelmez (Google Play aile politikası önerisi)
        // CodLab 13 yaş ve üstü için: liste 13'ten başlar
        const AG = [null].concat(Array.from({ length: 87 }, (_, k) => k + 13)), IH = 52;
        const w = h(`<div class="wheel" tabindex="0" role="spinbutton" aria-label="Yaş" aria-valuemin="13" aria-valuemax="99"><div class="wh-sel"></div><div class="wh-list"><div class="wh-pad"></div>${AG.map(a => `<div class="wh-it notr${a === null ? ' ph' : ''}" data-v="${a === null ? '' : a}">${a === null ? '–' : a}</div>`).join('')}<div class="wh-pad"></div></div></div>`);
        const note = h('<div class="age-note"></div>');
        body.appendChild(w); body.appendChild(note);
        const list = $('.wh-list', w), items = $$('.wh-it', w);
        const shape = () => { const c = list.scrollTop / IH; items.forEach((e, k) => { const d = Math.max(-2.6, Math.min(2.6, k - c)); e.style.transform = `rotateX(${-d * 22}deg) scale(${1 - Math.abs(d) * 0.08})`; e.style.opacity = String(Math.max(0.15, 1 - Math.abs(d) * 0.32)); }); };
        const drawNote = () => {
          if (D.age === null) note.innerHTML = '<p class="sub" style="margin:0">Yaşını seçmek için sayıları kaydır.</p>';
          else if (D.age < 16) {
            note.innerHTML = `<p class="sub" style="margin:0 0 8px">16 yaşından küçüksen hesabını açmak için velinin onayı gerekir.</p><label class="ck"><input type="checkbox" id="f-par" ${D.parent ? 'checked' : ''}><span>Velim ya da vasim CodLab'ı kullanmamı onaylıyor.</span></label>`;
            $('#f-par', note).addEventListener('change', (e) => { D.parent = e.target.checked; upd(); });
          } else note.innerHTML = D.age < 18 ? '<p class="sub" style="margin:0">Harika! Velini de haberdar etmeyi unutma.</p>' : '';
        };
        let tt = null, last = D.age;
        const pick = () => { const k = Math.max(0, Math.min(AG.length - 1, Math.round(list.scrollTop / IH))); D.age = AG[k]; items.forEach((e, j) => e.classList.toggle('on', j === k)); if (D.age === null) w.removeAttribute('aria-valuenow'); else w.setAttribute('aria-valuenow', D.age); if (D.age !== last) { last = D.age; if (navigator.vibrate && P && P.set && P.set.haptics) try { navigator.vibrate(4); } catch (e) { } } drawNote(); upd(); };
        list.addEventListener('scroll', () => { requestAnimationFrame(shape); clearTimeout(tt); tt = setTimeout(pick, 90); }, { passive: true });
        items.forEach((e, k) => e.addEventListener('click', () => list.scrollTo({ top: k * IH, behavior: 'smooth' })));
        w.addEventListener('keydown', (e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const k = Math.max(0, AG.indexOf(D.age)) + (e.key === 'ArrowDown' ? 1 : -1); if (k >= 0 && k < AG.length) list.scrollTo({ top: k * IH, behavior: 'smooth' }); } });
        requestAnimationFrame(() => { list.scrollTop = Math.max(0, AG.indexOf(D.age)) * IH; shape(); pick(); });
      } else if (st === 'track') {
        body.appendChild(h(ask('think', 'Hangi dilleri öğrenmek istersin? Birden fazla seçebilirsin; ana menüde yalnızca bunlar görünür. Sonra Ayarlar’dan değiştirebilirsin.')));
        const sel = new Set(D.tracks);
        body.appendChild(trackPicker(sel, () => { D.tracks = TRACK_IDS.filter(x => sel.has(x)); D.track = D.tracks[0] || D.track; steps = buildSteps(); $('.bar i', ov).style.width = ((i + 1) / steps.length * 100) + '%'; upd(); }));
      } else if (st === 'goal') {
        body.appendChild(h(ask('think', 'Kod öğrenmekteki amacın ne?')));
        const o = h('<div class="opts"></div>');
        GOALS.forEach(([id, t, ic]) => { const b = h(`<button class="opt row ${D.goal === id ? 'sel' : ''}" type="button"><span class="oi">${ic}</span>${t}</button>`); b.addEventListener('click', () => { D.goal = id; $$('.opt', o).forEach(x => x.classList.toggle('sel', x === b)); sndTap(); upd(); }); o.appendChild(b); });
        body.appendChild(o);
      } else if (st.startsWith('level:')) {
        const tid = st.slice(6), tr = TRACK(tid), n = D.tracks.indexOf(tid) + 1;
        if (D.levels[tid] === undefined) D.levels[tid] = 0;
        body.appendChild(h(ask('think', `${esc(tr.name)} konusunda ne kadar iyisin?`)));
        if (D.tracks.length > 1) body.appendChild(h(`<p class="onb-lv-n notr" style="--tc:${tr.color}"><span class="ti">${IC[tr.icon]}</span><b>${esc(tr.name)}</b><small>${n}/${D.tracks.length}</small></p>`));
        const o = h('<div class="opts"></div>');
        LEVELS.forEach(([t, d], k) => { const b = h(`<button class="opt row ${D.levels[tid] === k ? 'sel' : ''}" type="button"><span class="lvl">${'▮'.repeat(k + 1)}${'▯'.repeat(3 - k)}</span><span><b>${t}</b><small>${d}</small></span></button>`); b.addEventListener('click', () => { D.levels[tid] = k; $$('.opt', o).forEach(x => x.classList.toggle('sel', x === b)); sndTap(); }); o.appendChild(b); });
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
          <p class="sub" style="margin:10px 0 12px">Kişisel verilerinin nasıl işlendiğini <a class="link" style="min-height:0;padding:0" href="gizlilik.html" target="_blank" rel="noopener">KVKK Aydınlatma Metni</a>’nde anlattık. Bu metin bilgilendirme amaçlıdır; onay gerektirmez.</p>
          <label class="ck"><input type="checkbox" id="f-ok"><span><a class="link" style="min-height:0;padding:0" href="kosullar.html" target="_blank" rel="noopener">Kullanım koşullarını</a> okudum ve kabul ediyorum.</span></label></div>`);
        body.appendChild(f);
        const a2 = $('#f-ok', f); a2.checked = D.ok;
        a2.addEventListener('change', () => { D.ok = a2.checked; upd(); });
      }
      upd();
    }
    btn.addEventListener('click', async () => {
      if (!valid()) return;
      if (i < steps.length - 1) { i++; sndTap(); draw(); return; }
      btn.disabled = true;
      const id = opts.id;
      const acc = { id, name: D.name.trim(), username: D.username, avatar: D.avatar, age: D.age, parentOk: D.age < 16 ? !!D.parent : null, level: D.levels[D.track] || 0, levels: Object.assign({}, D.levels), created: Date.now(), pin: null, set: Object.assign(defSet(), { goal: D.daily, remind: D.remind, lang: SQ.lang || D.lang }), cloud: cloud ? { email: cloud.email, uid: cloud.uid, at: Date.now() } : undefined };
      let prog = defProg(); prog.track = D.track;
      prog = takeGuest(prog, true); prog.track = D.track; prog.tracks = D.tracks.slice();
      // Her dilde, o dil için seçilen seviye kadar ünite atlanır
      let skipN = 0;
      D.tracks.forEach(tid => { const n = D.levels[tid] || 0; skipN += n; TRACK(tid).units.slice(0, n).forEach(u => u.lessons.forEach(l => { if (!prog.done[l.id]) prog.done[l.id] = { at: Date.now(), skipped: true }; })); });
      ACC.list = ACC.list.filter(a => a.id !== id); ACC.list.push(acc); saveAcc(); ls.set(progKey(id), prog);
      try { localStorage.removeItem('CodLab_draft'); } catch (e) { }
      ov.remove(); closeAll(); loadAccount(id); startApp();
      if (cloud && window.CLOUD) CLOUD.afterSignup().catch((e) => { if (e && e.taken) toast('Bu kullanıcı adı alınmış; Profil’den yenisini seç.'); });
      setTimeout(() => celebrate(`Hoş geldin, ${acc.name}!`, skipN ? (D.tracks.length > 1 ? 'Her dilde bildiğin seviyeleri açtım. İstersen onları da tekrar edebilirsin.' : `Seviyene göre ilk ${skipN} seviyeyi açtım. İstersen onları da tekrar edebilirsin.`) : 'İlk dersin hazır. Haydi başlayalım!'), 300);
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
      try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = `CodLab-yedek-${P.username}.json`; document.body.appendChild(a); a.click(); a.remove(); toast('Yedek indirildi.'); }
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
      if (!o || o.app !== 'quatro-sql-lab' || !o.account || !o.progress) { $('.err', box).textContent = 'Bu bir CodLab yedeği değil.'; return; }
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
  /* Sade ana menü (Maestro onayladı; eski görünüm: ?eskiana=1). Tek ekran: devam kartı, günlük hedef + seri, kısayollar (Görevler sayfası, Lig, Tekrar). */
  const HOME2 = (() => { try { return !/[?&]eskiana=1/.test(location.search); } catch (e) { return true; } })();
  function trackSwitchSheet() {
    const box = h(`<div><h3 style="margin:0 0 10px">${esc(I18('Hangi dili çalışalım?'))}</h3><div class="ltiles"></div></div>`); const s = sheet(box);
    myTracks().forEach(id => { const t = TRACK(id); const nx = nextLessonOf(id); const done = trackLessons(id).filter(x => S.done[x.l.id]).length;
      const b = h(`<button class="ltile ${S.track === id ? 'cur' : ''}" type="button" style="--tc:${t.color}"><span class="li">${IC[t.icon]}</span><b class="notr">${esc(t.name)}</b><small>${done} ${esc(I18('ders'))}</small></button>`);
      b.addEventListener('click', () => { sndTap(); setTrack(id); s.close(); setTimeout(() => go('home'), 120); }); $('.ltiles', box).appendChild(b); });
    if (myTracks().length < TRACK_IDS.length) { const ad = h(`<button class="ltile add" type="button"><span class="li">${IC.plus || '+'}</span><b>Dil ekle</b></button>`); ad.addEventListener('click', () => { s.close(); setTimeout(tracksSheet, 150); }); $('.ltiles', box).appendChild(ad); }
  }
  function viewHomeSimple(v) {
    const goal = P.set.goal, xp = todayXp(), pct = Math.min(1, xp / goal);
    const [rh, rm] = (P.set.remind || '20:00').split(':').map(Number); const hr = new Date().getHours();
    const remindNow = xp === 0 && (hr > rh || (hr === rh && new Date().getMinutes() >= rm));
    const tr = curTrack(); const nx = nextLessonOf(tr.id); const list = trackLessons(tr.id); const done = list.filter(x => S.done[x.l.id]).length;
    const ready = questsReady();
    const due = srsDue().length + S.mistakes.length;
    const w = h(`<div class="wrap home2">
      <div class="h2-hi"><span class="kicker">${esc(greetText())}, ${esc(P.name)}</span></div>
      ${remindNow ? `<div class="remind">${UI.mascot('sad', 46)}<span>Bugün henüz ders yapmadın. Serini korumak için bir ders yeter!</span></div>` : ''}
      <div class="h2-main" style="--tc:${tr.color}">
        <div class="h2-q q3d"></div>
        <span class="h2-track static"><span class="li">${IC[tr.icon]}</span><b class="notr">${esc(tr.name)}</b></span>
        <div class="h2-l">${nx ? `<small>${esc(LT(nx.u.title))}</small><b>${esc(LT(nx.l.title))}</b>` : `<small>${esc(I18('Tebrikler'))}</small><b>${esc(I18('Bu dilin bütün dersleri bitti'))}</b>`}</div>
        <div class="h2-prog"><i style="width:${list.length ? done / list.length * 100 : 0}%"></i></div><small class="h2-pn">${done}/${list.length} ders</small>
        <button class="btn block h2-go" type="button">${IC.play} ${nx ? (done ? 'Devam et' : 'Başla') : 'Tekrar et'}</button>
      </div>
      <div class="h2-stats card"><div class="h2-st">${goalRing(pct)}<span><b>${xp}/${goal} XP</b><small>Günlük hedef</small></span></div><div class="h2-st">${IC.flame}<span><b>${streakNow()} gün</b><small>Seri</small></span></div></div>
      <div class="h2-row"><button class="mini qs" type="button" style="--c:var(--coral)">${IC.chest}${ready ? `<i class="h2-badge">${ready}</i>` : ''}<span><b>Görevler</b><small>${ready ? ready + ' ödül hazır' : 'Günlük · haftalık'}</small></span></button><button class="mini lg" type="button" style="--c:var(--gold)">${IC.trophy}<span><b>Lig</b><small>${window.CLOUD && CLOUD.user ? 'Sıralaman' : 'Katıl'}</small></span></button><button class="mini rv" type="button" style="--c:var(--sig)">${IC.target}<span><b>Tekrar</b><small>${due ? due + ' soru' : 'Bekleyen yok'}</small></span></button></div>
    </div>`);
    quatro($('.q3d', w), { size: 120, mood: 'happy' });
    // Kurs yalnızca üst çubuktan değiştirilir (Maestro isteği: tek yer)
    $('.h2-go', w).addEventListener('click', () => { sndTap(); if (nx) lessonIntro(nx.u, nx.l, false); else go('learn'); });
    $('.qs', w).addEventListener('click', () => { sndTap(); questsPage(); });
    $('.lg', w).addEventListener('click', () => go('league'));
    $('.rv', w).addEventListener('click', () => { if (srsDue().length) return startReview('srs'); if (S.mistakes.length) return startReview('mistakes'); toast('Tekrar edilecek soru yok.'); });
    v.appendChild(w);
  }
  function viewHome(v) {
    if (HOME2) return viewHomeSimple(v);
    const goal = P.set.goal; const pct = Math.min(1, todayXp() / goal);
    const [rh, rm] = (P.set.remind || '20:00').split(':').map(Number); const hr = new Date().getHours();
    const remindNow = todayXp() === 0 && (hr > rh || (hr === rh && new Date().getMinutes() >= rm));
    const tr = curTrack(); const nx = nextLessonOf(tr.id);
    const w = h(`<div class="wrap">
      <div class="home-hero"><div><div class="kicker">${esc(greetText())}, ${esc(P.name)}</div><h1>Bugün ne kodluyoruz?</h1><p>${esc(LT(tr.story))}</p></div><div class="q3d"></div></div>
      ${remindNow ? `<div class="remind">${UI.mascot('sad', 46)}<span>Hatırlatma saatin geçti ve bugün henüz ders yapmadın. Serini korumak için bir ders yeter!</span></div>` : ''}
      ${!S.tipsDone && S.xp < 30 ? `<div class="card tips"><div class="q-head"><b>Hızlı tur</b><button class="x tip-x" type="button" aria-label="Kapat">${IC.x}</button></div><ul><li>${IC.energy}<span><b>Enerji</b> yanlış cevapta azalır, zamanla dolar. Bitirdiğin dersleri tekrar etmek enerji harcamaz.</span></li><li>${IC.chip}<span><b>Çip</b> derslerden kazanılır; mağazada enerji ve seri dondurucu alırsın.</span></li><li>${IC.pulse}<span><b>Seri</b> her gün en az bir ders yapınca büyür. Hatırlatma saatini profilden ayarlayabilirsin.</span></li></ul></div>` : ''}
      <div class="cont-slot"></div>
      <div class="sec-title" style="margin-top:6px">Ne üzerinde çalışmak istersin?</div>
      <div class="ltiles"></div>
      <div class="card goal-strip">${goalRing(pct)}<div style="flex:1"><b>Günlük hedef: ${todayXp()} / ${goal} XP</b><span>${pct >= 1 ? 'Bugünkü hedef tamam!' : 'Bir ders ≈ 10–15 XP.'} · ${streakNow()} günlük seri</span></div></div>
      <div class="srs-slot"></div>
      <div class="quests card"></div>
      <div class="mini-row"><button class="mini lg" type="button" style="--c:var(--gold)">${IC.trophy}<span><b>Haftalık lig</b><small>${window.CLOUD && CLOUD.user ? 'Sıralamanı gör' : 'Katıl ve yarış'}</small></span></button><button class="mini rv" type="button" style="--c:var(--sig)">${IC.target}<span><b>Hatalarım</b><small>${S.mistakes.length ? S.mistakes.length + ' soru bekliyor' : 'Hata yok'}</small></span></button></div></div>`);
    quatro($('.q3d', w), { size: 150, mood: 'happy' });
    if (nx) {
      const cb = h(`<button class="continue" type="button" style="--tc:${tr.color}"><span class="ci">${IC[tr.icon]}</span><span style="flex:1"><small>${esc(tr.name)} · ${esc(LT(nx.u.title))}</small><b>${esc(LT(nx.l.title))}</b></span>${IC.next}</button>`);
      cb.addEventListener('click', () => lessonIntro(nx.u, nx.l, false)); $('.cont-slot', w).appendChild(cb);
    }
    myTracks().forEach(id => { const t = TRACK(id); const b = h(`<button class="ltile ${S.track === id ? 'cur' : ''}" type="button" style="--tc:${t.color}"><span class="li">${IC[t.icon]}</span><b class="notr">${esc(t.name)}</b></button>`); b.addEventListener('click', () => { sndTap(); setTrack(id); go('learn'); }); $('.ltiles', w).appendChild(b); });
    if (myTracks().length < TRACK_IDS.length) { const ad = h(`<button class="ltile add" type="button"><span class="li">${IC.plus || '+'}</span><b>Dil ekle</b></button>`); ad.addEventListener('click', () => { sndTap(); tracksSheet(); }); $('.ltiles', w).appendChild(ad); }
    const due = srsDue().length;
    if (due) { const sc = h(`<button class="card srs-card" type="button">${IC.refresh || IC.target}<span style="flex:1"><b>Günün tekrarı</b><small>${Math.min(due, 10)} ${esc(I18('soru seni bekliyor · unutmadan pekiştir'))}</small></span>${IC.next}</button>`); sc.addEventListener('click', () => { sndTap(); startReview('srs'); }); $('.srs-slot', w).appendChild(sc); }
    const tx = $('.tip-x', w); tx && tx.addEventListener('click', () => { S.tipsDone = true; save(); tx.closest('.tips').remove(); });
    questsCard($('.quests', w));
    $('.lg', w).addEventListener('click', () => go('league'));
    $('.rv', w).addEventListener('click', () => { if (!S.mistakes.length) return toast('Tekrar edilecek soru yok.'); startReview('mistakes'); });
    v.appendChild(w);
  }
  // Günlük ve haftalık görev listeleri; after: ödül alınınca yeniden çizim
  function questsDaily(qb, after) {
    const q = quests();
    qb.innerHTML = `<div class="q-head"><b>Günlük görevler</b><span>${IC.chest}</span></div>`;
    q.items.forEach(it => {
      const Q = QUESTS[it.id], p = Math.min(it.p, Q.n), done = p >= Q.n;
      const row = h(`<div class="q-row"><div style="flex:1"><div class="q-t">${esc(Q.t)} <span>${p}/${Q.n}</span></div><div class="q-bar"><i style="width:${p / Q.n * 100}%"></i></div></div>${it.c ? `<span class="q-ok">${IC.check}</span>` : `<button class="btn small ${done ? '' : 'ghost'}" type="button" ${done ? '' : 'disabled'}>${IC.chip}${Q.g}</button>`}</div>`);
      const b = $('button', row);
      b && b.addEventListener('click', () => {
        it.c = true; S.qDone++; addGems(Q.g); sndWin(); toast(`+${Q.g} çip`);
        if (q.items.every(x => x.c) && !q.bonus) { q.bonus = true; save(); setTimeout(() => { addGems(25); celebrate('Tüm günlük görevler tamam!', 'Ödül sandığından 25 çip çıktı.'); }, 300); }
        save(); after();
      });
      qb.appendChild(row);
    });
  }
  function questsWeekly(qb, after, head) {
    const W = wquests();
    qb.appendChild(h(`<div class="q-head ${head ? '' : 'wk'}"><b>Haftalık görevler</b><span class="mute" style="font:600 12.5px var(--mono)">${W.left} ${esc(I18('gün kaldı'))}</span></div>`));
    WQUESTS.forEach(([id, t, n, g]) => {
      const p = Math.min(W.p[id], n), done = p >= n, got = W.q.claimed.includes(id);
      const row = h(`<div class="q-row"><div style="flex:1"><div class="q-t">${esc(t)} <span>${p}/${n}</span></div><div class="q-bar wk"><i style="width:${p / n * 100}%"></i></div></div>${got ? `<span class="q-ok">${IC.check}</span>` : `<button class="btn small ${done ? '' : 'ghost'}" type="button" ${done ? '' : 'disabled'}>${IC.chip}${g}</button>`}</div>`);
      const b = $('button', row);
      b && b.addEventListener('click', () => {
        if (W.q.claimed.includes(id)) return;
        W.q.claimed.push(id); addGems(g); sndWin(); toast(`+${g} çip`);
        if (W.q.claimed.length === WQUESTS.length) { S.wqDone = (S.wqDone || 0) + 1; setTimeout(() => { addGems(50); celebrate('Haftalık görevler tamam!', 'Haftanın yıldızı oldun: 50 çip daha.'); }, 300); }
        save(); after();
      });
      qb.appendChild(row);
    });
  }
  function questsCard(qb) { questsDaily(qb, () => go(tab)); questsWeekly(qb, () => go(tab)); }
  // alınmayı bekleyen ödül sayısı (ana menüdeki Görevler kısayolunda rozet)
  function questsReady() {
    const q = quests(), W = wquests();
    return q.items.filter(it => !it.c && it.p >= QUESTS[it.id].n).length + WQUESTS.filter(([id, , n]) => W.p[id] >= n && !W.q.claimed.includes(id)).length;
  }
  // Görevler: kendi sayfası; günlük ve haftalık ayrı kartlarda
  function questsPage() {
    const inner = h(`<div><p class="sub" style="margin:0 0 12px">Görevleri tamamla, ödül çiplerini buradan al. Günlük görevler her gün, haftalık görevler pazartesi yenilenir.</p><div class="quests card qd"></div><div class="quests card qw"></div></div>`);
    const redraw = () => { questsDaily($('.qd', inner), redraw); $('.qw', inner).innerHTML = ''; questsWeekly($('.qw', inner), redraw, true); renderTop(); };
    page(I18('Görevler'), inner, { onClose: () => go(tab) }); redraw();
  }
  // ÖĞREN: seçili kursun devre hattı
  function glossarySheet(id) {
    const lang = ['tr', 'en', 'de'].includes(SQ.lang) ? SQ.lang : 'tr', list = (window.GLOSSARY || {})[id] || [];
    const box = h(`<div><h3 style="margin:0 0 4px">${esc(TRACK(id).name)} · ${esc(I18('Sözlük'))}</h3><input class="search gq" placeholder="${esc(I18('Terim ara'))}" aria-label="${esc(I18('Terim ara'))}" autocapitalize="off" spellcheck="false"><dl class="gloss"></dl></div>`);
    const draw = (q) => {
      q = (q || '').toLocaleLowerCase(); const dl = $('.gloss', box); dl.innerHTML = '';
      const hits = list.filter(x => !q || (x.term + ' ' + x[lang]).toLocaleLowerCase().includes(q));
      hits.forEach(x => { dl.appendChild(h(`<div class="g-row"><dt class="notr">${esc(x.term)}</dt><dd class="notr">${esc(x[lang])}</dd></div>`)); });
      if (!hits.length) dl.appendChild(h(`<p class="sub">${esc(I18('Eşleşen terim yok.'))}</p>`));
    };
    $('.gq', box).addEventListener('input', (e) => draw(e.target.value)); draw(''); sheet(box);
  }
  function viewLearn(v) {
    const tr = curTrack(); const list = trackLessons(tr.id);
    const firstOpen = list.findIndex(x => !S.done[x.l.id]);
    const w = h(`<div class="wrap"><div class="learn-head" style="--tc:${tr.color}"><span class="ti">${IC[tr.icon]}</span><div><b>${esc(LT(tr.title))}</b><small>${list.filter(x => S.done[x.l.id]).length}/${list.length} ders · ${S.trackXp[tr.id] || 0} XP</small></div></div>
      <div class="story-card">${UI.mascot('wink', 46)}<span>${esc(LT(tr.story))}</span></div>
      <div class="practice-row"></div></div>`);
    const pr = $('.practice-row', w);
    const mk = (ic, t, d, fn, dis) => { const b = h(`<button class="pr-card" type="button" ${dis ? 'disabled' : ''}><span>${ic}</span><b>${t}</b><small>${d}</small></button>`); b.addEventListener('click', fn); pr.appendChild(b); };
    const doneHere = list.some(x => S.done[x.l.id] && !S.done[x.l.id].skipped);
    mk(IC.target, 'Hatalarım', S.mistakes.length ? `${S.mistakes.length} soru bekliyor` : 'Hata yok', () => startReview('mistakes'), !S.mistakes.length);
    mk(IC.shuffle, 'Karışık tekrar', 'Bitirdiğin derslerden', () => startReview('mix'), !doneHere);
    if (window.GLOSSARY && GLOSSARY[tr.id]) mk(IC.gloss, 'Sözlük', `${GLOSSARY[tr.id].length} ${I18('temel terim')}`, () => glossarySheet(tr.id), false);
    if (tr.id === 'sql') { mk(IC.db, 'Veritabanları', `${SQ.WORLDS.length} dünya: okul, hastane, banka…`, () => go('term'), false); }
    // SQL dışındaki kurslarda Lablar ve Konsol/Robot atölyesi zaten alt menüde; burada yalnızca üç tekrar kutusu yan yana
    pr.classList.toggle('three', tr.id !== 'sql');
    let idx = 0;
    tr.units.forEach((u, ui) => {
      const doneN = u.lessons.filter(l => S.done[l.id]).length; const uc = u.color || tr.color;
      const unitLocked = !isTester() && firstOpen !== -1 && list.findIndex(x => x.u === u) > firstOpen;
      const sec = h(`<section class="unit" style="--uc:${uc}"><div class="unit-head ${unitLocked ? 'locked' : ''}"><div><div class="no">${esc(I18('Seviye'))} ${ui + 1} · ${esc(I18(LVN[u.level !== undefined ? u.level : ui] || ''))} · ${doneN}/${u.lessons.length}</div><h2>${esc(LT(u.title))}</h2><p>${esc(LT(u.desc))}</p></div><button class="guide" type="button" aria-label="Rehber">${IC.book}<span>Rehber</span></button><div class="meter">${u.lessons.map(l => `<i class="${S.done[l.id] ? 'on' : ''}"></i>`).join('')}</div></div><div class="path"></div></section>`);
      $('.guide', sec).addEventListener('click', () => guidebook(u, ui));
      const rows = u.lessons.map(l => ({ l })); if (u.project) rows.push({ l: u.project, proj: true });
      rows.forEach(({ l, proj }, k) => {
        const i = proj ? -1 : idx++;
        const allDone = doneN === u.lessons.length;
        let state = proj ? (S.projDone[l.id] ? 'done' : allDone || isTester() ? 'open' : 'locked') : S.done[l.id] ? 'done' : (i === firstOpen ? 'cur' : (firstOpen !== -1 && i > firstOpen ? (isTester() ? 'open' : 'locked') : 'done'));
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
      <h4 style="margin:18px 0 8px">Örnek çözümler</h4>${key.map(({ l, e }) => `<div class="gb-card"><small class="mute">${esc(LT(l.title))}</small><p style="margin:4px 0 0">${RICH(LT(e.q))}</p><pre class="codeblock">${hx(NOTE.annotate(e.sol, lang))}</pre></div>`).join('')}</div>`);
    page('Rehber', box);
  }

  /* =========================================================
     11. DERS MOTORU
     ========================================================= */
  const allUnitsAll = () => TRACK_IDS.flatMap(id => TRACK(id).units.map(u => ({ u, tr: TRACK(id) })));
  // Aralıklı tekrar (Leitner kutuları): doğru cevap soruyu bir üst kutuya, yanlış ilk kutuya taşır.
  const SRS_GAP = [0, 1, 2, 4, 7, 15, 30];
  const dayNum = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
  function srsMark(ref, ok) {
    if (!ref || !ref.l || ref.l === 'rev') return; S.srs = S.srs || {}; const k = ref.l + ':' + ref.i; const cur = S.srs[k];
    const box = ok ? Math.min(SRS_GAP.length - 1, (cur ? cur[0] : 0) + 1) : 1;
    S.srs[k] = [box, dayNum() + SRS_GAP[box]];
    const keys = Object.keys(S.srs); if (keys.length > 800) keys.sort((a, b) => S.srs[b][1] - S.srs[a][1]).slice(800).forEach(x => delete S.srs[x]);
  }
  function srsDue() {
    const byId = {}; allUnitsAll().forEach(({ u, tr }) => u.lessons.forEach(l => { byId[l.id] = { l, tr }; }));
    const mine = new Set(myTracks()); const d = dayNum();
    return Object.entries(S.srs || {}).filter(([k, v]) => v[1] <= d).map(([k, v]) => { const [l, i] = [k.slice(0, k.lastIndexOf(':')), +k.slice(k.lastIndexOf(':') + 1)]; const b = byId[l]; return b && b.l.ex[i] && mine.has(b.tr.id) && b.l.ex[i].t !== 'info' && b.l.ex[i].t !== 'dml' ? { e: b.l.ex[i], ref: { l, i }, lang: b.tr.lang, due: v[1], box: v[0] } : null; }).filter(Boolean).sort((a, b) => a.due - b.due || a.box - b.box);
  }
  function startReview(kind) {
    const byId = {}; allUnitsAll().forEach(({ u, tr }) => u.lessons.forEach(l => { byId[l.id] = { u, l, tr }; }));
    const trId = curTrack().id;
    let ex = [];
    if (kind === 'srs') ex = srsDue().slice(0, 10);
    else if (kind === 'mistakes') ex = S.mistakes.slice(-10).map(m => byId[m.l] && byId[m.l].l.ex[m.i] ? { e: byId[m.l].l.ex[m.i], ref: m, lang: byId[m.l].tr.lang } : null).filter(Boolean);
    else { const done = Object.keys(S.done).filter(k => byId[k] && byId[k].tr.id === trId && !S.done[k].skipped); const pool = done.flatMap(k => byId[k].l.ex.map((e, i) => ({ e, ref: { l: k, i }, lang: byId[k].tr.lang })).filter(x => x.e.t !== 'info' && x.e.t !== 'dml')); ex = shuffle(pool).slice(0, 8); }
    if (!ex.length) return toast('Tekrar edilecek soru yok.');
    const u = { id: 'rev', title: kind === 'mistakes' ? 'Hatalarım' : kind === 'srs' ? 'Günün tekrarı' : 'Karışık tekrar', color: kind === 'mistakes' ? '#ff7a45' : kind === 'srs' ? '#22d3ee' : '#a78bfa', lessons: [] };
    const l = { id: 'rev', title: u.title, ex: ex.map(x => x.e), refs: ex.map(x => x.ref), langs: ex.map(x => x.lang) };
    startLesson(u, l, kind);
  }
  // Misafir: her dilde ilk 3 ders serbest; projeler, lablar ve lig hesap ister
  const FREE_N = 3;
  const freeLesson = (id) => trackLessons(curTrack().id).findIndex(x => x.l.id === id) < FREE_N;
  function startLesson(u, l, review) {
    if (isGuest() && review !== 'mistakes' && review !== 'mixed' && review !== 'srs' && (review === 'project' || !freeLesson(l.id))) { requireAccount(); return; }
    refill();
    const tr = curTrack();
    const practice = !!S.done[l.id] || !!review;
    testerBoost();
    if (!practice && S.hearts <= 0) { noHearts(); return; }
    let ex = l.ex.slice();
    const L = { u, l, review, tr, lang: tr.lang, ex, queue: ex.map((e, i) => ({ e, i })), solved: 0, total: ex.length, mistakes: 0, practice, t0: Date.now(), cur: null, combo: 0, maxCombo: 0, hints: 0 };
    const ov = h(`<div class="lesson" style="--c:${u.color || tr.color}"><div class="l-top"><button class="x" aria-label="Dersi kapat">${IC.x}</button><div class="steps">${ex.map(() => '<i></i>').join('')}</div><span class="combo" hidden></span><span class="en-slot">${energyHTML(S.hearts, practice || isTester())}</span></div><div class="l-body"></div><div class="l-foot"><div class="in"><button class="btn block" disabled>Kontrol et</button></div></div></div>`);
    document.body.appendChild(ov);
    L.ov = ov; L.body = $('.l-body', ov); L.btn = $('.l-foot .btn', ov);
    pushLayer(() => { ov.remove(); $$('.fb').forEach(x => x.remove()); go(tab); });
    // Yarım kalan ders: çıkarken kaldığı yer saklanır, aynı derse dönünce oradan devam edilir
    const canResume = !review && !l.project && !l.quiz;
    if (canResume && S.resume && S.resume.l === l.id && Date.now() - S.resume.at < 3 * 864e5 && S.resume.i > 0 && S.resume.i < ex.length) {
      const k = S.resume.i; L.queue = L.queue.filter(q => q.i >= k); L.solved = k; L.mistakes = S.resume.m || 0; S.resume = null; save();
      setTimeout(() => toast('Kaldığın yerden devam ediyorsun.'), 300);
    }
    $('.x', ov).addEventListener('click', () => {
      if (L.solved > 0 && L.solved < L.total) {
        const keep = canResume && !L.l.refs; const at = keep ? Math.min(...L.queue.map(q => q.i), L.cur ? L.cur.i : Infinity) : 0;
        confirmSheet('Dersten çıkılsın mı?', keep && at > 0 ? 'İlerlemen kaydedilir; bu derse dönünce kaldığın yerden devam edersin.' : 'Bu dersteki ilerlemen kaybolur.', 'Çık', true, () => { if (keep && at > 0) { S.resume = { l: L.l.id, i: at, m: L.mistakes, at: Date.now() }; save(); } setTimeout(closeTop, 60); });
      } else closeTop();
    });
    L.btn.addEventListener('click', () => onCheck(L));
    nextEx(L);
  }
  function noHearts() {
    const m = Math.max(1, Math.ceil((HEART_MS - (Date.now() - S.heartTs)) / 60e3));
    const box = h(`<div style="text-align:center">${UI.mascot('sad', 100)}<h2>Enerjin bitti</h2><p class="sub">Yeni enerji hücresi ${m} dakika içinde dolar. Bitirdiğin bir dersi ya da “Hatalarım”ı tekrar ederek de enerji kazanırsın (pratik enerji harcamaz).</p><div style="display:grid;gap:10px"><button class="btn shop-b" type="button">${IC.energy} ${esc(I18('Market’te doldur'))}</button><button class="btn ghost ok" type="button">Tamam</button></div></div>`);
    const s = sheet(box); $('.ok', box).addEventListener('click', s.close);
    $('.shop-b', box).addEventListener('click', () => { s.close(); setTimeout(() => shop(0), 60); });
  }
  function setProgress(L) {
    const st = $$('.steps i', L.ov); st.forEach((x, k) => { x.classList.toggle('on', k < L.solved); x.classList.toggle('now', k === L.solved && L.solved < L.total); });
    $('.en-slot', L.ov).innerHTML = energyHTML(S.hearts, L.practice || isTester());
    const c = $('.combo', L.ov); if (L.combo >= 3) { c.hidden = false; c.textContent = `${L.combo}× seri`; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } else c.hidden = true;
  }
  const counts0 = (L, e) => e.t !== 'info' && !e.extra && !L.l.project && L.review !== 'quiz';
  const PRAISE = ['Harika!', 'Süper!', 'Tam isabet!', 'Mükemmel!', 'Aynen böyle!', 'Çok iyi!', 'Derlendi, çalıştı!', 'Kusursuz!'];
  const exLang = (L) => (L.l.langs && L.l.langs[L.cur.i]) || L.lang;
  const hlx = (code, lang) => lang === 'sql' ? hl(code) : UI.hlLang(code, lang);
  // Doğru cevaptan sonra açılabilen, satır satır açıklamalı örnek çözüm
  const annot = (code, lang) => lang === 'robot' && window.ROBOT ? ROBOT.annotate(code) : NOTE.annotate(code, lang);
  const solNote = (code, lang) => `<details class="solnote"><summary>${IC.bulb} ${esc(I18('Çözüm notu: örnek çözüm, satır satır açıklamalı'))}</summary><pre class="codeblock">${hlx(annot(code, lang), lang)}</pre></details>`;
  function nextEx(L) {
    setProgress(L);
    if (!L.queue.length) return finish(L);
    try { window.SPEAK && SPEAK.stop(); } catch (x) { }
    const item = L.queue.shift(); L.cur = item;
    const e = item.e; const B = L.body; window.__cx = { e, L }; B.innerHTML = ''; B.scrollTop = 0; const lang = exLang(L);
    L.btn.disabled = true; L.btn.textContent = 'Kontrol et'; L.answer = null; L.usedHint = false;
    const KIND = { info: 'YENİ KAVRAM', mc: 'SEÇ', fill: 'BOŞLUĞU DOLDUR', build: 'SORGUYU KUR', write: 'SORGUYU YAZ', count: 'TAHMİN ET', dml: 'VERİYİ DEĞİŞTİR', order: 'SIRALA', robot: 'ROBOTU KODLA', code: CON(lang) ? 'KODU YAZ' : lang === 'css' ? 'STİLİ YAZ' : 'KODU YAZ' };
    B.appendChild(h(`<div class="kind">${KIND[e.t]}${e.extra ? ' · ' + I18('EK PRATİK') : ''}${item.retry ? ' · TEKRAR' : ''}</div>`));
    if (e.t === 'info') {
      const ic = h(`<div class="info-wrap"><div class="info-m">${UI.mascot('happy', 60)}</div><div class="info-card"><h3>${esc(LT(e.title))}</h3><div class="ib">${LT(e.body)}</div>${e.code ? `<pre class="codeblock">${hlx(e.code, lang)}</pre>` : ''}</div></div>`);
      B.appendChild(ic);
      // Sesli okuma: cihazın kendi ses motoru (ücretsiz, çevrimdışı)
      if (TTS_ON && 'speechSynthesis' in window) {
        const sp = h(`<button class="btn small ghost listen" type="button" aria-label="${esc(I18('Dinle'))}">${IC.speaker} ${esc(I18('Dinle'))}</button>`);
        // Okuma: arayüz dilinin en doğal sesi; SQL/kod terimleri ve kod parçaları İngilizce sesle (speak.js)
        const spLbl = (on) => { sp.innerHTML = `${on ? IC.x : IC.speaker} ${esc(I18(on ? 'Durdur' : 'Dinle'))}`; sp.classList.toggle('on', on); };
        sp.addEventListener('click', () => { if (sp.classList.contains('on')) { SPEAK.stop(); spLbl(false); return; } const box = document.createElement('div'); box.appendChild($('h3', ic).cloneNode(true)); box.appendChild($('.ib', ic).cloneNode(true)); spLbl(true); SPEAK.read(box, { lang: SQ.lang, onEnd: () => spLbl(false) }); });
        $('.info-card', ic).appendChild(sp);
      }
      if (e.code && lang === 'sql' && /^\s*select/i.test(e.code)) {
        const tb = h(`<button class="btn small ghost" type="button" style="margin-top:12px">${IC.play} Örneği çalıştır</button>`); const out = h('<div></div>');
        tb.addEventListener('click', () => { const db = e.world ? SQ.openWorld(e.world) : SQ.newDB(); out.innerHTML = resultHTML(SQ.run(db, e.code.split(/\n\n/)[0]), 8); db.close(); });
        B.append(tb, out);
      } else if (e.code && (lang === 'html' || lang === 'css')) {
        const isHtml = /^\s*</.test(e.code); const pb = h(`<button class="btn small ghost" type="button" style="margin-top:12px">${IC.eye} ${esc(I18('Örneği önizle'))}</button>`);
        pb.addEventListener('click', () => browserWin(isHtml ? 'html' : 'css', () => e.code, isHtml ? '' : '<title>QuaTro Kafe</title><h1>QuaTro Kafe</h1><p class="fiyat">Latte 75 TL</p><div class="kart"><h2>Latte</h2><p>Taze</p><a class="btn" href="#">Sipariş</a></div>'));
        B.appendChild(pb);
      } else if (e.code && CON(lang)) {
        const tb = h(`<button class="btn small ghost" type="button" style="margin-top:12px">${IC.play} Örneği çalıştır</button>`); const out = h('<div></div>');
        tb.addEventListener('click', async () => { out.innerHTML = '<div class="running">…</div>'; const r = await CODE.run(lang, e.code, []); out.innerHTML = consoleHTML(r); });
        B.append(tb, out);
      } else if (lang === 'robot' && e.world && window.ROBOT) {
        const v = ROBOT.view(B, e.world, robotOpts());
        if (e.code) { const tb = h(`<button class="btn small ghost" type="button" style="margin-top:10px">${IC.play} ${esc(I18('Robotta çalıştır'))}</button>`); tb.addEventListener('click', async () => { tb.disabled = true; const r = await ROBOT.exec(e.code, e.world); v.play(r, () => { tb.disabled = false; }); }); B.appendChild(tb); }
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
      B.appendChild(h(`<div class="qtext">${RICH(LT(e.q))}</div>`));
      if (lang === 'robot' && e.world && window.ROBOT) ROBOT.view(B, e.world, robotOpts());
      if (e.code) B.appendChild(h(`<pre class="codeblock" style="margin:0 0 16px">${hlx(e.code, lang)}</pre>`));
      const o = h('<div class="opts"></div>');
      const optHTML = (t) => { const v = String(LT(t)); if (richForeign(v)) return `<code class="qopt">${esc(v)}</code>`; return lang !== 'sql' && /[<>]|^[\w.#:-]+\(?/.test(v) && !/<code|<b>/.test(v) ? `<code class="qopt">${esc(v)}</code>` : RICH(v); };
      opts.forEach((t, i) => { const b = h(`<button class="opt" type="button"><span class="key">${i + 1}</span><span>${optHTML(t)}</span></button>`); b.addEventListener('click', () => { $$('.opt', o).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); L.answer = i; L.btn.disabled = false; sndTap(); }); o.appendChild(b); });
      L.opts = opts.map(optHTML); B.appendChild(o);
    } else if (e.t === 'fill') {
      B.appendChild(h(`<div class="qtext">${RICH(LT(e.q))}</div>`));
      const pre = h(`<pre class="codeblock" style="margin:0 0 18px"></pre>`);
      const draw = (v) => { pre.innerHTML = e.code.split('___').map(c => hlx(c, lang)).join(`<span class="blank">${v ? esc(v) : '&nbsp;'}</span>`); };
      draw(''); B.appendChild(pre);
      const tl = h('<div class="tiles"></div>');
      e.opts.forEach((t, i) => { const b = h(`<button class="tile" type="button">${esc(t)}</button>`); b.addEventListener('click', () => { $$('.tile', tl).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); L.answer = i; draw(t); L.btn.disabled = false; sndTap(); }); tl.appendChild(b); });
      B.appendChild(tl);
    } else if (e.t === 'build') {
      B.appendChild(h(`<div class="qtext">${RICH(LT(e.q))}</div>`));
      const line = h('<div class="answer-line" aria-label="Cevap"></div>'), bank = h('<div class="tiles" style="justify-content:center"></div>');
      const picked = []; const toks = shuffle(e.tokens.concat(e.extra || []).map((t, i) => ({ t, i })));
      const redraw = () => { line.innerHTML = ''; picked.forEach((p, k) => { const b = h(`<button class="tile" type="button">${esc(p.t)}</button>`); b.addEventListener('click', () => { picked.splice(k, 1); p.btn.classList.remove('used'); redraw(); }); line.appendChild(b); }); L.answer = picked.map(p => p.t); L.btn.disabled = !picked.length; };
      toks.forEach(p => { const b = h(`<button class="tile" type="button">${esc(p.t)}</button>`); p.btn = b; b.addEventListener('click', () => { if (b.classList.contains('used')) return; b.classList.add('used'); picked.push(p); redraw(); sndTap(); }); bank.appendChild(b); });
      B.append(line, bank);
    } else if (e.t === 'order') {
      B.appendChild(h(`<div class="qtext">${RICH(LT(e.q))}</div>`));
      if (lang === 'robot' && e.world && window.ROBOT) ROBOT.view(B, e.world, robotOpts());
      const list = h(`<div class="order-list" data-empty="${esc(I18('Satırlara sırayla dokun.'))}"></div>`), bank = h('<div class="order-bank"></div>');
      let lines = shuffle(e.lines.map((t, k) => ({ t, k }))); let g = 0; while (lines.every((x, k) => x.k === k) && g++ < 5) lines = shuffle(lines);
      const picked = [];
      const redraw = () => { list.innerHTML = ''; picked.forEach((p, k) => { const b = h(`<button class="oline" type="button"><i>${k + 1}</i><span>${hlx(p.t, lang)}</span></button>`); b.addEventListener('click', () => { picked.splice(k, 1); p.btn.classList.remove('used'); redraw(); }); list.appendChild(b); }); L.answer = picked.map(p => p.t); L.btn.disabled = picked.length !== e.lines.length; };
      lines.forEach(p => { const b = h(`<button class="oline" type="button"><i>+</i><span>${hlx(p.t, lang)}</span></button>`); p.btn = b; b.addEventListener('click', () => { b.classList.add('used'); picked.push(p); redraw(); sndTap(); }); bank.appendChild(b); });
      B.append(list, bank);
    } else if (e.t === 'code') {
      codeExercise(L, e, lang);
    } else if (e.t === 'robot') {
      robotExercise(L, e);
    } else if (e.t === 'write' || e.t === 'dml') {
      B.appendChild(h(`<div class="qtext">${RICH(LT(e.q))}</div>`));
      const host = h('<div></div>'); B.appendChild(host);
      const out = h('<div></div>');
      const wdl = SQ.worldById(e.world || 'hr');
      const ed = editor(host, e.starter || '', { tables: wdl ? wdl.tables : null, db: () => schemaDbFor(e.world || 'hr'), onChange: (v) => { L.btn.disabled = !v.trim(); }, onRun: () => run() });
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
  /* Program girdi isteyince açılan küçük pencere (uygulama temasında). Değer ya da (durdurulursa) null döner. */
  const INP_SITE = {
    python: /(\b(?:int|float)\s*\(\s*)?\binput\s*\(/g,
    js: /(\b(?:Number|parseInt|parseFloat)\s*\(\s*|\+\s*)?\bprompt\s*\(/g,
    cs: /(\b(?:int|double|decimal|float|long|short)\s*\.\s*(?:Try)?Parse\s*\(\s*|\bConvert\s*\.\s*To(?:Int\d+|Double|Decimal|Single)\s*\(\s*)?\bConsole\s*\.\s*ReadLine\s*\(/g
  };
  function inputKind(code, lang, idx) { // 'num' | 'text' (yaklaşık: kaynaktaki girdi çağrılarına bakar)
    const re = INP_SITE[lang]; if (!re) return 'text'; re.lastIndex = 0;
    const sites = []; let m; while ((m = re.exec(String(code)))) sites.push(!!m[1]);
    if (!sites.length) return 'text';
    if (sites.every(x => x)) return 'num'; if (sites.every(x => !x)) return 'text';
    return !/\b(for|while|foreach)\b/.test(code) && idx < sites.length && sites[idx] ? 'num' : 'text';
  }
  function askInput(promptText, opt) {
    opt = opt || {};
    return new Promise((resolve) => {
      const num = opt.kind === 'num';
      const q = String(promptText || '').trim();
      const bg = h('<div class="inp-bg"></div>');
      const win = h(`<div class="inp-win" role="dialog" aria-modal="true" aria-labelledby="inpq">
        <div class="inp-head">${IC.code}<b>${esc(I18('Program girdi bekliyor'))}</b><span class="inp-n">${opt.n ? '#' + (opt.n + 1) : ''}</span></div>
        <div class="inp-q" id="inpq">${q ? `<span class="notr">${esc(q)}</span>` : esc(I18(num ? 'Bir sayı gir' : 'Bir değer gir'))}</div>
        <label class="inp-field"><span class="inp-caret">›</span><input class="inp-v" type="text" ${num ? 'inputmode="decimal"' : ''} autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="${esc(I18('Girdi'))}" maxlength="500"></label>
        <p class="inp-hint">${esc(I18(num ? 'Bu girdi sayı olarak kullanılıyor.' : 'Yazıp Gönder’e dokun ya da Enter’a bas.'))}</p>
        <div class="inp-act"><button class="btn ghost st" type="button">${IC.x} ${esc(I18('Durdur'))}</button><button class="btn ok" type="button">${IC.play} ${esc(I18('Gönder'))}</button></div></div>`);
      document.body.append(bg, win);
      let done = false, val = null;
      const end = (v) => { if (done) return; done = true; bg.remove(); win.remove(); resolve(v); };
      pushLayer(() => end(val));
      const inp = $('.inp-v', win);
      const send = () => { if (done) return; val = inp.value; closeTop(); };
      $('.ok', win).addEventListener('click', send);
      $('.st', win).addEventListener('click', closeTop);
      bg.addEventListener('click', () => inp.focus());
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } else if (e.key === 'Escape') { e.preventDefault(); closeTop(); } });
      setTimeout(() => { try { inp.focus(); } catch (e) { } }, 30);
    });
  }
  // Etkileşimli çalıştırma: çıktıyı canlı gösterir, girdi isteyince pencereyi açar
  async function runLive(lang, code, out) {
    out.innerHTML = '<div class="running">…</div>';
    const r = await CODE.live(lang, code, (p, part, n) => { out.innerHTML = consoleHTML(part, 'Çalışıyor', true); return askInput(p, { kind: inputKind(code, lang, n), n }); });
    out.innerHTML = consoleHTML(r);
    return r;
  }
  function consoleHTML(r, title, waiting) {
    const body = r ? esc(r.console || r.out || '') : '';
    const lg = (L0 && L0.lang) || curTrack().lang; const err = r && !r.ok ? `<span class="err">${r.timeout ? esc(r.error) : lg === 'python' ? esc(CODE.pyError(r.error)) : CODE.errText(lg, r.error)}</span>` : '';
    const stop = r && r.stopped ? `<span class="dimc">${esc(I18('(program durduruldu)'))}</span>` : '';
    return `<div class="console${waiting ? ' wait' : ''}"><div class="cb"><span>${esc(I18(title || 'Çıktı'))}</span><span>${waiting ? '…' : r && r.ok && !r.stopped ? '✓' : r ? '✗' : ''}</span></div><pre>${body}${waiting ? '<span class="cur"></span>' : ''}${!body && !err && !waiting && !stop ? `<span class="dimc">${esc(I18('(çıktı yok)'))}</span>` : ''}${err}${stop}</pre></div>`;
  }
  function codeExercise(L, e, lang) {
    const B = L.body;
    B.appendChild(h(`<div class="qtext">${RICH(LT(e.q))}</div>`));
    if (lang === 'css' && e.html) B.appendChild(h(`<details class="html-ref"><summary>${esc(I18('HTML işaretlemesini göster'))}</summary><pre class="codeblock" style="margin-top:0">${UI.hlLang(e.html.replace(/></g, '>\n<'), 'html')}</pre></details>`));
    const host = h('<div></div>'); B.appendChild(host);
    const out = h('<div></div>'); const hintBox = h('<div></div>');
    const refresh = () => browserWin(lang, () => ed.get(), e.html);
    const ed = editor(host, e.starter || '', { lang, min: 120, onChange: (v) => { L.btn.disabled = !v.trim(); }, onRun: () => run() });
    const tools = h(`<div class="ed-tools">${CON(lang) ? `<button class="btn small sig run" type="button">${IC.play} Çalıştır</button>` : `<button class="btn small sig run" type="button">${IC.eye} ${esc(I18('Önizle'))}</button>`}<button class="btn small ghost hb" type="button">${IC.bulb} İpucu</button><button class="btn small ghost sb" type="button">${IC.eye} Çözümü gör</button>${e.starter ? `<button class="btn small ghost rs" type="button">${IC.reset} Baştan</button>` : ''}</div>`);
    B.append(tools);
    B.append(hintBox, out);
    let busy = false;
    const run = async () => {
      if (!CON(lang)) return refresh();
      if (busy) return; busy = true; const rb2 = $('.run', tools); if (rb2) rb2.disabled = true;
      try { await runLive(lang, ed.get(), out); S.codeRuns = (S.codeRuns || 0) + 1; quest('runs', 1); save(); }
      finally { busy = false; if (rb2) rb2.disabled = false; }
    };
    const rb = $('.run', tools); rb && rb.addEventListener('click', run);
    $('.hb', tools).addEventListener('click', () => {
      L.usedHint = true; L.hints++;
      const skel = CON(lang) ? e.sol.split('\n').map(x => x.replace(/(["'])(?:(?!\1).)*\1/g, '"…"').replace(/(=\s*)[^=\n].*$/, (m, a) => /\b(def|for|foreach|while|if|elif|else|function|class|static|switch|try|catch|return)\b|^\s*[{}]\s*$/.test(x) ? m : a + '…')).join('\n') : lang === 'css' ? e.sol.replace(/:\s*[^;{}]+;/g, ': …;') : e.sol.replace(/>([^<]+)</g, '>…<').replace(/="[^"]*"/g, '="…"');
      hintBox.innerHTML = `<div class="hintbox">${IC.bulb}<div><b>${esc(I18('İskelet'))}</b><pre class="codeblock">${hlx(skel, lang)}</pre></div></div>`;
    });
    $('.sb', tools).addEventListener('click', () => confirmSheet(I18('Çözüm gösterilsin mi?'), I18('Çözümü görürsen bu soru doğru sayılmaz ama yanlış da sayılmaz; tekrar etmen için sona eklenir.'), I18('Göster'), false, () => {
      L.usedHint = true; L.hints++; L.peeked = true;
      hintBox.innerHTML = `<div class="hintbox">${IC.eye}<div><b>${esc(I18('Örnek çözüm'))}</b><pre class="codeblock">${hlx(NOTE.annotate(e.sol, lang), lang)}</pre><button class="btn small ghost use" type="button" style="margin-top:8px">${IC.copy} ${esc(I18('Editöre koy'))}</button></div></div>`;
      $('.use', hintBox).addEventListener('click', () => ed.set(e.sol));
    }));
    const rs = $('.rs', tools); rs && rs.addEventListener('click', () => ed.set(e.starter || ''));
    L.ed = ed; L.btn.disabled = !ed.get().trim();
  }
  /* Robotik alıştırması: harita + editör; Çalıştır seçili haritada canlandırır, Kontrol et bütün haritaları dener */
  const robotOpts = () => ({ onNote: (f, d) => tone([[f, d]]), onCrash: () => buzz([30, 40, 30]) });
  function robotExercise(L, e) {
    const B = L.body; const ws = ROBOT.worldsOf(e); let cur = 0;
    B.appendChild(h(`<div class="qtext">${RICH(LT(e.q))}</div>`));
    const tabs = ws.length > 1 ? h(`<div class="rb-tabs segm" role="tablist">${ws.map((w, i) => `<button type="button" role="tab" data-i="${i}" class="${i ? '' : 'on'}" aria-selected="${!i}">${esc(I18('Harita'))} ${i + 1}</button>`).join('')}</div>`) : null;
    if (tabs) B.appendChild(tabs);
    const stage = h('<div class="rb-stage"></div>'); B.appendChild(stage);
    const view = ROBOT.view(stage, ws[0], robotOpts());
    const pick = (i) => { cur = i; if (tabs) $$('button', tabs).forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); }); view.draw(ws[i]); };
    if (tabs) $$('button', tabs).forEach(b => b.addEventListener('click', () => { pick(+b.dataset.i); sndTap(); }));
    const host = h('<div></div>'); B.appendChild(host);
    const ed = editor(host, e.starter || '', { lang: 'robot', min: 120, onChange: (v) => { L.btn.disabled = !v.trim() || L.busy; }, onRun: () => run() });
    const tools = h(`<div class="ed-tools"><button class="btn small sig run" type="button">${IC.play} ${esc(I18('Çalıştır'))}</button><button class="btn small ghost cmd" type="button">${IC.book} ${esc(I18('Komutlar'))}</button><button class="btn small ghost hb" type="button">${IC.bulb} ${esc(I18('İpucu'))}</button><button class="btn small ghost sb" type="button">${IC.eye} ${esc(I18('Çözümü gör'))}</button>${e.starter ? `<button class="btn small ghost rs" type="button">${IC.reset} ${esc(I18('Baştan'))}</button>` : ''}</div>`);
    B.appendChild(tools);
    const hintBox = h('<div></div>'), out = h('<div></div>'); B.append(hintBox, out);
    const status = (r) => {
      const st = r.st; const lines = [];
      if (r.err) lines.push(`<span class="err">${r.err}</span>`);
      else if (st.crash) lines.push(`<span class="err">${esc(ROBOT.msg('crash'))}</span>`);
      else if (st.tooMany) lines.push(`<span class="err">${esc(ROBOT.msg('many'))}</span>`);
      const body = (r.out ? esc(r.out) + '\n' : '') + lines.join('\n');
      return `<div class="console"><div class="cb"><span>${esc(I18('Çıktı'))}</span><span>${r.err || st.crash || st.tooMany ? '✗' : '✓'}</span></div><pre>${body || `<span class="dimc">${esc(I18('(çıktı yok)'))}</span>`}</pre></div>`;
    };
    const run = async () => {
      const rb = $('.run', tools); rb.disabled = true; out.innerHTML = '<div class="running">…</div>';
      const r = await ROBOT.exec(ed.get(), ws[cur]); S.codeRuns = (S.codeRuns || 0) + 1; quest('runs', 1); save();
      out.innerHTML = status(r); if (r.errLine && ed.mark) ed.mark(r.errLine);
      view.play(r, () => { rb.disabled = false; });
    };
    $('.run', tools).addEventListener('click', run);
    $('.cmd', tools).addEventListener('click', () => { const box = h(`<div><h3 style="margin:0 0 10px">${esc(I18('Robot komutları'))}</h3>${ROBOT.helpHTML()}</div>`); sheet(box); });
    $('.hb', tools).addEventListener('click', () => {
      L.usedHint = true; L.hints++;
      const skel = e.sol.split('\n').map(x => x.replace(/\(([^()]*)\)/g, (m, a) => a.trim() ? '(…)' : '()').replace(/^(\s*)(?!for\b|while\b|if\b|elif\b|else\b|def\b)([a-z_]+)(?=\()/, (m, sp, w) => sp + (ROBOT.API.includes(w) ? w : '…'))).join('\n');
      hintBox.innerHTML = `<div class="hintbox">${IC.bulb}<div><b>${esc(I18('İskelet'))}</b><pre class="codeblock">${hlx(skel, 'robot')}</pre></div></div>`;
    });
    $('.sb', tools).addEventListener('click', () => confirmSheet(I18('Çözüm gösterilsin mi?'), I18('Çözümü görürsen bu soru doğru sayılmaz ama yanlış da sayılmaz; tekrar etmen için sona eklenir.'), I18('Göster'), false, () => {
      L.usedHint = true; L.hints++; L.peeked = true;
      hintBox.innerHTML = `<div class="hintbox">${IC.eye}<div><b>${esc(I18('Örnek çözüm'))}</b><pre class="codeblock">${hlx(ROBOT.annotate(e.sol), 'robot')}</pre><button class="btn small ghost use" type="button" style="margin-top:8px">${IC.copy} ${esc(I18('Editöre koy'))}</button></div></div>`;
      $('.use', hintBox).addEventListener('click', () => ed.set(e.sol));
    }));
    const rs = $('.rs', tools); rs && rs.addEventListener('click', () => ed.set(e.starter || ''));
    L.ed = ed; L.robot = { view, pick, out, status }; L.btn.disabled = !ed.get().trim();
  }
  async function onCheck(L) {
    if (L.busy) return;
    const e = L.cur.e; const lang = exLang(L);
    if (e.t === 'info') { L.solved++; return nextEx(L); }
    let ok = false, msg = '', sol = '', extraHTML = '';
    const ref = L.l.refs ? L.l.refs[L.cur.i] : { l: L.l.id, i: L.cur.i };
    const W1 = window.WHY && WHY[ref.l + ':' + ref.i]; const why = e.why ? RICH(LT(e.why)) : W1 ? esc(LT(W1)) : '';
    if (e.t === 'mc' || e.t === 'count') { ok = L.answer === L.correct; msg = ok ? why : `Doğru cevap: <b>${(L.opts || e.opts)[L.correct]}</b>. ${why}`; }
    else if (e.t === 'fill') { ok = L.answer === e.a; msg = ok ? why : `Doğru cevap: <code>${esc(e.opts[e.a])}</code>. ${why}`; }
    else if (e.t === 'order') { ok = L.answer.join('\n') === e.lines.join('\n'); if (!ok) { sol = e.lines.join('\n'); msg = I18('Doğru sıralama:') + (why ? ' ' + why : ''); } else msg = why; }
    else if (e.t === 'build') {
      const n = (a) => a.join(' ').toLowerCase().replace(/\s+,/g, ',').replace(/\s+/g, ' ').trim();
      ok = n(L.answer) === n(e.tokens);
      if (!ok) { const c = SQ.check(L.answer.join(' '), e.sol); ok = c.ok; }
      if (!ok) { sol = e.tokens.join(' ').replace(/ ,/g, ','); msg = 'Doğru sıralama:'; }
    } else if (e.t === 'write') { L.busy = true; L.btn.disabled = true; const c = await SQ.checkAsync(L.ed.get(), e.sol, e.world); L.busy = false; ok = c.ok; msg = SQ.whyText(c); if (!ok) sol = NOTE.annotate(e.sol, 'sql'); else extraHTML = solNote(e.sol, 'sql'); }
    else if (e.t === 'dml') { L.busy = true; L.btn.disabled = true; const c = await SQ.checkDMLAsync(L.ed.get(), e.sol, e.verify, e.world); L.busy = false; ok = c.ok; msg = ok ? `${c.user.changes} satır etkilendi.` : (c.why === 'error' ? SQ.whyText(c) : 'Sonuç beklenenle aynı değil.'); if (!ok) sol = NOTE.annotate(e.sol, 'sql'); else extraHTML = solNote(e.sol, 'sql'); }
    else if (e.t === 'robot') {
      L.busy = true; L.btn.disabled = true; L.btn.textContent = '…';
      let c; try { c = await ROBOT.check(L.ed.get(), e); } catch (x) { c = { ok: false, msg: String(x) }; }
      L.busy = false; L.btn.textContent = 'Kontrol et';
      ok = c.ok; msg = c.msg || '';
      S.codeRuns = (S.codeRuns || 0) + 1;
      if (c.res && L.robot) { L.robot.pick(c.wi || 0); L.robot.out.innerHTML = L.robot.status(c.res); L.robot.view.play(c.res); if (!ok && c.res.errLine && L.ed.mark) L.ed.mark(c.res.errLine); }
      if (ok && !L.peeked && e.sol) extraHTML += solNote(e.sol, 'robot');
      if (ok && L.peeked) { ok = false; L.noPenalty = true; msg = I18('Çözümü gördüğün için bu soru doğru sayılmadı. Sona ekledim; bir de kendin yaz!'); L.peeked = false; L.peekRetry = true; }
    }
    else if (e.t === 'code') {
      L.busy = true; L.btn.disabled = true; L.btn.textContent = '…';
      const code = L.ed.get(); let c;
      try { c = lang === 'html' ? CODE.checkHTML(code, e) : lang === 'css' ? await CODE.checkCSS(code, e) : await CODE.checkRun(lang, code, e); } catch (x) { c = { ok: false, msg: String(x) }; }
      L.busy = false; L.btn.textContent = 'Kontrol et';
      ok = c.ok; msg = c.msg || '';
      if (!ok && c.run && c.run.error && L.ed.mark) L.ed.mark(errLineOf(c.run.error, lang));
      if (CON(lang)) { S.codeRuns = (S.codeRuns || 0) + 1; if (c.run) { const o = $('.l-body > div:last-child', L.ov); if (o) o.innerHTML = consoleHTML(c.run); } if (!ok && c.want !== undefined && c.run) extraHTML = `<div class="diffbox"><div><b>${esc(I18('Senin çıktın'))}</b><pre>${esc(c.run.out || '')}</pre></div><div><b>${esc(I18('Beklenen'))}</b><pre>${esc(c.want)}</pre></div></div>`; }
      if (ok && !L.peeked && e.sol) extraHTML += solNote(e.sol, lang);
      if (ok && L.peeked) { ok = false; L.noPenalty = true; msg = I18('Çözümü gördüğün için bu soru doğru sayılmadı. Sona ekledim; bir de kendin yaz!'); L.peeked = false; L.peekRetry = true; }
    }
    S.answered++;
    if (counts0(L, e)) srsMark(ref, ok);
    const counts = !e.extra && !L.l.project;
    if (ok) {
      L.solved++; S.correct++; L.combo++; L.maxCombo = Math.max(L.maxCombo, L.combo); S.bestCombo = Math.max(S.bestCombo, L.combo); sndOk();
      quest('combo', L.combo); if (e.t === 'write' || e.t === 'dml' || e.t === 'code' || e.t === 'robot') quest('write', 1);
      if (L.review === 'mistakes' || L.cur.retry) S.mistakes = S.mistakes.filter(m => !(m.l === ref.l && m.i === ref.i));
      if (!msg || msg === 'Doğru!') msg = '';
    } else {
      L.codeFail = L.codeFail || new Set();
      const codeLike = e.t === 'code' || e.t === 'robot';
      const penal = !L.noPenalty && !(codeLike && L.codeFail.has(L.cur.i)); L.noPenalty = false;
      if (codeLike) L.codeFail.add(L.cur.i);
      if (penal) L.mistakes++; L.combo = 0; sndBad();
      L.wrong = L.wrong || new Set(); L.wrong.add(L.cur.i);
      if (counts && L.review !== 'quiz' && !S.mistakes.some(m => m.l === ref.l && m.i === ref.i)) S.mistakes.push(ref);
      if (S.mistakes.length > 40) S.mistakes.shift();
      if (!L.practice && penal && !isTester()) { S.hearts = Math.max(0, S.hearts - 1); if (S.hearts === 4) S.heartTs = Date.now(); renderTop(); }
      L.queue.push({ e, i: L.cur.i, retry: true });
    }
    save(); setProgress(L);
    const title = ok ? PRAISE[Math.floor(Math.random() * PRAISE.length)] : 'Henüz değil';
    const fb = h(`<div class="fb ${ok ? 'good' : 'bad'}" role="alert"><div class="in"><div class="fb-row">${UI.mascot(ok ? (L.combo >= 3 ? 'cheer' : 'happy') : 'sad', 54)}<div style="flex:1"><h4>${esc(title)}</h4>${msg ? `<p>${msg}</p>` : ''}</div></div>${extraHTML}${sol ? `<pre class="codeblock" style="margin:0 0 12px">${hlx(sol, lang)}</pre>` : ''}<button class="btn" type="button">${ok ? 'Devam' : (e.t === 'code' || e.t === 'robot') ? I18('Düzeltip tekrar dene') : 'Devam'}</button></div></div>`);
    document.body.appendChild(fb);
    L.btn.disabled = true;
    // Kod sorusunda yanlışta aynı soruda kalıp düzeltmeye izin ver (sorudan çıkmadan)
    if (!ok && (e.t === 'code' || e.t === 'robot') && !L.peekRetry) {
      $('.btn', fb).addEventListener('click', () => { fb.remove(); if (!L.practice && S.hearts <= 0) return failLesson(L); L.queue.pop(); L.cur.retry = true; L.btn.disabled = !L.ed.get().trim(); });
    } else { L.peekRetry = false; $('.btn', fb).addEventListener('click', () => { fb.remove(); if (!L.practice && S.hearts <= 0) return failLesson(L); nextEx(L); }); }
    $('.btn', fb).focus({ preventScroll: true });
  }
  function endBtn(L, txt) { const nb = L.btn.cloneNode(true); L.btn.replaceWith(nb); L.btn = nb; nb.disabled = false; nb.textContent = txt; nb.addEventListener('click', closeTop); nb.focus({ preventScroll: true }); }
  function failLesson(L) {
    L.body.innerHTML = `<div class="done-screen">${UI.mascot('sad', 120)}<div class="big" style="color:var(--bad)">Enerjin bitti</div><p class="sub">Enerji hücreleri 20 dakikada bir dolar. Market’ten doldurabilir ya da bitirdiğin dersleri tekrar ederek enerji kazanabilirsin. Yanlış yaptığın sorular “Hatalarım”a eklendi.</p></div>`;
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
    if (L.l.tlab) { S.tlabs = S.tlabs || {}; const first = !S.tlabs[L.l.id]; const pts = TLAB_PTS[L.l.level] || 20; xp = first ? pts + (L.mistakes === 0 ? 10 : 0) : 8; gems = first ? Math.round(pts * .8) : 3; S.tlabs[L.l.id] = { at: Date.now(), acc }; quest('lab', 1); }
    else if (L.l.project) { const first = !S.projDone[L.l.id]; xp = first ? 25 + (L.mistakes === 0 ? 10 : 0) : 8; gems = first ? 30 : 3; S.projDone[L.l.id] = { at: Date.now(), acc }; quest('lab', 1); }
    const wasNew = !L.practice && !L.l.tlab;
    if (S.resume && S.resume.l === L.l.id) S.resume = null;
    if (wasNew) { S.done[L.l.id] = { at: Date.now(), acc }; } else if (!L.review && !L.l.project && S.done[L.l.id]) { S.done[L.l.id].acc = Math.max(S.done[L.l.id].acc || 0, acc); delete S.done[L.l.id].skipped; }
    if (L.mistakes === 0) { S.perfect++; quest('perfect', 1); }
    if (L.practice && S.hearts < 5) { S.hearts++; L.gotHeart = true; }
    quest('lessons', 1); addXp(xp); S.gems += gems; save(); renderTop(); sndWin(); UI.confetti(); setTimeout(() => awards('lesson'), 2200);
    const unitDone = wasNew && L.u.lessons && L.u.lessons.length && L.u.lessons.every(x => S.done[x.id]);
    if (unitDone) { S.gems += 20; save(); }
    L.body.innerHTML = `<div class="done-screen"><div class="q3d" style="margin:0 auto">${UI.mascot(L.mistakes ? 'happy' : 'cheer', 130)}</div>
      <div class="big">${L.l.quiz ? `Quiz: ${quizScore}/${graded}` : L.l.tlab ? I18('Lab tamamlandı!') : L.l.project ? I18('Proje tamamlandı!') : L.review ? 'Tekrar tamam!' : L.practice ? 'Pratik tamam!' : unitDone ? 'Seviye tamamlandı!' : 'Ders tamamlandı!'}</div><p class="sub">${esc(LT(L.l.title))}${L.gotHeart ? ' · +1 enerji' : ''}${unitDone ? ' · ' + I18('ünite ödülü +20 çip') + (L.u.project && !S.projDone[L.u.project.id] ? ' · ' + I18('proje açıldı') : '') : ''}</p>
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
  /* İçerik metni güvenli biçimde gösterilir: yalnızca biçim etiketleri (code, b, i, em, strong, br…) HTML olarak kalır,
     metin içinde geçen <title>, <p>… gibi etiketler yazı olarak görünür (eskiden tarayıcı bunları yutuyordu). */
  const RICH_OK = /^(code|b|i|em|strong|br|u|small|kbd|sub|sup|mark)$/i;
  const richForeign = (s) => { let inCode = false, bad = false; String(s).replace(/<\/?([a-zA-Z][\w-]*|!)[^<>]*>/g, (m, t) => { const close = m[1] === '/'; if (/^code$/i.test(t)) inCode = !close; else if (inCode || !RICH_OK.test(t)) bad = true; return m; }); return bad; };
  const RICH = (s) => {
    if (s == null) return ''; s = String(s); let inCode = false;
    return s.replace(/<\/?([a-zA-Z][\w-]*|!)[^<>]*>|<(?![a-zA-Z\/!])/g, (m, t) => {
      if (!t) return '&lt;';
      const close = m[1] === '/';
      if (/^code$/i.test(t)) { if (close === inCode) { inCode = !close; return close ? '</code>' : '<code>'; } return esc(m); }
      if (!inCode && RICH_OK.test(t) && !/[\s=]/.test(m.replace(/^<\/?[a-zA-Z]+/, '').replace(/>$/, ''))) return m;
      return esc(m);
    });
  };
  const allLabs = () => SQ.LABS.map(l => Object.assign({ world: 'hr' }, l)).concat(SQ.WORLD_LABS);
  const LVORD = { Kolay: 0, Orta: 1, Zor: 2, Uzman: 3 };
  const levelT = (lv) => ({ Kolay: 'Kolay', Orta: 'Orta', Zor: 'Zor', Uzman: 'Uzman' })[lv] || lv;
  function labText(lab) {
    const ov = SQ['LABS_' + String(SQ.lang || 'tr').toUpperCase()]; const en = SQ.lang !== 'tr' && ov && ov[lab.id];
    return {
      title: en ? en.title : LT(lab.title), story: en ? en.story : LT(lab.story),
      q: (i) => (en && en.tasks && en.tasks[i]) || LT(lab.tasks[i].q),
      hint: (i) => (en && en.hints && en.hints[i]) || LT(lab.tasks[i].hint),
      choices: (i) => (en && en.choices && lab.tasks[i].choices) ? en.choices : lab.tasks[i].choices
    };
  }
  function viewLabs(v) { const id = curTrack().id; if (id === 'sql') return viewSqlLabs(v); if (CODE.TLABS && CODE.TLABS[id]) return viewTrackLabs(v); return viewProjects(v); }
  /* ---------- Alan labları: her alanda 5 seviye × 5 lab; her lab kendi senaryosu olan çok adımlı bir görev ----------
     Lab, ders motorunda oynatılır (alıştırmalar o alanın denetleyicisiyle kontrol edilir). Bir seviye, önceki seviyeden
     3 lab bitince ya da o alanın önceki seviyesindeki dersler tamamlanınca açılır. */
  const TLAB_PTS = [20, 30, 45, 60, 80];
  function tlabsOf(id) { return (window.CODE && CODE.TLABS && CODE.TLABS[id]) || []; }
  const tlabDone = (lab) => !!(S.tlabs && S.tlabs[lab.id]);
  const tlabPoints = () => Object.keys(CODE.TLABS || {}).reduce((s, id) => s + tlabsOf(id).filter(tlabDone).reduce((a, l) => a + TLAB_PTS[l.level], 0), 0);
  function tlabOpen(tr, lv) {
    if (lv === 0 || isTester()) return true;
    const prev = tlabsOf(tr.id).filter(l => l.level === lv - 1).filter(tlabDone).length;
    const u = tr.units[lv - 1]; const unitDone = u && u.lessons.every(l => S.done[l.id]);
    return prev >= 3 || unitDone;
  }
  function viewTrackLabs(v) {
    const tr = curTrack(); const labs = tlabsOf(tr.id); const done = labs.filter(tlabDone);
    const pts = done.reduce((a, l) => a + TLAB_PTS[l.level], 0);
    const w = h(`<div class="wrap"><div class="kicker">${esc(tr.name)}</div><div class="h1">${esc(I18('Lablar'))}</div><p class="sub">${esc(I18('Her lab kendi senaryosu olan gerçek bir görev. 5 seviye, her seviyede 5 lab. Bir seviyeyi açmak için önceki seviyeden 3 lab bitir ya da o seviyenin derslerini tamamla.'))}</p>
      <div class="lab-sum card"><div><b>${pts}</b><span>${esc(I18('lab puanı'))}</span></div><div><b>${done.length}/${labs.length}</b><span>${esc(I18('tamamlanan lab'))}</span></div><div><b>${trackDone(tr.id)}</b><span>${esc(I18('bitirilen ders'))}</span></div></div></div>`);
    LVN.forEach((name, lv) => {
      const list = labs.filter(l => l.level === lv); if (!list.length) return;
      const open = tlabOpen(tr, lv); const n = list.filter(tlabDone).length;
      w.appendChild(h(`<div class="tlab-head" style="--c:${(tr.units[lv] && tr.units[lv].color) || tr.color}"><b>${esc(I18('Seviye'))} ${lv + 1} · ${esc(I18(name))}</b><small>${n}/${list.length}${open ? '' : ' · ' + esc(I18('kilitli'))}</small></div>`));
      list.forEach(lab => {
        const d = tlabDone(lab);
        const b = h(`<button class="lab-card${open ? '' : ' locked'}" style="--c:${lab.color || tr.color}" type="button"><div class="lab-ico">${open ? (IC[lab.icon] || IC.flag) : IC.lock}</div><div style="flex:1"><div class="lv">${esc(I18(name))} · ${TLAB_PTS[lv]} ${esc(I18('puan'))} · ${lab.ex.filter(e => e.t !== 'info').length} ${esc(I18('görev'))}${d ? ' · ' + esc(I18('TAMAMLANDI')) : ''}</div><h3>${esc(LT(lab.title))}</h3><p class="sub" style="margin:2px 0 0;font-size:13px">${esc(LT(lab.story))}</p></div></button>`); if (d) b.classList.add('done');
        b.addEventListener('click', () => { if (!open) return toast(I18('Bu seviyeyi açmak için önceki seviyeden 3 lab bitir ya da o seviyenin derslerini tamamla.')); startTrackLab(tr, lab); });
        w.appendChild(b);
      });
    });
    const ps = tr.units.map((u, ui) => ({ u, ui, p: u.project })).filter(x => x.p);
    if (ps.length) {
      w.appendChild(h(`<div class="tlab-head" style="--c:${tr.color}"><b>${esc(I18('Projeler'))}</b><small>${ps.filter(x => S.projDone[x.p.id]).length}/${ps.length}</small></div>`));
      ps.forEach(({ u, ui, p }) => {
        const open = isTester() || u.lessons.every(l => S.done[l.id]); const d = S.projDone[p.id];
        const b = h(`<button class="lab-card" style="--c:${u.color || tr.color}" type="button"><div class="lab-ico">${open ? IC.rocket : IC.lock}</div><div style="flex:1"><div class="lv">${esc(I18('Seviye'))} ${ui + 1} · ${p.ex.length} ${esc(I18('adım'))}${d ? ' · ' + esc(I18('TAMAMLANDI')) : open ? '' : ' · ' + esc(I18('KİLİTLİ'))}</div><h3>${esc(LT(p.title))}</h3></div></button>`); if (d) b.classList.add('done');
        b.addEventListener('click', () => { if (!open) return toast('Projeyi açmak için seviyenin derslerini bitir.'); startProject(u, p); });
        w.appendChild(b);
      });
    }
    v.appendChild(w);
  }
  function startTrackLab(tr, lab) {
    if (isGuest()) { requireAccount(I18('Lablar hesabı olan kullanıcılara açık. Ücretsiz hesap oluştur; ilerlemen yeni hesabına taşınır.')); return; }
    const l = Object.assign({}, lab, { tlab: true, project: true });
    startLesson({ id: 'tlab', color: lab.color || tr.color, lessons: [], title: lab.title }, l, 'project');
  }
  function viewProjects(v) {
    const tr = curTrack(); const ps = tr.units.map((u, ui) => ({ u, ui, p: u.project })).filter(x => x.p);
    const doneN = ps.filter(x => S.projDone[x.p.id]).length;
    const w = h(`<div class="wrap"><div class="kicker">${esc(tr.name)}</div><div class="h1">Projeler</div><p class="sub">Her seviyenin sonunda gerçek bir mini proje var. Seviyenin derslerini bitir, projeyi aç, adım adım kur.</p>
      <div class="lab-sum card"><div><b>${doneN}/${ps.length}</b><span>tamamlanan proje</span></div><div><b>${trackDone(tr.id)}</b><span>bitirilen ders</span></div><div><b>${S.trackXp[tr.id] || 0}</b><span>kurs XP</span></div></div></div>`);
    ps.forEach(({ u, ui, p }) => {
      const open = isTester() || u.lessons.every(l => S.done[l.id]); const d = S.projDone[p.id];
      const b = h(`<button class="lab-card" style="--c:${u.color || tr.color}" type="button"><div class="lab-ico">${open ? IC.rocket : IC.lock}</div><div style="flex:1"><div class="lv">Seviye ${ui + 1} · ${p.ex.length} adım${d ? ' · TAMAMLANDI' : open ? '' : ' · KİLİTLİ'}</div><h3>${esc(LT(p.title))}</h3><p class="sub" style="margin:4px 0 0;font-size:13px">${esc(LT(p.story))}</p></div></button>`); if (d) b.classList.add('done');
      b.addEventListener('click', () => { if (!open) return toast('Projeyi açmak için seviyenin derslerini bitir.'); startProject(u, p); });
      w.appendChild(b);
    });
    v.appendChild(w);
  }
  function viewSqlLabs(v) {
    const labs = allLabs();
    const solvedAll = labs.filter(l => (S.labs[l.id] || []).length === l.tasks.length).length;
    const w = h(`<div class="wrap"><div class="h1">Lablar</div><p class="sub">Gerçek senaryolar, sanal Oracle ve SQL Server sunucuları. Konsolda komut çalıştır; doğru komut görevi kendiliğinden tamamlar.</p>
      <div class="lab-sum card"><div><b>${labPoints()}</b><span>lab puanı</span></div><div><b>${solvedAll}/${labs.length}</b><span>tamamlanan lab</span></div><div><b>${labs.reduce((s, l) => s + (S.labs[l.id] || []).length, 0)}</b><span>çözülen görev</span></div></div></div>`);
    SQ.WORLDS.forEach(wd => {
      const list = labs.filter(l => l.world === wd.id).map((l, i) => [l, i]).sort((a, b) => ((LVORD[a[0].level] ?? 9) - (LVORD[b[0].level] ?? 9)) || a[1] - b[1]).map(x => x[0]); if (!list.length) return;
      w.appendChild(h(`<div class="world-head"><span class="wh-av" style="background:${wd.color}">${UI.host(wd, 44)}</span><div><b>${esc(LT(wd.title))}</b><small>${esc(LT(wd.place))} · ${esc(LT(wd.people))}</small></div></div>`));
      list.forEach(lab => {
        const n = (S.labs[lab.id] || []).length; const tx = labText(lab);
        const b = h(`<button class="lab-card" style="--c:${lab.color}" type="button"><div class="lab-ico">${UI.LAB_ICON[lab.id] || ({ Kolay: IC.compass, Orta: IC.eye, Zor: IC.key, Uzman: IC.crown })[lab.level] || IC.flag}</div><div style="flex:1"><div class="lv">${esc(levelT(lab.level))} · ${lab.points} puan · ${lab.tasks.length} görev${n === lab.tasks.length ? ' · TAMAMLANDI' : n ? ` · ${n}/${lab.tasks.length}` : ''}</div><h3>${esc(tx.title)}</h3><div class="prog"><i style="width:${n / lab.tasks.length * 100}%"></i></div></div></button>`); if (n === lab.tasks.length) b.classList.add('done');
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
  /* ---------- Lab: sanal sunucu + senaryo ----------
     Öğrenci cevap yazmaz; konsolda komut çalıştırır. Her çalıştırmadan sonra açık görevler kontrol edilir:
     - sorgu görevi (ans): çıktısı örnek çözümün çıktısıyla aynıysa görev tamamlanır,
     - eylem görevi (check + want): veritabanının yeni durumu istenen hâle geldiyse tamamlanır,
     - bayrak görevi (answer, ans yok): portaldan bulunan bayrak yazılır; seçmeli görev (choices) seçilir.
     Ortam: Oracle Database 21c (SQL*Plus) ya da Microsoft SQL Server 2022 (sqlcmd). */
  const ENVS = {
    ora: { name: 'Oracle Database 21c', short: 'ORACLE', cli: 'SQL*Plus', prompt: 'SQL>', color: '#f80000' },
    ms: { name: 'Microsoft SQL Server 2022', short: 'SQL SERVER', cli: 'sqlcmd', prompt: '1>', color: '#2b88d8' }
  };
  function envPicker(onPick) {
    const box = h(`<div><div class="kicker">Sanal sunucu</div><h2 style="margin:4px 0 6px">Hangi veritabanı sunucusunda çalışalım?</h2><p class="sub" style="margin:0 0 14px">İkisi de gerçek iş hayatında çok kullanılır. Labın içinden istediğin zaman değiştirebilirsin.</p>
      <button class="env-card" data-e="ora" type="button"><span class="env-logo" style="--ec:${ENVS.ora.color}">ORA</span><span><b>Oracle Database 21c</b><small>SQL*Plus konsolu · Oracle SQL: FETCH FIRST, NVL, TO_CHAR, SYSDATE</small></span></button>
      <button class="env-card" data-e="ms" type="button"><span class="env-logo" style="--ec:${ENVS.ms.color}">MS</span><span><b>Microsoft SQL Server 2022</b><small>sqlcmd konsolu · T-SQL: TOP, GETDATE, ISNULL, DATEDIFF</small></span></button></div>`);
    const s = sheet(box);
    $$('.env-card', box).forEach(b => b.addEventListener('click', () => { S.dbEnv = b.dataset.e; save(); s.close(); setTimeout(onPick, 180); }));
  }
  // Motor hatalarını seçilen sunucunun gerçek hata biçimine çevir
  function envError(env, msg) {
    const m = String(msg || ''); let x;
    if (env === 'ms') {
      const L = (n, lv, t) => `Msg ${n}, Level ${lv}, State 1, Server QUATRO-SQL01, Line 1\n${t}`;
      if ((x = m.match(/no such table: (?:main\.)?(\S+)/i))) return L(208, 16, `Invalid object name '${x[1]}'.`);
      if ((x = m.match(/no such column: (\S+)/i))) return L(207, 16, `Invalid column name '${x[1].replace(/^\w+\./, '')}'.`);
      if ((x = m.match(/near "([^"]*)": syntax error/i))) return L(102, 15, `Incorrect syntax near '${x[1]}'.`);
      if (/incomplete input/i.test(m)) return L(102, 15, 'Incorrect syntax near the end of the statement.');
      if ((x = m.match(/ambiguous column name: (\S+)/i))) return L(209, 16, `Ambiguous column name '${x[1]}'.`);
      if ((x = m.match(/no such function: (\S+)/i))) return L(195, 15, `'${x[1]}' is not a recognized built-in function name.`);
      if (/misuse of aggregate|GROUP BY/i.test(m)) return L(8120, 16, 'Column is invalid in the select list because it is not contained in either an aggregate function or the GROUP BY clause.');
      if (/UNIQUE constraint/i.test(m)) return L(2627, 14, 'Violation of UNIQUE KEY constraint. Cannot insert duplicate key.');
      if (/NOT NULL constraint failed: (\S+)/i.test(m)) return L(515, 16, `Cannot insert the value NULL into column '${m.match(/NOT NULL constraint failed: (\S+)/i)[1]}'.`);
      if (/timeout/i.test(m)) return 'Sqlcmd: Error: Query timeout expired.';
      return L(50000, 16, m);
    }
    if ((x = m.match(/no such table: (?:main\.)?(\S+)/i))) return 'ERROR at line 1:\nORA-00942: table or view does not exist';
    if ((x = m.match(/no such column: (\S+)/i))) return `ERROR at line 1:\nORA-00904: "${x[1].toUpperCase()}": invalid identifier`;
    if ((x = m.match(/near "([^"]*)": syntax error/i))) return /^(from|where|group|order|having|;)$/i.test(x[1]) ? 'ERROR at line 1:\nORA-00936: missing expression' : 'ERROR at line 1:\nORA-00933: SQL command not properly ended';
    if (/incomplete input/i.test(m)) return 'ERROR at line 1:\nORA-00921: unexpected end of SQL command';
    if (/ambiguous column name/i.test(m)) return 'ERROR at line 1:\nORA-00918: column ambiguously defined';
    if ((x = m.match(/no such function: (\S+)/i))) return `ERROR at line 1:\nORA-00904: "${x[1].toUpperCase()}": invalid identifier`;
    if (/misuse of aggregate/i.test(m)) return 'ERROR at line 1:\nORA-00937: not a single-group group function';
    if (/UNIQUE constraint/i.test(m)) return 'ERROR at line 1:\nORA-00001: unique constraint violated';
    if (/NOT NULL constraint failed/i.test(m)) return 'ERROR at line 1:\nORA-01400: cannot insert NULL';
    if (/timeout/i.test(m)) return 'ERROR:\nORA-01013: user requested cancel of current operation';
    return 'ERROR at line 1:\nORA-00900: ' + m;
  }
  // Sonucu konsol metnine çevir (SQL*Plus / sqlcmd biçimi)
  function envTable(env, r, max) {
    max = max || 40;
    const cell = (v) => v === null ? (env === 'ms' ? 'NULL' : '') : typeof v === 'number' && !Number.isInteger(v) ? String(Math.round(v * 100) / 100) : String(v);
    const cols = r.columns.map(c => env === 'ora' ? c.toUpperCase() : c);
    const rows = r.rows.slice(0, max).map(row => row.map(cell));
    const wid = cols.map((c, i) => Math.min(28, Math.max(c.length, ...rows.map(x => x[i].length), 1)));
    const cut = (s, w) => s.length > w ? s.slice(0, w - 1) + '…' : s;
    const num = r.rows.length ? r.rows[0].map(v => typeof v === 'number') : [];
    const fmt = (s, i) => num[i] ? cut(s, wid[i]).padStart(wid[i]) : cut(s, wid[i]).padEnd(wid[i]);
    let out = cols.map((c, i) => fmt(c, i)).join(' ').replace(/\s+$/, '') + '\n' + wid.map(w => '-'.repeat(w)).join(' ') + '\n';
    out += rows.map(row => row.map(fmt).join(' ').replace(/\s+$/, '')).join('\n');
    const n = r.rows.length;
    if (n > max) out += `\n… (+${n - max})`;
    out += env === 'ms' ? `\n\n(${n} row${n === 1 ? '' : 's'} affected)` : n ? `\n\n${n} row${n === 1 ? '' : 's'} selected.` : 'no rows selected';
    return out;
  }
  function envDML(env, sql, r) {
    const n = r.changes || 0, k = (String(sql).trim().match(/^(\w+)/) || [, ''])[1].toLowerCase();
    if (env === 'ms') return /^(create|drop|alter)$/.test(k) ? 'Commands completed successfully.' : `(${n} row${n === 1 ? '' : 's'} affected)`;
    if (k === 'create') return /\bview\b/i.test(sql) ? 'View created.' : /\bindex\b/i.test(sql) ? 'Index created.' : 'Table created.';
    if (k === 'drop') return /\bview\b/i.test(sql) ? 'View dropped.' : 'Table dropped.';
    if (k === 'alter') return 'Table altered.';
    const verb = { insert: 'created', update: 'updated', delete: 'deleted' }[k] || 'processed';
    return `${n} row${n === 1 ? '' : 's'} ${verb}.`;
  }
  const ORA_TYPE = (t) => /int/i.test(t) ? 'NUMBER(10)' : /real|num|dec|float/i.test(t) ? 'NUMBER(12,2)' : /date|time/i.test(t) ? 'DATE' : 'VARCHAR2(60)';
  const MS_TYPE = (t) => /int/i.test(t) ? 'int' : /real|num|dec|float/i.test(t) ? 'decimal(12,2)' : /date|time/i.test(t) ? 'datetime2' : 'nvarchar(60)';

  function openLab(lab) {
    if (isGuest()) { requireAccount(I18('Lablar hesabı olan kullanıcılara açık. Ücretsiz hesap oluştur; ilerlemen yeni hesabına taşınır.')); return; }
    if (!S.dbEnv) { envPicker(() => openLab(lab)); return; }
    const env = S.dbEnv === 'ms' ? 'ms' : 'ora', E = ENVS[env];
    const tx = labText(lab); const world = lab.world || 'hr'; const session = 'lab:' + lab.id;
    const ip = '10.10.' + (20 + lab.id.length * 7) + '.' + (100 + lab.tasks.length * 11);
    const host = (world + '-db01').toUpperCase();
    SQ.W.open(session, world, lab.id);
    const ref = SQ.openWorld(world, lab.extra ? lab.extra() : '');
    const refRes = lab.tasks.map(t => t.ans && !t.check ? SQ.run(ref, t.ans) : null);
    // eylem görevleri: örnek çözümü temiz bir kopyada uygula, check sonucunu "istenen durum" olarak al
    const wants = lab.tasks.map(t => { if (!t.check) return null; if (t.want !== undefined) return t.want; const tmp = SQ.openWorld(world, lab.extra ? lab.extra() : ''); try { SQ.run(tmp, t.ans); const c = SQ.run(tmp, t.check, { raw: true }); return c.ok && c.rows[0] ? c.rows[0][0] : null; } finally { tmp.close(); } });
    const expected = lab.tasks.map((t, i) => { if (t.answer !== undefined) return t.answer; if (t.check) return wants[i]; const r = refRes[i]; return r && r.ok && r.rows[0] ? r.rows[0][0] : null; });
    const schemaDb = ref; // görev sonuna kadar şema için tutulur
    const solved = new Set(S.labs[lab.id] || []); const per = perLab(lab);
    const segs = [['term', 'Konsol'], ['tasks', 'Görevler']].concat(lab.webapp ? [['portal', 'QPortal']] : []);
    const ov = h(`<div class="lab-screen" style="--c:${lab.color}"><div class="l-top"><button class="x" aria-label="Labı kapat">${IC.x}</button><div style="flex:1;font-weight:900;line-height:1.2">${esc(tx.title)}<div style="font-size:12px;color:var(--c)">${esc(I18(levelT(lab.level)))} · <span class="pts"></span></div></div><button class="env-chip" type="button" style="--ec:${E.color}" aria-label="Sunucuyu değiştir"><span class="notr">${E.short}</span></button></div>
      <div class="seg">${segs.map(([k, t]) => `<button data-k="${k}" type="button">${t}</button>`).join('')}</div><div class="l-body"></div></div>`);
    document.body.appendChild(ov);
    pushLayer(() => { ov.remove(); schemaDb.close(); SQ.W.close(session); go(tab); });
    $('.x', ov).addEventListener('click', closeTop);
    $('.env-chip', ov).addEventListener('click', () => { envPicker(() => { closeTop(); setTimeout(() => openLab(lab), 120); }); });
    const body = $('.l-body', ov);
    const pts = () => { $('.pts', ov).textContent = `${solved.size}/${lab.tasks.length} · ${solved.size * per} puan`; };
    pts();
    const wd = SQ.worldById(world);
    const kind = (t) => t.choices ? 'choice' : t.check ? 'state' : t.ans ? 'query' : 'flag';
    const showSql = (sql) => env === 'ms' ? SQ.toMS(sql) : sql;
    const hintOf = (i) => { let hn = tx.hint(i) || ''; if (env === 'ms') { if (/user_tables/i.test(hn)) hn = 'select count(*) from sys.tables'; else if (/\b(limit|nvl|substr|length|to_char|\|\|)/i.test(hn)) hn = SQ.toMS(hn); } return hn; };
    const nextOpen = () => lab.tasks.findIndex((t, i) => !solved.has(i));

    /* ---- Görevler paneli: senaryo + görev listesi + çözüm notları ---- */
    const panes = {};
    panes.tasks = h(`<div><div class="machine"><span class="dot"></span><span>${esc(host)} · ${esc(E.name)} · ${ip}</span></div><div class="card story" style="margin-bottom:14px"><div class="story-host">${UI.host(wd, 52)}<b>${esc(wd.host && wd.host.name ? wd.host.name : 'Quatro')}</b></div>${tx.story}</div>
      <p class="sub" style="margin:0 0 10px;font-size:13.5px">Cevap yazmazsın. Konsolda doğru komutu çalıştırdığında görev kendiliğinden tamamlanır.</p><div class="tl"></div><div class="wu"></div>
      <button class="btn small ghost rs" type="button" style="margin-top:6px">${IC.reset} Sunucuyu sıfırla</button></div>`);
    const writeup = () => {
      if (solved.size !== lab.tasks.length) { $('.wu', panes.tasks).innerHTML = ''; return; }
      $('.wu', panes.tasks).innerHTML = `<div class="card writeup"><h3 style="margin:0 0 6px">${IC.cert} Çözüm notları</h3><p class="sub" style="margin:0 0 10px">Her görevi çözen örnek komutlar (${esc(E.name)}). Her satırın üstünde o satırın ne yaptığı yazıyor; kendi çözümünle karşılaştır.</p>${lab.tasks.map((t, i) => `<div class="wu-i"><b>Görev ${i + 1}</b>${t.ans ? `<pre class="codeblock">${hl(NOTE.annotate(showSql(t.ans), 'sql'))}</pre>` : t.writeup ? `<pre class="codeblock">${esc(t.writeup)}</pre>` : ''}</div>`).join('')}</div>`;
    };
    const taskEls = [];
    lab.tasks.forEach((t, i) => {
      const done = solved.has(i); const k = kind(t);
      const tag = { query: 'SORGU', state: 'EYLEM', flag: 'BAYRAK', choice: 'SEÇİM' }[k];
      const el = h(`<div class="task ${done ? 'solved' : ''}"><div class="tn"><span class="tt">GÖREV ${i + 1} · ${tag}${done ? ' · TAMAM' : ''}</span><span>${per} puan</span></div><p>${tx.q(i)}</p><div class="tres">${done && k !== 'choice' && k !== 'state' && expected[i] != null ? `<code class="notr">→ ${esc(String(expected[i]))}</code>` : ''}</div></div>`);
      if (k === 'choice') {
        const o = h('<div class="opts"></div>'); const ch = tx.choices(i); const ci = t.choices.indexOf(t.answer);
        ch.forEach((c, kk) => { const b = h(`<button class="opt ${done && kk === ci ? 'sel' : ''}" type="button">${esc(c)}</button>`); b.addEventListener('click', () => { if (solved.has(i)) return; if (kk === ci) { b.classList.add('sel'); win(i); } else { sndBad(); b.style.borderColor = 'var(--bad)'; setTimeout(() => { b.style.borderColor = ''; }, 900); } }); o.appendChild(b); });
        el.appendChild(o);
      } else if (k === 'flag') {
        const a = h(`<form class="ans"><input placeholder="Bayrak: QSQL{…}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Görev ${i + 1}" ${done ? `value="${esc(expected[i])}" readonly` : ''}><button class="btn small" type="submit" ${done ? 'disabled' : ''}>Gönder</button></form>`);
        a.addEventListener('submit', (ev) => { ev.preventDefault(); if (solved.has(i)) return; const inp = $('input', a); if (ansMatch(inp.value, expected[i])) { inp.readOnly = true; $('button', a).disabled = true; win(i); } else { sndBad(); inp.style.borderColor = 'var(--bad)'; setTimeout(() => { inp.style.borderColor = ''; }, 900); toast('Bu bayrak değil. Portalda tekrar dene.'); } });
        el.appendChild(a);
      } else if (!done) {
        const go2 = h(`<button class="btn small ghost" type="button" style="margin-top:4px">${IC.term} Konsolda çöz</button>`); go2.addEventListener('click', () => show('term')); el.appendChild(go2);
      }
      const hint = hintOf(i);
      if (hint && !done) { const hb = h(`<button class="hint" type="button">${IC.bulb} İpucu göster</button>`); hb.addEventListener('click', () => { hb.outerHTML = `<div class="hint"><span>İpucu:</span> <code>${esc(hint)}</code></div>`; }); el.appendChild(hb); }
      taskEls[i] = el; $('.tl', panes.tasks).appendChild(el);
    });
    function win(i) {
      if (solved.has(i)) return;
      solved.add(i); S.labs[lab.id] = [...solved]; S.envSolved = Object.assign({}, S.envSolved, { [env]: 1 }); sndOk(); addXp(per >= 30 ? 8 : 5); quest('lab', 1); S.gems += 3; save(); renderTop(); setTimeout(() => awards('lab'), 2600);
      const el = taskEls[i]; el.classList.add('solved'); $('.tt', el).textContent = $('.tt', el).textContent.replace(/( · TAMAM)?$/, ' · TAMAM'); $$('.hint, .btn.ghost', el).forEach(x => x.remove());
      if (kind(lab.tasks[i]) !== 'choice' && kind(lab.tasks[i]) !== 'state' && expected[i] != null) $('.tres', el).innerHTML = `<code class="notr">→ ${esc(String(expected[i]))}</code>`;
      pts(); objective();
      if (solved.size === lab.tasks.length) { S.labWins++; S.gems += 30; save(); writeup(); log(`<div class="c-win">✔ ${esc(I18('Tüm görevler tamam. Çözüm notları Görevler sekmesinde açıldı.'))}</div>`); setTimeout(() => celebrate('Lab tamamlandı!', `+${lab.points} puan, +30 çip. Çözüm notları açıldı.`), 300); }
      else toast(`+${per} puan`);
    }
    $('.rs', panes.tasks).addEventListener('click', async () => { await SQ.W.open(session, world, lab.id); log(`<div class="c-sys">${esc(env === 'ms' ? 'Database restored. (QUATRO-SQL01)' : 'Database restored to restore point LAB_START.')}</div>`); toast('Sunucu sıfırlandı: tablolar ilk hâline döndü.'); });
    writeup();

    /* ---- Konsol: SQL*Plus / sqlcmd ---- */
    panes.term = h(`<div class="con-wrap"><div class="obj"></div><div class="console con" role="log" aria-live="polite"></div><div class="eh"></div><div class="ed-tools"><button class="btn small sig" type="button">${IC.play} Çalıştır</button><button class="btn small ghost" type="button">${IC.wand} Biçimlendir</button><button class="btn small ghost" type="button">${IC.table} Şema</button><button class="btn small ghost" type="button">Temizle</button></div></div>`);
    const con = $('.con', panes.term);
    const log = (html) => { con.insertAdjacentHTML('beforeend', html); while (con.children.length > 80) con.firstElementChild.remove(); con.scrollTop = con.scrollHeight; };
    const echo = (sql) => { const ls = String(sql).replace(/\s+$/, '').split('\n'); return env === 'ms' ? ls.map((l, k) => `${k + 1}> ${l}`).join('\n') + `\n${ls.length + 1}> GO` : ls.map((l, k) => (k ? String(k + 1).padStart(3) + '  ' : 'SQL> ') + l).join('\n'); };
    const banner = env === 'ms'
      ? `Sqlcmd: connected to ${host} (${ip}), Microsoft SQL Server 2022 (RTM) - 16.0 · Developer Edition\nDatabase: ${world.toUpperCase()}_DB · Login: analyst\nType :help for commands.`
      : `SQL*Plus: Release 21.0.0.0.0 - Production\n\nConnected to:\nOracle Database 21c Enterprise Edition Release 21.0.0.0.0 - Production\nHost: ${host} (${ip}) · User: ANALYST\nType HELP for commands.`;
    log(`<pre class="c-ban">${esc(banner)}</pre>`);
    const objective = () => {
      const i = nextOpen(); const o = $('.obj', panes.term);
      if (i < 0) { o.innerHTML = `<div class="obj-in done"><b>${esc(I18('Tüm görevler tamam'))}</b><span>${solved.size}/${lab.tasks.length}</span></div>`; return; }
      const t = lab.tasks[i]; const k = kind(t);
      const dots = lab.tasks.map((x, j) => `<i class="${solved.has(j) ? 'ok' : j === i ? 'cur' : ''}"></i>`).join('');
      o.innerHTML = `<div class="obj-in"><div class="obj-h"><span>GÖREV ${i + 1}/${lab.tasks.length}</span><span class="dots">${dots}</span></div><p>${tx.q(i)}</p><div class="obj-f">${k === 'state' ? `<small>${esc(I18('Eylem: komutu çalıştır, veritabanı doğru hâle gelince görev biter.'))}</small>` : k === 'query' ? `<small>${esc(I18('Sorgu: sonucu doğru çıkan komutu çalıştır.'))}</small>` : `<small>${esc(I18('Bu görev Görevler sekmesinde.'))}</small>`}<button class="link oh" type="button">${IC.bulb} İpucu</button></div></div>`;
      $('.oh', o).addEventListener('click', () => { const hn = hintOf(i); if (hn) log(`<div class="c-q">${UI.mascot('think', 22)}<span>${esc(I18('İpucu'))}: <code class="notr">${esc(hn)}</code></span></div>`); });
      if (k === 'flag' || k === 'choice') { const g = h(`<button class="link" type="button">${esc(I18('Görevlere git'))}</button>`); g.addEventListener('click', () => show('tasks')); $('.obj-f', o).appendChild(g); }
    };
    objective();
    const startSql = lab.id === 'bordro' ? 'select * from payroll' : lab.id === 'gece' ? 'select * from access_logs' : lab.id === 'not' ? 'select * from grade_audit' : env === 'ms' ? 'select name from sys.tables' : 'select table_name from user_tables';
    const labTables = () => { try { return schemaDb.exec("select name from sqlite_master where type='table' and name not in ('dual') order by name")[0].values.map(r => r[0]); } catch (e) { return wd.tables; } };
    const ed = editor($('.eh', panes.term), startSql, { tables: labTables, db: () => schemaDb, onRun: () => run() });
    const HELP = env === 'ms'
      ? 'Komutlar: T-SQL sorguları (SELECT TOP 5 …), sp_help tablo, SELECT name FROM sys.tables, cls (ekranı temizle).'
      : 'Komutlar: SQL sorguları, DESC tablo, SELECT table_name FROM user_tables, SHOW USER, CLEAR SCREEN.';
    async function special(q) {
      const s = q.trim().replace(/;$/, '');
      if (/^(cls|clear|cl scr|clear screen|:cls|!!cls)$/i.test(s)) { con.innerHTML = ''; return true; }
      if (/^(help|:help|\?)$/i.test(s)) { log(`<div class="c-q">${UI.mascot('happy', 22)}<span>${esc(I18(HELP))}</span></div>`); return true; }
      if (/^show\s+user$/i.test(s)) { log(`<pre class="c-in">${esc(echo(q))}</pre><pre class="c-out">USER is "ANALYST"</pre>`); return true; }
      if (/^(commit|rollback)$/i.test(s)) { log(`<pre class="c-in">${esc(echo(q))}</pre><pre class="c-out">${env === 'ms' ? 'Commands completed successfully.' : s.toLowerCase() === 'commit' ? 'Commit complete.' : 'Rollback complete.'}</pre>`); return true; }
      if (/^(set|column|col|spool|ttitle|btitle|break|compute)\s/i.test(s) && env === 'ora') { log(`<pre class="c-in">${esc(echo(q))}</pre>`); return true; }
      if (/^(exit|quit|:quit)$/i.test(s)) { log(`<pre class="c-in">${esc(echo(q))}</pre><pre class="c-out">${env === 'ms' ? '' : 'Disconnected from Oracle Database 21c.'}</pre>`); setTimeout(closeTop, 400); return true; }
      const dm = s.match(/^desc(?:ribe)?\s+([\w$]+)$/i);
      if (dm && env === 'ora') {
        const r = await SQ.W.run(session, `select name, "notnull", type, pk from pragma_table_info('${dm[1].toLowerCase()}')`, true);
        if (!r.ok || !r.rows.length) { log(`<pre class="c-in">${esc(echo(q))}</pre><pre class="c-err">ERROR:\nORA-04043: object ${esc(dm[1].toUpperCase())} does not exist</pre>`); return true; }
        const w = Math.max(4, ...r.rows.map(x => x[0].length)) + 2;
        const txt = ' ' + 'Name'.padEnd(w) + 'Null?    Type\n ' + '-'.repeat(w - 1) + ' -------- ----------------\n' + r.rows.map(x => ' ' + x[0].toUpperCase().padEnd(w) + (x[1] || x[3] ? 'NOT NULL ' : '         ') + ORA_TYPE(x[2])).join('\n');
        log(`<pre class="c-in">${esc(echo(q))}</pre><pre class="c-out">${esc(txt)}</pre>`); return true;
      }
      return false;
    }
    let fails = 0;
    async function verify(r) {
      const open = lab.tasks.map((t, i) => i).filter(i => !solved.has(i));
      for (const i of open) {
        const t = lab.tasks[i]; const k = kind(t);
        if (k === 'query' && r.ok && r.columns.length && refRes[i] && refRes[i].ok) { const c = SQ.compare(r, refRes[i], t.ans); if (c.ok) { log(`<div class="c-win">✔ ${esc(I18('Görev'))} ${i + 1} ${esc(I18('tamamlandı'))} <code class="notr">→ ${esc(String(expected[i]))}</code></div>`); win(i); } }
        else if (k === 'state') { const c = await SQ.W.run(session, t.check, true); const v = c.ok && c.rows[0] ? c.rows[0][0] : undefined; const w = wants[i]; if (v !== undefined && v !== null && (ansMatch(String(v), String(w)) || (t.tol && Math.abs(+v - +w) <= t.tol))) { log(`<div class="c-win">✔ ${esc(I18('Görev'))} ${i + 1} ${esc(I18('tamamlandı: veritabanı istenen hâle geldi.'))}</div>`); win(i); } }
      }
    }
    const run = async () => {
      const q = ed.get(); if (!q.trim()) return;
      if (await special(q)) return;
      log(`<pre class="c-in">${esc(echo(q))}</pre>`);
      const r = await SQ.W.run(session, q, false, env);
      S.runs++; quest('runs', 1); save();
      if (!r.ok) {
        fails++; log(`<pre class="c-err">${esc(envError(env, r.error))}</pre>`);
        if (r.hint && r.hint !== r.error) log(`<div class="c-q">${UI.mascot('think', 22)}<span>${esc(r.hint)}</span></div>`);
        if (fails === 3) { const i = nextOpen(); const hn = i >= 0 ? hintOf(i) : ''; if (hn) log(`<div class="c-q">${UI.mascot('happy', 22)}<span>${esc(I18('Takıldıysan ipucu'))}: <code class="notr">${esc(hn)}</code></span></div>`); }
        return;
      }
      fails = 0;
      log(`<pre class="c-out">${esc(r.columns.length ? envTable(env, r) : envDML(env, q, r))}</pre>`);
      const before = solved.size; await verify(r);
      if (solved.size === before && r.columns.length) { const i = nextOpen(); const t = lab.tasks[i]; if (t && kind(t) === 'query' && refRes[i] && refRes[i].ok && r.rows.length && r.rows.length !== refRes[i].rows.length && refRes[i].rows.length <= 3) log(`<div class="c-q">${UI.mascot('think', 22)}<span>${esc(I18('Yaklaştın. Görevin beklediği satır sayısı'))}: ${refRes[i].rows.length} · ${esc(I18('senin sonucun'))}: ${r.rows.length}</span></div>`); }
    };
    const tb = $$('.ed-tools button', panes.term);
    tb[0].addEventListener('click', run); tb[1].addEventListener('click', () => ed.set(UI.format(ed.get()))); tb[2].addEventListener('click', () => schemaSheet(schemaDb)); tb[3].addEventListener('click', () => { con.innerHTML = ''; });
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
    const show = (k) => { $$('.seg button', ov).forEach(b => b.classList.toggle('on', b.dataset.k === k)); body.innerHTML = ''; body.appendChild(panes[k]); body.scrollTop = 0; if (k === 'term') con.scrollTop = con.scrollHeight; };
    $$('.seg button', ov).forEach(b => b.addEventListener('click', () => show(b.dataset.k)));
    const boot = h(`<div class="boot"></div>`); body.appendChild(boot);
    $$('.seg button', ov).forEach(b => { b.disabled = true; });
    const lines = env === 'ms'
      ? ['[*] Booting virtual machine…', `[*] ${host}: starting service MSSQLSERVER`, `[*] attaching database ${world.toUpperCase()}_DB`, lab.extra ? '[*] loading case records…' : '[*] granting login permissions…', `[+] server ready: ${ip},1433`, '[+] sqlcmd connected. Good hunting.']
      : ['[*] Booting virtual machine…', `[*] ${host}: starting Oracle instance ORCLCDB`, `[*] mounting schema ${world.toUpperCase()}`, lab.extra ? '[*] loading case records…' : '[*] granting user privileges…', `[+] listener ready: ${ip}:1521`, '[+] SQL*Plus connected. Good hunting.'];
    let k = 0;
    const tick = () => { if (!document.body.contains(ov)) return; if (k < lines.length) { boot.innerHTML += `<div>${esc(lines[k++])}</div>`; setTimeout(tick, 170); } else { $$('.seg button', ov).forEach(b => { b.disabled = false; }); show(solved.size && solved.size < lab.tasks.length ? 'term' : 'tasks'); } };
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
    python: '# Python konsolu: istediğini dene\nad = input("Adın ne? ")\nyas = int(input("Kaç yaşındasın? "))\nfor i in range(3):\n    print(f"{i + 1}. Merhaba {ad}!")\nprint(f"10 yıl sonra {yas + 10} yaşında olacaksın.")',
    js: '// JavaScript konsolu: istediğini dene\nconst ad = prompt("Adın ne?");\nconst yas = Number(prompt("Kaç yaşındasın?"));\nfor (let i = 1; i <= 3; i++) {\n  console.log(`${i}. Merhaba ${ad}!`);\n}\nconsole.log(`10 yıl sonra ${yas + 10} yaşında olacaksın.`);',
    cs: '// C# konsolu: istediğini dene\nConsole.Write("Adın ne? ");\nstring ad = Console.ReadLine();\nConsole.Write("Kaç yaşındasın? ");\nint yas = int.Parse(Console.ReadLine());\nfor (int i = 1; i <= 3; i++)\n{\n    Console.WriteLine($"{i}. Merhaba {ad}!");\n}\nConsole.WriteLine($"10 yıl sonra {yas + 10} yaşında olacaksın.");'
  };
  const PG_HTML = '<div class="kart"><h2>Latte</h2><p class="fiyat">75 TL</p><a class="btn" href="#">Sipariş ver</a></div>';
  // Robot atölyesi: serbest harita, her şey bir arada (engel, çizgi, karanlık, pil, bayrak, LED ekran)
  const RB_PLAY = { map: ['R....#..', '.##..#.G', '..~~~...', '#.-----*', '..*.#...'], dir: 'E', matrix: true };
  const RB_START = '# Quatro’yu serbestçe kodla. Komutlar için “Komutlar”a bak.\nisik("mavi")\nwhile not engel_var():\n    ileri()\n    if pil_var():\n        pil_al()\nses("do")\nled(2, 2)\n';
  function robotPlayground(v, tr) {
    S.pg = S.pg || {};
    const w = h(`<div class="wrap"><div class="kicker">${esc(tr.name)}</div><div class="h1">${esc(I18('Robot atölyesi'))}</div><p class="sub">${esc(I18('Haritada engel, çizgi, karanlık bölge, pil ve bayrak var. Quatro’yu dilediğin gibi kodla ve Çalıştır’a bas.'))}</p>
      <div class="rb-stage"></div><div class="eh"></div><div class="ed-tools"><button class="btn small sig run" type="button">${IC.play} ${esc(I18('Çalıştır'))}</button><button class="btn small ghost cmd" type="button">${IC.book} ${esc(I18('Komutlar'))}</button><button class="btn small ghost rs" type="button">${IC.reset} ${esc(I18('Örneğe dön'))}</button></div><div class="out"></div></div>`);
    v.appendChild(w);
    const view = ROBOT.view($('.rb-stage', w), RB_PLAY, robotOpts());
    const ed = editor($('.eh', w), S.pg.pg_robot || RB_START, { lang: 'robot', min: 200, onChange: (val) => { S.pg.pg_robot = val; clearTimeout(w._sv); w._sv = setTimeout(save, 800); }, onRun: () => run() });
    const run = async () => { const rb = $('.run', w); rb.disabled = true; S.codeRuns = (S.codeRuns || 0) + 1; quest('runs', 1); save(); const r = await ROBOT.exec(ed.get(), RB_PLAY); const st = r.st; $('.out', w).innerHTML = `<div class="console"><div class="cb"><span>${esc(I18('Çıktı'))}</span><span>${r.err || st.crash ? '✗' : '✓'}</span></div><pre>${esc(r.out || '')}${r.err ? `<span class="err">${r.err}</span>` : st.crash ? `<span class="err">${esc(ROBOT.msg('crash'))}</span>` : st.tooMany ? `<span class="err">${esc(ROBOT.msg('many'))}</span>` : ''}${!r.out && !r.err && !st.crash && !st.tooMany ? `<span class="dimc">${esc(I18('(çıktı yok)'))}</span>` : ''}</pre></div>`; if (r.errLine && ed.mark) ed.mark(r.errLine); view.play(r, () => { rb.disabled = false; }); };
    $('.run', w).addEventListener('click', run);
    $('.cmd', w).addEventListener('click', () => sheet(h(`<div><h3 style="margin:0 0 10px">${esc(I18('Robot komutları'))}</h3>${ROBOT.helpHTML()}</div>`)));
    $('.rs', w).addEventListener('click', () => { ed.set(RB_START); toast('Örnek kod geri yüklendi.'); });
  }
  function viewPlayground(v) {
    const tr = curTrack(); const lang = tr.lang; const key = 'pg_' + lang;
    if (lang === 'robot') return robotPlayground(v, tr);
    S.pg = S.pg || {};
    const w = h(`<div class="wrap"><div class="kicker">${esc(tr.name)}</div><div class="h1">${CON(lang) ? esc(tr.name) + ' ' + I18('konsolu') : 'Canlı atölye'}</div><p class="sub">${CON(lang) ? 'Kodunu yaz ve çalıştır. Program girdi isterse küçük bir pencere açılır. Kodun cihazında çalışır.' : 'Önizle’ye dokununca sayfan tarayıcı penceresinde açılır. Kodun yalnızca bu cihazda, yalıtılmış bir pencerede çalışır.'}</p>
      ${lang === 'css' ? `<details class="html-ref"><summary>${esc(I18('HTML işaretlemesini göster'))}</summary><pre class="codeblock" style="margin-top:0">${UI.hlLang(PG_HTML.replace(/></g, '>\n<'), 'html')}</pre></details>` : ''}
      <div class="eh"></div><div class="ed-tools"><button class="btn small sig run" type="button">${IC.play} ${CON(lang) ? 'Çalıştır' : 'Önizle'}</button><button class="btn small ghost cp" type="button">${IC.copy} Kopyala</button><button class="btn small ghost rs" type="button">${IC.reset} Örneğe dön</button></div>
      ${CON(lang) ? `<div class="out"></div>` : ''}</div>`);
    v.appendChild(w);
    let t = null;
    const pvUpdate = () => { };
    const ed = editor($('.eh', w), S.pg[key] || PG_START[lang], { lang, min: 220, onChange: (val) => { S.pg[key] = val; clearTimeout(w._sv); w._sv = setTimeout(save, 800); pvUpdate(); }, onRun: () => run() });
    const run = async () => {
      S.codeRuns = (S.codeRuns || 0) + 1; quest('runs', 1); save();
      if (!CON(lang)) { browserWin(lang, () => ed.get(), lang === 'css' ? '<title>QuaTro Kafe</title>' + PG_HTML : PG_HTML); return; }
      const rb = $('.run', w); if (rb.disabled) return; rb.disabled = true;
      try { await runLive(lang, ed.get(), $('.out', w)); } finally { rb.disabled = false; }
    };
    $('.run', w).addEventListener('click', run);
    $('.cp', w).addEventListener('click', () => copyText(ed.get(), 'Kod kopyalandı.'));
    $('.rs', w).addEventListener('click', () => { ed.set(PG_START[lang]); toast('Örnek kod geri yüklendi.'); });
    const pt = h(`<div class="ed-tools proj-tools"><button class="btn small ghost sv" type="button">${IC.save} ${esc(I18('Kaydet'))}</button><button class="btn small ghost pj" type="button">${IC.book} ${esc(I18('Projelerim'))} <span class="mute">${(S.projects || []).filter(x => x.lang === lang).length}</span></button></div>`);
    $('.ed-tools', w).after(pt);
    $('.sv', pt).addEventListener('click', () => saveProject(lang, ed.get(), () => go(tab)));
    $('.pj', pt).addEventListener('click', () => projectsSheet(lang, (code) => { ed.set(code); S.pg[key] = code; save(); pvUpdate(); }));
    pvUpdate();
  }
  // Projelerim: konsoldaki kodu adıyla bu cihaza kaydeder (en fazla 30 proje, her biri 20 000 karakter)
  function saveProject(lang, code, done) {
    if (!String(code || '').trim()) return toast(I18('Kaydedilecek kod yok.'));
    const list = S.projects || [];
    const box = h(`<div><h3 style="margin:0 0 8px">${esc(I18('Projeyi kaydet'))}</h3><label class="fl">${esc(I18('Proje adı'))}<input class="pn" maxlength="40" value="${esc(I18('Projem') + ' ' + (list.filter(x => x.lang === lang).length + 1))}"></label><button class="btn block" type="button" style="margin-top:12px">${IC.save} ${esc(I18('Kaydet'))}</button></div>`);
    const sh = sheet(box); const inp = $('.pn', box); setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) { } }, 50);
    const go2 = () => {
      const name = inp.value.trim().slice(0, 40); if (!name) return toast(I18('Bir ad yaz.'));
      if (badName(name)) return toast(I18(NAME_BAD_MSG));
      if (list.length >= 30 && !list.some(x => x.lang === lang && x.name === name)) return toast(I18('En fazla 30 proje saklanabilir. Önce birini sil.'));
      const old = list.find(x => x.lang === lang && x.name === name);
      if (old) { old.code = String(code).slice(0, 20000); old.at = Date.now(); } else list.unshift({ id: Date.now().toString(36), lang, name, code: String(code).slice(0, 20000), at: Date.now() });
      S.projects = list; save(); sh.close(); sndWin(); toast(I18('Proje kaydedildi.')); done && done();
    };
    $('.btn', box).addEventListener('click', go2); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go2(); });
  }
  function projectsSheet(lang, onOpen) {
    const box = h(`<div><h3 style="margin:0 0 4px">${esc(I18('Projelerim'))}</h3><p class="sub">${esc(I18('Projeler bu cihazda saklanır.'))}</p><div class="proj-list"></div></div>`);
    const sh = sheet(box);
    const draw = () => {
      const L2 = (S.projects || []).filter(x => x.lang === lang), el = $('.proj-list', box); el.innerHTML = '';
      if (!L2.length) { el.appendChild(h(`<p class="sub">${esc(I18('Henüz kayıtlı projen yok. Kodunu yazıp “Kaydet”e dokun.'))}</p>`)); return; }
      L2.forEach(pj => {
        const d = new Date(pj.at).toLocaleDateString({ tr: 'tr-TR', en: 'en-GB', de: 'de-DE' }[SQ.lang] || 'tr-TR', { day: 'numeric', month: 'short' });
        const row = h(`<div class="shop-row"><div class="si" style="color:var(--blue)">${IC.code}</div><div style="flex:1;min-width:0"><b class="notr">${esc(pj.name)}</b><p>${esc(d)} · ${pj.code.split('\n').length} ${esc(I18('satır'))}</p></div><button class="btn small op" type="button">${esc(I18('Aç'))}</button><button class="btn small ghost dl" type="button" aria-label="${esc(I18('Sil'))}">${IC.trash}</button></div>`);
        $('.op', row).addEventListener('click', () => { onOpen(pj.code); sh.close(); toast(I18('Proje açıldı.')); });
        $('.dl', row).addEventListener('click', () => confirmSheet(I18('Projeyi sil'), esc(pj.name) + ' ' + esc(I18('kalıcı olarak silinsin mi?')), I18('Sil'), true, () => { S.projects = (S.projects || []).filter(x => x.id !== pj.id); save(); draw(); }));
        el.appendChild(row);
      });
    };
    draw();
  }
  function viewSqlTerm(v) {
    const wd = SQ.worldById(termWorld);
    if (!termReady || termReady.world !== termWorld) termReady = { world: termWorld, p: SQ.W.open('term', termWorld) };
    const w = h(`<div class="wrap"><div class="h1">Serbest terminal</div><p class="sub">Bir veritabanı seç ve istediğini dene. Oracle sözdizimi desteklenir; yazarken öneriler çıkar, Tab ile tamamla.</p>
      <div class="worlds" role="tablist" aria-label="Veritabanı"></div>
      <div class="world-card" style="--c:${wd.color}"><span class="wh-av" style="background:${wd.color}">${UI.host(wd, 48)}</span><div><b>${esc(LT(wd.title))}</b><small>${esc(LT(wd.place))} · ${esc(LT(wd.people))}</small><div class="wt">${wd.tables.map(t => `<code>${t}</code>`).join(' ')}</div></div></div>
      <div class="eh"></div><div class="ed-tools"><button class="btn small sig" type="button">${IC.play} Çalıştır</button><button class="btn small ghost" type="button">${IC.wand} Biçimlendir</button><button class="btn small ghost" type="button">${IC.table} Şema</button><button class="btn small ghost" type="button" title="Veritabanını ve sorguyu ilk hâline döndürür">${IC.reset} Sıfırla</button></div><div class="out"></div>
      <div class="sec-title">Son sorgular</div><div class="card hist" style="padding:0"></div></div>`);
    v.appendChild(w);
    SQ.WORLDS.forEach(x => { const b = h(`<button class="wchip ${x.id === termWorld ? 'on' : ''}" style="--c:${x.color}" type="button" role="tab" aria-selected="${x.id === termWorld}">${esc(LT(x.title))}</button>`); b.addEventListener('click', () => { if (x.id === termWorld) return; termWorld = x.id; sndTap(); go('term'); }); $('.worlds', w).appendChild(b); });
    let last = null;
    const hist = (S.hist || []).filter(x => typeof x === 'string' || x.w === termWorld).map(x => typeof x === 'string' ? x : x.q);
    const ed = editor($('.eh', w), hist[0] || wd.sample, { tables: wd.tables, db: () => schemaDbFor(termWorld), onRun: () => run() });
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
    bs[3].addEventListener('click', async () => { bs[3].disabled = true; termReady = { world: termWorld, p: SQ.W.open('term', termWorld) }; try { await termReady.p; } finally { bs[3].disabled = false; } last = null; ed.set(wd.sample); $('.out', w).innerHTML = ''; sndTap(); toast('Veritabanı ve sorgu ilk hâline döndü.'); });
    drawHist();
  }

  /* =========================================================
     14. PROFİL
     ========================================================= */
  const tdone = (id) => TRACK(id).units.every((u, k) => cdone(id, k));
  const cdone = (id, k) => { const u = TRACK(id).units[k]; return !!u && u.lessons.every(l => S.done[l.id] && !S.done[l.id].skipped); };
  /* Başarımlar: [ad, açıklama, kazanıldı, simge, { cat, tier, prog: [şimdiki, hedef] }]. Ad aynı zamanda kalıcı anahtardır. */
  const ACH_CATS = [['temel', 'Başlangıç ve XP'], ['seri', 'Seri'], ['beceri', 'Beceri'], ['gorev', 'Görevler'], ['alan', 'Alanlar'], ['lab', 'Lablar'], ['proje', 'Projeler ve sertifikalar'], ['kod', 'Kod ve konsol'], ['ozel', 'Özel günler'], ['koleksiyon', 'Koleksiyon']];
  const LOC = { sql: 'SQL’de', html: 'HTML’de', css: 'CSS’te', javascript: 'JavaScript’te', python: 'Python’da', csharp: 'C#’ta', robotik: 'Robotik’te' };
  const TICON = { sql: 'db', html: 'html', css: 'css', javascript: 'js', python: 'py', csharp: 'cs', robotik: 'robot' };
  function achList() {
    const A = [], tierOf = (i, n) => n <= 1 ? 1 : Math.min(3, Math.round(i / (n - 1) * 3));
    const add = (name, desc, ok, ic, cat, tier, prog) => A.push([name, desc, !!ok, ic, { cat, tier: tier || 0, prog: prog || null }]);
    const ladder = (cat, ic, vals, val, nameF, descF, special) => vals.forEach((n, i) => add((special && special[n]) || nameF(n), descF(n), val >= n, ic, cat, tierOf(i, vals.length), [Math.min(val, n), n]));
    const lessons = Object.keys(S.done).filter(k => !S.done[k].skipped).length, ach = S.ach || {};
    // Başlangıç, XP, seviye
    ladder('temel', IC.star, [1, 10, 25, 50, 75, 100, 150, 200, 300], lessons, (n) => `${n} ders`, (n) => n === 1 ? 'İlk dersini bitir.' : `${n} ders bitir.`, { 1: 'İlk adım' });
    ladder('temel', IC.bolt, [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000], S.xp, (n) => `${n} XP`, (n) => `Toplam ${n} XP topla.`);
    ladder('temel', IC.trophy, [5, 10, 15, 20, 30, 40, 50], levelInfo(S.xp).lv, (n) => `Seviye ${n}`, (n) => `${n}. seviyeye ulaş.`);
    // Seri
    ladder('seri', IC.pulse, [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365], S.best, (n) => `${n} gün seri`, (n) => `${n} gün üst üste ders yap.`);
    // Beceri
    ladder('beceri', IC.check, [1, 5, 10, 25, 50, 100], S.perfect, (n) => `Kusursuz ${n}`, (n) => n === 1 ? 'Bir dersi hiç hata yapmadan bitir.' : `${n} dersi hiç hata yapmadan bitir.`);
    ladder('beceri', IC.bolt, [5, 10, 15, 25, 40], S.bestCombo || 0, (n) => `Kombo ${n}`, (n) => `Arka arkaya ${n} doğru cevap ver.`, { 10: 'Kombo ustası' });
    ladder('beceri', IC.target, [25, 100, 250, 500, 1000, 2500, 5000], S.correct, (n) => `${n} doğru cevap`, (n) => `${n} soruyu doğru cevapla.`, { 100: 'Hata avcısı' });
    // Görevler
    ladder('gorev', IC.chest, [1, 5, 15, 30, 60, 100, 200], S.qDone || 0, (n) => `${n} görev ödülü`, (n) => n === 1 ? 'Bir günlük görev ödülü topla.' : `${n} günlük görev ödülü topla.`, { 15: 'Görev avcısı' });
    ladder('gorev', IC.trophy, [1, 4, 12, 26, 52], S.wqDone || 0, (n) => `${n} hafta tamam`, (n) => n === 1 ? 'Bir haftalık görevin hepsini tamamla.' : `${n} haftanın bütün görevlerini tamamla.`, { 1: 'Haftanın yıldızı' });
    // Alanlar: ilk ders, her seviye, uzman, alan XP’si, projeler
    const LV = ['Başlangıç', 'Kolay', 'Orta', 'Zor', 'Uzman'];
    TRACK_IDS.forEach(id => {
      const tr = TRACK(id); if (!tr) return; const nm = tr.name, ic = IC[TICON[id]] || IC.code, n0 = trackDone(id);
      add(`${nm} ilk ders`, `${LOC[id]} ilk dersini bitir.`, n0 >= 1, ic, 'alan', 0, [Math.min(1, n0), 1]);
      tr.units.forEach((u, k) => { if (k < 5) { const dn = u.lessons.filter(l => S.done[l.id] && !S.done[l.id].skipped).length; add(`${nm} ${LV[k]}`, `${LOC[id]} ${LV[k]} seviyesini bitir.`, cdone(id, k), ic, 'alan', Math.min(3, Math.floor(k * .8)), [dn, u.lessons.length]); } });
      add(`${nm} uzmanı`, `${LOC[id]} bütün seviyeleri bitir.`, tdone(id), IC.crown, 'alan', 3, [n0, trackLessons(id).length]);
      ladder('alan', ic, [100, 500, 1500, 5000], (S.trackXp || {})[id] || 0, (n) => `${nm} ${n} XP`, (n) => `${LOC[id]} ${n} XP topla.`);
      const ps = tr.units.map(u => u.project).filter(Boolean);
      if (ps.length) { const pd = ps.filter(p => (S.projDone || {})[p.id]).length; add(`${nm} ilk proje`, `${LOC[id]} bir mini proje bitir.`, pd >= 1, IC.rocket, 'proje', 0, [Math.min(1, pd), 1]); add(`${nm} proje ustası`, `${LOC[id]} bütün mini projeleri bitir.`, pd === ps.length, IC.rocket, 'proje', 2, [pd, ps.length]); }
    });
    // Alan labları
    Object.keys(CODE.TLABS || {}).forEach(id => {
      const tr = TRACK(id); if (!tr) return; const nm = tr.name, labs = tlabsOf(id), dn = labs.filter(tlabDone).length;
      add(`${nm} ilk lab`, `${LOC[id]} bir lab bitir.`, dn >= 1, IC.flag, 'lab', 0, [Math.min(1, dn), 1]);
      LV.forEach((lv, k) => { const ls = labs.filter(l => l.level === k), d2 = ls.filter(tlabDone).length; add(`${nm} lab · ${lv}`, `${LOC[id]} ${lv} seviyesindeki bütün labları bitir.`, ls.length && d2 === ls.length, IC.flag, 'lab', Math.min(3, Math.floor(k * .8)), [d2, ls.length]); });
      add(`${nm} lab ustası`, `${LOC[id]} 25 labın hepsini bitir.`, labs.length && dn === labs.length, IC.crown, 'lab', 3, [dn, labs.length]);
    });
    // SQL labları
    const labDone = (id) => { const l = allLabs().find(x => x.id === id); return !!l && (S.labs[id] || []).length === l.tasks.length; };
    const fullLabs = allLabs().filter(l => (S.labs[l.id] || []).length === l.tasks.length);
    add('İlk lab', 'Bir SQL lab görevini çöz.', Object.values(S.labs).some(a => a.length), IC.flag, 'lab', 0);
    add('Bordro avcısı', 'Bordro Skandalı labını bitir.', labDone('bordro'), IC.money, 'lab', 1); add('Dedektif', 'Gece Yarısı Girişleri labını bitir.', labDone('gece'), IC.door, 'lab', 1);
    add('Kapı kırıcı', 'SQL Injection labını bitir.', labDone('sqli'), IC.bug, 'lab', 2); add('Adalet', 'Maaş Adaleti Raporu labını bitir.', labDone('adalet'), IC.scale, 'lab', 1);
    add('Uzman avcısı', 'Bir Uzman seviyesi labı bitir.', fullLabs.some(l => l.level === 'Uzman'), IC.crown, 'lab', 2);
    add('İki sunucu', 'Hem Oracle’da hem SQL Server’da lab görevi çöz.', !!(S.envSolved && S.envSolved.ora && S.envSolved.ms), IC.globe, 'lab', 1);
    add('Gezgin', 'Altı veritabanının hepsinde lab bitir.', SQ.WORLDS.every(w => fullLabs.some(l => l.world === w.id)), IC.map, 'lab', 2);
    SQ.WORLDS.forEach(w => { const ls = allLabs().filter(l => l.world === w.id), d2 = ls.filter(l => fullLabs.includes(l)).length; add(`${w.title.tr} labları`, `${w.title.tr} veritabanındaki bütün labları bitir.`, ls.length && d2 === ls.length, IC.db, 'lab', 2, [d2, ls.length]); });
    ladder('lab', IC.flag, [5, 15, 25, 40, 55], fullLabs.length, (n) => `${n} SQL labı`, (n) => `${n} SQL labını baştan sona bitir.`);
    // Projeler, sertifikalar, çok alanlılık
    const pAll = Object.keys(S.projDone || {}).length;
    ladder('proje', IC.rocket, [1, 5, 10, 20, 30], pAll, (n) => `${n} proje`, (n) => `${n} mini proje bitir.`, { 1: 'Proje kurucu' });
    ladder('proje', IC.save, [1, 5, 10], (S.projects || []).length, (n) => `${n} kayıtlı proje`, (n) => n === 1 ? 'Konsolda bir projeni kaydet.' : `Konsolda ${n} proje kaydet.`, { 1: 'Projelerim' });
    ladder('proje', IC.cert, [1, 3, 5, 7], TRACK_IDS.filter(id => TRACK(id) && tdone(id)).length, (n) => `${n} sertifika`, (n) => n === 1 ? 'Bir alanın sertifikasını al.' : `${n} alanın sertifikasını al.`);
    ladder('proje', IC.globe, [2, 3, 4, 5, 6, 7], TRACK_IDS.filter(id => trackDone(id) > 0).length, (n) => `${n} alanda ders`, (n) => `${n} farklı alanda en az bir ders bitir.`);
    add('Altı dilli', 'Altı programlama dilinin hepsinde en az bir ders bitir.', LANG_IDS.every(id => trackDone(id) > 0), IC.globe, 'proje', 2);
    // Kod ve konsol
    ladder('kod', IC.code, [10, 30, 100, 250, 500, 1000], S.codeRuns || 0, (n) => `${n} kod çalıştırma`, (n) => `Konsolda ${n} kez kod çalıştır.`, { 30: 'Konsol kurdu' });
    ladder('kod', IC.term, [10, 50, 200, 500, 1000], S.runs || 0, (n) => `${n} SQL sorgusu`, (n) => `Terminalde ${n} sorgu çalıştır.`, { 50: 'Terminal kurdu' });
    // Özel günler
    [['Yılbaşı gecesi', '31 Aralık’ta saat 23:00 ile 00:00 arasında uygulamaya gir.', 'yilbasi'], ['Yeni yıl', '1 Ocak’ta bir ders bitir.', 'yeniyil'], ['Cadılar bayramı', '31 Ekim’de uygulamaya gir.', 'cadilar'], ['Kış ruhu', 'Aralık ayında 10 ders bitir.', 'kisruhu'],
      ['Gece kuşu', 'Gece 00:00 ile 05:00 arasında bir ders bitir.', 'gecekusu'], ['Erken kalkan', 'Sabah 05:00 ile 08:00 arasında bir ders bitir.', 'erkenkus'], ['Öğle arası', '12:00 ile 14:00 arasında bir ders bitir.', 'ogle'],
      ['23 Nisan', '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı’nda bir ders bitir.', 'nisan23'], ['19 Mayıs', '19 Mayıs Gençlik ve Spor Bayramı’nda bir ders bitir.', 'mayis19'], ['29 Ekim', '29 Ekim Cumhuriyet Bayramı’nda bir ders bitir.', 'ekim29'],
      ['Pi günü', '14 Mart’ta bir ders bitir.', 'pi'], ['Programcılar günü', 'Yılın 256. gününde bir ders bitir.', 'prog'], ['Hafta sonu savaşçısı', 'Aynı hafta sonu hem cumartesi hem pazar ders yap.', 'hsonu'], ['Yaz okulu', 'Temmuz ayında 20 ders bitir.', 'yaz']
    ].forEach(([n, d, k], i) => add(n, d, !!ach[k], IC.calendar, 'ozel', i < 4 ? 2 : 1));
    // Koleksiyon: çip ve rozet sayısı
    ladder('koleksiyon', IC.chip, [100, 250, 500, 1000, 2500, 5000], S.gems, (n) => `${n} çip`, (n) => `${n} çipe ulaş.`, { 500: 'Koleksiyoncu' });
    const got = A.filter(b => b[2] || (S.bdg && S.bdg[b[0]])).length;
    ladder('koleksiyon', IC.trophy, [10, 25, 50, 100, 150, 200], got, (n) => `${n} rozet`, (n) => `${n} rozet kazan.`);
    return A;
  }
  // Kazanılan rozet bir daha kaybolmaz (S.bdg); ilk açılışta eski kazanımlar sessizce kaydedilir
  function badges() {
    const A = achList();
    if (!S.bdg) { S.bdg = {}; A.forEach(b => { if (b[2]) S.bdg[b[0]] = today(); }); }
    A.forEach(b => { if (S.bdg[b[0]]) b[2] = true; });
    return A;
  }
  /* Başarımlar sayfası: Rozetler (kategori, kademe, ilerleme, ödül) ve Ödüller (tema, arka plan, çerçeve, unvan, robot parçaları) */
  function achPage(tab0) {
    const w = h(`<div class="achp"><div class="segm ach-seg" role="tablist"><button type="button" role="tab" data-t="0">${IC.trophy} ${esc(I18('Rozetler'))}</button><button type="button" role="tab" data-t="1">${IC.crown} ${esc(I18('Ödüller'))}</button></div><div class="ach-body"></div></div>`);
    page(I18('Başarımlar'), w);
    let tab = tab0 || 0, filt = 'all';
    const body = $('.ach-body', w);
    const tierChip = (t) => `<span class="tier t${t}">${esc(I18(TIER[t][0]))}</span>`;
    const detail = (b) => {
      const [n, d, on, ic, m] = b; const rw = RW[n] || [];
      const box = h(`<div style="text-align:center"><div class="ach-ic big t${m.tier} ${on ? 'on' : ''}">${ic}</div><h3 style="margin:10px 0 2px">${esc(I18(n))}</h3>${tierChip(m.tier)}<p class="sub" style="margin:10px 0">${esc(I18(d))}</p>
        ${m.prog && !on ? `<div class="q-bar big" style="margin:0 0 6px"><i style="width:${Math.round(m.prog[0] / m.prog[1] * 100)}%"></i></div><p class="sub" style="font:600 13px var(--mono)">${m.prog[0]}/${m.prog[1]}</p>` : ''}
        <div class="ach-rw"><span>${IC.chip} +${TIER[m.tier][1]} ${esc(I18('çip'))}</span>${rw.map(k => `<span>${IC.crown} ${esc(rwName(k))}</span>`).join('')}</div>
        <p class="sub" style="margin:10px 0 0">${on ? esc(I18('Kazanıldı')) + (S.bdg[n] ? ' · ' + esc(S.bdg[n]) : '') : esc(I18('Henüz kazanılmadı'))}</p></div>`);
      sheet(box);
    };
    const renderBadges = () => {
      const B = badges(), got = B.filter(b => b[2]);
      const byT = [0, 1, 2, 3].map(t => got.filter(b => b[4].tier === t).length);
      const pctv = Math.round(got.length / B.length * 100);
      body.appendChild(h(`<div class="card ach-top"><div class="ring" style="--p:${pctv}"><b>${pctv}%</b></div><div style="flex:1"><b class="big">${got.length}<small>/${B.length}</small></b><p class="sub" style="margin:2px 0 6px">${esc(I18('rozet kazandın'))}</p><div class="tiers">${byT.map((c, t) => `<span class="tier t${t}">${esc(I18(TIER[t][0]))} ${c}</span>`).join('')}</div></div></div>`));
      const fl = h(`<div class="chips ach-filt">${[['all', 'Tümü'], ['got', 'Kazanılan'], ['near', 'Yakında'], ['lock', 'Kilitli']].map(([k, t]) => `<button type="button" class="${filt === k ? 'on' : ''}" data-k="${k}">${esc(I18(t))}</button>`).join('')}</div>`);
      $$('button', fl).forEach(b => b.addEventListener('click', () => { filt = b.dataset.k; render(); sndTap(); }));
      body.appendChild(fl);
      const keep = (b) => filt === 'all' || (filt === 'got' ? b[2] : filt === 'lock' ? !b[2] : !b[2] && b[4].prog && b[4].prog[0] / b[4].prog[1] >= .5);
      let shown = 0;
      ACH_CATS.forEach(([cat, title]) => {
        const all = B.filter(b => b[4].cat === cat), list = all.filter(keep); if (!list.length) return; shown += list.length;
        body.appendChild(h(`<div class="sec-title">${esc(I18(title))} <span class="mute" style="font:600 13px var(--mono)">${all.filter(b => b[2]).length}/${all.length}</span></div>`));
        const grid = h('<div class="ach-list"></div>');
        list.forEach(b => {
          const [n, d, on, ic, m] = b; const pr = m.prog && !on ? Math.round(m.prog[0] / m.prog[1] * 100) : 0;
          const r = h(`<button type="button" class="ach-row ${on ? 'on' : ''}"><div class="ach-ic t${m.tier} ${on ? 'on' : ''}">${ic}</div><div class="ach-tx"><b>${esc(I18(n))}</b><small>${esc(I18(d))}</small>${m.prog && !on ? `<div class="q-bar"><i style="width:${pr}%"></i></div>` : ''}</div><div class="ach-g">${RW[n] ? IC.crown : ''}<span>+${TIER[m.tier][1]}</span></div></button>`);
          r.addEventListener('click', () => detail(b)); grid.appendChild(r);
        });
        body.appendChild(grid);
      });
      if (!shown) body.appendChild(h(`<div class="card empty"><p class="sub" style="margin:0">${esc(I18('Bu filtrede rozet yok.'))}</p></div>`));
    };
    const lockMsg = (key) => { if (VIP_COS.has(key)) { toast(`${IC.crown} ${esc(I18('VIP üyelere özel'))}`); return shop(0); } if (CHIP_COS[key] && !RW_BY[key]) return cosBuy(key, render); const bd = badges().find(x => x[0] === RW_BY[key]); toast(`${IC.lock} ${esc(I18(RW_BY[key]))}: ${bd ? esc(I18(bd[1])) : ''}`); };
    const lockLbl = (key) => VIP_COS.has(key) ? IC.crown + ' VIP' : CHIP_COS[key] && !RW_BY[key] ? IC.chip + ' ' + CHIP_COS[key] : IC.lock + ' ' + esc(I18(RW_BY[key]));
    const renderRewards = () => {
      const B = badges(); const all = Object.keys(RW_BY); const own = all.filter(rwOwned).length;
      body.appendChild(h(`<div class="card ach-top"><div class="ring" style="--p:${Math.round(own / all.length * 100)}"><b>${own}</b></div><div style="flex:1"><b class="big">${own}<small>/${all.length}</small></b><p class="sub" style="margin:2px 0 0">${esc(I18('ödül açtın. Başarım ödülleri çiple alınmaz; çip simgeli olanlar çip dükkânında satılır.'))}</p></div></div>`));
      const sec = (title, sub) => body.appendChild(h(`<div class="sec-title">${esc(I18(title))}${sub ? ` <span class="mute" style="font:600 13px var(--mono)">${sub}</span>` : ''}</div>`));
      const cnt = (pre, list) => `${list.filter(([id]) => id === 'none' || rwOwned(pre + ':' + id)).length}/${list.length}`;
      // Uygulama temaları
      sec('Uygulama temaları', cnt('skin', SKINS));
      const sg = h('<div class="pbg-grid"></div>'); const cur = P.set.skin || 'none';
      SKINS.forEach(([id, nm, c]) => {
        const key = 'skin:' + id, ok = id === 'none' || rwOwned(key), on = cur === id;
        const pal = c || { bg: '#0c0d12', card: '#161922', pri: ACCENTS[P.set.accent || 0][0], sig: '#5ef2ff' };
        const b = h(`<button class="pbg-it ${on ? 'on' : ''} ${ok ? '' : 'lk'}" type="button"><span class="skin-sw" style="background:${pal.bg}"><i style="background:${pal.card}"></i><i style="background:${pal.pri}"></i><i style="background:${pal.sig}"></i></span><b>${esc(I18(nm))}</b><small>${ok ? (on ? esc(I18('Kullanılıyor')) : esc(I18('Seç'))) : lockLbl(key)}</small></button>`);
        b.addEventListener('click', () => { if (!ok) return lockMsg(key); P.set.skin = id; saveAcc(); applySettings(); sndTap(); render(); });
        sg.appendChild(b);
      });
      body.appendChild(sg);
      if (document.documentElement.dataset.theme === 'light') body.appendChild(h(`<p class="sub" style="margin:6px 2px 0;font-size:12.5px">${esc(I18('Aydınlık modda tema yalnızca vurgu rengini değiştirir.'))}</p>`));
      // Profil arka planları
      sec('Profil arka planları', cnt('bg', PBG));
      const bg = h('<div class="pbg-grid"></div>');
      PBG.forEach(([id, nm]) => {
        const key = 'bg:' + id, ok = rwOwned(key), on = (S.pbg || 'none') === id;
        const b = h(`<button class="pbg-it ${on ? 'on' : ''} ${ok ? '' : 'lk'}" type="button"><span class="pbg-sw pbg-${id}"></span><b>${esc(I18(nm))}</b><small>${ok ? (on ? esc(I18('Kullanılıyor')) : esc(I18('Seç'))) : lockLbl(key)}</small></button>`);
        b.addEventListener('click', () => { if (!ok) return lockMsg(key); S.pbg = id; save(); sndTap(); render(); });
        bg.appendChild(b);
      });
      body.appendChild(bg);
      // Profil çerçeveleri
      sec('Profil çerçeveleri', cnt('frame', FRAMES));
      const fg = h('<div class="frame-grid"></div>');
      FRAMES.forEach(([id, nm]) => {
        const key = 'frame:' + id, ok = rwOwned(key), on = (S.frame || 'none') === id;
        const b = h(`<button class="frame-it ${on ? 'on' : ''} ${ok ? '' : 'lk'}" type="button"><span class="pfr fr-${id}">${UI.avatar(P.avatar, 52)}</span><b>${esc(I18(nm))}</b><small>${ok ? (on ? esc(I18('Kullanılıyor')) : esc(I18('Seç'))) : lockLbl(key)}</small></button>`);
        b.addEventListener('click', () => { if (!ok) return lockMsg(key); S.frame = id; save(); sndTap(); render(); });
        fg.appendChild(b);
      });
      body.appendChild(fg);
      // Unvanlar
      sec('Unvanlar', cnt('title', TITLES));
      const tg = h('<div class="title-list"></div>');
      TITLES.forEach(([id, nm]) => {
        const key = 'title:' + id, ok = rwOwned(key), on = (S.title || 'none') === id;
        const b = h(`<button class="title-it ${on ? 'on' : ''} ${ok ? '' : 'lk'}" type="button"><span>${id === 'none' ? '—' : IC.crown}</span><b>${esc(I18(nm))}</b><small>${ok ? (on ? esc(I18('Kullanılıyor')) : esc(I18('Seç'))) : lockLbl(key)}</small></button>`);
        b.addEventListener('click', () => { if (!ok) return lockMsg(key); S.title = id; save(); sndTap(); render(); });
        tg.appendChild(b);
      });
      body.appendChild(tg);
      // Robot parçaları
      const parts = all.filter(k => !/^(bg|skin|frame|title):/.test(k));
      sec('Robot parçaları', `${parts.filter(rwOwned).length}/${parts.length}`);
      const pl = h('<div class="rw-list"></div>');
      parts.forEach(key => {
        const [k, v0] = key.split(':'), v = /^\d+$/.test(v0) ? +v0 : v0, ok = rwOwned(key), bd = B.find(x => x[0] === RW_BY[key]);
        const prev = Object.assign(UI.avNorm(P.avatar), { [k]: v });
        const worn = UI.avNorm(P.avatar)[k] === v;
        const row = h(`<div class="shop-row"><div class="si av-si">${UI.avatar(prev, 48, ['move', 'extra', 'deco', 'arms'].includes(k))}</div><div style="flex:1"><b>${esc(rwName(key))}</b><p>${ok ? esc(I18('Açık · robot atölyesinde takabilirsin')) : esc(I18(RW_BY[key])) + ': ' + esc(bd ? I18(bd[1]) : '')}</p></div>${ok ? `<button class="btn small ${worn ? 'ghost' : ''}" type="button" ${worn ? 'disabled' : ''}>${esc(I18(worn ? 'Takılı' : 'Tak'))}</button>` : `<span class="lk-ic">${IC.lock}</span>`}</div>`);
        const bt = $('button', row); bt && bt.addEventListener('click', () => { P.avatar = Object.assign(UI.avNorm(P.avatar), { [k]: v }); saveAcc(); if (window.CLOUD && CLOUD.pushProfile) CLOUD.pushProfile().catch(() => { }); sndWin(); toast(I18('Takıldı!')); render(); });
        pl.appendChild(row);
      });
      body.appendChild(pl);
    };
    const render = () => { body.innerHTML = ''; $$('.ach-seg button', w).forEach((b, i) => { b.classList.toggle('on', i === tab); b.setAttribute('aria-selected', i === tab); }); (tab ? renderRewards : renderBadges)(); };
    $$('.ach-seg button', w).forEach((b, i) => b.addEventListener('click', () => { tab = i; render(); sndTap(); }));
    render();
  }
  /* Ayarlar sayfası: profildeki ayarlar, hesap/veriler ve hakkında bölümü buraya taşındı */
  const HELP = [
    ['Başlarken', 'Getting started', 'Erste Schritte', 'Ana menüden bir alan seç (Python, SQL, C#…) ve “Başla”ya dokun. Her ders kısa bir anlatım, örnek ve alıştırmalardan oluşur. Ders bitince XP ve çip kazanırsın.', 'Pick a track on the home screen (Python, SQL, C#…) and tap “Start”. Each lesson has a short explanation, an example and exercises. Finishing earns XP and chips.', 'Wähle auf dem Startbildschirm einen Bereich (Python, SQL, C# …) und tippe auf „Start“. Jede Lektion hat eine kurze Erklärung, ein Beispiel und Übungen. Am Ende gibt es XP und Chips.'],
    ['Kod alıştırmaları', 'Code exercises', 'Code-Übungen', 'Kodunu yaz, “Çalıştır” ile dene, hazır olunca “Kontrol et”e dokun. Takılırsan ipucuna bak. Yanlışlar enerjini azaltır; enerji zamanla dolar.', 'Write your code, try it with “Run”, then tap “Check”. Stuck? Use the hint. Mistakes cost energy, which refills over time.', 'Schreib deinen Code, teste ihn mit „Ausführen“ und tippe dann auf „Prüfen“. Hängst du fest, nutze den Tipp. Fehler kosten Energie, die sich mit der Zeit auffüllt.'],
    ['Konsol ve girdi', 'Console and input', 'Konsole und Eingabe', 'Konsol sekmesinde istediğin kodu çalıştırabilirsin. Program girdi isterse (input, prompt, Console.ReadLine) küçük bir pencere açılır; değeri yazıp Gönder’e dokun.', 'In the Console tab you can run any code. When the program asks for input (input, prompt, Console.ReadLine) a small window opens; type the value and tap Send.', 'Im Konsolen-Tab kannst du beliebigen Code ausführen. Fragt das Programm nach einer Eingabe, öffnet sich ein kleines Fenster; tippe den Wert ein und auf Senden.'],
    ['Lablar', 'Labs', 'Labs', 'Her alanda 5 seviyede 25 senaryolu lab var. Bir seviyeyi açmak için önceki seviyeden 3 lab bitir ya da o seviyenin derslerini tamamla.', 'Each track has 25 scenario labs in 5 levels. Unlock a level by finishing 3 labs of the previous level or its lessons.', 'Jeder Bereich hat 25 Szenario-Labs in 5 Stufen. Eine Stufe öffnet sich nach 3 Labs der vorherigen Stufe oder deren Lektionen.'],
    ['Seri, görevler ve lig', 'Streak, quests and league', 'Serie, Aufgaben und Liga', 'Her gün en az bir ders yaparak serini korursun. Günlük ve haftalık görevler ek ödül verir. Haftalık ligde XP’ne göre sıralanırsın.', 'Do at least one lesson a day to keep your streak. Daily and weekly quests give extra rewards. In the weekly league you are ranked by XP.', 'Mach jeden Tag mindestens eine Lektion, um deine Serie zu halten. Tägliche und wöchentliche Aufgaben bringen Extras. In der Wochenliga zählt dein XP.'],
    ['Robot ve ödüller', 'Robot and rewards', 'Roboter und Belohnungen', 'Profilde “Düzenle” ile robotunu tasarla. Başarımlar sayfasındaki Ödüller bölümünden kazandığın temaları, çerçeveleri ve unvanları kullan.', 'Design your robot with “Edit” on your profile. Use earned themes, frames and titles from the Rewards section of Achievements.', 'Gestalte deinen Roboter über „Bearbeiten“ im Profil. Verdiente Themen, Rahmen und Titel findest du unter Belohnungen bei den Erfolgen.'],
    ['Sorun mu var?', 'Having trouble?', 'Probleme?', 'Uygulamayı kapatıp aç; “Yeni sürüm hazır” şeridi çıkarsa Yenile’ye dokun. Sorun sürerse Ayarlar → Hata günlüğü kaydını kopyalayıp iletisim@quatrostudios.com adresine gönder.', 'Close and reopen the app; if a “New version” bar appears, tap Reload. If it persists, copy Settings → Error log and send it to iletisim@quatrostudios.com.', 'Schließe die App und öffne sie neu; erscheint „Neue Version“, tippe auf Neu laden. Besteht das Problem, kopiere Einstellungen → Fehlerprotokoll und sende es an iletisim@quatrostudios.com.']
  ];
  const FAQ = [
    ['Uygulama ücretli mi?', 'Is the app paid?', 'Ist die App kostenpflichtig?', 'Hayır. Tüm dersler, lablar ve konsol ücretsizdir ve reklam yoktur. İsteğe bağlı VIP ve elmas paketleri Google Play üzerinden sunulacaktır.', 'No. All lessons, labs and the console are free and there are no ads. Optional VIP and gem packs will be offered via Google Play.', 'Nein. Alle Lektionen, Labs und die Konsole sind kostenlos und werbefrei. Optionale VIP- und Edelstein-Pakete kommen über Google Play.'],
    ['Hesap açmam gerekiyor mu?', 'Do I need an account?', 'Brauche ich ein Konto?', 'Misafir olarak başlayabilirsin. Hesap açarsan ilerlemen buluta yedeklenir, cihazlar arasında taşınır ve lig açılır.', 'You can start as a guest. With an account your progress is backed up, synced across devices and the league opens.', 'Du kannst als Gast starten. Mit Konto wird dein Fortschritt gesichert, geräteübergreifend synchronisiert und die Liga freigeschaltet.'],
    ['İnternet olmadan çalışır mı?', 'Does it work offline?', 'Funktioniert es offline?', 'Evet. Dersler, lablar ve konsol çevrimdışı çalışır. Lig ve senkron bağlantı gelince devam eder.', 'Yes. Lessons, labs and the console work offline. League and sync resume when you are back online.', 'Ja. Lektionen, Labs und Konsole funktionieren offline. Liga und Synchronisierung laufen weiter, sobald du online bist.'],
    ['Kodum nerede çalışıyor?', 'Where does my code run?', 'Wo läuft mein Code?', 'Yalnızca kendi cihazında, yalıtılmış bir ortamda. Kodun sunucuya gönderilmez ve internete erişemez.', 'Only on your own device, in an isolated sandbox. Your code is never sent to a server and cannot access the internet.', 'Nur auf deinem Gerät in einer isolierten Umgebung. Dein Code wird nicht an einen Server gesendet und hat keinen Internetzugriff.'],
    ['Enerjim bitti, ne yapmalıyım?', 'I ran out of energy. What now?', 'Keine Energie mehr – was nun?', 'Enerji zamanla kendiliğinden dolar. Çip dükkânından da doldurabilir ya da tekrar derslerinde enerji harcamadan pratik yapabilirsin.', 'Energy refills over time. You can also refill it in the chip shop or practise in review lessons without using energy.', 'Energie füllt sich mit der Zeit auf. Du kannst sie auch im Chip-Shop auffüllen oder in Wiederholungen ohne Energie üben.'],
    ['Serimi kaybetmemek için ne yapabilirim?', 'How do I keep my streak?', 'Wie behalte ich meine Serie?', 'Her gün en az bir ders bitir. Seri dondurucu bir günlük boşluğu korur; tatile çıkacaksan Ayarlar → Seri tatili’ni başlat.', 'Finish at least one lesson a day. A streak freeze covers one missed day; going away? Start Settings → Streak holiday.', 'Beende täglich mindestens eine Lektion. Ein Serien-Freeze überbrückt einen Tag; im Urlaub starte Einstellungen → Serienurlaub.'],
    ['Sertifika alabilir miyim?', 'Can I get a certificate?', 'Bekomme ich ein Zertifikat?', 'Evet. Bir alanın tüm derslerini bitirince profilindeki Sertifikalar bölümünden sertifikanı görüntüleyip paylaşabilirsin.', 'Yes. Finish all lessons of a track and open your certificate from the Certificates section of your profile.', 'Ja. Schließe alle Lektionen eines Bereichs ab und öffne dein Zertifikat im Profil unter Zertifikate.'],
    ['Müziği nasıl kapatırım?', 'How do I turn off the music?', 'Wie schalte ich die Musik aus?', 'Profil → Ayarlar → Arka plan müziği. Ses seviyesini de aynı yerden değiştirebilirsin.', 'Profile → Settings → Background music. You can change the volume there too.', 'Profil → Einstellungen → Hintergrundmusik. Dort kannst du auch die Lautstärke ändern.'],
    ['Verilerim nasıl korunuyor?', 'How is my data protected?', 'Wie werden meine Daten geschützt?', 'Yalnızca hizmet için gereken en az veriyi tutarız ve KVKK’ya uygun işleriz. Ayrıntılar Gizlilik politikasında. Hesabını ve tüm verilerini Ayarlar → Hesabım’dan silebilirsin.', 'We keep only the minimum data needed and process it lawfully (KVKK/GDPR). See the Privacy policy. You can delete your account and all data in Settings → My account.', 'Wir speichern nur das Nötigste und verarbeiten es rechtskonform (KVKK/DSGVO). Details in der Datenschutzerklärung. Konto und Daten löschst du unter Einstellungen → Mein Konto.'],
    ['Kaç yaşında olmalıyım?', 'How old do I need to be?', 'Wie alt muss ich sein?', 'Uygulama 13 yaş ve üzeri içindir. 18 yaşından küçüksen satın alımlar için veli izni gerekir.', 'The app is for ages 13 and up. Under 18, purchases need a parent’s permission.', 'Die App ist ab 13 Jahren. Unter 18 brauchen Käufe die Erlaubnis der Eltern.'],
    ['Size nasıl ulaşırım?', 'How do I contact you?', 'Wie erreiche ich euch?', 'iletisim@quatrostudios.com adresine yazabilirsin. Bir hata bildiriyorsan Ayarlar → Hata günlüğü kaydını da ekle.', 'Write to iletisim@quatrostudios.com. If reporting a bug, include Settings → Error log.', 'Schreib an iletisim@quatrostudios.com. Bei Fehlern füge Einstellungen → Fehlerprotokoll bei.']
  ];
  const L3 = (a, k) => { const l = (P && P.set.lang) || 'tr'; return a[k + (l === 'en' ? 1 : l === 'de' ? 2 : 0)]; };
  function helpPage() {
    const w = h(`<div class="helpp">${HELP.map(x => `<div class="card help-card"><h3 class="notr">${esc(L3(x, 0))}</h3><p class="sub notr">${esc(L3(x, 3))}</p></div>`).join('')}
      <button class="btn ghost faqb" type="button">${esc(I18('Sıkça sorulan sorular'))}</button></div>`);
    page(I18('Yardım'), w); $('.faqb', w).addEventListener('click', () => { closeTop(); faqPage(); });
  }
  function faqPage() {
    const w = h(`<div class="faqp">${FAQ.map(x => `<details class="card faq"><summary class="notr">${esc(L3(x, 0))}</summary><p class="sub notr">${esc(L3(x, 3))}</p></details>`).join('')}
      <p class="sub" style="text-align:center;margin-top:14px">${esc(I18('Sorunun burada yoksa:'))} <span class="notr">iletisim@quatrostudios.com</span></p></div>`);
    page(I18('Sıkça sorulan sorular'), w);
  }
  // Ayar değişince sayfa yeniden açılmaz; içerik yerinde yenilenir (geçmiş yığını bozulmaz)
  function reSettings() { const old = $('.page .setp'); if (old) { const fresh = settingsPage(true); old.replaceWith(fresh); } try { if (tab === 'me') go('me'); } catch (e) { } }
  function settingsPage(inner) {
    const w = h(`<div class="setp">
      <div class="card settings"></div>
      <div class="sec-title">Hesap ve veriler</div><div class="card data"></div>
      <div class="sec-title">Hakkında</div><div class="card"><p style="margin:0 0 8px"><b>QuaTro CodLab</b> · <span>sürüm</span> <span class="notr">${esc(window.APP_VERSION || '')}</span> · QuaTro Studio</p><p class="sub" style="margin:0 0 8px">${esc(I18('Geliştiriciler'))}: <b class="notr">${esc(CREDITS)}</b></p><p class="sub" style="margin:0">Dersler ve kod çalıştırma cihazında çalışır. Hesabın; ilerleme yedeği, lig ve arkadaşlar içindir. Veritabanlarındaki kişiler ve kurumlar hayalidir.</p><p style="margin:10px 0 0;display:flex;gap:14px;flex-wrap:wrap"><a href="kosullar.html" class="link" style="min-height:0;padding:0">Kullanım koşulları</a><a href="gizlilik.html" class="link" style="min-height:0;padding:0">Gizlilik politikası</a><a href="lisanslar.html" class="link" style="min-height:0;padding:0">Açık kaynak lisansları</a></p><p class="sub" style="margin:10px 0 0;font-size:12px">SQL, Python, JavaScript, C# ve diğer adlar sahiplerinin markalarıdır; QuaTro CodLab bu kuruluşlarla bağlantılı değildir.</p></div>
    </div>`);
    if (!inner) page(I18('Ayarlar'), w);
    // Ayarlar
    const st = $('.settings', w); const set = P.set;
    const tog = (label, key, desc) => { const r = h(`<div class="toggle"><span>${label}${desc ? `<small>${desc}</small>` : ''}</span><button class="sw-t ${set[key] ? 'on' : ''}" type="button" role="switch" aria-checked="${!!set[key]}" aria-label="${esc(label)}"><i></i></button></div>`); $('button', r).addEventListener('click', () => { set[key] = !set[key]; saveAcc(); applySettings(); reSettings(); }); st.appendChild(r); };
    const seg = (label, key, vals) => { const r = h(`<div class="toggle"><span class="notr">${label}</span><span class="segm">${vals.map(([v, t]) => `<button class="${set[key] === v ? 'on' : ''}" data-v="${v}" type="button">${t}</button>`).join('')}</span></div>`); $$('button', r).forEach(b => b.addEventListener('click', () => { set[key] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v; saveAcc(); applySettings(); if (key === 'lang' && window.CLOUD) CLOUD.pushProfile().catch(() => { }); reSettings(); })); st.appendChild(r); };
    tog('Arka plan müziği', 'music', 'Uygulamaya özel, cihazda üretilen sakin müzik.');
    if (set.music) seg(I18('Müzik sesi'), 'mvol', [[0.2, I18('Düşük')], [0.5, I18('Orta')], [0.9, I18('Yüksek')]]);
    tog('Ses efektleri', 'sound'); tog('Titreşim', 'haptics'); tog('Hareketi azalt', 'rm', 'Animasyonları, 3B maskotu ve konfetiyi sadeleştirir.');
    const myl = h(`<div class="toggle"><span>Öğrendiğim diller<small class="notr">${myTracks().map(id => esc(TRACK(id).name)).join(' · ')}</small></span><button class="btn small ghost" type="button">Düzenle</button></div>`);
    $("button", myl).addEventListener("click", tracksSheet); st.appendChild(myl);
    seg('Dil / Language / Sprache', 'lang', LANGS);
    seg(I18('Tema'), 'theme', [['dark', I18('Koyu')], ['light', I18('Aydınlık')], ['system', I18('Sistem')]]);
    { const sk = SKINS.find(x => x[0] === (set.skin || 'none')) || SKINS[0]; const r = h(`<div class="toggle"><span>${esc(I18('Uygulama teması'))}<small>${esc(I18(sk[1]))} · ${esc(I18('başarımlarla yeni temalar açılır'))}</small></span><button class="btn small ghost" type="button">${esc(I18('Değiştir'))}</button></div>`); $('button', r).addEventListener('click', () => achPage(1)); st.appendChild(r); }
    seg(I18('Yazı boyutu'), 'font', [[100, I18('Normal')], [112, I18('Büyük')], [125, I18('Çok büyük')]]);
    seg(I18('Günlük hedef'), 'goal', DAILY.map(d => [d[0], d[0] + ' XP']));
    const ac = h(`<div class="toggle"${set.skin && set.skin !== 'none' ? ' hidden' : ''}><span>Vurgu rengi</span><span class="accents">${ACCENTS.map(([c, , n], i) => `<button class="${set.accent === i ? 'on' : ''}" style="background:${c}" data-i="${i}" aria-label="${n}" type="button"></button>`).join('')}</span></div>`);
    $$('button', ac).forEach(b => b.addEventListener('click', () => { set.accent = +b.dataset.i; saveAcc(); applySettings(); reSettings(); })); st.appendChild(ac);
    const rem = h(`<div class="toggle" style="border:0"><span>Hatırlatma saati<small>Uygulamayı açtığında hedefin eksikse hatırlatır.</small></span><input type="time" class="time" value="${esc(set.remind)}" aria-label="Hatırlatma saati"></div>`);
    $('input', rem).addEventListener('change', (e) => { set.remind = e.target.value; saveAcc(); toast('Hatırlatma saati kaydedildi.'); if (set.push && window.CLOUD) CLOUD.enablePush(set.remind).catch(() => { }); }); st.appendChild(rem);
    // Bildirimle hatırlatma (yalnızca hesapla; izin cihazdan istenir)
    if (!isGuest() && window.CLOUD && CLOUD.pushSupported()) {
      const pr = h(`<div class="toggle"><span>Bildirimle hatırlat<small>Hatırlatma saatinde, o gün ders yapmadıysan günde en fazla bir bildirim.</small></span><button class="sw-t ${set.push ? 'on' : ''}" type="button" role="switch" aria-checked="${!!set.push}" aria-label="Bildirimle hatırlat"><i></i></button></div>`);
      const pb = $('button', pr);
      pb.addEventListener('click', async () => {
        if (pb.disabled) return; const on = !set.push;
        const apply = async () => {
          pb.disabled = true;
          try { if (on) await CLOUD.enablePush(set.remind); else await CLOUD.disablePush(); set.push = on; saveAcc(); pb.classList.toggle('on', on); pb.setAttribute('aria-checked', on); toast(on ? 'Bildirim açıldı.' : 'Bildirim kapatıldı.'); }
          catch (e) { toast(CLOUD.errText(e)); } finally { pb.disabled = false; }
        };
        if (!on) return apply();
        // KVKK: bildirim açık rızaya dayanır; aydınlatma metninden ayrı bir açık rıza beyanı alınır (Kurul 2026/347)
        confirmSheet(I18('Açık rıza: günlük hatırlatma'), I18('Seçtiğim saatte günlük hatırlatma gönderilebilmesi için bildirim abonelik bilgilerimin, hatırlatma saatimin, saat dilimi farkımın, uygulama dilimin ve son bildirim tarihimin işlenmesine ve bildirimin cihazıma ulaştırılması için tarayıcımın ya da işletim sistemimin bildirim hizmetine yurt dışına aktarılmasına açık rıza veriyorum. Rızamı istediğim an bu seçeneği kapatarak geri alabilirim.'), I18('Onaylıyorum, aç'), false, apply);
      });
      st.appendChild(pr);
    }
    if (!isGuest()) {
      const pv = h(`<div class="toggle"><span>Profilim aramada görünsün<small>Kapalıysa kişi aramasında çıkmazsın ve profilin yalnızca seni takip edenlere açık olur.</small></span><button class="sw-t ${set.publicProfile !== false ? 'on' : ''}" type="button" role="switch" aria-checked="${set.publicProfile !== false}" aria-label="Profilim aramada görünsün"><i></i></button></div>`);
      $('button', pv).addEventListener('click', (e) => { const on = set.publicProfile === false; set.publicProfile = on; saveAcc(); e.currentTarget.classList.toggle('on', on); e.currentTarget.setAttribute('aria-checked', on); if (window.CLOUD && CLOUD.user) CLOUD.pushProfile().catch(() => { }); });
      st.appendChild(pv);
    }
    const vac = h(`<div class="toggle" style="border:0"><span>Seri tatili<small>${vacText()}</small></span><button class="btn small ghost" type="button">${S.vac && S.vac.to >= dayNum() ? 'Bitir' : 'Başlat'}</button></div>`);
    $('button', vac).addEventListener('click', () => vacSheet()); st.appendChild(vac);
    // Veri
    const dt = $('.data', w);
    const act = (ic, t, d, fn, cls) => { const b = h(`<button class="list-btn act ${cls || ''}" type="button"><span class="ai">${ic}</span><span style="flex:1">${t}<small style="font-family:var(--sans)">${d}</small></span></button>`); b.addEventListener('click', fn); dt.appendChild(b); };
    if (isGuest()) {
      act(IC.sparkle, 'Ücretsiz hesap oluştur', 'Tüm dersler, projeler, lablar ve lig açılır; ilerlemen yeni hesabına taşınır.', () => requireAccount());
    act(IC.reset, 'İlerlemeyi sıfırla', 'XP, seri, dersler, lablar ve projeler silinir; hesap kalır.', () => confirmSheet('İlerleme silinsin mi?', 'XP, seri, dersler, çipler, lab ve proje puanların silinir. Geri alınamaz.', 'Sıfırla', true, () => { const t0 = S.track; S = defProg(); S.track = t0; save(); renderTop(); reSettings(); toast('İlerleme sıfırlandı.'); }));
    act(IC.bug, 'Hata günlüğü', 'Bir sorun yaşarsan bu kaydı kopyalayıp bize iletebilirsin.', () => { let log = []; try { log = JSON.parse(localStorage.getItem('sqllab_errlog') || '[]'); } catch (e) { } const box = h(`<div><h3 style="margin:0 0 6px">Hata günlüğü</h3><p class="sub">${log.length ? log.length + ' kayıt' : 'Kayıt yok. Her şey yolunda görünüyor.'}</p>${log.length ? `<pre class="codeblock" style="max-height:40vh;overflow:auto">${esc(log.join('\n'))}</pre><button class="btn block" type="button">Kopyala</button>` : ''}</div>`); sheet(box); const b = $('.btn', box); b && b.addEventListener('click', () => copyText('CodLab ' + navigator.userAgent + '\n' + log.join('\n'))); });
      act(IC.logout, 'Misafir modundan çık', 'Karşılama ekranına dön. Misafir ilerlemen bu cihazda kalır.', logout);
    } else {
      act(IC.cloud, 'Hesabım', `${esc((P.cloud && P.cloud.email) || '')} · senkron, çıkış ve hesap silme`, () => window.CLOUD && CLOUD.accountSheet());
    act(IC.reset, 'İlerlemeyi sıfırla', 'XP, seri, dersler, lablar ve projeler silinir; hesap kalır.', () => confirmSheet('İlerleme silinsin mi?', 'XP, seri, dersler, çipler, lab ve proje puanların silinir. Geri alınamaz.', 'Sıfırla', true, () => { const t0 = S.track; S = defProg(); S.track = t0; save(); renderTop(); reSettings(); toast('İlerleme sıfırlandı.'); }));
    act(IC.bug, 'Hata günlüğü', 'Bir sorun yaşarsan bu kaydı kopyalayıp bize iletebilirsin.', () => { let log = []; try { log = JSON.parse(localStorage.getItem('sqllab_errlog') || '[]'); } catch (e) { } const box = h(`<div><h3 style="margin:0 0 6px">Hata günlüğü</h3><p class="sub">${log.length ? log.length + ' kayıt' : 'Kayıt yok. Her şey yolunda görünüyor.'}</p>${log.length ? `<pre class="codeblock" style="max-height:40vh;overflow:auto">${esc(log.join('\n'))}</pre><button class="btn block" type="button">Kopyala</button>` : ''}</div>`); sheet(box); const b = $('.btn', box); b && b.addEventListener('click', () => copyText('CodLab ' + navigator.userAgent + '\n' + log.join('\n'))); });
      act(IC.logout, 'Çıkış yap', 'Karşılama ekranına dön. Tekrar giriş yaptığında ilerlemen hesabından yüklenir.', logout);
      act(IC.trash, 'Hesabımı sil', 'Hesabın ve tüm verilerin sunucudan ve bu cihazdan kalıcı olarak silinir.', () => window.CLOUD ? CLOUD.deleteAccount() : deleteAccount(), 'danger');
    }
    return w;
  }
  function viewMe(v) {
    const lessons = Object.keys(S.done).filter(k => !S.done[k].skipped).length;
    const tr = curTrack(); const tl = trackLessons(tr.id);
    const L = levelInfo(S.xp);
    const accRate = S.answered ? Math.round(S.correct / S.answered * 100) : 0;
    const days = []; for (let i = 6; i >= 0; i--) { const d = daysAgo(i); days.push([d, S.xpLog[d] || 0]); }
    const maxD = Math.max(P.set.goal, ...days.map(d => d[1]));
    const names = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
    const weekXp = days.reduce((s, d) => s + d[1], 0);
    const B = badges(); const allDone = tl.every(x => S.done[x.l.id]);
    const joined = new Date(P.created || Date.now()).toLocaleDateString({ tr: 'tr-TR', en: 'en-GB', de: 'de-DE' }[SQ.lang] || 'tr-TR', { month: 'long', year: 'numeric' });
    const cloudOn = !!(window.CLOUD && CLOUD.user);
    const w = h(`<div class="wrap">
      <div class="pcard pbg-${esc(S.pbg || 'none')}"><i class="pbg-fx" aria-hidden="true"></i><div class="pav-wrap fr-${esc(S.frame || 'none')}"><div class="pav3" title="Döndürmek için sürükle, el sallaması için dokun"></div><button class="pav-ed" type="button" aria-label="Avatarı düzenle">${IC.edit}</button></div>
        <div class="pinfo"><h2>${esc(P.name)}${isVip() ? ` <span class="vip-chip">${IC.crown}VIP</span>` : ''}</h2><div class="mute">@${esc(P.username)}</div>${S.title && S.title !== 'none' ? `<div class="ptitle">${IC.crown}${esc(I18((TITLES.find(x => x[0] === S.title) || [, ''])[1]))}</div>` : ''}<div class="tags"><span>${IC.calendar}${esc(joined)}</span><span>${isGuest() ? IC.shield + esc(I18('Misafir')) : cloudOn ? IC.cloud + esc(I18('Senkron açık')) : IC.cloud + esc(I18('Çevrimdışı'))}</span></div></div>
        <div class="lvbox"><div class="lvl-top"><b>Seviye ${L.lv} · ${esc(rank())}</b><span>${L.cur}/${L.need} XP</span></div><div class="q-bar big"><i style="width:${L.cur / L.need * 100}%"></i></div></div>
        <div class="pbtns"><button class="btn small ghost ed" type="button">${IC.edit} Düzenle</button><button class="btn small ghost sw" type="button">${IC.users} ${isGuest() ? 'Hesap oluştur' : 'Hesabım'}</button><button class="btn small ghost lgb" type="button">${IC.trophy} Lig</button><button class="btn small ghost rwb" type="button">${IC.crown} Ödüller</button><button class="btn small ghost mkb" type="button">${IC.crown} Market</button></div></div>
      <div class="track-xp">${myTracks().map(id => { const t = TRACK(id); return `<div style="--c:${t.color}"><b>${S.trackXp[id] || 0}</b><small>${esc(t.name)} XP</small></div>`; }).join('')}</div>
      ${S.xp === 0 ? `<div class="card empty-stats">${UI.mascot('think', 64)}<div><b>${esc(I18('İstatistiklerin burada belirecek'))}</b><p class="sub" style="margin:4px 0 0">${esc(I18('İlk dersini bitir; serin, XP’n ve doğruluk oranın burada görünür.'))}</p></div></div>` : ''}
      <div class="stats" ${S.xp === 0 ? 'hidden' : ''}>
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
      <div class="sec-title">Başarımlar <span class="mute" style="font:600 13px var(--mono)">${B.filter(b => b[2]).length}/${B.length}</span></div><div class="card ach-sum"></div>
      <div class="sec-title">Ayarlar ve yardım</div><div class="card me-links">
        <button class="list-btn act" type="button" data-p="set"><span class="ai">${IC.gear || IC.sparkle}</span><span style="flex:1">${esc(I18('Ayarlar'))}<small style="font-family:var(--sans)">${esc(I18('Ses, müzik, tema, dil, hatırlatma, hesap ve veriler'))}</small></span></button>
        <button class="list-btn act" type="button" data-p="help"><span class="ai">${IC.info || IC.sparkle}</span><span style="flex:1">${esc(I18('Yardım'))}<small style="font-family:var(--sans)">${esc(I18('Uygulama nasıl kullanılır'))}</small></span></button>
        <button class="list-btn act" type="button" data-p="faq"><span class="ai">${IC.chat || IC.sparkle}</span><span style="flex:1">${esc(I18('Sıkça sorulan sorular'))}<small style="font-family:var(--sans)">${esc(I18('Hesap, ilerleme, ödüller, gizlilik'))}</small></span></button>
      </div></div>`);
    v.appendChild(w);
    UI.avatarLive($('.pav3', w), P.avatar, 120, { wave: true, label: avDesc(P.avatar) });
    $('.pav-ed', w).addEventListener('click', () => editProfile(true));
    $('.ed', w).addEventListener('click', () => editProfile(false));
    $('.rwb', w).addEventListener('click', () => { sndTap(); achPage(1); });
    $('.mkb', w).addEventListener('click', () => { sndTap(); shop(0); });
    $('.sw', w).addEventListener('click', () => window.CLOUD ? CLOUD.accountSheet() : requireAccount());
    $('.lgb', w).addEventListener('click', () => go('league'));
    myTracks().forEach(id => {
      const t = TRACK(id); const l2 = trackLessons(id); const dn = l2.filter(x => S.done[x.l.id]).length; const ok = dn === l2.length;
      const row = h(`<div class="cert-card" style="--c:${t.color}">${IC.cert}<div style="flex:1"><b>${esc(t.name)}</b><p class="sub" style="margin:2px 0 0;font-size:13.5px">${ok ? 'Sertifikan hazır!' : `${dn}/${l2.length} ders tamam.`}</p></div><button class="btn small ${ok ? '' : 'ghost'}" type="button" ${ok ? '' : 'disabled'}>Gör</button></div>`);
      $('button', row).addEventListener('click', () => certificate(id)); $('.certs', w).appendChild(row);
    });
    { const got = B.filter(b => b[2]).sort((x, y) => String(S.bdg[y[0]] || '').localeCompare(String(S.bdg[x[0]] || ''))).slice(0, 6); const box = $('.ach-sum', w);
      box.innerHTML = `<div class="ach-mini">${got.length ? got.map(b => `<span class="ach-ic t${b[4].tier} on" title="${esc(I18(b[0]))}">${b[3]}</span>`).join('') : `<p class="sub" style="margin:0">${esc(I18('İlk dersini bitir; ilk rozetin burada görünür.'))}</p>`}</div><div class="ach-btns"><button class="btn small" type="button">${IC.trophy} ${esc(I18('Rozetler'))}</button><button class="btn small ghost" type="button">${IC.crown} ${esc(I18('Ödüller'))}</button></div>`;
      const bb = $$('button', box); bb[0].addEventListener('click', () => achPage(0)); bb[1].addEventListener('click', () => achPage(1)); }
    $$('.me-links button', w).forEach(bt => bt.addEventListener('click', () => { sndTap(); const k = bt.dataset.p; if (k === 'set') settingsPage(); else if (k === 'help') helpPage(); else faqPage(); }));
  }
  function editProfile(avatarOnly) {
    const D = JSON.parse(JSON.stringify(P));
    const box = h(`<div class="edit"></div>`);
    box.appendChild(avatarBuilder(D.avatar));
    if (!avatarOnly) {
      box.appendChild(h(`<div class="ef">
        <label class="fl">Adın<input id="e-name" maxlength="30"></label>
        <label class="fl">Kullanıcı adı<div class="prefix"><span>@</span><input id="e-user" maxlength="20" autocapitalize="off" spellcheck="false"></div><small class="err"></small></label></div>`));
    }
    const sv = h(`<button class="btn block" type="button" style="margin-top:16px">Kaydet</button>`); box.appendChild(sv);
    const pg = page(avatarOnly ? 'Avatarı düzenle' : 'Profili düzenle', box);
    if (!avatarOnly) {
      const bind = (id, k) => { const e = $(id, box); e.value = D[k] || ''; e.addEventListener('input', () => { D[k] = e.value; chk(); }); };
      const chk = () => { const m = userMsg(D.username, P.id) || (badName(D.name) ? NAME_BAD_MSG : ''); $('.err', box).textContent = m; sv.disabled = !!m || (D.name || '').trim().length < 2; };
      bind('#e-name', 'name'); bind('#e-user', 'username');
      $('#e-user', box).addEventListener('input', (e) => { e.target.value = e.target.value.toLowerCase().replace(/\s/g, ''); D.username = e.target.value; chk(); });
    }
    sv.addEventListener('click', () => {
      ['name', 'username', 'avatar'].forEach(k => { if (D[k] !== undefined) P[k] = typeof D[k] === 'string' ? D[k].trim() : D[k]; });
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
  const SITE = 'https://geylanikaragenc.com/codlab/';
  // Sistem paylaşım menüsü; yoksa panoya kopyalar
  async function shareText(title, text, url) {
    try { if (navigator.share) { await navigator.share({ title, text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text + (url ? ' ' + url : '')); toast(I18('Panoya kopyalandı.')); } catch (e) { toast(I18('Paylaşım bu cihazda desteklenmiyor.')); }
  }
  function certificate(id) {
    id = id || curTrack().id; const t = TRACK(id); const name = I18(CERT[id][0]), topics = I18(CERT[id][1]);
    const date = new Date().toLocaleDateString({ tr: 'tr-TR', en: 'en-GB', de: 'de-DE' }[SQ.lang] || 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const vcode = (S.certCodes || {})[id];
    const cid = vcode || 'QCL-' + id.slice(0, 2).toUpperCase() + '-' + (P.id.slice(-6) + (S.trackXp[id] || S.xp)).toUpperCase();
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
    const box = h(`<div><div class="cert">${svg}</div><p class="sub" style="font-size:13px;margin-top:10px">Bu belge uygulama içi bir başarı belgesidir; resmî bir sertifika değildir.</p><button class="btn block" type="button">${IC.download} PNG olarak indir</button>
      <div class="cert-v">${vcode ? `<p class="sub" style="margin:12px 0 6px">${esc(I18('Doğrulama kodu'))}: <b class="notr" style="font-family:var(--mono);color:var(--text)">${esc(vcode)}</b><br>${esc(I18('Bu kodla herkes belgenin gerçek olduğunu doğrulayabilir.'))}</p>` : ''}
      <div style="display:flex;gap:10px;margin-top:10px">${vcode ? '' : `<button class="btn ghost vc" style="flex:1" type="button">${IC.shield} ${esc(I18('Doğrulama kodu al'))}</button>`}<button class="btn ghost shr" style="flex:1" type="button">${IC.share} ${esc(I18('Paylaş'))}</button></div></div></div>`);
    page('Sertifika', box);
    const vurl = vcode ? SITE + 'sertifika.html?c=' + encodeURIComponent(vcode) : SITE;
    $('.shr', box).addEventListener('click', () => shareText(I18('QuaTro CodLab sertifikam'), `${t.name} · ${I18('Tamamlama Belgesi')} · ${P.name}${vcode ? ' · ' + I18('Doğrulama kodu') + ': ' + vcode : ''}`, vurl));
    const vc = $('.vc', box);
    vc && vc.addEventListener('click', async () => {
      if (!window.CLOUD || !CLOUD.user) return requireAccount(I18('Doğrulama kodu için hesabınla giriş yapmalısın.'));
      vc.disabled = true;
      try { const code = await CLOUD.certCode(id); S.certCodes = Object.assign({}, S.certCodes, { [id]: code }); save(); closeTop(); setTimeout(() => certificate(id), 80); }
      catch (e) { vc.disabled = false; toast(CLOUD.errText ? CLOUD.errText(e) : String(e.message || e)); }
    });
    $('.btn', box).addEventListener('click', () => {
      try {
        const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = 1200; c.height = 850; c.getContext('2d').drawImage(img, 0, 0); c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `CodLab-${id}-${P.username}.png`; document.body.appendChild(a); a.click(); a.remove(); toast('Sertifika indirildi.'); }); };
        img.onerror = () => toast('İndirme bu ortamda engellendi.');
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      } catch (e) { toast('İndirme bu ortamda engellendi.'); }
    });
  }

  /* =========================================================
     15. BAŞLAT
     ========================================================= */
  // Diğer modüller (bulut, lig) için dışa açılan yardımcılar
  // Sesli okuma (Dinle) şimdilik kapalı; ElevenLabs sesleri eklenince true yapılacak
  var TTS_ON = false;
  window.APP = {
    get S() { return S; }, get P() { return P; }, shop, isTester, browserWin, RICH: (x) => RICH(x), CHIP_COS, h, $, $$, esc, IC, sheet, page, toast, go, VIEWS, save, saveAcc, addGems, celebrate, confirmSheet, sndOk, sndBad, sndTap, sndWin,
    levelInfo, rank, daysAgo, closeTop, closeAll, renderTop, streakNow, get tab() { return tab; }, LT: (x) => LT(x), I18, TRACK, TRACK_IDS, quatro, welcome, onboarding, myTracks, tracksSheet, logout, userMsg, badName, requireAccount, forgetAccount, isGuest, openLab, startLesson, badges, awards, achPage, get RW() { return RW; }, SKINS, FRAMES, TITLES, PBG
  };
  // Yeni sürüm hazır olunca sor; ders ortasında kendiliğinden yenilenmez
  function updateBar(apply) {
    if ($('.upd-bar')) return; const b = h(`<div class="upd-bar" role="status"><span>${esc(I18('Yeni sürüm hazır.'))}</span><button class="btn small" type="button">${esc(I18('Yenile'))}</button><button class="x" type="button" aria-label="${esc(I18('Kapat'))}">${IC.x}</button></div>`);
    $('.btn', b).addEventListener('click', () => { if ($('.lesson')) return toast('Dersi bitirince yenileyebilirsin.'); apply(); }); $('.x', b).addEventListener('click', () => b.remove()); document.body.appendChild(b);
  }
  // Çevrimdışı şeridi: dersler çalışır, lig ve senkron bağlantı gelince devam eder
  function netBar() {
    const off = !navigator.onLine; let b = $('.net-bar');
    if (off && !b) { b = h(`<div class="net-bar" role="status">${IC.cloud || ''}<span>${esc(I18('Çevrimdışısın. Dersler çalışır; XP ve lig bağlantı gelince eşitlenir.'))}</span></div>`); document.body.appendChild(b); }
    else if (!off && b) { b.remove(); if (window.CLOUD) { CLOUD.flushXp && CLOUD.flushXp(); CLOUD.schedulePush && CLOUD.schedulePush(); } }
  }
  window.addEventListener('online', netBar); window.addEventListener('offline', netBar);
  let navBound = false;
  function startApp() {
    $('#app').hidden = false;
    if (!navBound) {
      navBound = true;
      $$('.nav button').forEach(b => { b.insertAdjacentHTML('afterbegin', IC[b.dataset.i]); b.addEventListener('click', () => { closeAll(); go(b.dataset.t); sndTap(); }); });
      $('#stats').addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'shop') shop(1); else if (a === 'streak') streakSheet(); else if (a === 'track') trackSheet(); else if (a === 'me') { closeAll(); go('me'); } });
      $('.brand').addEventListener('click', () => { closeAll(); go('home'); });
      setInterval(() => { renderTop(); awards('tick'); }, 60e3);
    }
    renderTop(); go('home'); setTimeout(() => awards('open'), 1800);
    if (window.CODE && CON(curTrack().lang)) setTimeout(() => CODE.warm(curTrack().lang), 1500);
  }
  async function logout() { closeAll(); if (window.CLOUD && P && P.cloud) await CLOUD.signOut(); P = null; ACC.cur = null; saveAcc(); welcome(); }
  const ERRLOG = [];
  window.APP_VERSION = '1.0.0';
  window.addEventListener('error', (e) => { if (window.CLOUD && e.message) CLOUD.reportError(e.message, (e.error && e.error.stack) || ((e.filename || '').split('/').pop() + ':' + (e.lineno || '')), tab); ERRLOG.push(new Date().toISOString() + ' ' + (e.message || '') + ' @' + (e.filename || '').split('/').pop() + ':' + (e.lineno || '')); if (ERRLOG.length > 30) ERRLOG.shift(); try { localStorage.setItem('sqllab_errlog', JSON.stringify(ERRLOG)); } catch (x) { } });
  window.addEventListener('unhandledrejection', (e) => { const rm = String(e.reason && e.reason.message || e.reason); if (window.CLOUD && !/fetch|network|load failed/i.test(rm)) CLOUD.reportError('promise: ' + rm, e.reason && e.reason.stack, tab); ERRLOG.push(new Date().toISOString() + ' promise: ' + String(e.reason && e.reason.message || e.reason)); if (ERRLOG.length > 30) ERRLOG.shift(); try { localStorage.setItem('sqllab_errlog', JSON.stringify(ERRLOG)); } catch (x) { } });
  SQ.onWorkerReset = () => toast('Sorgu çok uzun sürdü ve durduruldu; çalışma ortamı yeniden başlatıldı.');
  async function boot() {
    const st = $('#loadmsg');
    const say = (t) => { if (st) st.innerHTML += `<div>${esc(t)}</div>`; };
    try {
      say('[*] CodLab motorları yükleniyor…');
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
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      try {
        const had = !!navigator.serviceWorker.controller; let asked = false;
        const offer = (w) => { if (!w || asked || !had) return; asked = true; updateBar(() => w.postMessage('skip')); };
        navigator.serviceWorker.register('sw.js').then((reg) => {
          if (reg.waiting) offer(reg.waiting);
          reg.addEventListener('updatefound', () => { const nw = reg.installing; nw && nw.addEventListener('statechange', () => { if (nw.state === 'installed') offer(nw); }); });
          setInterval(() => reg.update().catch(() => { }), 60 * 60e3);
        }).catch(() => { });
        let reloading = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloading && asked) { reloading = true; location.reload(); } });
      } catch (e) { }
    }
    SQ.W.warm(); netBar();
    try { const lg = localStorage.getItem('CodLab_lang'); if (lg && window.I18N) I18N.set(lg); } catch (e) { }
    // Oturum: Google dönüşü ya da kayıtlı oturum varsa hesabı yükle
    let sess = null;
    if (cloudOk()) { try { sess = await CLOUD.init(); } catch (e) { } }
    if (sess && sess.user) {
      const id = 'u_' + sess.user.id; let pend = null;
      try { pend = JSON.parse(localStorage.getItem('CodLab_oauth') || 'null'); localStorage.removeItem('CodLab_oauth'); } catch (e) { }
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
