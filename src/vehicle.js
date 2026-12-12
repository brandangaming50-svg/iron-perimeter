import * as pc from 'playcanvas';
import { move } from './physics.js';
import { mat, shape } from './world.js';

export function createVehicles(app, world) {
  let audioCtx = null, engineOsc = null, engineGain = null;

  function ensureAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function startEngineSound() {
    try {
      ensureAudio();
      if (engineOsc) return;
      engineOsc = audioCtx.createOscillator();
      engineGain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(145, audioCtx.currentTime);
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.setValueAtTime(38, audioCtx.currentTime);
      engineGain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(audioCtx.destination);
      engineOsc.start();
    } catch (e) {}
  }

  function updateEngineSound(speed, maxSpeed) {
    if (!engineOsc || !audioCtx) return;
    try {
      const ratio = Math.min(1, Math.abs(speed) / maxSpeed);
      engineOsc.frequency.setTargetAtTime(38 + ratio * 85, audioCtx.currentTime, 0.08);
      engineGain.gain.setTargetAtTime(0.05 + ratio * 0.07, audioCtx.currentTime, 0.08);
    } catch (e) {}
  }

  function stopEngineSound() {
    try {
      if (engineOsc) { engineOsc.stop(); engineOsc.disconnect(); engineOsc = null; }
    } catch (e) {}
  }

  function playHorn() {
    try {
      ensureAudio();
      const now = audioCtx.currentTime;
      for (const freq of Array.of(420, 520)) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      }
    } catch (e) {}
  }

  function buildPubgCar(type, color) {
    const root = new pc.Entity();
    const bodyMat = mat(...color);
    bodyMat.gloss = 0.85; bodyMat.metalness = 0.55; bodyMat.useMetalness = true; bodyMat.update();
    const darkMat = mat(0.12, 0.13, 0.15);
    const rimMat = mat(0.8, 0.82, 0.86);
    rimMat.metalness = 0.8; rimMat.gloss = 0.9; rimMat.update();
    const lightOffMat = mat(0.4, 0.4, 0.35);
    const lightOnMat = mat(1, 0.98, 0.85, true);
    const tailMat = mat(0.9, 0.1, 0.1, true);

    if (type === 'buggy') {
      // PUBG Open Roll-Cage Buggy
      shape(root, 'box', Array.of(0, 0.5, 0), Array.of(1.7, 0.35, 3.8), bodyMat);
      shape(root, 'box', Array.of(0, 1.25, -0.2), Array.of(1.4, 0.08, 1.5), darkMat);
      shape(root, 'box', Array.of(-0.68, 0.9, 0.45), Array.of(0.07, 0.7, 0.07), darkMat);
      shape(root, 'box', Array.of(0.68, 0.9, 0.45), Array.of(0.07, 0.7, 0.07), darkMat);
      shape(root, 'box', Array.of(-0.68, 0.9, -0.85), Array.of(0.07, 0.7, 0.07), darkMat);
      shape(root, 'box', Array.of(0.68, 0.9, -0.85), Array.of(0.07, 0.7, 0.07), darkMat);
    } else if (type === 'dacia') {
      // PUBG Classic Dacia 1300 Sedan
      shape(root, 'box', Array.of(0, 0.58, 0), Array.of(2.0, 0.55, 4.4), bodyMat);
      shape(root, 'box', Array.of(0, 1.15, -0.15), Array.of(1.75, 0.52, 2.1), bodyMat);
    } else {
      // PUBG Military UAZ Jeep + Spare Wheel on Back
      shape(root, 'box', Array.of(0, 0.7, 0), Array.of(2.15, 0.7, 4.2), bodyMat);
      shape(root, 'box', Array.of(0, 1.62, -0.45), Array.of(1.9, 0.12, 2.0), darkMat);
      shape(root, 'box', Array.of(-0.9, 1.28, 0.5), Array.of(0.07, 0.6, 0.07), darkMat);
      shape(root, 'box', Array.of(0.9, 1.28, 0.5), Array.of(0.07, 0.6, 0.07), darkMat);
      const spare = shape(root, 'cylinder', Array.of(0, 0.95, -2.18), Array.of(0.82, 0.3, 0.82), darkMat);
      spare.setLocalEulerAngles(90, 0, 0);
    }

    // Dashboard & Rotating Steering Wheel
    shape(root, 'box', Array.of(0, 0.96, 0.72), Array.of(1.65, 0.2, 0.35), darkMat);
    const steerPivot = new pc.Entity();
    steerPivot.setLocalPosition(-0.35, 1.1, 0.55);
    steerPivot.setLocalEulerAngles(65, 0, 0);
    root.addChild(steerPivot);
    shape(steerPivot, 'cylinder', Array.of(0, 0, 0), Array.of(0.36, 0.05, 0.36), darkMat);
    shape(steerPivot, 'box', Array.of(0, 0.03, 0), Array.of(0.32, 0.02, 0.05), rimMat);

    // Headlights & SpotLight
    const hl1 = shape(root, 'box', Array.of(-0.68, 0.68, 2.12), Array.of(0.38, 0.2, 0.05), lightOffMat);
    const hl2 = shape(root, 'box', Array.of(0.68, 0.68, 2.12), Array.of(0.38, 0.2, 0.05), lightOffMat);
    shape(root, 'box', Array.of(-0.68, 0.68, -2.12), Array.of(0.38, 0.2, 0.05), tailMat);
    shape(root, 'box', Array.of(0.68, 0.68, -2.12), Array.of(0.38, 0.2, 0.05), tailMat);

    const spot = new pc.Entity();
    spot.addComponent('light', { type: 'spot', color: new pc.Color(1, 0.95, 0.8), intensity: 4.5, range: 60, innerConeAngle: 25, outerConeAngle: 45, castShadows: false });
    spot.setLocalPosition(0, 0.8, 2.15);
    spot.setLocalEulerAngles(-85, 0, 0);
    spot.enabled = false;
    root.addChild(spot);

    const wheels = Array.of();
    for (const wx of Array.of(-1.05, 1.05)) {
      for (const wz of Array.of(1.35, -1.35)) {
        const w = shape(root, 'cylinder', Array.of(wx, 0.44, wz), Array.of(0.88, 0.4, 0.88), darkMat);
        w.setLocalEulerAngles(0, 0, 90);
        wheels.push(w);
      }
    }
    app.root.addChild(root);
    return { root, wheels, steerPivot, hl1, hl2, spot, lightOffMat, lightOnMat };
  }

  const spawns = Array.of(
    { type: 'uaz',   pos: Array.of(8, 0, 15),    yaw: 0,    color: Array.of(0.22, 0.34, 0.2) },  // Olive Military UAZ
    { type: 'dacia', pos: Array.of(-10, 0, -15), yaw: 180,  color: Array.of(0.85, 0.68, 0.15) }, // Yellow PUBG Dacia
    { type: 'buggy', pos: Array.of(50, 0, 35),   yaw: -90,  color: Array.of(0.85, 0.22, 0.15) }, // Red Roll-Cage Buggy
    { type: 'uaz',   pos: Array.of(-65, 0, -55), yaw: 90,   color: Array.of(0.18, 0.35, 0.65) }, // Blue UAZ
    { type: 'dacia', pos: Array.of(95, 0, -75),  yaw: 0,    color: Array.of(0.88, 0.88, 0.9) }   // White Dacia
  );
  const list = spawns.map(s => {
    const mesh = buildPubgCar(s.type, s.color);
    mesh.root.setPosition(...s.pos);
    mesh.root.setEulerAngles(0, s.yaw, 0);
    return { pos: Array.from(s.pos), yaw: s.yaw, speed: 0, steerAngle: 0, driver: null, lightsOn: false, entity: mesh.root, mesh };
  });
  import * as pc from 'playcanvas';
