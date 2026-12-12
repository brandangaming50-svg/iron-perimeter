// Professional procedural weapon & game audio engine
let audio, noiseBuf, wait = 0, volume = 0.7;

const FX = {
  step:   Array.of(110, 50, 0.07, 0.25, 'triangle'),
  jump:   Array.of(160, 320, 0.15, 0.3, 'sine'),
  land:   Array.of(130, 40, 0.18, 0.5, 'triangle'),
  reload: Array.of(900, 300, 0.12, 0.25, 'square'),
  death:  Array.of(300, 40, 0.9, 0.5, 'sawtooth'),
  spawn:  Array.of(300, 900, 0.35, 0.3, 'sine'),
  click:  Array.of(700, 500, 0.05, 0.2, 'square'),
};

// [noiseFreq, noiseDur, punchStart, punchEnd, punchDur, gainLevel]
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

  // 1. Gunpowder Blast (Filtered White Noise)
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
  noise.start(t);
  noise.stop(t + nDur);

  // 2. Heavy Low-End Punch (Kick/Thump)
  const osc = ctx.createOscillator();
  const pGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(pStart, t);
  osc.frequency.exponentialRampToValueAtTime(pEnd, t + pDur);
  pGain.gain.setValueAtTime(master * 0.95, t);
  pGain.gain.exponentialRampToValueAtTime(0.001, t + pDur);
  osc.connect(pGain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + pDur);
}

export const sound = {
  get volume() { return volume; },
  play(name) {
    if (!volume || !globalThis.AudioContext) return;
    audio ||= new AudioContext();
    audio.resume?.();

    const gunSpec = Reflect.get(GUN_FX, name);
    if (gunSpec) {
      playGunshot(audio, gunSpec);
      return;
    }

    const fxSpec = Reflect.get(FX, name);
    if (!fxSpec) return;
    const t = audio.currentTime;
    const from = fxSpec.at(0), to = fxSpec.at(1), time = fxSpec.at(2), loud = fxSpec.at(3), type = fxSpec.at(4);
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + time);
    gain.gain.setValueAtTime(loud * volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + time);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + time);
  },
  motion(dt, speed) {
    wait -= dt;
    if (!speed || wait > 0) return false;
    wait = 2.1 / speed;
    this.play('step');
    return true;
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
