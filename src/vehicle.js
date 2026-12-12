import * as pc from 'playcanvas';
import { move } from './physics.js';
import { mat, shape } from './world.js';

export function createVehicles(app, world) {
  let audioCtx = null, engineOsc = null, engineSub = null, engineGain = null;
  let musicTimer = null, musicStep = 0;

  function ensureAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  // Realistic Twin-Cylinder Beach Buggy Engine Sound
  function startEngineSound() {
    try {
      ensureAudio();
      if (engineOsc) return;
      engineOsc = audioCtx.createOscillator();
      engineSub = audioCtx.createOscillator();
      engineGain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(190, audioCtx.currentTime);
      engineOsc.type = 'sawtooth';
      engineSub.type = 'triangle';
      engineOsc.frequency.setValueAtTime(44, audioCtx.currentTime);
      engineSub.frequency.setValueAtTime(22, audioCtx.currentTime);
      engineGain.gain.setValueAtTime(0.11, audioCtx.currentTime);
      engineOsc.connect(filter);
      engineSub.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(audioCtx.destination);
      engineOsc.start();
      engineSub.start();
    } catch {}
  }

  function updateEngineSound(speed, maxSpeed) {
    if (!engineOsc || !audioCtx) return;
    try {
      const ratio = Math.min(1.5, Math.abs(speed) / maxSpeed);
      const baseFreq = 44 + ratio * 115;
      engineOsc.frequency.setTargetAtTime(baseFreq, audioCtx.currentTime, 0.06);
      engineSub.frequency.setTargetAtTime(baseFreq * 0.5, audioCtx.currentTime, 0.06);
      engineGain.gain.setTargetAtTime(0.09 + ratio * 0.11, audioCtx.currentTime, 0.06);
    } catch {}
  }

  function stopEngineSound() {
    try {
      if (engineOsc) { engineOsc.stop(); engineOsc.disconnect(); engineOsc = null; }
      if (engineSub) { engineSub.stop(); engineSub.disconnect(); engineSub = null; }
    } catch {}
  }

  // Energetic Beach Buggy Racing Upbeat Arcade Background Music
  function startRaceMusic() {
    try {
      ensureAudio();
      if (musicTimer) return;
      const melody = Array.of(330, 392, 440, 523, 494, 392, 440, 330, 294, 349, 440, 494, 523, 587, 523, 392);
      const bass   = Array.of(110, 110, 146, 146, 130, 130, 165, 165, 110, 110, 146, 146, 196, 196, 165, 165);
      musicStep = 0;
      musicTimer = setInterval(() => {
        if (!audioCtx || audioCtx.state !== 'running') return;
        const now = audioCtx.currentTime;
        const idx = musicStep % melody.length;

        // Lead Tropical Synth Melody
        const lead = audioCtx.createOscillator(), lGain = audioCtx.createGain();
        lead.type = 'triangle';
        lead.frequency.setValueAtTime(melody.at(idx), now);
        lGain.gain.setValueAtTime(0.065, now);
        lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        lead.connect(lGain); lGain.connect(audioCtx.destination);
        lead.start(now); lead.stop(now + 0.16);

        // Driving Racing Bassline
        const bOsc = audioCtx.createOscillator(), bGain = audioCtx.createGain();
        bOsc.type = 'sawtooth';
        bOsc.frequency.setValueAtTime(bass.at(idx), now);
        bGain.gain.setValueAtTime(0.055, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        bOsc.connect(bGain); bGain.connect(audioCtx.destination);
        bOsc.start(now); bOsc.stop(now + 0.17);

        // Kick Drum Punch on Every Beat
        if (idx % 2 === 0) {
          const kick = audioCtx.createOscillator(), kGain = audioCtx.createGain();
          kick.type = 'sine';
          kick.frequency.setValueAtTime(135, now);
          kick.frequency.exponentialRampToValueAtTime(38, now + 0.11);
          kGain.gain.setValueAtTime(0.14, now);
          kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          kick.connect(kGain); kGain.connect(audioCtx.destination);
          kick.start(now); kick.stop(now + 0.13);
        }
        musicStep++;
      }, 175);
    } catch {}
  }

  function stopRaceMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }

  function playHorn() {
    try {
      ensureAudio();
      const now = audioCtx.currentTime;
      for (const freq of Array.of(420, 520)) {
        const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.16, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain); gain.connect(audioCtx.destination); osc.start(now); osc.stop(now + 0.35);
      }
    } catch {}
  }
  function buildPubgCar(type, color) {
    const root = new pc.Entity(), bodyMat = mat(...color), darkMat = mat(0.12, 0.13, 0.15), rimMat = mat(0.8, 0.82, 0.86);
    bodyMat.gloss = 0.85; bodyMat.metalness = 0.55; bodyMat.useMetalness = true; bodyMat.update();
    rimMat.metalness = 0.8; rimMat.gloss = 0.9; rimMat.update();
    const lightOffMat = mat(0.4, 0.4, 0.35), lightOnMat = mat(1, 0.98, 0.85, true), tailMat = mat(0.9, 0.1, 0.1, true);

    if (type === 'buggy') {
      shape(root, 'box', Array.of(0, 0.5, 0), Array.of(1.7, 0.35, 3.8), bodyMat);
      shape(root, 'box', Array.of(0, 1.25, -0.2), Array.of(1.4, 0.08, 1.5), darkMat);
      for (const x of Array.of(-0.68, 0.68)) for (const z of Array.of(0.45, -0.85)) shape(root, 'box', Array.of(x, 0.9, z), Array.of(0.07, 0.7, 0.07), darkMat);
    } else if (type === 'dacia') {
      shape(root, 'box', Array.of(0, 0.58, 0), Array.of(2.0, 0.55, 4.4), bodyMat);
      shape(root, 'box', Array.of(0, 1.15, -0.15), Array.of(1.75, 0.52, 2.1), bodyMat);
    } else {
      shape(root, 'box', Array.of(0, 0.7, 0), Array.of(2.15, 0.7, 4.2), bodyMat);
      shape(root, 'box', Array.of(0, 1.62, -0.45), Array.of(1.9, 0.12, 2.0), darkMat);
      for (const x of Array.of(-0.9, 0.9)) shape(root, 'box', Array.of(x, 1.28, 0.5), Array.of(0.07, 0.6, 0.07), darkMat);
      shape(root, 'cylinder', Array.of(0, 0.95, -2.18), Array.of(0.82, 0.3, 0.82), darkMat).setLocalEulerAngles(90, 0, 0);
    }

    shape(root, 'box', Array.of(0, 0.96, 0.72), Array.of(1.65, 0.2, 0.35), darkMat);
    const steerPivot = new pc.Entity(); steerPivot.setLocalPosition(-0.35, 1.1, 0.55); steerPivot.setLocalEulerAngles(65, 0, 0); root.addChild(steerPivot);
    shape(steerPivot, 'cylinder', Array.of(0, 0, 0), Array.of(0.36, 0.05, 0.36), darkMat);
    shape(steerPivot, 'box', Array.of(0, 0.03, 0), Array.of(0.32, 0.02, 0.05), rimMat);

    const hl1 = shape(root, 'box', Array.of(-0.68, 0.68, 2.12), Array.of(0.38, 0.2, 0.05), lightOffMat);
    const hl2 = shape(root, 'box', Array.of(0.68, 0.68, 2.12), Array.of(0.38, 0.2, 0.05), lightOffMat);
    shape(root, 'box', Array.of(-0.68, 0.68, -2.12), Array.of(0.38, 0.2, 0.05), tailMat);
    shape(root, 'box', Array.of(0.68, 0.68, -2.12), Array.of(0.38, 0.2, 0.05), tailMat);

    const spot = new pc.Entity();
    spot.addComponent('light', { type: 'spot', color: new pc.Color(1, 0.95, 0.8), intensity: 4.5, range: 60, innerConeAngle: 25, outerConeAngle: 45, castShadows: false });
    spot.setLocalPosition(0, 0.8, 2.15); spot.setLocalEulerAngles(-85, 0, 0); spot.enabled = false; root.addChild(spot);

    const wheels = Array.of();
    for (const wx of Array.of(-1.05, 1.05)) for (const wz of Array.of(1.35, -1.35)) {
      const w = shape(root, 'cylinder', Array.of(wx, 0.44, wz), Array.of(0.88, 0.4, 0.88), darkMat);
      w.setLocalEulerAngles(0, 0, 90); wheels.push(w);
    }
    app.root.addChild(root);
    return { root, wheels, steerPivot, hl1, hl2, spot, lightOffMat, lightOnMat };
  }

  const spawns = Array.of(
    { type: 'uaz',   pos: Array.of(8, 0, 15),    yaw: 0,    color: Array.of(0.22, 0.34, 0.2) },
    { type: 'dacia', pos: Array.of(-10, 0, -15), yaw: 180,  color: Array.of(0.85, 0.68, 0.15) },
    { type: 'buggy', pos: Array.of(50, 0, 35),   yaw: -90,  color: Array.of(0.95, 0.25, 0.12) },
    { type: 'uaz',   pos: Array.of(-65, 0, -55), yaw: 90,   color: Array.of(0.18, 0.35, 0.65) },
    { type: 'dacia', pos: Array.of(95, 0, -75),  yaw: 0,    color: Array.of(0.88, 0.88, 0.9) }
  );

  const list = spawns.map(s => {
    const mesh = buildPubgCar(s.type, s.color);
    mesh.root.setPosition(...s.pos); mesh.root.setEulerAngles(0, s.yaw, 0);
    return { pos: Array.from(s.pos), yaw: s.yaw, speed: 0, steerAngle: 0, driver: null, lightsOn: false, entity: mesh.root, mesh };
  });

  const carUI = document.createElement('div');
  Object.assign(carUI.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '998', display: 'none' });
  document.body.appendChild(carUI);

  const makeBtn = (text, styles) => {
    const b = document.createElement('button'); b.textContent = text;
    Object.assign(b.style, { position: 'fixed', pointerEvents: 'auto', fontWeight: 'bold', border: '2px solid rgba(255,255,255,0.8)', borderRadius: '12px', color: '#fff', background: 'rgba(20,25,30,0.75)', userSelect: 'none', touchAction: 'none', cursor: 'pointer', ...styles });
    carUI.appendChild(b); return b;
  };

  const btnLeft = makeBtn('◀', { bottom: '30px', left: '25px', width: '75px', height: '75px', fontSize: '28px' });
  const btnRight = makeBtn('▶', { bottom: '30px', left: '115px', width: '75px', height: '75px', fontSize: '28px' });
  const btnBrake = makeBtn('BRAKE', { bottom: '30px', right: '115px', width: '75px', height: '85px', fontSize: '14px', background: 'rgba(200,40,40,0.8)' });
  const btnGas = makeBtn('GAS', { bottom: '30px', right: '25px', width: '75px', height: '105px', fontSize: '16px', background: 'rgba(40,170,60,0.85)' });
  const btnHorn = makeBtn('HORN', { top: '85px', right: '25px', padding: '10px 16px', fontSize: '14px', background: '#ff9800', color: '#000' });
  const btnLights = makeBtn('LIGHTS: OFF', { top: '135px', right: '25px', padding: '10px 14px', fontSize: '13px' });

  const btnEnterExit = document.createElement('button');
  Object.assign(btnEnterExit.style, { position: 'fixed', top: '185px', right: '25px', zIndex: '999', padding: '10px 16px', fontSize: '14px', fontWeight: 'bold', background: '#ff9800', color: '#000', border: '2px solid #fff', borderRadius: '10px', display: 'none', cursor: 'pointer', touchAction: 'manipulation' });
  document.body.appendChild(btnEnterExit);

  const ctrl = { left: false, right: false, gas: false, brake: false };
  const bindHold = (el, key) => {
    el.addEventListener('pointerdown', e => { e.stopPropagation(); ensureAudio(); ctrl[key] = true; el.style.transform = 'scale(0.93)'; });
    const release = () => { ctrl[key] = false; el.style.transform = 'scale(1)'; };
    el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release); el.addEventListener('pointerleave', release);
  };
  bindHold(btnLeft, 'left'); bindHold(btnRight, 'right'); bindHold(btnGas, 'gas'); bindHold(btnBrake, 'brake');

  btnHorn.addEventListener('pointerdown', e => { e.stopPropagation(); playHorn(); });
  let toggleLights = false, btnPressed = false;
  btnLights.addEventListener('pointerdown', e => { e.stopPropagation(); toggleLights = true; });
  btnEnterExit.addEventListener('pointerdown', e => { e.stopPropagation(); btnPressed = true; });
  window.addEventListener('keydown', e => { if (e.code === 'KeyH') playHorn(); if (e.code === 'KeyL') toggleLights = true; });

  const hud = document.getElementById('hud');
  const setFootHUDVisible = visible => { if (hud) for (const child of hud.children) if (child.id !== 'info') child.style.display = visible ? '' : 'none'; };
  const toggleGunMeshes = (camera, visible) => { for (const c of camera.children) c.enabled = visible; };

  function update(dt, input, player, camera) {
    let nearest = null, minDist = 4.5;
    for (const v of list) {
      const d = Math.hypot(v.pos.at(0) - player.pos.at(0), v.pos.at(2) - player.pos.at(2));
      if (d < minDist) { minDist = d; nearest = v; }
    }

    if (player.vehicle) {
      startEngineSound();
      if (player.mode === 'racing') startRaceMusic();
      btnEnterExit.style.display = player.mode === 'racing' ? 'none' : 'block';
      btnEnterExit.textContent = 'EXIT CAR [E]'; btnEnterExit.style.background = '#f44336'; btnEnterExit.style.color = '#fff';
      carUI.style.display = 'block'; setFootHUDVisible(false); toggleGunMeshes(camera, false);
    } else {
      stopEngineSound();
      stopRaceMusic();
      carUI.style.display = 'none'; setFootHUDVisible(true); toggleGunMeshes(camera, true);
      btnEnterExit.style.display = nearest ? 'block' : 'none';
      if (nearest) { btnEnterExit.textContent = 'DRIVE [E]'; btnEnterExit.style.background = '#ff9800'; btnEnterExit.style.color = '#000'; }
    }

    if ((input.drive || btnPressed) && player.mode !== 'racing') {
      input.drive = false; btnPressed = false;
      if (player.vehicle) {
        const v = player.vehicle, rad = v.yaw * Math.PI / 180;
        player.pos.splice(0, 3, v.pos.at(0) - Math.cos(rad) * 2.5, 0, v.pos.at(2) + Math.sin(rad) * 2.5);
        player.yaw = v.yaw; player.pitch = 0; v.driver = null; player.vehicle = null;
      } else if (nearest && !nearest.driver) {
        player.vehicle = nearest; nearest.driver = player; player.yaw = nearest.yaw; player.pitch = 0;
        btnLights.textContent = nearest.lightsOn ? 'LIGHTS: ON' : 'LIGHTS: OFF';
      }
    }

    for (const v of list) {
      if (v.driver === player) {
        if (toggleLights) {
          toggleLights = false; v.lightsOn = !v.lightsOn; v.mesh.spot.enabled = v.lightsOn;
          const m = v.lightsOn ? v.mesh.lightOnMat : v.mesh.lightOffMat;
          v.mesh.hl1.render.material = m; v.mesh.hl2.render.material = m;
          btnLights.textContent = v.lightsOn ? 'LIGHTS: ON' : 'LIGHTS: OFF';
          btnLights.style.background = v.lightsOn ? '#fdd835' : 'rgba(20,25,30,0.75)'; btnLights.style.color = v.lightsOn ? '#000' : '#fff';
        }

        if (player.mode === 'racing' && world.boostPads?.some(bp => Math.hypot(v.pos.at(0) - bp.at(0), v.pos.at(2) - bp.at(1)) < 7)) {
          v.speed = 44; playHorn();
        }

        const axes = input.axes(), ax = axes.at(0), ay = axes.at(1);
        const gasInput = (ctrl.gas || ay > 0.2) ? 1 : 0;
        const brakeInput = (ctrl.brake || ay < -0.2) ? 1 : 0;
        const steerInput = (ctrl.right || ax > 0.2 ? 1 : 0) - (ctrl.left || ax < -0.2 ? 1 : 0);

        const maxSpeed = 32, accel = 22, brakePower = 32, friction = 7;
        if (gasInput) v.speed = Math.min(maxSpeed, v.speed + accel * dt);
