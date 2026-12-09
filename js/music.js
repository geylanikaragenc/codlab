/* Arka plan müziği: tamamen kodla, cihazda üretilir (dosya, örnek ya da alıntı yok; telif sorunu yok).
   Açılışta kısa bir "merhaba" melodisi, sonra yumuşak, sakin bir lo-fi döngüsü çalar.
   Tarayıcılar ilk dokunuştan önce ses çalmaya izin vermez; müzik ilk dokunuşta başlar. */
(function (G) {
  'use strict';
  let ctx = null, master = null, lp = null, timer = null, on = false, vol = 0.5, nextT = 0, step = 0, introDone = false;
  const BPM = 74, SPB = 60 / BPM, STEP = SPB / 2; // sekizlik nota
  // La minör – Fa – Do – Sol (genel, herkesin kullandığı akor dizisi)
  const CH = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65]];
  const BASS = [45, 41, 48, 43];
  const PENT = [69, 72, 74, 76, 79, 81]; // La minör pentatonik
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  function init() {
    if (ctx) return true;
    const AC = G.AudioContext || G.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0;
    lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 0.4;
    // hafif yankı (geri beslemeli gecikme)
    const dl = ctx.createDelay(1); dl.delayTime.value = STEP * 3; const fb = ctx.createGain(); fb.gain.value = 0.28; const wet = ctx.createGain(); wet.gain.value = 0.22;
    lp.connect(master); lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(master);
    master.connect(ctx.destination);
    return true;
  }
  function note(m, t, dur, type, g, det) {
    const o = ctx.createOscillator(), a = ctx.createGain();
    o.type = type; o.frequency.value = hz(m); if (det) o.detune.value = det;
    a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + Math.min(0.08, dur * 0.3)); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(a); a.connect(lp); o.start(t); o.stop(t + dur + 0.05);
  }
  function pad(ch, t, dur) { ch.forEach((m) => { note(m, t, dur, 'triangle', 0.035, -6); note(m, t, dur, 'sine', 0.03, 7); }); }
  function intro(t) { // açılış: yükselen kısa melodi
    [60, 64, 67, 72, 76, 79].forEach((m, i) => note(m, t + i * 0.13, 0.9, 'sine', 0.07));
    pad([48, 55, 64, 72], t + 0.75, 2.4);
    return t + 2.6;
  }
  function tick() {
    if (!on || !ctx) return;
    while (nextT < ctx.currentTime + 0.25) {
      const bar = Math.floor(step / 8) % 4, s = step % 8, t = nextT;
      if (s === 0) { pad(CH[bar], t, STEP * 8.2); note(BASS[bar] - 12, t, STEP * 3.5, 'sine', 0.09); }
      if (s === 4) note(BASS[bar] - 12, t, STEP * 3, 'sine', 0.06);
      if ((s % 2 === 1 && rnd() < 0.55) || (s === 2 && rnd() < 0.8)) note(PENT[Math.floor(rnd() * PENT.length)], t, STEP * 2.5, 'sine', 0.045);
      nextT += STEP; step++;
      if (step % 64 === 0) seed = 11 + (step / 64) % 3; // birkaç varyasyon döner
    }
  }
  function fade(to, sec) { if (!master) return; const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(to, t + sec); }
  const level = () => 0.05 + vol * 0.5;
  function start() {
    if (on) return; if (!init()) return;
    on = true; ctx.resume && ctx.resume();
    nextT = ctx.currentTime + 0.1;
    if (!introDone) { introDone = true; nextT = intro(nextT); }
    fade(level(), 1.2); clearInterval(timer); timer = setInterval(tick, 100); tick();
  }
  function stop() { if (!on) return; on = false; clearInterval(timer); timer = null; if (ctx) { fade(0, 0.5); setTimeout(() => { if (!on && ctx && ctx.suspend) ctx.suspend(); }, 700); } }
  let want = false;
  const MUSIC = {
    // enabled: ayar açık mı; vol: 0..1
    configure(enabled, v) { want = !!enabled; if (typeof v === 'number') { vol = v; if (on) fade(level(), 0.3); } if (!want) stop(); else if (MUSIC.unlocked && !document.hidden) start(); },
    unlocked: false,
    get playing() { return on; }
  };
  const unlock = () => { MUSIC.unlocked = true; if (want && !document.hidden) start(); G.removeEventListener('pointerdown', unlock, true); G.removeEventListener('keydown', unlock, true); };
  G.addEventListener('pointerdown', unlock, true); G.addEventListener('keydown', unlock, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (want && MUSIC.unlocked) start(); });
  G.MUSIC = MUSIC;
})(window);
