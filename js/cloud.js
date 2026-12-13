/* Bulut (Supabase): kayıt, giriş, profil, ilerleme senkronu, haftalık lig ve takip.
   Misafir (yalnızca cihaz) hesaplar her zaman çalışır; bulut isteğe bağlıdır. */
(function (G) {
  'use strict';
  const CFG = G.SQLLAB_CONFIG || {};
  const TIERS = [['Bronz', '#c98a5a'], ['Gümüş', '#b8c3d6'], ['Altın', '#ffb020'], ['Safir', '#4d8dff'], ['Yakut', '#ff5c7a'], ['Elmas', '#a78bfa']];
  const C = G.CLOUD = { client: null, user: null, pendingPush: null, flushing: false };
  const A = () => G.APP;
  const T = (s) => (G.I18N ? G.I18N.t(s) : s);
  let shared = null;
  C.available = () => !!(G.supabase && CFG.supabaseUrl && CFG.supabaseKey);
  // Tek oturum: Google ve e-posta girişi aynı istemciyi kullanır. OAuth dönüşündeki oturum adres çubuğundan okunur.
  function clientFor() {
    if (!C.available()) return null;
    if (!shared) shared = G.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'CodLab_auth', detectSessionInUrl: true, flowType: 'implicit' } });
    return shared;
  }
  C.clientFor = clientFor;
  let anon = null;
  const anonClient = () => { if (!C.available()) return null; if (!anon) anon = G.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'CodLab_anon' } }); return anon; };
  C.init = async function () {
    const c = clientFor(); if (!c) return null;
    const err = /error_description=([^&]+)/.exec(location.hash || location.search || '');
    const { data } = await c.auth.getSession();
    if (location.hash && /access_token|error/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search.replace(/[?&](code|error)[^&]*/g, '')); } catch (e) { } }
    if (err && !data.session) C.lastError = decodeURIComponent(err[1].replace(/\+/g, ' '));
    return data.session || null;
  };
  C.signInGoogle = async function () {
    const c = clientFor(); if (!c) throw new Error('Failed to fetch');
    const redirectTo = location.origin + location.pathname;
    const { error } = await c.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, queryParams: { prompt: 'select_account' } } });
    if (error) throw error;
  };
  C.signOut = async function () { try { const c = clientFor(); if (c) await c.auth.signOut(); } catch (e) { } C.user = null; try { localStorage.removeItem('CodLab_auth'); } catch (e) { } };
  C.provider = () => (C.user && C.user.app_metadata && C.user.app_metadata.provider) || 'email';
  // Oturum sunucuda geçersiz: kullanıcı silinmiş, profil oluşturulamıyor (yabancı anahtar) ya da JWT reddedildi
  C.sessionGone = (e) => /profile missing|User from sub claim|user_not_found|JWT|violates foreign key|23503/i.test(((e && (e.message || e.code)) || '') + ' ' + ((e && e.code) || ''));
  C.errText = function (e) {
    const m = (e && (e.message || e.error_description || e.msg)) || String(e || '');
    if (/Failed to fetch|NetworkError|Load failed|fetch failed|ERR_/i.test(m)) return T('Sunucuya bağlanılamadı. İnternet bağlantını kontrol et.');
    if (/Invalid login/i.test(m)) return T('E-posta ya da şifre hatalı.');
    if (/already registered|already been registered/i.test(m)) return T('Bu e-postayla zaten bir hesap var; giriş yap.');
    if (/Password should be|weak password/i.test(m)) return T('Şifre en az 8 karakter olmalı.');
    if (/Email not confirmed/i.test(m)) return T('E-postanı henüz onaylamadın. Gelen kutunu kontrol et.');
    if (/rate limit|too many/i.test(m)) return T('Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.');
    if (/username_taken|duplicate key/i.test(m)) return T('Bu kullanıcı adı alınmış.');
    if (/bad_name/i.test(m)) return T('Bu ad kullanılamaz. Kullanım koşullarına uygun başka bir ad seç.');
    if (/not_enough_xp/i.test(m)) return T('Sertifika kodu için bu dilde en az 300 XP gerekiyor.');
    if (/could not find the function|does not exist/i.test(m)) return T('Lig sunucusu henüz hazır değil.');
    return m;
  };
  const isMissingFn = (e) => e && /could not find the function|does not exist|PGRST202/i.test((e.message || '') + (e.code || ''));

  /* ---------- Kayıt ve giriş ---------- */
  C.usernameAvailable = async function (u) {
    try { const c = anonClient(); if (!c) return null; const { data, error } = await c.rpc('username_available', { p_username: u }); if (error) return null; return !!data; } catch (e) { return null; }
  };
  C.signUp = async function (email, password) {
    if (arguments.length === 3) { email = arguments[1]; password = arguments[2]; }
    const c = clientFor(); if (!c) throw new Error('Failed to fetch');
    const { data, error } = await c.auth.signUp({ email, password, options: { emailRedirectTo: location.href.split('#')[0].split('?')[0] } });
    if (error) throw error;
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new Error('already registered');
    if (data.session) { C.client = c; C.user = data.session.user; }
    return { session: data.session, user: data.user };
  };
  C.signIn = async function (email, password) {
    if (arguments.length === 3) { email = arguments[1]; password = arguments[2]; }
    const c = clientFor(); if (!c) throw new Error('Failed to fetch');
    const { data, error } = await c.auth.signInWithPassword({ email, password });
    if (error) throw error;
    C.client = c; C.user = data.user;
    return { session: data.session, user: data.user };
  };
  C.resend = async function (email) { try { const { error } = await anonClient().auth.resend({ type: 'signup', email }); return error || null; } catch (e) { return e; } };
  C.resetPassword = async function (email) { try { const { error } = await anonClient().auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0].split('?')[0] }); return error || null; } catch (e) { return e; } };
  C.signOutTemp = function () { C.signOut(); };
  C.fetchMine = async function () {
    const c = clientFor(); const { data: { user } } = await c.auth.getUser(); if (!user) return null;
    const [pf, pr] = await Promise.all([c.from('profiles').select('*').eq('id', user.id).maybeSingle(), c.from('progress').select('data, updated_at').eq('user_id', user.id).maybeSingle()]);
    return { profile: pf.data || null, progress: pr.data && pr.data.data && Object.keys(pr.data.data).length ? pr.data.data : null };
  };

  /* ---------- Yerel hesaba bağlama ---------- */
  C.attach = async function (P) {
    C.user = null; C.client = null;
    if (!P || !P.cloud || !C.available()) return;
    const c = clientFor(); C.client = c;
    try { const { data } = await c.auth.getSession(); const u = data.session ? data.session.user : null; if (u && u.id === P.cloud.uid) { C.user = u; C.flushXp(); C.pushProfile().catch(() => { }); } } catch (e) { }
  };
  C.afterSignup = async function () { if (!C.user) await C.attach(A().P); if (!C.user) return; await ensureProfile(); C.schedulePush(); C.flushXp(); };
  const isTrackCheck = (e) => e && e.code === '23514' && /track/i.test((e.message || '') + (e.details || ''));
  function profileRow() {
    const P = A().P, S = A().S;
    return { username: P.username, display_name: String(P.name || '').slice(0, 30), avatar: P.avatar || {}, is_public: !(P.set && P.set.publicProfile === false), lang: ['tr', 'en', 'de'].includes(P.set && P.set.lang) ? P.set.lang : 'tr', main_track: (S && S.track) || 'sql' };
  }
  async function ensureProfile() {
    const c = C.client;
    const { data, error } = await c.from('profiles').select('*').eq('id', C.user.id).maybeSingle();
    if (error) throw error;
    if (data) return data;
    let r = await c.from('profiles').insert(Object.assign({ id: C.user.id }, profileRow())).select().single();
    // Sunucu henüz javascript/csharp yolunu tanımıyorsa (eski kısıt) ana yolu 'sql' olarak kaydet
    if (r.error && isTrackCheck(r.error)) r = await c.from('profiles').insert(Object.assign({ id: C.user.id }, profileRow(), { main_track: 'sql' })).select().single();
    if (r.error) { if (r.error.code === '23505') { const e = new Error('username_taken'); e.taken = true; throw e; } throw r.error; }
    return r.data;
  }
  C.ensureProfile = ensureProfile;
  C.pushProfile = async function () {
    if (!C.user) return null;
    const row = Object.assign(profileRow(), { streak: Math.min(99999, A().streakNow()), updated_at: new Date().toISOString() });
    let { error } = await C.client.from('profiles').update(row).eq('id', C.user.id);
    if (error && isTrackCheck(error)) ({ error } = await C.client.from('profiles').update(Object.assign(row, { main_track: 'sql' })).eq('id', C.user.id));
    if (error && error.code === '23505') return T('Bu kullanıcı adı bulutta alınmış; profilde başka bir kullanıcı adı seç.');
    if (error && /0 rows|PGRST116/.test(error.message || '')) { try { await ensureProfile(); } catch (e) { } }
    return null;
  };
  C.setMainTrack = function () { if (C.user) C.pushProfile().catch(() => { }); };

  /* ---------- Günlük hatırlatma bildirimi (Web Push; yalnızca hesaplı kullanıcı, açıkça izin verirse) ---------- */
  const b64u = (s) => { const p = '='.repeat((4 - s.length % 4) % 4); const b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
  C.pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  C.enablePush = async function (remind) {
    if (!C.user) throw new Error(T('Bildirim için hesapla giriş yapmalısın.'));
    if (!C.pushSupported()) throw new Error(T('Bu cihaz bildirimleri desteklemiyor.'));
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (perm !== 'granted') throw new Error(T('Bildirim izni verilmedi. İstersen telefonunun ayarlarından açabilirsin.'));
    const { data: key, error: ke } = await C.client.rpc('push_public_key'); if (ke || !key) throw new Error(T('Bildirim sunucusu henüz hazır değil.'));
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(key) });
    const j = sub.toJSON(); const [hh, mm] = String(remind || '20:00').split(':').map(Number);
    const { error } = await C.client.rpc('save_push_sub', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_remind_min: (hh || 0) * 60 + (mm || 0), p_tz_offset: -new Date().getTimezoneOffset(), p_lang: (A().P.set && A().P.set.lang) || 'tr' });
    if (error) throw error; return true;
  };
  C.disablePush = async function () {
    try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) { if (C.user) await C.client.rpc('delete_push_sub', { p_endpoint: sub.endpoint }); await sub.unsubscribe(); } } catch (e) { }
  };
  /* ---------- Hata kaydı: yalnızca hata metni, sürüm ve ekran adı gönderilir (kimlik yok) ---------- */
  let errSent = 0;
  C.reportError = function (msg, stack, view) {
    if (!C.available() || errSent >= 5 || !navigator.onLine) return; errSent++;
    try { anonClient().from('client_errors').insert({ app_version: G.APP_VERSION || '', view: String(view || '').slice(0, 40), msg: String(msg || '').slice(0, 500), stack: String(stack || '').slice(0, 2000), platform: (/Android/.test(navigator.userAgent) ? 'android' : /iPhone|iPad/.test(navigator.userAgent) ? 'ios' : 'web') + (matchMedia('(display-mode: standalone)').matches ? '-app' : '') }).then(() => { }, () => { }); } catch (e) { }
  };
  /* ---------- Sertifika doğrulama kodu ---------- */
  C.certCode = async function (track) {
    if (!C.user) throw new Error(T('Sertifika kodu için hesapla giriş yapmalısın.'));
    await C.flushXp(); const { data, error } = await C.client.rpc('issue_certificate', { p_track: track }); if (error) throw error; return data;
  };
  /* ---------- XP (sunucu tek seferde en fazla 60 XP, 3 sn aralık, günde 1500 XP kabul eder) ---------- */
  C.queueXp = function (n, track) {
    const S = A().S; if (!S) return; S.cloudXpQ = S.cloudXpQ || []; S.cloudXpQ.push([n, track || 'sql']); A().save(); C.flushXp();
  };
  C.flushXp = async function () {
    if (C.flushing || !C.user) return; C.flushing = true;
    try {
      const S = A().S; if (S.cloudXp) { S.cloudXpQ = (S.cloudXpQ || []).concat([[S.cloudXp, 'sql']]); S.cloudXp = 0; }
      while (S.cloudXpQ && S.cloudXpQ.length) {
        const [n, tr] = S.cloudXpQ[0]; const amt = Math.min(60, n);
        let { error } = await C.client.rpc('add_xp', { p_amount: amt, p_track: tr });
        if (error && isMissingFn(error)) ({ error } = await C.client.rpc('add_xp', { p_amount: amt }));
        if (error) { if (/daily xp limit|invalid amount/.test(error.message)) { S.cloudXpQ = []; A().save(); } break; }
        if (n > amt) S.cloudXpQ[0] = [n - amt, tr]; else S.cloudXpQ.shift();
        A().save();
        await new Promise(r => setTimeout(r, 3300));
      }
    } catch (e) { } finally { C.flushing = false; }
  };
  /* ---------- İlerleme senkronu (son yazan kazanır; girişte daha çok XP'li kayıt sorulur) ---------- */
  C.schedulePush = function () {
    if (!C.user) return; clearTimeout(C.pendingPush);
    C.pendingPush = setTimeout(async () => { try { const S = A().S; const data = Object.assign({}, S, { pg: undefined }); await C.client.from('progress').upsert({ user_id: C.user.id, data, updated_at: new Date().toISOString() }); } catch (e) { } }, 4000);
  };
  async function pullOrPush() {
    const S = A().S;
    const { data } = await C.client.from('progress').select('data, updated_at').eq('user_id', C.user.id).maybeSingle();
    if (data && data.data && (data.data.xp || 0) > (S.xp || 0)) {
      const box = A().h(`<div><h3 style="margin:0 0 6px">Buluttaki ilerleme</h3><p class="sub">Bulutta daha fazla XP’li bir kayıt var (${data.data.xp} XP, bu cihazda ${S.xp} XP). Hangisini kullanalım?</p><div style="display:grid;gap:10px"><button class="btn cl" type="button">Buluttakini yükle</button><button class="btn ghost lc" type="button">Bu cihazdakini kullan</button></div></div>`);
      const s = A().sheet(box);
      A().$('.cl', box).addEventListener('click', () => { Object.assign(A().S, data.data); A().save(); s.close(); setTimeout(() => A().go(A().tab), 60); A().toast('Buluttaki ilerleme yüklendi.'); });
      A().$('.lc', box).addEventListener('click', () => { s.close(); C.schedulePush(); });
    } else C.schedulePush();
  }

  /* ---------- Hesap sayfası ---------- */
  C.accountSheet = function () {
    const { h, $, esc, IC } = A();
    const P = A().P;
    if (!P || P.guest) return A().requireAccount();
    if (!C.available()) return A().toast('Sunucuya bağlanılamadı. İnternet bağlantını kontrol et.');
    if (!C.user) {
      const box = h(`<div><h3 style="margin:0 0 6px">Oturum süresi doldu</h3><p class="sub">${esc(P.cloud.email || '')} hesabına yeniden giriş yaparsan ilerlemen ve lig XP’n tekrar senkronlanır.</p><div style="display:grid;gap:10px"><button class="btn re" type="button">${IC.login} Yeniden giriş yap</button></div></div>`);
      const s = A().sheet(box); $('.re', box).addEventListener('click', () => { s.close(); setTimeout(() => A().logout(), 60); }); return;
    }
    const prov = C.provider() === 'google' ? 'Google' : T('E-posta');
    const box = h(`<div><h3 style="margin:0 0 6px">Hesabım</h3><p class="sub"><b>${esc(C.user.email || '')}</b> · ${esc(prov)}<br>İlerlemen, ligdeki XP’n ve arkadaşların bu hesapta saklanır; başka bir cihazda giriş yaparak devam edebilirsin.</p>
      <div style="display:grid;gap:10px"><button class="btn sync" type="button">Şimdi senkronla</button><button class="btn ghost blk" type="button">${IC.shield || ''} ${T('Engellenen kullanıcılar')}</button><button class="btn ghost out" type="button">${IC.logout} Çıkış yap</button><button class="btn red del" type="button">${IC.trash} Hesabımı sil</button></div>
      <p class="sub" style="font-size:12px;margin-top:12px">Hesabını silmek profilini, ilerlemeni, lig geçmişini ve takipleşmelerini sunucudan ve bu cihazdan kalıcı olarak siler.</p></div>`);
    const s = A().sheet(box);
    $('.sync', box).addEventListener('click', async () => { await pullOrPush(); await C.flushXp(); A().toast('Senkronlandı.'); });
    $('.blk', box).addEventListener('click', async () => { s.close(); await C.loadBlocks(); setTimeout(() => C.blockedSheet(), 60); });
    $('.out', box).addEventListener('click', () => { s.close(); setTimeout(() => A().logout(), 60); });
    $('.del', box).addEventListener('click', () => { s.close(); setTimeout(() => C.deleteAccount(), 60); });
  };
  C.deleteAccount = function () {
    A().confirmSheet('Hesabın silinsin mi?', 'Profilin, ilerlemen, lig geçmişin ve takipleşmelerin sunucudan ve bu cihazdan kalıcı olarak silinir. Geri alınamaz.', 'Sil', true, async () => {
      if (C.user) { const { error } = await C.client.functions.invoke('delete-account', { method: 'POST' }); if (error) return A().toast(C.errText(error)); }
      await C.signOut(); A().forgetAccount(); A().toast('Hesabın silindi.');
    });
  };

  /* ---------- Lig ve arkadaşlar ---------- */
  let leagueTab = 'league';
  function countdown() { const n = new Date(); const tr = new Date(n.getTime() + (n.getTimezoneOffset() + 180) * 60000); const d = (8 - tr.getDay()) % 7 || 7; const end = new Date(tr); end.setDate(tr.getDate() + d); end.setHours(0, 0, 0, 0); const ms = end - tr; const dd = Math.floor(ms / 864e5), hh = Math.floor(ms % 864e5 / 36e5); return dd ? `${dd} gün ${hh} saat` : `${hh} saat`; }
  async function rpc2(name, args, oldName, oldArgs) {
    let r = await C.client.rpc(name, args);
    if (r.error && isMissingFn(r.error) && oldName) r = await C.client.rpc(oldName, oldArgs);
    return r;
  }
  C.leagueView = async function (v) {
    const { h, $, $$, esc, IC } = A();
    const w = h(`<div class="wrap"><div class="kicker">CodLab</div><div class="h1">Lig</div><div class="lg-tabs segm" style="display:flex;margin-bottom:14px"><button data-t="league" type="button">Haftalık lig</button><button data-t="friends" type="button">Arkadaşlar</button><button data-t="find" type="button">Kişi bul</button></div><div class="lg-body"></div></div>`);
    v.appendChild(w);
    $$('.lg-tabs button', w).forEach(b => { b.classList.toggle('on', b.dataset.t === leagueTab); b.addEventListener('click', () => { leagueTab = b.dataset.t; A().go('league'); }); });
    const body = $('.lg-body', w);
    if (!C.available()) { body.innerHTML = `<div class="card empty">${UI.mascot('sad', 90)}<h3>Bulut bu ortamda kullanılamıyor</h3><p class="sub">Lig, uygulamanın yüklü sürümünde internetle çalışır.</p></div>`; return; }
    if (!C.user) {
      body.innerHTML = `<div class="card empty"><div class="q3d" style="margin:0 auto"></div><h3>Lige katıl</h3><p class="sub">Her hafta 30 kişilik bir grupta XP topla. SQL, HTML, CSS, JavaScript, Python ya da C#: hangi kursta çalışırsan çalış, XP’n sayılır. İlk 7 bir üst lige çıkar, son 5 düşer.</p><div class="tiers">${TIERS.map(([n, c]) => `<span style="--c:${c}">${esc(T(n))}</span>`).join('')}</div><button class="btn block join" type="button">Hesabım</button></div>`;
      A().quatro($('.q3d', body), { size: 140, mood: 'wink' });
      $('.join', body).addEventListener('click', C.accountSheet); return;
    }
    body.innerHTML = '<div class="running">…</div>';
    try {
      await C.loadBlocks();
      if (leagueTab === 'league') {
        await C.flushXp();
        let { data, error } = await C.client.rpc('league_standings');
        // Sunucuda profil satırı yoksa (ör. kayıt yarım kaldıysa) bir kez oluşturup tekrar dene
        if (error && /profile missing/i.test(error.message || '')) { try { await ensureProfile(); ({ data, error } = await C.client.rpc('league_standings')); } catch (e2) { error = e2; } }
        if (error) throw error;
        const me = data.find(x => x.is_me) || data[0]; const tier = TIERS[(me && me.tier) || 0]; const size = data.length;
        body.innerHTML = `<div class="lg-head" style="--c:${tier[1]}"><div class="lg-badge">${IC.trophy}</div><div><b>${esc(T(tier[0] + ' Ligi'))}</b><small>Hafta bitimine ${countdown()} · ${size} kişi</small></div></div>
          <div class="lg-list">${data.map((r, i) => { const zone = i < 7 && r.xp > 0 && r.tier < 5 ? 'up' : (size >= 10 && i >= size - 5 && r.tier > 0) ? 'down' : ''; return `${i === 7 ? '<div class="lg-sep up">Yükselme hattı</div>' : ''}${size >= 10 && i === size - 5 ? '<div class="lg-sep down">Düşme hattı</div>' : ''}${C.isBlocked(r.user_id) ? `<div class="lg-row ${zone}" style="cursor:default;opacity:.6"><span class="pos">${r.pos}</span>${UI.avatar(UI.defaultAvatar(), 40)}<span class="nm"><b>${esc(T('Engellenen kullanıcı'))}</b><small>&nbsp;</small></span><span class="xp">${r.xp} XP</span></div>` : `<button class="lg-row ${r.is_me ? 'me' : ''} ${zone}" data-u="${esc(r.username)}" data-id="${esc(r.user_id)}" type="button"><span class="pos">${r.pos}</span>${UI.avatar(r.avatar, 40)}<span class="nm"><b>${esc(r.display_name)}</b><small>@${esc(r.username)}</small></span><span class="xp">${r.xp} XP</span></button>`}`; }).join('')}</div>
          <p class="sub" style="font-size:12px;margin-top:12px">Lig XP’si sunucuda hesaplanır; günlük en fazla 1500 XP sayılır.</p>`;
        if (size < 5) {
          // Grup küçükken kendinle yarış: bu hafta ve geçen hafta (pazartesiden başlayarak)
          const S2 = A().S, dA = A().daysAgo, dow = (new Date().getDay() + 6) % 7; let now = 0, prev = 0;
          for (let k = 0; k <= dow; k++) now += S2.xpLog[dA(k)] || 0;
          for (let k = dow + 1; k <= dow + 7; k++) prev += S2.xpLog[dA(k)] || 0;
          const mx = Math.max(now, prev, 1);
          const yc = h(`<div class="card you-vs"><b>${esc(T('Grubun henüz küçük: kendinle yarış'))}</b><p class="sub" style="margin:4px 0 10px">${esc(T('Bu haftayı geçen haftaki senden ileri taşı.'))}</p>
            <div class="yv-row"><span>${esc(T('Geçen hafta'))}</span><div class="q-bar"><i style="width:${prev / mx * 100}%;background:var(--mute)"></i></div><b>${prev}</b></div>
            <div class="yv-row"><span>${esc(T('Bu hafta'))}</span><div class="q-bar"><i style="width:${now / mx * 100}%"></i></div><b>${now}</b></div>
            <p class="sub" style="margin:8px 0 0;font-size:13px">${esc(now > prev ? T('Geçen haftaki seni geçtin!') : T('Geçen haftaki seni geçmeye {n} XP kaldı.').replace('{n}', prev - now + 1))}</p></div>`);
          body.prepend(yc);
        }
      } else if (leagueTab === 'friends') {
        let { data, error } = await C.client.rpc('friends_week'); if (error) throw error; data = data.filter(r => !C.isBlocked(r.user_id));
        body.innerHTML = data.length <= 1 ? `<div class="card empty">${UI.mascot('think', 90)}<h3>Henüz kimseyi takip etmiyorsun</h3><p class="sub">“Kişi bul” sekmesinden kullanıcı adıyla arkadaşlarını ekle.</p></div>` : `<div class="lg-list">${data.map((r, i) => `<button class="lg-row ${r.is_me ? 'me' : ''}" data-u="${esc(r.username)}" data-id="${esc(r.user_id)}" type="button"><span class="pos">${i + 1}</span>${UI.avatar(r.avatar, 40)}<span class="nm"><b>${esc(r.display_name)}</b><small>@${esc(r.username)}${r.streak !== undefined ? ' · ' + T('seri') + ' ' + r.streak : ''}</small></span><span class="xp">${r.week_xp} XP</span></button>`).join('')}</div>`;
        const fl = await C.client.rpc('my_follow_lists');
        if (!fl.error) { const ers = fl.data.filter(x => x.kind === 'followers' && !C.isBlocked(x.id)); body.appendChild(h(`<div><div class="sec-title">Seni takip edenler · ${ers.length}</div><div class="lg-list">${ers.map(r => `<button class="lg-row" data-u="${esc(r.username)}" data-id="${esc(r.id)}" type="button">${UI.avatar(r.avatar, 36)}<span class="nm"><b>${esc(r.display_name)}</b><small>@${esc(r.username)}</small></span><span class="xp">${r.xp} XP</span></button>`).join('') || '<p class="sub">Henüz yok.</p>'}</div></div>`)); }
      } else {
        body.innerHTML = `<input class="search fq" placeholder="Kullanıcı adı ya da isim (en az 2 harf)" autocapitalize="off" spellcheck="false" aria-label="Kişi ara"><div class="lg-list fr" style="margin-top:12px"></div>`;
        let t = null;
        $('.fq', body).addEventListener('input', (e) => { clearTimeout(t); const q = e.target.value.trim(); t = setTimeout(async () => { if (q.length < 2) { $('.fr', body).innerHTML = ''; return; } const { data, error } = await C.client.rpc('find_people', { p_query: q }); if (error) { $('.fr', body).innerHTML = `<p class="sub">${esc(C.errText(error))}</p>`; return; } const list = data.filter(r => !C.isBlocked(r.id)); $('.fr', body).innerHTML = list.length ? list.map(r => `<button class="lg-row" data-u="${esc(r.username)}" data-id="${esc(r.id)}" type="button">${UI.avatar(r.avatar, 40)}<span class="nm"><b>${esc(r.display_name)}</b><small>@${esc(r.username)} · ${esc(T(TIERS[r.league_tier || 0][0]))}</small></span><span class="xp">${(r.is_following ?? r.i_follow) ? T('Takipte') : r.xp + ' XP'}</span></button>`).join('') : `<p class="sub">${T('Kimse bulunamadı.')}</p>`; }, 350); });
      }
      const AP = A().P;
      if (leagueTab !== 'league' && AP && AP.set && !AP.set.safetyOk) {
        // Google Play: sosyal özelliklerden önce internette güvenlik hatırlatması (küçük açılır pencere, bir kez)
        const sc = h(`<div class="safe-pop"><div class="sp-ic">${IC.shield || ''}</div><h3>${esc(T('İnternette güvende kal'))}</h3><ul><li>${esc(T('Gerçek adını, okulunu, adresini ya da telefonunu kimseyle paylaşma.'))}</li><li>${esc(T('Seni rahatsız eden birini profilinden engelle ya da bildir.'))}</li><li>${esc(T("CodLab'da mesajlaşma yoktur; seni başka bir uygulamaya çağıran olursa bir büyüğüne söyle."))}</li></ul><button class="btn block ok-safe" type="button">${esc(T('Anladım'))}</button></div>`);
        const sp = A().sheet(sc); $('.ok-safe', sc).addEventListener('click', () => { AP.set.safetyOk = true; A().save(); sp.close(); });
      }
      body.addEventListener('click', (e) => { const b = e.target.closest('.lg-row'); if (b && b.dataset.u) C.profileSheet(b.dataset.u, b.dataset.id); });
    } catch (e) {
      // Hesap sunucuda yoksa (silinmiş ya da oturum geçersiz) teknik mesaj yerine yeniden giriş öner
      if (C.sessionGone(e)) { body.innerHTML = `<div class="card empty">${UI.mascot('think', 80)}<h3>${esc(T('Oturumun sona erdi'))}</h3><p class="sub">${esc(T('Lige katılmak için hesabına yeniden giriş yap. İlerlemen bu cihazda duruyor.'))}</p><button class="btn small rt" type="button">${esc(T('Yeniden giriş yap'))}</button></div>`; $('.rt', body).addEventListener('click', () => A().logout()); return; }
      body.innerHTML = `<div class="card empty">${UI.mascot('sad', 80)}<p class="sub">${esc(C.errText(e))}</p><button class="btn small ghost rt" type="button">Tekrar dene</button></div>`; $('.rt', body).addEventListener('click', () => A().go('league'));
    }
  };
  C.profileSheet = async function (username, id) {
    const { h, $, esc } = A();
    let { data, error } = await C.client.rpc('profile_card', { p_username: username });
    if (error && isMissingFn(error) && id) ({ data, error } = await C.client.rpc('get_profile', { p_user: id }));
    const p = Array.isArray(data) ? data[0] : data;
    if (error || !p) return A().toast(error ? C.errText(error) : 'Profil bulunamadı.');
    const following = p.is_following ?? p.i_follow, isMe = p.is_me ?? (C.user && p.id === C.user.id); const blocked = C.isBlocked(p.id);
    const tier = TIERS[p.league_tier || 0]; const joined = new Date(p.created_at).toLocaleDateString({ tr: 'tr-TR', en: 'en-GB', de: 'de-DE' }[SQ.lang] || 'tr-TR', { month: 'long', year: 'numeric' });
    const tx = p.track_xp || {}; const TR = A().TRACK;
    const box = h(`<div style="text-align:center">${UI.avatar(p.avatar, 92)}<h2 style="margin:8px 0 0">${esc(p.display_name)}</h2><div class="mute">@${esc(p.username)}${p.follows_me ? ' · ' + T('seni takip ediyor') : ''}</div>
      <div class="track-xp">${A().TRACK_IDS.map(k => `<div style="--c:${TR(k).color}"><b>${tx[k] || 0}</b><small>${esc(TR(k).name)}</small></div>`).join('')}</div>
      <div class="stats" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:6px"><div class="card"><div><b>${p.xp}</b><span>XP</span></div></div><div class="card"><div><b>${p.week_xp ?? '—'}</b><span>bu hafta</span></div></div><div class="card"><div><b>${p.streak}</b><span>seri</span></div></div><div class="card"><div><b style="color:${tier[1]}">${esc(T(tier[0]))}</b><span>lig</span></div></div><div class="card"><div><b>${p.followers}</b><span>takipçi</span></div></div><div class="card"><div><b>${p.following}</b><span>takip</span></div></div></div>
      <p class="sub" style="font-size:13px">Katılım: ${esc(joined)}</p>${isMe ? '' : `${blocked ? '' : `<button class="btn block fw ${following ? 'ghost' : ''}" type="button">${following ? 'Takibi bırak' : 'Takip et'}</button>`}<div style="display:flex;gap:8px;margin-top:10px"><button class="btn small ghost bk" type="button" style="flex:1">${esc(T(blocked ? 'Engeli kaldır' : 'Engelle'))}</button><button class="btn small ghost rp" type="button" style="flex:1">${esc(T('Bildir'))}</button></div>`}</div>`);
    const s = A().sheet(box);
    const fw = $('.fw', box);
    const bk = $('.bk', box), rp = $('.rp', box);
    bk && bk.addEventListener('click', () => { if (blocked) { C.setBlocked(p.id, false).then(() => { s.close(); A().toast(T('Engel kaldırıldı.')); setTimeout(() => A().go('league'), 60); }); return; } A().confirmSheet(T('Engellensin mi?'), T('Bu kişi aramalarda ve arkadaş listende görünmez, seni takip edemez; varsa takipleşmeniz kaldırılır. İstediğin zaman Hesabım > Engellenen kullanıcılar bölümünden kaldırabilirsin.'), T('Engelle'), true, async () => { await C.setBlocked(p.id, true); s.close(); A().toast(T('Kullanıcı engellendi.')); setTimeout(() => A().go('league'), 60); }); });
    rp && rp.addEventListener('click', () => { s.close(); setTimeout(() => C.reportSheet(p), 80); });
    fw && fw.addEventListener('click', async () => {
      fw.disabled = true;
      const r = following ? await C.client.from('follows').delete().eq('follower', C.user.id).eq('followee', p.id) : await C.client.from('follows').insert({ follower: C.user.id, followee: p.id });
      if (r.error) { A().toast(C.errText(r.error)); fw.disabled = false; return; }
      A().sndOk(); s.close(); A().toast(following ? 'Takip bırakıldı.' : 'Takip ediliyor!'); setTimeout(() => A().go('league'), 60);
    });
  };

  /* ---------- Moderasyon: engelle ve bildir (Google Play UGC politikası) ----------
     Sunucu tabloları (blocks, reports) yoksa engelleme cihazda tutulur, bildirim kuyruğa alınır ve
     sunucu hazır olduğunda gönderilir. */
  const isMissingTbl = (e) => e && /PGRST205|42P01|relation .* does not exist|Could not find the table/i.test((e.message || '') + ' ' + (e.code || ''));
  const bkKey = () => 'CodLab_blocks_' + (C.user ? C.user.id : 'x');
  const rqKey = 'CodLab_report_queue';
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  C.blocked = new Set();
  C.loadBlocks = async function () {
    C.blocked = new Set(lsGet(bkKey(), []));
    if (!C.user) return C.blocked;
    try {
      const { data, error } = await C.client.from('blocks').select('blocked');
      if (!error && data) { data.forEach(r => C.blocked.add(r.blocked)); lsSet(bkKey(), [...C.blocked]); }
      // Cihazda bekleyen engellemeleri sunucuya taşı
      if (!error) { const srv = new Set((data || []).map(r => r.blocked)); for (const id of C.blocked) if (!srv.has(id)) await C.client.from('blocks').insert({ blocker: C.user.id, blocked: id }); }
    } catch (e) { }
    C.flushReports();
    return C.blocked;
  };
  C.isBlocked = (id) => !!id && C.blocked.has(id);
  C.setBlocked = async function (id, on) {
    if (!C.user || !id) return false;
    if (on) C.blocked.add(id); else C.blocked.delete(id);
    lsSet(bkKey(), [...C.blocked]);
    try {
      const r = on ? await C.client.from('blocks').insert({ blocker: C.user.id, blocked: id }) : await C.client.from('blocks').delete().eq('blocker', C.user.id).eq('blocked', id);
      if (on) { await C.client.from('follows').delete().eq('follower', C.user.id).eq('followee', id); }
      if (r.error && !isMissingTbl(r.error) && !/duplicate key/i.test(r.error.message || '')) A().toast(C.errText(r.error));
    } catch (e) { }
    return true;
  };
  C.flushReports = async function () {
    const q = lsGet(rqKey, []); if (!q.length || !C.user) return;
    const rest = [];
    for (const it of q) {
      if (it.reporter !== C.user.id) { rest.push(it); continue; }
      const { error } = await C.client.from('reports').insert({ reporter: it.reporter, target: it.target, reason: it.reason, note: it.note || null });
      if (error && (isMissingTbl(error) || /fetch/i.test(error.message || ''))) rest.push(it);
    }
    lsSet(rqKey, rest);
  };
  C.reportSheet = function (p) {
    const { h, $, $$, esc } = A();
    const R = [['name', 'Uygunsuz ad ya da kullanıcı adı'], ['harass', 'Taciz, hakaret ya da nefret söylemi'], ['cheat', 'Ligde hile'], ['spam', 'Spam ya da sahte hesap'], ['other', 'Diğer']];
    const box = h(`<div><h3 style="margin:0 0 4px">${esc(T('Kullanıcıyı bildir'))}</h3><p class="sub" style="margin:0 0 10px">@${esc(p.username)} · ${esc(T('Bildirimler gizlidir; karşı taraf kimin bildirdiğini görmez.'))}</p>
      <div class="rp-list" role="radiogroup">${R.map(([k, t], i) => `<label class="ck"><input type="radio" name="rp" value="${k}" ${i ? '' : 'checked'}><span>${esc(T(t))}</span></label>`).join('')}</div>
      <label class="fl" style="margin-top:8px">${esc(T('Açıklama (isteğe bağlı)'))}<textarea class="rp-note" maxlength="500" rows="3" style="width:100%;resize:vertical"></textarea></label>
      <label class="ck" style="margin-top:6px"><input type="checkbox" class="rp-block" checked><span>${esc(T('Bu kullanıcıyı ayrıca engelle'))}</span></label>
      <button class="btn block red go" type="button" style="margin-top:10px">${esc(T('Bildir'))}</button></div>`);
    const s = A().sheet(box);
    $('.go', box).addEventListener('click', async () => {
      const b = $('.go', box); b.disabled = true;
      const reason = ($$('input[name=rp]', box).find(x => x.checked) || {}).value || 'other';
      const note = $('.rp-note', box).value.trim().slice(0, 500);
      const item = { reporter: C.user.id, target: p.id, reason, note, at: Date.now() };
      let queued = false;
      try {
        const { error } = await C.client.from('reports').insert({ reporter: item.reporter, target: item.target, reason, note: note || null });
        if (error) { if (/too_many_reports/i.test(error.message || '')) { A().toast(T('Bu kullanıcıyı bugün zaten bildirdin.')); b.disabled = false; return; } if (isMissingTbl(error) || /fetch/i.test(error.message || '')) queued = true; else { A().toast(C.errText(error)); b.disabled = false; return; } }
      } catch (e) { queued = true; }
      if (queued) { const q = lsGet(rqKey, []); q.push(item); lsSet(rqKey, q.slice(-50)); }
      if ($('.rp-block', box).checked) await C.setBlocked(p.id, true);
      s.close();
      A().toast(queued ? T('Bildirimin kaydedildi; sunucuya bağlanınca gönderilecek.') : T('Teşekkürler, bildirimin alındı. En geç 7 gün içinde incelenecek.'));
      setTimeout(() => A().go('league'), 60);
    });
  };
  C.blockedSheet = async function () {
    const { h, $, esc } = A();
    let rows = [];
    try { const { data, error } = await C.client.rpc('my_blocks'); if (!error && data) rows = data; } catch (e) { }
    if (!rows.length && C.blocked.size) rows = [...C.blocked].map(id => ({ id, username: '', display_name: T('Engellenen kullanıcı'), avatar: null }));
    const box = h(`<div><h3 style="margin:0 0 8px">${esc(T('Engellenen kullanıcılar'))}</h3><div class="lg-list">${rows.map(r => `<div class="lg-row" style="cursor:default">${UI.avatar(r.avatar || UI.defaultAvatar(), 36)}<span class="nm"><b>${esc(r.display_name || '')}</b><small>${r.username ? '@' + esc(r.username) : ''}</small></span><button class="btn small ghost ub" data-id="${esc(r.id)}" type="button">${esc(T('Engeli kaldır'))}</button></div>`).join('') || `<p class="sub">${esc(T('Kimseyi engellemedin.'))}</p>`}</div></div>`);
    const s = A().sheet(box);
    box.addEventListener('click', async (e) => { const b = e.target.closest('.ub'); if (!b) return; b.disabled = true; await C.setBlocked(b.dataset.id, false); b.closest('.lg-row').remove(); A().toast(T('Engel kaldırıldı.')); });
  };
  C.TIERS = TIERS;
})(window);
