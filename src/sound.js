// Professional weapon, buggy engine & Beach Buggy Racing music engine
let audio, noiseBuf, wait = 0, volume = 0.7;
let engOsc = null, engSub = null, engGain = null, musicIv = null, step = 0;

const FX = {
  step:   Array.of(110, 50, 0.07, 0.25, 'triangle'),
  jump:   Array.of(160, 320, 0.15, 0.3, 'sine'),
  land:   Array.of(130, 40, 0.18, 0.5, 'triangle'),
  reload: Array.of(900, 300, 0.12, 0.25, 'square'),
  death:  Array.of(300, 40, 0.9, 0.5, 'sawtooth'),
  spawn:  Array.of(300, 900, 0.35, 0.3, 'sine'),
  click:  Array.of(700, 500, 0.05, 0.2, 'square'),
};

const GUN_FX = {
  'Assault rifle': Array.of(1350, 0.15, 195, 40, 0.12, 0.90),
  'SMG':           Array.of(1850, 0.09, 235, 55, 0.08, 0.80),
  'Sniper':        Array.of(920,  0.48, 165, 26, 0.28, 1.00),
  'Shotgun':       Array.of(780,  0.30, 145, 30, 0.22, 1.00),
  'Pistol':        Array.of(1650, 0.12, 215, 48, 0.09, 0.82),
};

function getNoiseBuffer(ctx) {
  if (noiseBuf) return noiseBuf;
  const len = ctx.sampleRate * 0.6;
  noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

function playGunshot(ctx, spec) {
  const t = ctx.currentTime;
  const freq = spec.at(0), nDur = spec.at(1), pStart = spec.at(2), pEnd = spec.at(3), pDur = spec.at(4), lvl = spec.at(5);
  const master = lvl * volume;
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t);
  filter.frequency.exponentialRampToValueAtTime(240, t + nDur);
  filter.Q.setValueAtTime(0.8, t);
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(master, t);
  nGain.gain.exponentialRampToValueAtTime(0.001, t + nDur);
  noise.connect(filter).connect(nGain).connect(ctx.destination);
  noise.start(t); noise.stop(t + nDur);

  const osc = ctx.createOscillator(), pGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(pStart, t);
  osc.frequency.exponentialRampToValueAtTime(pEnd, t + pDur);
  pGain.gain.setValueAtTime(master * 0.95, t);
  pGain.gain.exponentialRampToValueAtTime(0.001, t + pDur);
  osc.connect(pGain).connect(ctx.destination);
  osc.start(t); osc.stop(t + pDur);
}

export const sound = {
  get volume() { return volume; },
  play(name) {
    if (!volume || !globalThis.AudioContext) return;
    audio ||= new AudioContext();
    audio.resume?.();
    const gunSpec = Reflect.get(GUN_FX, name);
    if (gunSpec) { playGunshot(audio, gunSpec); return; }
    const fxSpec = Reflect.get(FX, name);
    if (!fxSpec) return;
    const t = audio.currentTime, osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = fxSpec.at(4);
    osc.frequency.setValueAtTime(fxSpec.at(0), t);
    osc.frequency.exponentialRampToValueAtTime(fxSpec.at(1), t + fxSpec.at(2));
    gain.gain.setValueAtTime(fxSpec.at(3) * volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + fxSpec.at(2));
    osc.connect(gain).connect(audio.destination);
    osc.start(t); osc.stop(t + fxSpec.at(2));
  },
  motion(dt, speed) {
    wait -= dt;
    if (!speed || wait > 0) return false;
    wait = 2.1 / speed;
    this.play('step');
    return true;
  },
  carAudio(active, isRacing, speed = 0) {
    if (!volume || !globalThis.AudioContext) return;
    audio ||= new AudioContext();
    audio.resume?.();
    if (active) {
      if (!engOsc) {
        engOsc = audio.createOscillator(); engSub = audio.createOscillator(); engGain = audio.createGain();
        const flt = audio.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 180;
        engOsc.type = 'sawtooth'; engSub.type = 'triangle';
        engOsc.connect(flt); engSub.connect(flt); flt.connect(engGain); engGain.connect(audio.destination);
        engOsc.start(); engSub.start();
      }
      const f = 42 + Math.min(1.5, Math.abs(speed) / 30) * 110;
      engOsc.frequency.setTargetAtTime(f, audio.currentTime, 0.06);
      engSub.frequency.setTargetAtTime(f * 0.5, audio.currentTime, 0.06);
      engGain.gain.setTargetAtTime((0.08 + Math.min(1, Math.abs(speed) / 30) * 0.1) * volume, audio.currentTime, 0.06);
      if (isRacing && !musicIv) {
        const mel = Array.of(330, 392, 440, 523, 494, 392, 440, 330, 294, 349, 440, 494, 523, 587, 523, 392);
        const bas = Array.of(110, 110, 146, 146, 130, 130, 165, 165, 110, 110, 146, 146, 196, 196, 165, 165);
        musicIv = setInterval(() => {
          if (!audio || audio.state !== 'running' || !volume) return;
          const t = audio.currentTime, i = step++ % mel.length;
          const o1 = audio.createOscillator(), g1 = audio.createGain();
          o1.type = 'triangle'; o1.frequency.setValueAtTime(mel.at(i), t);
          g1.gain.setValueAtTime(0.07 * volume, t); g1.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
          o1.connect(g1).connect(audio.destination); o1.start(t); o1.stop(t + 0.16);
          const o2 = audio.createOscillator(), g2 = audio.createGain();
          o2.type = 'sawtooth'; o2.frequency.setValueAtTime(bas.at(i), t);
          g2.gain.setValueAtTime(0.06 * volume, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
          o2.connect(g2).connect(audio.destination); o2.start(t); o2.stop(t + 0.17);
          if (i % 2 === 0) {
            const k = audio.createOscillator(), kg = audio.createGain();
            k.type = 'sine'; k.frequency.setValueAtTime(135, t); k.frequency.exponentialRampToValueAtTime(38, t + 0.11);
            kg.gain.setValueAtTime(0.15 * volume, t); kg.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
            k.connect(kg).connect(audio.destination); k.start(t); k.stop(t + 0.13);
          }
        }, 175);
      }
    } else {
      if (engOsc) { try { engOsc.stop(); engSub.stop(); } catch {} engOsc = engSub = null; }
      if (musicIv) { clearInterval(musicIv); musicIv = null; }
    }
  },
  bind() {
    const $ = id => document.getElementById(id);
    volume = +(localStorage.getItem('volume') ?? 0.7);
    for (const id of Array.of('vol', 'pausevol')) {
      $(id).value = volume;
      $(id).oninput = e => {
        volume = +e.target.value;
        localStorage.setItem('volume', volume);
        $('vol').value = $('pausevol').value = volume;
      };
    }
    document.addEventListener('click', e => {
      if (e.target.closest('#menu button, .panel button')) this.play('click');
    });
  },
};
