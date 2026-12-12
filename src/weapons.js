import * as pc from 'playcanvas';
import { sound } from './sound.js';
import { WEAPONS } from './config.js';
import { rayBox } from './physics.js';
import { mat, shape } from './world.js';

export function createWeapons(app, camera, world, hooks = {}) {
  const ammo = WEAPONS.map(w => ({ mag: w.mag, reserve: w.reserve }));
  const dark = mat(0.08, 0.09, 0.1), yellow = mat(1, 0.75, 0.2, true), redSpark = mat(1, 0.15, 0.1, true);
  const gun = new pc.Entity();
  camera.addChild(gun);
  const metal = mat(0.14, 0.15, 0.17), glove = mat(0.12, 0.1, 0.07), sleeve = mat(0.24, 0.28, 0.17);

  const models = WEAPONS.map(w => {
    const g = new pc.Entity(), L = w.length;
    gun.addChild(g);
    const part = (type, pos, size, m, tilt = 0) => {
      const e = shape(g, type, pos, size, m);
      e.setLocalEulerAngles(tilt, 0, 0);
      e.render.castShadows = false;
    };
    part('box', Array.of(0, 0, 0), Array.of(0.07, 0.1, L * 0.6), metal);
    part('cylinder', Array.of(0, 0.015, -L * 0.5), Array.of(0.032, L * 0.45, 0.032), dark, 90);
    part('box', Array.of(0, 0.06, -0.02), Array.of(0.025, 0.025, L * 0.45), dark);
    part('box', Array.of(0, 0.085, -L * 0.25), Array.of(0.012, 0.035, 0.012), dark);
    part('box', Array.of(0, -0.1, L * 0.18), Array.of(0.045, 0.12, 0.06), dark, -15);
    part('box', Array.of(0, -0.11, 0.12 * L), Array.of(0.1, 0.08, 0.09), glove);
    part('box', Array.of(0.05, -0.18, L * 0.18 + 0.17), Array.of(0.11, 0.11, 0.34), sleeve, 20);
    if (L > 0.3) {
      part('box', Array.of(0, -0.12, -L * 0.08), Array.of(0.045, 0.16, 0.08), metal, 12);
      part('box', Array.of(0, -0.02, L * 0.45), Array.of(0.055, 0.11, L * 0.3), dark);
      part('box', Array.of(-0.02, -0.08, -L * 0.27), Array.of(0.1, 0.07, 0.11), glove);
      part('box', Array.of(-0.15, -0.17, -L * 0.1), Array.of(0.1, 0.1, 0.38), sleeve, 25);
    }
    if (w.name === 'Sniper') part('cylinder', Array.of(0, 0.11, 0), Array.of(0.06, 0.3, 0.06), metal, 90);
    return g;
  });

  const flash = shape(camera, 'sphere', Array.of(0.25, -0.2, -1), Array.of(0.14, 0.14, 0.14), yellow);
  flash.enabled = false;
  let index = 0, wait = 0, reloading = 0, held = false, kick = 0;

  function trace(origin, dir, damage) {
    let best = 280, hit = null;
    for (const b of world.boxes) best = Math.min(best, rayBox(origin, dir, b));
    if (dir.at(1) < 0) best = Math.min(best, -origin.at(1) / dir.at(1));
    for (const t of world.targets) {
      const d = t.hp > 0 ? rayBox(origin, dir, t.box) : Infinity;
      if (d < best) { best = d; hit = t; }
    }
    const impactPos = origin.map((v, i) => v + dir.at(i) * best);
    const sparkSize = hit ? 0.24 : 0.11;
    const mark = shape(app.root, 'sphere', impactPos, Array.of(sparkSize, sparkSize, sparkSize), hit ? redSpark : yellow);
    mark.render.castShadows = false;
    setTimeout(() => mark.destroy(), hit ? 200 : 120);

    if (hit) {
      hit.hp = Math.max(0, hit.hp - damage);
    }
  }

  return {
    index: () => index,
    reset() {
      reloading = 0;
      WEAPONS.forEach((w, i) => Object.assign(ammo.at(i), { mag: w.mag, reserve: w.reserve }));
    },
    update(dt, input, player) {
      let w = WEAPONS.at(index), a = ammo.at(index);
      wait -= dt;
      kick = Math.max(0, kick - dt * 0.6);

      if (input.swap) {
        index = (index + 1) % WEAPONS.length;
        w = WEAPONS.at(index);
        a = ammo.at(index);
        reloading = 0;
        wait = 0.3;
        input.swap = false;
      }

      if ((input.reload || (input.fire && !a.mag)) && !reloading && a.mag < w.mag && a.reserve) {
        reloading = w.reload;
        hooks.reload?.(index);
        sound.play('reload');
      }
      input.reload = false;

      if (reloading) {
        reloading = Math.max(0, reloading - dt);
        if (!reloading) {
          const n = Math.min(w.mag - a.mag, a.reserve);
          a.mag += n;
          a.reserve -= n;
        }
      }

      if (input.fire && (w.auto || !held) && wait <= 0 && !reloading && a.mag) {
        a.mag--;
        wait = w.delay;
        kick = 0.08;
        sound.play(w.name);

        const o = camera.getPosition(), f = camera.forward;
        const spread = w.spread * (input.aim ? 0.3 : 1) * Math.PI / 180;
        for (let p = 0; p < w.pellets; p++) {
          const d = Array.of(f.x, f.y, f.z).map(v => v + (Math.random() - 0.5) * spread * 2);
          const l = Math.hypot(...d);
          trace(Array.of(o.x, o.y, o.z), d.map(v => v / l), w.damage);
        }
        hooks.shot?.(index, Array.of(f.x, f.y, f.z), input.aim);
        player.pitch = Math.min(85, player.pitch + w.recoil);
      }

      held = input.fire;
      flash.enabled = kick > 0.04;
      models.forEach((m, i) => { m.enabled = i === index; });
      gun.setLocalPosition(input.aim ? 0 : 0.25, reloading ? -0.4 : input.aim ? -0.14 : -0.22, -0.5 + kick);
      flash.setLocalPosition(input.aim ? 0 : 0.25, input.aim ? -0.12 : -0.2, -0.55 - w.length / 2);
      return w.name + '\n' + (reloading ? 'Reloading' : a.mag + ' / ' + a.reserve);
    }
  };
}
