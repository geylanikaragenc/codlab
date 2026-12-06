/* Sertifika doğrulama sayfası: kodu herkese açık verify_certificate RPC'si ile sorar. Yalnızca ad, dil ve tarih döner. */
(function () {
  'use strict';
  const qs = new URLSearchParams(location.search);
  const L = (qs.get('lang') || (navigator.language || 'tr')).slice(0, 2);
  const lang = ['tr', 'en', 'de'].includes(L) ? L : 'en';
  const T = {
    tr: { t: 'Sertifika doğrulama', d: 'QuaTro Codlab belgesindeki 10 karakterlik doğrulama kodunu gir.', b: 'Doğrula', ok: 'Geçerli belge', no: 'Bu kodla bir belge bulunamadı.', err: 'Sunucuya ulaşılamadı. Biraz sonra yeniden dene.', who: 'Ad', tr: 'Dil yolu', at: 'Veriliş tarihi', n: 'Bu belge uygulama içi bir başarı belgesidir; resmî bir sertifika değildir.', loc: 'tr-TR' },
    en: { t: 'Certificate check', d: 'Enter the 10-character verification code from the QuaTro Codlab certificate.', b: 'Check', ok: 'Valid certificate', no: 'No certificate was found with this code.', err: 'Could not reach the server. Try again later.', who: 'Name', tr: 'Track', at: 'Issued on', n: 'This is an in-app achievement certificate, not an official qualification.', loc: 'en-GB' },
    de: { t: 'Zertifikat prüfen', d: 'Gib den 10-stelligen Prüfcode aus dem QuaTro-Codlab-Zertifikat ein.', b: 'Prüfen', ok: 'Gültiges Zertifikat', no: 'Zu diesem Code wurde kein Zertifikat gefunden.', err: 'Server nicht erreichbar. Versuche es später erneut.', who: 'Name', tr: 'Kurs', at: 'Ausgestellt am', n: 'Dies ist eine App-interne Erfolgsurkunde, kein offizielles Zertifikat.', loc: 'de-DE' }
  }[lang];
  const NAMES = { sql: 'SQL', html: 'HTML', css: 'CSS', javascript: 'JavaScript', python: 'Python', csharp: 'C#' };
  const $ = (id) => document.getElementById(id);
  document.documentElement.lang = lang; document.title = T.t + ' – QuaTro Codlab';
  $('t').textContent = T.t; $('d').textContent = T.d; $('b').textContent = T.b; $('n').textContent = T.n;
  const r = $('r');
  const show = (cls, nodes) => { r.hidden = false; r.className = 'res ' + cls; r.replaceChildren(...nodes); };
  const line = (k, v) => { const p = document.createElement('div'); p.append(k + ': '); const b = document.createElement('b'); b.textContent = v; p.append(b); return p; };
  async function check(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    $('c').value = code; if (code.length !== 10) return show('bad', [document.createTextNode(T.no)]);
    const C = window.SQLLAB_CONFIG || {};
    try {
      const res = await fetch(C.supabaseUrl + '/rest/v1/rpc/verify_certificate', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.supabaseKey, Authorization: 'Bearer ' + C.supabaseKey }, body: JSON.stringify({ p_code: code }) });
      if (!res.ok) throw new Error(res.status);
      const rows = await res.json(); const x = rows && rows[0];
      if (!x) return show('bad', [document.createTextNode(T.no)]);
      const h = document.createElement('h2'); h.style.margin = '0 0 6px'; h.textContent = '✓ ' + T.ok;
      show('ok', [h, line(T.who, x.display_name), line(T.tr, NAMES[x.track] || x.track), line(T.at, new Date(x.issued_at).toLocaleDateString(T.loc, { day: 'numeric', month: 'long', year: 'numeric' }))]);
    } catch (e) { show('bad', [document.createTextNode(T.err)]); }
  }
  $('f').addEventListener('submit', (e) => { e.preventDefault(); check($('c').value); });
  if (qs.get('c')) check(qs.get('c'));
})();
