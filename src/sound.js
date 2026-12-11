// Iron Perimeter V2 procedural audio engine
let audio, wait = 0, volume = 0.7;

const FX = {
  step:[100,45,0.09,0.20,'triangle'],
  jump:[150,340,0.13,0.25,'sine'],
  land:[120,35,0.20,0.40,'triangle'],
  'reload-start':[520,180,0.22,0.28,'square'],
  'reload-mag':[180,760,0.10,0.24,'square'],
  'reload-bolt':[950,220,0.13,0.25,'sawtooth'],
  death:[260,35,0.75,0.40,'sawtooth'],
  spawn:[250,850,0.35,0.25,'sine'],
  click:[700,450,0.045,0.16,'square'],
  'fire-rifle':[150,55,0.11,0.38,'sawtooth'],
  'fire-smg':[190,70,0.075,0.28,'square'],
  'fire-sniper':[95,25,0.28,0.55,'sawtooth'],
  'fire-shotgun':[115,30,0.22,0.50,'sawtooth'],
  'fire-pistol':[210,65,0.10,0.32,'square'],
  impact:[180,55,0.10,0.22,'triangle'],
  empty:[600,350,0.045,0.12,'square'],
  switch:[450,700,0.07,0.13,'sine'],
  explosion:[75,18,0.65,0.50,'sawtooth'],
};

function engine() {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Audio) return null;
  audio ||= new Audio();
  if (audio.state === 'suspended') audio.resume?.();
  return audio;
}

export const sound = {
  get volume() { return volume; },

  play(name) {
    if (!volume) return false;
    const ctx = engine();
    const fx = FX[name];
    if (!ctx || !fx) return false;

    const [from,to,time,loud,type] = fx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(from,t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1,to),t+time);
    gain.gain.setValueAtTime(loud*volume,t);
    gain.gain.exponentialRampToValueAtTime(0.001,t+time);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t+time);

    // Short noise layer for weapon shots and explosions
    if (name.startsWith('fire-') || name.startsWith('reload-') || name === 'explosion' || name === 'impact') {
      const duration = name === 'explosion' ? 0.45 : name.startsWith('reload-') ? 0.055 : 0.075;
      const length = Math.max(1,Math.floor(ctx.sampleRate*duration));
      const buffer = ctx.createBuffer(1,length,ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i=0;i<length;i++) {
        data[i] = (Math.random()*2-1) * (1-i/length);
      }
      const noise = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const ng = ctx.createGain();
      noise.buffer = buffer;
      filter.type = 'lowpass';
      filter.frequency.value = name === 'explosion' ? 500 : name.startsWith('reload-') ? 2600 : 1800;
      ng.gain.setValueAtTime(loud*volume*0.65,t);
      ng.gain.exponentialRampToValueAtTime(0.001,t+duration);
      noise.connect(filter).connect(ng).connect(ctx.destination);
      noise.start(t);
      noise.stop(t+duration);
    }
    return true;
  },

  motion(dt,speed) {
    wait -= dt;
    if (!speed || wait > 0) return false;
    wait = 2.1 / speed;
    this.play('step');
    return true;
  },

  bind() {
    const $ = id => document.getElementById(id);
    try {
      volume = +(localStorage.getItem('volume') ?? 0.7);
    } catch {}
    volume = Math.max(0,Math.min(1,volume));

    for (const id of ['vol','pausevol']) {
      const el = $(id);
      if (!el) continue;
      el.value = volume;
      el.oninput = e => {
        volume = Math.max(0,Math.min(1,+e.target.value));
        try { localStorage.setItem('volume',volume); } catch {}
        for (const other of ['vol','pausevol']) {
          const target = $(other);
          if (target) target.value = volume;
        }
      };
    }

    document.addEventListener('click',e => {
      if (e.target?.closest?.('#menu button, .panel button')) this.play('click');
    });
  },
};
