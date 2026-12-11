// All effects are generated in code: no audio files or licences needed
let audio, wait = 0, volume = 0.7;
// [start pitch, end pitch, seconds, loudness, wave]
const FX = {
  step:[110,50,0.07,0.25,'triangle'], jump:[160,320,0.15,0.3,'sine'], land:[130,40,0.18,0.5,'triangle'],
  reload:[900,300,0.12,0.2,'square'], death:[300,40,0.9,0.5,'sawtooth'], spawn:[300,900,0.35,0.3,'sine'], click:[700,500,0.05,0.2,'square'],
};
export const sound = {
  get volume() { return volume; },
  play(name) {
    if (!volume || !globalThis.AudioContext) return;
    audio ||= new AudioContext(); audio.resume?.();
    const [from, to, time, loud, type] = FX[name], t = audio.currentTime;
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t); osc.frequency.exponentialRampToValueAtTime(to, t + time);
    gain.gain.setValueAtTime(loud * volume, t); gain.gain.exponentialRampToValueAtTime(0.001, t + time);
    osc.connect(gain).connect(audio.destination); osc.start(t); osc.stop(t + time);
  },
  // footsteps: faster when running, quieter pace when crouched
  motion(dt, speed) {
    wait -= dt;
    if (!speed || wait > 0) return false;
    wait = 2.1 / speed; this.play('step'); return true;
  },
  bind() {
    const $ = id => document.getElementById(id);
    volume = +(localStorage.getItem('volume') ?? 0.7);
    for (const id of ['vol','pausevol']) {
      $(id).value = volume;
      $(id).oninput = e => { volume = +e.target.value; localStorage.setItem('volume', volume); $('vol').value = $('pausevol').value = volume; };
    }
    document.addEventListener('click', e => { if (e.target.closest('#menu button, .panel button')) this.play('click'); });
  },
};
