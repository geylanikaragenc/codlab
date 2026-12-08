/* Ortak arayüz yardımcıları: simgeler, Quatro maskotu, avatar, konfeti, kod renklendirme */
(function (G) {
  'use strict';
  const U = G.UI = {};
  const esc = U.esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.$ = (s, el = document) => el.querySelector(s);
  U.$$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  U.h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  U.shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const sv = (p, vb = '0 0 24 24') => `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const sf = (p, vb = '0 0 24 24') => `<svg viewBox="${vb}" fill="currentColor" aria-hidden="true">${p}</svg>`;
  U.IC = {
    // ödül sistemi: seri = sinyal, enerji = pil hücresi, çip = para birimi
    flame: sv('<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>'),
    pulse: sv('<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>'),
    bolt: sf('<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>'),
    heart: sv('<rect x="2.5" y="7" width="17" height="10" rx="2.5"/><path d="M21.5 10.5v3"/><path d="M6 10v4M9.5 10v4M13 10v4" stroke-width="2.6"/>'),
    energy: sv('<rect x="2.5" y="7" width="17" height="10" rx="2.5"/><path d="M21.5 10.5v3"/><path d="M6 10v4M9.5 10v4M13 10v4" stroke-width="2.6"/>'),
    gem: sv('<rect x="6" y="6" width="12" height="12" rx="2.5"/><path d="M9.5 2.5v3.5M14.5 2.5v3.5M9.5 18v3.5M14.5 18v3.5M2.5 9.5H6M2.5 14.5H6M18 9.5h3.5M18 14.5h3.5"/><rect x="9.5" y="9.5" width="5" height="5" rx="1" fill="currentColor" stroke="none"/>'),
    chip: sv('<rect x="6" y="6" width="12" height="12" rx="2.5"/><path d="M9.5 2.5v3.5M14.5 2.5v3.5M9.5 18v3.5M14.5 18v3.5M2.5 9.5H6M2.5 14.5H6M18 9.5h3.5M18 14.5h3.5"/><rect x="9.5" y="9.5" width="5" height="5" rx="1" fill="currentColor" stroke="none"/>'),
    ice: sv('<path d="M12 2v20M4 6.5l16 11M20 6.5l-16 11"/><path d="M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5"/>'),
    x: sv('<path d="M6 6l12 12M18 6 6 18"/>'),
    back: sv('<path d="M15 5l-7 7 7 7"/>'),
    next: sv('<path d="M9 5l7 7-7 7"/>'),
    home: sv('<path d="M3 11 12 4l9 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>'),
    learn: sv('<path d="M4 6h7v13H4zM13 6h7v13h-7z"/><path d="M7 10h1M16 10h1M7 14h1M16 14h1"/>'),
    route: sv('<circle cx="6" cy="5" r="2.2"/><circle cx="18" cy="12" r="2.2"/><circle cx="6" cy="19" r="2.2"/><path d="M8 5h6a4 4 0 0 1 0 7H10a4 4 0 0 0 0 7h-2"/>'),
    flag: sv('<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>'),
    term: sv('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9l3 3-3 3M12 15h5"/>'),
    robot: sv('<rect x="4" y="8" width="16" height="12" rx="4"/><path d="M12 8V4.5"/><circle cx="12" cy="3.5" r="1.2"/><circle cx="9" cy="13.5" r="1.3"/><circle cx="15" cy="13.5" r="1.3"/><path d="M9.5 17h5M2 12.5v3M22 12.5v3"/>'),
    user: sv('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
    users: sv('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.6-5.5 6.5-5.5s5.5 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.8 3 2.5 3.5 5.2"/>'),
    lock: sv('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    check: sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    chev: sv('<path d="M6 9l6 6 6-6"/>'),
    plus: sv('<path d="M12 5v14M5 12h14"/>'),
    star: sf('<path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.5l1.3-6.6L2.5 9.3l6.6-.8z"/>'),
    play: sf('<path d="M7 4.5v15l13-7.5z"/>'),
    table: sv('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/>'),
    book: sv('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h13"/>'),
    reset: sv('<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.7"/><path d="M4 4v4.7h4.7"/>'),
    crown: sf('<path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z"/>'),
    map: sv('<path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4z"/><path d="M9 4v13M15 6.5v13"/>'),
    compass: sv('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'),
    money: sv('<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>'),
    door: sv('<path d="M5 21V4.5L14 3v18"/><path d="M14 5h5v16M3 21h18"/><circle cx="11" cy="12.5" r=".6" fill="currentColor"/>'),
    bug: sv('<rect x="7" y="8" width="10" height="12" rx="5"/><path d="M12 8v12M7 12H3M21 12h-4M7 17l-3 2M17 17l3 2M8.5 8 7 5M15.5 8 17 5"/>'),
    scale: sv('<path d="M12 3v18M7 21h10M4 7h16"/><path d="M4 7l-2.5 6a3 3 0 0 0 5 0L4 7zM20 7l-2.5 6a3 3 0 0 0 5 0L20 7z"/>'),
    key: sv('<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2"/>'),
    refresh: sv('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'),
    save: sv('<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>'),
    gloss: sv('<path d="M4 19V5a2 2 0 0 1 2-2h12v14H6a2 2 0 0 0-2 2zm0 0a2 2 0 0 0 2 2h12"/><path d="M9 7h6M9 10.5h4"/>'),
    share: sv('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>'),
    bell: sv('<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>'),
    speaker: sv('<path d="M11 5L6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>'),
        shield: sv('<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
    trophy: sv('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8 21h8M9.5 17h5"/>'),
    target: sv('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'),
    chest: sv('<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M3 13h18M5 9V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v2"/><rect x="10" y="11.5" width="4" height="3.5" rx="1"/>'),
    edit: sv('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
    download: sv('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
    upload: sv('<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>'),
    copy: sv('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
    gear: sv('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>'),
    bulb: sv('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'),
    eye: sv('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    wand: sv('<path d="M4 20 15 9M14 4v2M19 9h2M17.5 5.5 19 4M13 9l2 2"/>'),
    shuffle: sv('<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>'),
    graph: sv('<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v6.5c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V5.5M4.5 12v6.5c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V12"/>'),
    db: sv('<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v6.5c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V5.5M4.5 12v6.5c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V12"/>'),
    cert: sv('<rect x="3" y="4" width="18" height="12" rx="2"/><circle cx="12" cy="17" r="3"/><path d="M10 19.5V23l2-1 2 1v-3.5M7 8h10M7 11h6"/>'),
    calendar: sv('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    school: sv('<path d="M3 21h18M5 21V10l7-5 7 5v11M10 21v-5h4v5"/>'),
    logout: sv('<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>'),
    login: sv('<path d="M9 4H5v16h4M14 8l4 4-4 4M18 12H7"/>'),
    trash: sv('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
    mail: sv('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/>'),
    cloud: sv('<path d="M7 18a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.6 1.5A4 4 0 0 1 17.5 18z"/>'),
    code: sv('<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>'),
    html: sv('<path d="M4 3l1.5 16L12 21l6.5-2L20 3z"/><path d="M15.5 7.5h-7l.3 3.5h6.4l-.5 5L12 17l-2.7-1-.2-2"/>'),
    css: sv('<path d="M4 3l1.5 16L12 21l6.5-2L20 3z"/><path d="M8.5 7.5h7l-.3 3.5H9l.3 3h5.6l-.4 2L12 17l-2.6-.9"/>'),
    js: sv('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M10.5 8v6.5a2 2 0 0 1-3.5 1.3M17 9.2c-.4-.8-1.2-1.2-2-1.2-1.1 0-2 .7-2 1.7 0 2.3 4 1.4 4 3.8 0 1.1-1 1.9-2.2 1.9-1 0-1.8-.5-2.2-1.3"/>'),
    cs: sv('<path d="M12 2.5l8.5 4.8v9.4L12 21.5l-8.5-4.8V7.3z"/><path d="M13.5 9.3a3.3 3.3 0 1 0 0 5.4"/><path d="M15.5 10.5v3M17.5 10.5v3M14.8 11.3h3.4M14.8 12.7h3.4"/>'),
    py: sv('<path d="M12 3c-4 0-4 1.7-4 3v2h4.5v1H6c-2 0-3 1.5-3 4s1 4 3 4h2v-2.5c0-1.5 1-2.5 2.5-2.5h4.5c1.4 0 2.5-1 2.5-2.5V6c0-1.5-1.5-3-6-3z"/><path d="M12 21c4 0 4-1.7 4-3v-2h-4.5v-1H18c2 0 3-1.5 3-4"/><circle cx="10" cy="5.6" r=".8" fill="currentColor"/><circle cx="14" cy="18.4" r=".8" fill="currentColor"/>'),
    sparkle: sv('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>'),
    rocket: sv('<path d="M5 15c-1.5 1.5-2 4-2 6 2 0 4.5-.5 6-2"/><path d="M9 15l-3-3c1-4 4.5-8.5 12-9-.5 7.5-5 11-9 12z"/><circle cx="14.5" cy="9.5" r="1.8"/>'),
    puzzle: sv('<path d="M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4H4v-4a2 2 0 1 0 0-4z"/>'),
    globe: sv('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>'),
    sort: sv('<path d="M7 4v16M4 7l3-3 3 3M17 20V4M14 17l3 3 3-3"/>'),
    out: sv('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h6M7 13h10M7 17h4"/>')
  };
  U.LAB_ICON = { kesif: U.IC.map, kayip: U.IC.compass, adalet: U.IC.scale, bordro: U.IC.money, gece: U.IC.door, sqli: U.IC.bug, not: U.IC.school, morfin: U.IC.shield, sirinleme: U.IC.money, overbook: U.IC.door, villa: U.IC.home };

  /* Maskot: "Quatro" – ekran yüzlü, havada süzülen küçük küp robot.
     Hafif 2B sürüm; animasyonlu 3B sürümü quatro3d.js çizer. */
  let qid = 0;
  U.mascot = function (mood, size) {
    size = size || 120; mood = mood || 'happy'; const id = 'q' + (++qid);
    const C = '#5ef2ff';
    let eyes;
    switch (mood) {
      case 'sad': eyes = `<path d="M43 56q5.5-5 11 0M66 56q5.5-5 11 0" stroke="${C}" stroke-width="4.2" fill="none" stroke-linecap="round" transform="rotate(180 60 56) translate(0 -2)"/>`; break;
      case 'wink': eyes = `<rect x="44" y="49" width="9" height="13" rx="4.5" fill="${C}"/><path d="M66 57q5.5-6 11 0" stroke="${C}" stroke-width="4.2" fill="none" stroke-linecap="round"/>`; break;
      case 'think': eyes = `<rect x="44" y="52" width="9" height="9" rx="4.5" fill="${C}"/><rect x="67" y="49" width="9" height="12" rx="4.5" fill="${C}"/>`; break;
      case 'cheer': eyes = `<path d="M43 58q5.5-8 11 0M66 58q5.5-8 11 0" stroke="${C}" stroke-width="4.2" fill="none" stroke-linecap="round"/>`; break;
      default: eyes = `<rect x="44" y="48" width="9" height="14" rx="4.5" fill="${C}"/><rect x="67" y="48" width="9" height="14" rx="4.5" fill="${C}"/><rect x="46" y="50" width="3" height="4" rx="1.5" fill="#fff" opacity=".85"/><rect x="69" y="50" width="3" height="4" rx="1.5" fill="#fff" opacity=".85"/>`;
    }
    const mouth = mood === 'sad' ? `<path d="M54 74q6-4 12 0" stroke="${C}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`
      : mood === 'think' ? `<path d="M55 72h10" stroke="${C}" stroke-width="3.4" stroke-linecap="round"/>`
      : `<path d="M52 69q8 7 16 0" stroke="${C}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
    const extra = mood === 'think' ? `<g fill="#ffb020"><circle cx="98" cy="20" r="3"/><circle cx="106" cy="13" r="2.2"/><circle cx="112" cy="7" r="1.6"/></g>` : mood === 'cheer' ? `<g stroke="#ffb020" stroke-width="3" stroke-linecap="round"><path d="M14 22l5 4M10 34h6M106 22l-5 4M110 34h-6"/></g>` : '';
    return `<svg width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true" class="mascot ${mood}">
      <defs><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a80ff"/><stop offset="1" stop-color="#5a3ae6"/></linearGradient>
      <radialGradient id="${id}g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5ef2ff" stop-opacity=".75"/><stop offset="1" stop-color="#5ef2ff" stop-opacity="0"/></radialGradient></defs>
      <ellipse cx="60" cy="114" rx="22" ry="3.2" fill="#000" opacity=".22"/>
      <g class="mq-body">
        <g fill="#4b2fcf"><rect x="45" y="90" width="9" height="15" rx="4"/><rect x="66" y="90" width="9" height="15" rx="4"/></g>
        <g fill="url(#${id}b)"><rect x="40" y="102" width="17" height="8" rx="4"/><rect x="63" y="102" width="17" height="8" rx="4"/></g>
        <g transform="rotate(10 32 66)"><rect x="28" y="64" width="8" height="24" rx="4" fill="#4b2fcf"/><circle cx="32" cy="90" r="5.5" fill="url(#${id}b)"/></g>
        <g transform="rotate(-10 88 66)"><rect x="84" y="64" width="8" height="24" rx="4" fill="#4b2fcf"/><circle cx="88" cy="90" r="5.5" fill="url(#${id}b)"/></g>
        <rect x="55" y="56" width="10" height="8" rx="2" fill="#2a2350"/>
        <rect x="37" y="61" width="46" height="32" rx="11" fill="url(#${id}b)"/>
        <rect x="47" y="69" width="26" height="13" rx="4" fill="#0b0e1a"/><circle cx="53" cy="75.5" r="2.8" fill="#5ef2ff"/><rect x="59" y="72" width="2.4" height="7" rx="1" fill="#ffb020"/><rect x="63" y="72" width="2.4" height="7" rx="1" fill="#7c5cff"/><rect x="67" y="72" width="2.4" height="7" rx="1" fill="#5ef2ff"/>
        <g transform="translate(24 -1) scale(.6)">
        <path d="M60 30V17" stroke="#7f63ff" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="13" r="5.5" fill="#ffb020"/><circle cx="58.3" cy="11.3" r="1.8" fill="#fff" opacity=".8"/>
        <rect x="14" y="52" width="9" height="20" rx="4.5" fill="#4b2fcf"/><rect x="97" y="52" width="9" height="20" rx="4.5" fill="#4b2fcf"/>
        <rect x="21" y="28" width="78" height="70" rx="22" fill="url(#${id}b)"/>
        <path d="M33 31h54a18 18 0 0 1 10 3" stroke="#c9bcff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/>
        <rect x="31" y="40" width="58" height="44" rx="14" fill="#0b0e1a"/>
        <rect x="31" y="40" width="58" height="44" rx="14" fill="none" stroke="#2c2272" stroke-width="2"/>
        ${eyes}${mouth}
        </g>
      </g>${extra}
    </svg>`;
  };
  U.MASCOT_NAME = 'Quatro';

  /* Avatar oluşturucu (v2): her öğenin kendi bölgesi var, katmanlar çakışmaz.
     Baş: merkez (50,47), saç çizgisi y≤35, kaşlar y≈39, gözler y=47, ağız y=57, boyun 62–76, omuzlar 74+ */
  U.AV = {
    bg: ['#7c5cff', '#22d3ee', '#ff7a45', '#ffd43b', '#4d8dff', '#f472b6', '#34d399', '#1f2433'],
    skin: ['#ffe0c7', '#f3c29b', '#d9a066', '#a8693f', '#6b4226'],
    hair: ['none', 'short', 'side', 'long', 'bun', 'curly', 'buzz', 'hood'],
    hairC: ['#1b1b24', '#5a3a22', '#c9893d', '#e8e2d0', '#d0442e', '#7c5cff'],
    acc: ['none', 'glasses', 'round', 'shades', 'headset', 'cap', 'mask'],
    face: ['smile', 'grin', 'calm', 'wink'],
    outfit: ['tshirt', 'hoodie', 'suit', 'coat', 'cardigan', 'uniform'],
    beard: ['none', 'stubble', 'full'],
    outfitN: { tshirt: 'Tişört', hoodie: 'Kapüşonlu', suit: 'Takım elbise', coat: 'Önlük', cardigan: 'Hırka', uniform: 'Üniforma' },
    beardN: { none: 'Yok', stubble: 'Kirli sakal', full: 'Sakal' },
    hairN: { none: 'Yok', short: 'Kısa', side: 'Yana taralı', long: 'Uzun', bun: 'Topuz', curly: 'Kıvırcık', buzz: 'Çok kısa', hood: 'Kapüşon' },
    accN: { none: 'Yok', glasses: 'Gözlük', round: 'Yuvarlak gözlük', shades: 'Güneş gözlüğü', headset: 'Kulaklık', cap: 'Şapka', mask: 'Maske' },
    faceN: { smile: 'Gülümseme', grin: 'Kahkaha', calm: 'Sakin', wink: 'Göz kırpma' }
  };
  /* v3: 3B "oyuncak" avatar. Seçenek kataloğu src/avatar3d.src.js içindeki OPTS ile birebir aynı tutulur. */
  U.AV3 = {
    bg: ['#7c5cff', '#22d3ee', '#ff7a45', '#ffd43b', '#4d8dff', '#f472b6', '#34d399', '#1f2433'],
    skin: ['#ffe3cc', '#f5c7a1', '#dea877', '#b07548', '#7a4a2b'],
    hair: ['none', 'short', 'side', 'long', 'bun', 'curly', 'buzz', 'spiky', 'ponytail', 'mohawk'],
    hairC: ['#1f1b24', '#5a3a22', '#c9893d', '#ece4cf', '#d0442e', '#7c5cff', '#2b6cff', '#ff7ab6'],
    eyeC: ['#3b2a1e', '#2d6cdf', '#2fa36b', '#8a5a2b', '#6a6f7d', '#8b5cf6'],
    eyes: ['round', 'happy', 'sleepy', 'big'],
    brows: ['soft', 'bold', 'raised', 'focused'],
    face: ['smile', 'grin', 'calm', 'wink', 'oh'],
    beard: ['none', 'stubble', 'full'],
    outfit: ['tshirt', 'hoodie', 'sweater', 'suit', 'coat', 'cardigan', 'uniform', 'xmas', 'astro', 'hacker'],
    outfitC: ['#7c5cff', '#22d3ee', '#ff7a45', '#ffd43b', '#34d399', '#f472b6', '#2a3042', '#eef0f6'],
    acc: ['none', 'glasses', 'round', 'shades', 'headset', 'mask', 'scarf', 'vr'],
    hat: ['none', 'cap', 'beanie', 'hood', 'crown', 'santa', 'party', 'grad', 'wizard'],
    N: {
      hair: { none: 'Yok', short: 'Kısa', side: 'Yana taralı', long: 'Uzun', bun: 'Topuz', curly: 'Kıvırcık', buzz: 'Çok kısa', spiky: 'Dikenli', ponytail: 'At kuyruğu', mohawk: 'Mohikan' },
      eyes: { round: 'Yuvarlak', happy: 'Mutlu', sleepy: 'Uykulu', big: 'İri' },
      brows: { soft: 'Yumuşak', bold: 'Kalın', raised: 'Kalkık', focused: 'Odaklı' },
      face: { smile: 'Gülümseme', grin: 'Kahkaha', calm: 'Sakin', wink: 'Göz kırpma', oh: 'Şaşkın' },
      beard: { none: 'Yok', stubble: 'Kirli sakal', full: 'Sakal' },
      outfit: { tshirt: 'Tişört', hoodie: 'Kapüşonlu', sweater: 'Kazak', suit: 'Takım', coat: 'Önlük', cardigan: 'Hırka', uniform: 'Üniforma', xmas: 'Noel kazağı', astro: 'Astronot', hacker: 'Hacker' },
      acc: { none: 'Yok', glasses: 'Gözlük', round: 'Yuvarlak gözlük', shades: 'Güneş gözlüğü', headset: 'Kulaklık', mask: 'Maske', scarf: 'Atkı', vr: 'VR gözlüğü' },
      hat: { none: 'Yok', cap: 'Şapka', beanie: 'Bere', hood: 'Kapüşon', crown: 'Taç', santa: 'Noel şapkası', party: 'Parti şapkası', grad: 'Mezuniyet kepi', wizard: 'Büyücü şapkası' }
    }
  };
  U.defaultAvatar = () => ({ v: 3, bg: 0, skin: 1, hair: 'short', hairC: 0, eyeC: 0, eyes: 'round', brows: 'soft', face: 'smile', beard: 'none', outfit: 'tshirt', outfitC: 0, acc: 'none', hat: 'none' });
  // Eski (v2) kayıtları yeni şemaya taşır; bilinmeyen değerler varsayılana döner
  U.avNorm = function (a) {
    a = Object.assign({}, a || {}); const V = U.AV3;
    if (a.acc === 'cap') { a.hat = 'cap'; a.acc = 'none'; }
    if (a.hair === 'hood') { a.hat = 'hood'; a.hair = 'short'; }
    const o = Object.assign(U.defaultAvatar(), a);
    Object.keys(U.defaultAvatar()).forEach(k => { if (k === 'v') return; if (typeof U.defaultAvatar()[k] === 'number') o[k] = Math.max(0, Math.min(V[k].length - 1, +o[k] || 0)); else if (!V[k].includes(o[k])) o[k] = U.defaultAvatar()[k]; });
    o.v = 3; return o;
  };
  const AVK = ['skin', 'hair', 'hairC', 'eyeC', 'eyes', 'brows', 'face', 'beard', 'outfit', 'outfitC', 'acc', 'hat'];
  const avKey = (a, px) => { const n = U.avNorm(a); return AVK.map(k => n[k]).join('|') + '@' + px; };
  const BUCK = [64, 96, 128, 192, 256, 384, 512];
  const pxFor = (size) => { const want = Math.min(512, Math.ceil(size * Math.min(3, window.devicePixelRatio || 1))); return BUCK.find(b => b >= want) || 512; };
  // Kendi avatarın açılışta SVG'den 3B'ye "zıplamasın": son çizilen birkaç görüntü cihazda saklanır
  const LSK = 'CodLab_av3img';
  let lsMem = null;
  const lsAll = () => { if (lsMem) return lsMem; try { lsMem = JSON.parse(localStorage.getItem(LSK) || '{}') || {}; } catch (e) { lsMem = {}; } return lsMem; };
  const lsGet = (k) => { const m = lsAll(); return m[k] ? m[k].u : null; };
  const lsPut = (k, u, mine) => { if (!mine || !u || u.length > 90000) return; const m = lsAll(); m[k] = { u, t: Date.now() }; const ks = Object.keys(m).sort((x, y) => m[y].t - m[x].t); ks.slice(6).forEach(x => delete m[x]); try { localStorage.setItem(LSK, JSON.stringify(m)); } catch (e) { } };
  let loading3d = null;
  U.load3d = function () {
    if (window.A3D) return Promise.resolve(true);
    if (!loading3d) loading3d = new Promise((res) => { const sc = document.createElement('script'); sc.src = 'vendor/quatro3d.js'; sc.onload = () => res(!!window.A3D); sc.onerror = () => res(false); document.head.appendChild(sc); });
    return loading3d;
  };
  U.has3d = () => !!(window.A3D && window.A3D.supported());
  let upT = 0;
  const upgrade = () => {
    if (!window.A3D) { U.load3d().then(ok => ok && schedule()); return; }
    if (!A3D.supported()) return;
    document.querySelectorAll('.av3:not(.rdy)').forEach(el => {
      el.classList.add('rdy'); let a; try { a = JSON.parse(decodeURIComponent(el.dataset.av)); } catch (e) { return; }
      const px = +el.dataset.px || 128, mine = el.dataset.mine === '1';
      A3D.snapshot(U.avNorm(a), px).then(u => { if (!u) return; lsPut(avKey(a, px), u, mine); const img = new Image(); img.alt = ''; img.decoding = 'async'; img.src = u; el.replaceChildren(img); });
    });
  };
  const schedule = () => { if (upT) return; upT = setTimeout(() => { upT = 0; upgrade(); }, 30); };
  document.addEventListener('a3d-ready', schedule);
  U.avatarMine = null; // app.js kendi avatar anahtarını buraya yazar (yalnızca o cihazda saklanır)
  U.avatar = function (a, size) {
    size = size || 48; const n = U.avNorm(a); const px = pxFor(size); const k = avKey(n, px);
    const bg = U.AV3.bg[n.bg] || U.AV3.bg[0];
    const src = (window.A3D && A3D.peek(n, px)) || lsGet(k);
    const mine = U.avatarMine && U.avatarMine === avKey(n, 0) ? '1' : '0';
    if (!src) schedule();
    return `<span class="avatar av3${src ? ' rdy' : ''}" style="width:${size}px;height:${size}px;--avbg:${bg}" data-av="${encodeURIComponent(JSON.stringify(n))}" data-px="${px}" data-mine="${mine}" aria-hidden="true">${src ? `<img src="${src}" alt="">` : avatarSVG(n, size)}</span>`;
  };
  U.avKey0 = (a) => avKey(a, 0);
  /* Canlı 3B avatar: sürükleyerek döndürülür, dokununca el sallar, göz kırpar. WebGL yoksa durağan görüntü kalır. */
  U.avatarLive = function (el, a, size, opts) {
    opts = opts || {}; let api = null, cur = U.avNorm(a), dead = false;
    el.classList.add('av3live'); if (opts.full) el.classList.add('full');
    // Klavye: oklar döndürür, Enter/Boşluk el sallatır; ekran okuyucu için kısa tarif
    el.tabIndex = 0; el.setAttribute('role', 'img'); if (opts.label) el.setAttribute('aria-label', opts.label);
    el.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); api && api.rotate && api.rotate(e.key === 'ArrowLeft' ? -.5 : .5); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); api && api.wave(); } }); el.style.setProperty('--avbg', U.AV3.bg[cur.bg] || U.AV3.bg[0]);
    el.innerHTML = opts.full ? '' : U.avatar(cur, size);
    U.load3d().then(() => {
      if (dead || !el.isConnected || !U.has3d()) { if (!dead && opts.full && !el.innerHTML) el.innerHTML = U.avatar(cur, size); return; }
      api = A3D.mount(el, cur, { size, full: !!opts.full, interactive: opts.interactive !== false, wave: opts.wave });
      if (!api && !el.innerHTML) el.innerHTML = U.avatar(cur, size);
    });
    if (opts.full) setTimeout(() => { if (!api && !dead && !el.innerHTML.trim()) el.innerHTML = U.avatar(cur, size); }, 1500);
    return {
      update(na) { cur = U.avNorm(na); el.style.setProperty('--avbg', U.AV3.bg[cur.bg] || U.AV3.bg[0]); if (api) api.update(cur); else if (!opts.full || el.querySelector('.av3')) el.innerHTML = U.avatar(cur, size); },
      wave() { api && api.wave(); },
      rotate(d) { api && api.rotate && api.rotate(d); },
      destroy() { dead = true; api && api.destroy(); }
    };
  };
  let avid = 0;
  function avatarSVG(a, size) {
    a = Object.assign({}, a || {}); if (a.hat === 'cap') a.acc = 'cap'; if (a.hat === 'hood') a.hair = 'hood';
    if (!U.AV.hair.includes(a.hair)) a.hair = a.hair === 'ponytail' ? 'long' : 'short';
    if (!U.AV.face.includes(a.face)) a.face = 'smile';
    if (!U.AV.outfit.includes(a.outfit)) a.outfit = 'hoodie';
    if (!U.AV.acc.includes(a.acc)) a.acc = 'none';
    a.hairC = Math.min(a.hairC | 0, U.AV.hairC.length - 1);
    a = Object.assign({ bg: 0, skin: 1, hair: 'short', hairC: 0, acc: 'none', face: 'smile', outfit: 'tshirt', beard: 'none' }, a); size = size || 48; const id = 'av' + (++avid);
    const AV = U.AV, bg = AV.bg[a.bg] || AV.bg[0], sk = AV.skin[a.skin] || AV.skin[1], hc = AV.hairC[a.hairC] || AV.hairC[0];
    const hood = a.hair === 'hood', cap = a.acc === 'cap' && !hood, mask = a.acc === 'mask', headset = a.acc === 'headset';
    let hairBack = '', hairFront = '';
    switch (a.hair) {
      case 'short': hairFront = `<path d="M31.5 42c-1-12 7.5-18 18.5-18s19.5 6 18.5 18c-2-4.5-5-7-9-7.5-3 2-6 2.6-9.5 2.6S43 36.6 40 34.5c-4 .6-6.6 3-8.5 7.5z" fill="${hc}"/>`; break;
      case 'side': hairFront = `<path d="M31.5 43c-1.5-13 7.5-19.5 19-19.5 11 0 19 6.5 18 18.5-3-6-9-8.5-17-8.5-6 0-11.5 1.4-15 4.5-2 1.2-3.5 2.8-5 5z" fill="${hc}"/><path d="M45 26c5 1.5 12 1.5 19 6" stroke="#000" stroke-opacity=".15" stroke-width="1.6" fill="none"/>`; break;
      case 'long': hairBack = `<path d="M28.5 46c0-15 9.5-23 21.5-23s21.5 8 21.5 23v28c-4 3-9 4-13 3V60c5-4 8-9 9-15H33c1 6 4 11 9 15v17c-4 1-9 0-13.5-3z" fill="${hc}"/>`; hairFront = `<path d="M31.5 43c0-12 8.5-19 18.5-19s18.5 7 18.5 19c-3-5-9-8-18.5-8s-15.5 3-18.5 8z" fill="${hc}"/>`; break;
      case 'bun': hairFront = `<circle cx="50" cy="20" r="7.5" fill="${hc}"/><path d="M31.5 42c0-12 8.5-18 18.5-18s18.5 6 18.5 18c-3-4.5-9-7-18.5-7s-15.5 2.5-18.5 7z" fill="${hc}"/>`; break;
      case 'curly': hairFront = `<g fill="${hc}"><circle cx="34" cy="38" r="6"/><circle cx="39" cy="30" r="6.5"/><circle cx="47" cy="26" r="6.5"/><circle cx="55" cy="26" r="6.5"/><circle cx="62" cy="30" r="6.5"/><circle cx="66.5" cy="38" r="6"/></g>`; break;
      case 'buzz': hairFront = `<path d="M31.5 41c0-11 8-17 18.5-17s18.5 6 18.5 17c-4-3.5-10.5-5.5-18.5-5.5S35.5 37.5 31.5 41z" fill="${hc}" opacity=".55"/>`; break;
      case 'hood': hairBack = `<path d="M24 92V48c0-17 11.5-28 26-28s26 11 26 28v44z" fill="${hc}"/><path d="M24 92V48c0-17 11.5-28 26-28s26 11 26 28v44z" fill="#000" opacity=".12"/>`; hairFront = `<path d="M30 47c0-14 9-22 20-22s20 8 20 22" fill="none" stroke="${hc}" stroke-width="5"/><path d="M38 33c3-3 7.5-4.5 12-4.5s9 1.5 12 4.5" fill="none" stroke="#1b1b24" stroke-opacity=".25" stroke-width="2"/>`; break;
    }
    // Şapka varken saçın üst kısmı şapkanın altında kalır; yalnızca yanlar görünür
    if (cap && a.hair !== 'none' && a.hair !== 'long') hairFront = `<path d="M31.5 43c-.5-4 0-7 1.5-9h34c1.5 2 2 5 1.5 9-1.5-2.5-3-4-5-4.5H36.5c-2 .5-3.5 2-5 4.5z" fill="${hc}"/>`;
    if (cap && a.hair === 'long') hairFront = '';
    const lineC = '#1b1b24';
    const eyes = a.face === 'wink' ? `<circle cx="43.5" cy="47.5" r="2.6" fill="${lineC}"/><path d="M54 48q3-2.6 6 0" stroke="${lineC}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
      : a.face === 'calm' ? `<path d="M40.5 47.5q3 2.2 6 0M53.5 47.5q3 2.2 6 0" stroke="${lineC}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
      : `<circle cx="43.5" cy="47.5" r="2.6" fill="${lineC}"/><circle cx="56.5" cy="47.5" r="2.6" fill="${lineC}"/><circle cx="44.3" cy="46.6" r=".8" fill="#fff"/><circle cx="57.3" cy="46.6" r=".8" fill="#fff"/>`;
    const mouth = mask ? '' : a.face === 'grin' ? `<path d="M44 56.5q6 7.5 12 0z" fill="${lineC}"/><path d="M46.5 59.5q3.5 2 7 0" stroke="#ff8fa3" stroke-width="1.6" fill="none"/>` : a.face === 'calm' ? `<path d="M46 58h8" stroke="${lineC}" stroke-width="2.4" stroke-linecap="round"/>` : `<path d="M44.5 56.5q5.5 5 11 0" stroke="${lineC}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    const browC = a.hair === 'none' || a.hair === 'buzz' ? '#3b2a22' : hc;
    const brows = a.face === 'calm' || a.acc === 'shades' ? '' : `<path d="M39.5 40.5q4-2 8 0M52.5 40.5q4-2 8 0" stroke="${browC}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".9"/>`;
    const beard = mask ? '' : a.beard === 'full' ? `<path d="M31.5 49c1 15 8 22 18.5 22s17.5-7 18.5-22c-2.5 5-6 8-9 8.5-2.5-1.8-5.7-2.8-9.5-2.8s-7 1-9.5 2.8c-3-.5-6.5-3.5-9-8.5z" fill="${hc}"/>` : a.beard === 'stubble' ? `<path d="M33 52c2 10 8 16.5 17 16.5S65 62 67 52c-2.5 4.5-5.5 6.5-8 6.8-2.5-1.6-5.5-2.4-9-2.4s-6.5.8-9 2.4c-2.5-.3-5.5-2.3-8-6.8z" fill="${hc}" opacity=".3"/>` : '';
    let accFace = '', accTop = '';
    switch (a.acc) {
      case 'glasses': accFace = `<g fill="none" stroke="#1b1b24" stroke-width="2"><rect x="37.5" y="43" width="12" height="9" rx="3"/><rect x="50.5" y="43" width="12" height="9" rx="3"/><path d="M49.5 46.5h1"/></g>`; break;
      case 'round': accFace = `<g fill="none" stroke="#c9893d" stroke-width="1.8"><circle cx="43.5" cy="47.5" r="5.2"/><circle cx="56.5" cy="47.5" r="5.2"/><path d="M48.7 47h2.6"/></g>`; break;
      case 'shades': accFace = `<path d="M36.5 43.5h27v3.5c0 3.6-2.6 5.6-6 5.6s-5.4-2.4-6.2-5.2h-2.6c-.8 2.8-2.8 5.2-6.2 5.2s-6-2-6-5.6z" fill="#11151f"/><path d="M39 45h5" stroke="#fff" stroke-opacity=".35" stroke-width="1.4" stroke-linecap="round"/>`; break;
      case 'mask': accFace = `<path d="M33.5 52h33v4c0 7.5-7.5 11.5-16.5 11.5S33.5 63.5 33.5 56z" fill="#1f2433"/><path d="M40 58.5h20" stroke="#5ef2ff" stroke-width="1.6" stroke-dasharray="2 2.5"/>`; break;
      case 'headset': accTop = `<path d="M29.5 48c0-14 9-23.5 20.5-23.5S70.5 34 70.5 48" fill="none" stroke="#2b3248" stroke-width="3.6"/><rect x="26" y="44" width="7.5" height="12" rx="3" fill="#7c5cff"/><rect x="66.5" y="44" width="7.5" height="12" rx="3" fill="#7c5cff"/><path d="M29.5 55q1.5 7.5 10.5 8" stroke="#2b3248" stroke-width="2" fill="none"/><circle cx="40.5" cy="63" r="1.6" fill="#2b3248"/>`; break;
      case 'cap': if (!hood) accTop = `<path d="M30.5 37c0-9.5 8.5-15.5 19.5-15.5S69.5 27.5 69.5 37z" fill="#4d8dff"/><path d="M30 36.5h40v2.5H30z" fill="#3a6fd8"/><path d="M50 37h22c1.5 0 2 2.8-.5 3.6L50 41z" fill="#3a6fd8"/><circle cx="50" cy="22" r="1.6" fill="#3a6fd8"/>`; break;
    }
    const of = a.outfit || 'tshirt';
    const shoulders = (c) => `<path d="M18 100c1.5-15 13.5-24 32-24s30.5 9 32 24z" fill="${c}"/>`;
    let body = shoulders(hood ? hc : '#2b3248'), collar = '';
    if (of === 'tshirt') { collar = `<path d="M43 76.5q7 5 14 0" fill="none" stroke="#1f2433" stroke-width="2"/>`; }
    if (of === 'hoodie') { body = shoulders(hood ? hc : '#3b4562') + `<path d="M40 77q10 9 20 0" fill="none" stroke="#1d2233" stroke-width="2.6"/><path d="M46 83v8M54 83v8" stroke="#e8ecf5" stroke-width="1.8" stroke-linecap="round"/>`; }
    if (of === 'suit') { body = shoulders('#1f2537') + `<path d="M43.5 76.5 50 100l6.5-23.5z" fill="#f4f6fb"/><path d="M48.2 79.5h3.6l.9 3-.9 13h-3.6l-.9-13z" fill="#ff7a45"/><path d="M43.5 76.5 50 86l-5 2zM56.5 76.5 50 86l5 2z" fill="#151a28"/>`; }
    if (of === 'coat') { body = shoulders('#f4f7fb') + `<path d="M50 80v20" stroke="#cfd6e4" stroke-width="1.8"/><rect x="57" y="86" width="9" height="7" rx="1.5" fill="#22d3ee"/>`; collar = `<path d="M44 76l6 6 6-6" fill="#dfe6f2"/>`; }
    if (of === 'cardigan') { body = shoulders('#b46a8c') + `<path d="M44 76.5 50 100l6-23.5z" fill="#f4e9da"/><circle cx="50" cy="89" r="1.2" fill="#7a3d58"/><circle cx="50" cy="95" r="1.2" fill="#7a3d58"/>`; }
    if (of === 'uniform') { body = shoulders('#b5332a') + `<path d="M44 77.5h12v5.5H44z" fill="#ffd166"/><circle cx="46" cy="90" r="1.6" fill="#ffd166"/><circle cx="54" cy="90" r="1.6" fill="#ffd166"/>`; }
    return `<svg class="avatar" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${id}c"><circle cx="50" cy="50" r="50"/></clipPath><radialGradient id="${id}s" cx=".4" cy=".3" r=".8"><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#5a2e1a" stop-opacity=".16"/></radialGradient></defs>
      <g clip-path="url(#${id}c)"><rect width="100" height="100" fill="${bg}"/><circle cx="20" cy="16" r="30" fill="#fff" opacity=".1"/>
      ${hairBack}${body}<rect x="45" y="62" width="10" height="15" rx="2" fill="${sk}"/><rect x="45" y="62" width="10" height="6" fill="#000" opacity=".08"/>${collar}
      <ellipse cx="31.8" cy="48.5" rx="3.3" ry="4.6" fill="${sk}"/><ellipse cx="68.2" cy="48.5" rx="3.3" ry="4.6" fill="${sk}"/>
      <ellipse cx="50" cy="47" rx="18.5" ry="20.5" fill="${sk}"/><ellipse cx="50" cy="47" rx="18.5" ry="20.5" fill="url(#${id}s)"/>
      ${beard}${hairFront}${brows}${eyes}<circle cx="39" cy="54.5" r="2.8" fill="#ff8fa3" opacity="${mask ? 0 : .32}"/><circle cx="61" cy="54.5" r="2.8" fill="#ff8fa3" opacity="${mask ? 0 : .32}"/>${mouth}${accFace}${accTop}</g></svg>`;
  }
  U.avatarSVG = avatarSVG;

  U.host = function (w, size) { if (!w || !w.host || typeof w.host === 'string') return U.mascot('happy', size); return U.avatar(w.host.avatar, size); };
  /* Konfeti: kare piksel ve çizgi parçaları */
  U.confetti = function () {
    if (document.documentElement.classList.contains('rm')) return;
    const c = document.createElement('canvas'); c.className = 'confetti';
    const W = c.width = innerWidth, H = c.height = innerHeight; document.body.appendChild(c);
    const x = c.getContext('2d'); const cols = ['#7c5cff', '#5ef2ff', '#ffb020', '#ff7a45', '#f472b6', '#34d399'];
    const P = Array.from({ length: 110 }, () => ({ x: W / 2 + (Math.random() - .5) * 90, y: H * .38, vx: (Math.random() - .5) * 12, vy: -Math.random() * 12 - 4, r: Math.random() * 5 + 4, c: cols[Math.floor(Math.random() * cols.length)], a: Math.random() * 6, s: (Math.random() - .5) * .3, sq: Math.random() < .5 }));
    let t = 0;
    (function f() {
      x.clearRect(0, 0, W, H);
      P.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .33; p.vx *= .99; p.a += p.s; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; if (p.sq) x.fillRect(-p.r / 2, -p.r / 2, p.r, p.r); else x.fillRect(-p.r, -1.2, p.r * 2, 2.4); x.restore(); });
      if (++t < 130) requestAnimationFrame(f); else c.remove();
    })();
  };

  /* SQL renklendirme */
  U.KW = new Set('select from where and or not in is null like between order by group having join inner left right full outer on as distinct asc desc insert into values update set delete create table drop alter union all any some exists case when then else end limit with view index primary key references minus except intersect fetch first rows only over partition'.split(' '));
  U.FN = new Set('count sum avg min max round to_char to_date sysdate extract substr upper lower length nvl nvl2 coalesce trunc instr months_between add_months initcap lpad rpad replace abs mod decode concat cast date strftime rank dense_rank row_number'.split(' '));
  U.TB = new Set('employees departments jobs locations countries regions job_history dual user_tables payroll access_logs app_users products vault emp_details_view'.split(' '));
  U.hl = function (src) {
    return String(src).replace(/(--[^\n]*)|('(?:[^']|'')*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w$]*)|([&<>"])/g, (m, c, s, n, w, sp) => {
      if (c) return `<span class="tk-c">${esc(c)}</span>`;
      if (s) return `<span class="tk-s">${esc(s)}</span>`;
      if (n) return `<span class="tk-n">${n}</span>`;
      if (w) { const l = w.toLowerCase(); if (U.KW.has(l)) return `<span class="tk-k">${w}</span>`; if (U.FN.has(l)) return `<span class="tk-f">${w}</span>`; if (U.TB.has(l)) return `<span class="tk-t">${w}</span>`; return w; }
      return esc(sp);
    });
  };
  /* HTML, CSS ve Python renklendirme */
  const hlHTML = (src) => {
    const s = String(src); let out = '', i = 0;
    const re = /(<!--[\s\S]*?(?:-->|$))|(<\/?)([a-zA-Z][\w-]*)((?:[^<>"']|"[^"]*"?|'[^']*'?)*?)(\/?>|$)/g; let m;
    while ((m = re.exec(s))) {
      out += esc(s.slice(i, m.index)); i = re.lastIndex;
      if (m[1]) { out += `<span class="tk-c">${esc(m[1])}</span>`; continue; }
      const attrs = m[4].replace(/([\w-:@]+)(\s*=\s*)?("[^"]*"?|'[^']*'?|[^\s"'>]+)?|([^\w]+)/g, (mm, an, eq, val, other) => other !== undefined ? esc(other) : `<span class="tk-a">${esc(an)}</span>${eq ? esc(eq) : ''}${val ? `<span class="tk-s">${esc(val)}</span>` : ''}`);
      out += `<span class="tk-p">${esc(m[2])}</span><span class="tk-k">${esc(m[3])}</span>${attrs}<span class="tk-p">${esc(m[5])}</span>`;
      if (m[0] === '') re.lastIndex++;
    }
    return out + esc(s.slice(i));
  };
  const hlCSS = (src) => String(src).replace(/(\/\*[\s\S]*?(?:\*\/|$))|("[^"]*"?|'[^']*'?)|([^{};]+)(?=\{)|([\w-]+)(\s*:)(?![^{]*\{)|(#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(?:px|rem|em|%|vh|vw|s|ms|deg|fr)?\b)|([&<>])/g, (m, c, s, sel, prop, colon, num, sp) => {
    if (c) return `<span class="tk-c">${esc(c)}</span>`;
    if (s) return `<span class="tk-s">${esc(s)}</span>`;
    if (sel !== undefined) return `<span class="tk-t">${esc(sel)}</span>`;
    if (prop) return `<span class="tk-a">${esc(prop)}</span>${colon}`;
    if (num) return `<span class="tk-n">${esc(num)}</span>`;
    return esc(sp);
  });
  const PYK = new Set('False None True and as assert break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '));
  const PYF = new Set('print input len range int str float list dict set tuple sum min max abs round sorted enumerate zip type bool append split join upper lower strip replace format isinstance map filter reversed keys values items get pop count index'.split(' '));
  const hlPy = (src) => String(src).replace(/(#[^\n]*)|([fF]?(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|([&<>])/g, (m, c, s, n, w, sp) => {
    if (c) return `<span class="tk-c">${esc(c)}</span>`;
    if (s) return `<span class="tk-s">${esc(s)}</span>`;
    if (n) return `<span class="tk-n">${n}</span>`;
    if (w) return PYK.has(w) ? `<span class="tk-k">${w}</span>` : PYF.has(w) ? `<span class="tk-f">${w}</span>` : w;
    return esc(sp);
  });
  // JavaScript / C#: // ve /* */ yorumları, "…", '…', `…`, $"…" metinleri
  const CK = new Set('const let var function return if else for while do switch case default break continue class new this extends constructor try catch finally throw of in typeof instanceof async await static public private protected internal override virtual abstract void int string double bool decimal char long float using namespace foreach get set null true false undefined base readonly'.split(' '));
  const CF = new Set('console log Console WriteLine Write ReadLine Math parseInt parseFloat Number String push map filter reduce forEach join prompt alert Parse Add Remove Sort Array List Dictionary OrderBy OrderByDescending Where Select First Count Average Sum Max Min'.split(' '));
  const hlC = (src) => String(src).replace(/(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(\$?"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|([&<>])/g, (m, c, st, n, w, sp) => {
    if (c) return `<span class="tk-c">${esc(c)}</span>`;
    if (st) return `<span class="tk-s">${esc(st)}</span>`;
    if (n) return `<span class="tk-n">${n}</span>`;
    if (w) return CK.has(w) ? `<span class="tk-k">${w}</span>` : CF.has(w) ? `<span class="tk-f">${w}</span>` : w;
    return esc(sp);
  });
  U.hlLang = function (src, lang) {
    if (lang === 'html') { // <style> blokları CSS olarak
      return String(src).split(/(<style[^>]*>[\s\S]*?(?=<\/style>|$))/i).map(part => { const mm = part.match(/^(<style[^>]*>)([\s\S]*)$/i); return mm ? hlHTML(mm[1]) + hlCSS(mm[2]) : hlHTML(part); }).join('');
    }
    if (lang === 'css') return hlCSS(src);
    if (lang === 'python' || lang === 'robot') return hlPy(src);
    if (lang === 'javascript' || lang === 'csharp') return hlC(src);
    return U.hl(src);
  };
  // İpucu iskeleti: anahtar kelimeler ve tablolar kalır, gerisi boşluk olur
  U.skeleton = function (sol) {
    return String(sol).replace(/('(?:[^']|'')*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w$.]*)/g, (m, s, n, w) => {
      if (s || n) return '___';
      const l = w.toLowerCase();
      if (U.KW.has(l) || U.FN.has(l) || U.TB.has(l)) return w;
      if (/^[a-z]$/.test(l)) return w; // tablo takma adı
      return '___';
    }).replace(/(___)(\s*,\s*___)+/g, '___');
  };
  // Basit biçimlendirici
  U.format = (sql) => window.NOTE.format(sql);
})(window);
