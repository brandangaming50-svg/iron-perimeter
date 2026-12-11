import * as pc from 'playcanvas';
import { sound } from './sound.js';
import { WEAPONS } from './config.js';
import { rayBox } from './physics.js';
import { mat, shape } from './world.js';
export function createWeapons(app, camera, world, hooks = {}) {
  const ammo = WEAPONS.map(w => ({ mag:w.mag, reserve:w.reserve }));
  const dark = mat(.08,.09,.1), yellow = mat(1,.75,.2,true)
  const impactMat = mat(1,.25,.06,true);
  const flashMat = mat(1,.4,.08,true);
  const gun = new pc.Entity(); camera.addChild(gun);
  const metal = mat(.14,.15,.17), glove = mat(.12,.1,.07), sleeve = mat(.24,.28,.17);
  const models = WEAPONS.map(w => {
    const g = new pc.Entity(), L = w.length; gun.addChild(g);
    const part = (type, pos, size, m, tilt = 0) => { const e = shape(g, type, pos, size, m); e.setLocalEulerAngles(tilt,0,0); e.render.castShadows = false; };
    part('box', [0,0,0], [0.07,0.1,L*0.6], metal);                      // receiver
    part('cylinder', [0,0.015,-L*0.5], [0.032,L*0.45,0.032], dark, 90);  // barrel
    part('box', [0,0.06,-0.02], [0.025,0.025,L*0.45], dark);             // rail and sight
    part('box', [0,0.085,-L*0.25], [0.012,0.035,0.012], dark);
    part('box', [0,-0.1,L*0.18], [0.045,0.12,0.06], dark, -15);          // grip
    part('box', [0,-0.11,0.12*L], [0.1,0.08,0.09], glove);
    part('box', [0.05,-0.18,L*0.18+0.17], [0.11,0.11,0.34], sleeve, 20);
    if (L > 0.3) {
      part('box', [0,-0.12,-L*0.08], [0.045,0.16,0.08], metal, 12);      // magazine
      part('box', [0,-0.02,L*0.45], [0.055,0.11,L*0.3], dark);           // stock
      part('box', [-0.02,-0.08,-L*0.27], [0.1,0.07,0.11], glove);        // support hand
      part('box', [-0.15,-0.17,-L*0.1], [0.1,0.1,0.38], sleeve, 25);
    }
    if (w.name === 'Sniper') part('cylinder', [0,0.11,0], [0.06,0.3,0.06], metal, 90);
    return g;
  });
  const flash = shape(camera, 'sphere', [0.25,-0.2,-1], [0.12,0.12,0.12], yellow);
  flash.enabled = false;
  // V2 IMPACT AND RECOIL UPGRADE
  const flashGlow = shape(camera, 'sphere', [0.25,-0.2,-1.05], [0.2,0.2,0.2], flashMat);
  flashGlow.enabled = false;
  let index = 0, wait = 0, reloading = 0, reloadStage = 0, held = false, kick = 0, audio, impactWait = 0;
  function bang(w) {
    audio ||= new AudioContext();
    const n = audio.sampleRate * 0.12, buf = audio.createBuffer(1, n, audio.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random()*2-1) * (1-i/n)**3;
    const src = audio.createBufferSource(), gain = audio.createGain();
    gain.gain.value = Math.min(0.5, 0.1 + w.damage*w.pellets/300) * sound.volume;
    src.buffer = buf; src.connect(gain).connect(audio.destination); src.start();
  }
  function trace(origin, dir, damage) {
    let best = 100, hit = null;
    for (const b of world.boxes) best = Math.min(best, rayBox(origin, dir, b));
    if (dir[1] < 0) best = Math.min(best, -origin[1]/dir[1]);
    for (const t of world.targets) {
      const d = t.hp > 0 ? rayBox(origin, dir, t.box) : Infinity;
      if (d < best) { best = d; hit = t; }
    }
    const mark = shape(app.root, 'sphere', origin.map((v,i) => v + dir[i]*best), hit ? [0.16,0.16,0.16] : [0.08,0.08,0.08], hit ? impactMat : yellow);
    setTimeout(() => mark.destroy(), 120);
    if (hit) {
      if (impactWait <= 0) { sound.play('impact'); impactWait = 0.07; }
    }
    if (hit && (hit.hp -= damage) <= 0) {
      hit.entity.enabled = false;
      setTimeout(() => { hit.hp = 100; hit.entity.enabled = true; }, 3000);
    }
  }
  return {
    index: () => index,
    reset() { reloading = 0; reloadStage = 0; WEAPONS.forEach((w, i) => Object.assign(ammo[i], { mag:w.mag, reserve:w.reserve })); },
    update(dt, input, player) {
      let w = WEAPONS[index], a = ammo[index];
      wait -= dt; impactWait = Math.max(0, impactWait-dt); kick = Math.max(0, kick - dt*0.8);
      if (input.swap) { index = (index+1) % WEAPONS.length; w = WEAPONS[index]; a = ammo[index]; reloading = 0; reloadStage = 0; wait = 0.3; sound.play('switch'); input.swap = false; }
      if ((input.reload || (input.fire && !a.mag)) && !reloading && a.mag < w.mag && a.reserve) {
        reloading = w.reload; reloadStage = 0;
        hooks.reload?.(index); sound.play('reload-start');
      }
      input.reload = false;
      if (reloading) {
        reloading = Math.max(0, reloading - dt);
        if (reloadStage === 0 && reloading <= w.reload * 0.52) {
          reloadStage = 1; sound.play('reload-mag');
        }
        if (!reloading) {
          const n = Math.min(w.mag - a.mag, a.reserve);
          a.mag += n; a.reserve -= n;
          reloadStage = 0; sound.play('reload-bolt');
        }
      }
      if (input.fire && (w.auto || !held) && wait <= 0 && !reloading && a.mag) {
        a.mag--; wait = w.delay; kick = Math.min(0.22, 0.06 + w.recoil*0.025); sound.play(w.sound || 'fire-rifle');
        const o = camera.getPosition(), f = camera.forward, spread = w.spread * (input.aim ? 0.3 : 1) * Math.PI/180;
        for (let p = 0; p < w.pellets; p++) {
          const d = [f.x,f.y,f.z].map(v => v + (Math.random()-0.5)*spread*2), l = Math.hypot(...d);
          trace([o.x,o.y,o.z], d.map(v => v/l), w.damage);
        }
        hooks.shot?.(index, [f.x,f.y,f.z], input.aim);
        player.pitch = Math.min(85, player.pitch + w.recoil);
      }
      held = input.fire;
      flash.enabled = kick > 0.04; flashGlow.enabled = kick > 0.04;
      models.forEach((m, i) => m.enabled = i === index);
      gun.setLocalPosition(input.aim ? 0 : 0.25, reloading ? -0.4 : input.aim ? -0.14 : -0.22, -0.5 + kick);
      flash.setLocalPosition(input.aim ? 0 : 0.25, input.aim ? -0.12 : -0.2, -0.55 - w.length/2);
      flashGlow.setLocalPosition(input.aim ? 0 : 0.25, input.aim ? -0.12 : -0.2, -0.62 - w.length/2);
      return `${w.name}\n${reloading ? 'Reloading' : a.mag + ' / ' + a.reserve}`;
    }
  };
}