import { move } from './physics.js';
import { mat, shape } from './world.js';

export function createVehicles(app, world) {
  let audioCtx = null, engineOsc = null, engineGain = null;

  function ensureAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function startEngineSound() {
    try {
      ensureAudio();
      if (engineOsc) return;
      engineOsc = audioCtx.createOscillator();
      engineGain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(145, audioCtx.currentTime);
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.setValueAtTime(38, audioCtx.currentTime);
      engineGain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(audioCtx.destination);
      engineOsc.start();
    } catch (e) {}
  }

  function updateEngineSound(speed, maxSpeed) {
    if (!engineOsc || !audioCtx) return;
    try {
      const ratio = Math.min(1, Math.abs(speed) / maxSpeed);
      engineOsc.frequency.setTargetAtTime(38 + ratio * 85, audioCtx.currentTime, 0.08);
      engineGain.gain.setTargetAtTime(0.05 + ratio * 0.07, audioCtx.currentTime, 0.08);
    } catch (e) {}
  }

  function stopEngineSound() {
    try {
      if (engineOsc) { engineOsc.stop(); engineOsc.disconnect(); engineOsc = null; }
    } catch (e) {}
  }

  function playHorn() {
    try {
      ensureAudio();
      const now = audioCtx.currentTime;
      for (const freq of Array.of(420, 520)) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      }
    } catch (e) {}
  }

  function buildPubgCar(type, color) {
    const root = new pc.Entity();
    const bodyMat = mat(...color);
    bodyMat.gloss = 0.85; bodyMat.metalness = 0.55; bodyMat.useMetalness = true; bodyMat.update();
    const darkMat = mat(0.12, 0.13, 0.15);
    const rimMat = mat(0.8, 0.82, 0.86);
    rimMat.metalness = 0.8; rimMat.gloss = 0.9; rimMat.update();
    const lightOffMat = mat(0.4, 0.4, 0.35);
    const lightOnMat = mat(1, 0.98, 0.85, true);
    const tailMat = mat(0.9, 0.1, 0.1, true);

    if (type === 'buggy') {
      // PUBG Open Roll-Cage Buggy
      shape(root, 'box', Array.of(0, 0.5, 0), Array.of(1.7, 0.35, 3.8), bodyMat);
      shape(root, 'box', Array.of(0, 1.25, -0.2), Array.of(1.4, 0.08, 1.5), darkMat);
      shape(root, 'box', Array.of(-0.68, 0.9, 0.45), Array.of(0.07, 0.7, 0.07), darkMat);
      shape(root, 'box', Array.of(0.68, 0.9, 0.45), Array.of(0.07, 0.7, 0.07), darkMat);
      shape(root, 'box', Array.of(-0.68, 0.9, -0.85), Array.of(0.07, 0.7, 0.07), darkMat);
      shape(root, 'box', Array.of(0.68, 0.9, -0.85), Array.of(0.07, 0.7, 0.07), darkMat);
    } else if (type === 'dacia') {
      // PUBG Classic Dacia 1300 Sedan
      shape(root, 'box', Array.of(0, 0.58, 0), Array.of(2.0, 0.55, 4.4), bodyMat);
      shape(root, 'box', Array.of(0, 1.15, -0.15), Array.of(1.75, 0.52, 2.1), bodyMat);
    } else {
      // PUBG Military UAZ Jeep + Spare Wheel on Back
      shape(root, 'box', Array.of(0, 0.7, 0), Array.of(2.15, 0.7, 4.2), bodyMat);
      shape(root, 'box', Array.of(0, 1.62, -0.45), Array.of(1.9, 0.12, 2.0), darkMat);
      shape(root, 'box', Array.of(-0.9, 1.28, 0.5), Array.of(0.07, 0.6, 0.07), darkMat);
      shape(root, 'box', Array.of(0.9, 1.28, 0.5), Array.of(0.07, 0.6, 0.07), darkMat);
      const spare = shape(root, 'cylinder', Array.of(0, 0.95, -2.18), Array.of(0.82, 0.3, 0.82), darkMat);
      spare.setLocalEulerAngles(90, 0, 0);
    }

    // Dashboard & Rotating Steering Wheel
    shape(root, 'box', Array.of(0, 0.96, 0.72), Array.of(1.65, 0.2, 0.35), darkMat);
    const steerPivot = new pc.Entity();
    steerPivot.setLocalPosition(-0.35, 1.1, 0.55);
    steerPivot.setLocalEulerAngles(65, 0, 0);
    root.addChild(steerPivot);
    shape(steerPivot, 'cylinder', Array.of(0, 0, 0), Array.of(0.36, 0.05, 0.36), darkMat);
    shape(steerPivot, 'box', Array.of(0, 0.03, 0), Array.of(0.32, 0.02, 0.05), rimMat);

    // Headlights & SpotLight
    const hl1 = shape(root, 'box', Array.of(-0.68, 0.68, 2.12), Array.of(0.38, 0.2, 0.05), lightOffMat);
    const hl2 = shape(root, 'box', Array.of(0.68, 0.68, 2.12), Array.of(0.38, 0.2, 0.05), lightOffMat);
    shape(root, 'box', Array.of(-0.68, 0.68, -2.12), Array.of(0.38, 0.2, 0.05), tailMat);
    shape(root, 'box', Array.of(0.68, 0.68, -2.12), Array.of(0.38, 0.2, 0.05), tailMat);

    const spot = new pc.Entity();
    spot.addComponent('light', { type: 'spot', color: new pc.Color(1, 0.95, 0.8), intensity: 4.5, range: 60, innerConeAngle: 25, outerConeAngle: 45, castShadows: false });
    spot.setLocalPosition(0, 0.8, 2.15);
    spot.setLocalEulerAngles(-85, 0, 0);
    spot.enabled = false;
    root.addChild(spot);

    const wheels = Array.of();
    for (const wx of Array.of(-1.05, 1.05)) {
      for (const wz of Array.of(1.35, -1.35)) {
        const w = shape(root, 'cylinder', Array.of(wx, 0.44, wz), Array.of(0.88, 0.4, 0.88), darkMat);
        w.setLocalEulerAngles(0, 0, 90);
        wheels.push(w);
      }
    }
    app.root.addChild(root);
    return { root, wheels, steerPivot, hl1, hl2, spot, lightOffMat, lightOnMat };
  }

  const spawns = Array.of(
    { type: 'uaz',   pos: Array.of(8, 0, 15),    yaw: 0,    color: Array.of(0.22, 0.34, 0.2) },  // Olive Military UAZ
    { type: 'dacia', pos: Array.of(-10, 0, -15), yaw: 180,  color: Array.of(0.85, 0.68, 0.15) }, // Yellow PUBG Dacia
    { type: 'buggy', pos: Array.of(50, 0, 35),   yaw: -90,  color: Array.of(0.85, 0.22, 0.15) }, // Red Roll-Cage Buggy
    { type: 'uaz',   pos: Array.of(-65, 0, -55), yaw: 90,   color: Array.of(0.18, 0.35, 0.65) }, // Blue UAZ
    { type: 'dacia', pos: Array.of(95, 0, -75),  yaw: 0,    color: Array.of(0.88, 0.88, 0.9) }   // White Dacia
  );

  const list = spawns.map(s => {
    const mesh = buildPubgCar(s.type, s.color);
    mesh.root.setPosition(...s.pos);
    mesh.root.setEulerAngles(0, s.yaw, 0);
    return { pos: Array.from(s.pos), yaw: s.yaw, speed: 0, steerAngle: 0, driver: null, lightsOn: false, entity: mesh.root, mesh };
  });
