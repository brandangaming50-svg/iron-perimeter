import * as pc from 'playcanvas';
import { move, rayBox, body } from './physics.js';
import { mat, shape } from './world.js';

export function createEnemies(app, world) {
  const uniformMat = mat(0.22, 0.28, 0.18);
  const vestMat = mat(0.12, 0.13, 0.14);
  const skinMat = mat(0.82, 0.65, 0.52);
  const helmetMat = mat(0.15, 0.2, 0.14);
  const gunMat = mat(0.08, 0.08, 0.09);
  const flashMat = mat(1, 0.75, 0.2, true);

  function buildBotMesh() {
    const root = new pc.Entity();
    // Legs, Torso, Tactical Vest, Head & Helmet
    shape(root, 'box', Array.of(-0.14, 0.45, 0), Array.of(0.18, 0.9, 0.2), uniformMat);
    shape(root, 'box', Array.of(0.14, 0.45, 0), Array.of(0.18, 0.9, 0.2), uniformMat);
    shape(root, 'box', Array.of(0, 1.18, 0), Array.of(0.52, 0.62, 0.28), vestMat);
    shape(root, 'sphere', Array.of(0, 1.65, 0), Array.of(0.28, 0.3, 0.28), skinMat);
    shape(root, 'sphere', Array.of(0, 1.72, 0), Array.of(0.32, 0.22, 0.32), helmetMat);
    // Rifle & Muzzle Flash
    shape(root, 'box', Array.of(0.24, 1.25, 0.32), Array.of(0.07, 0.12, 0.65), gunMat);
    const flash = shape(root, 'sphere', Array.of(0.24, 1.25, 0.7), Array.of(0.18, 0.18, 0.18), flashMat);
    flash.enabled = false;
    app.root.addChild(root);
    return { root, flash };
  }

  const botCoords = Array.of(
    Array.of(15, -25), Array.of(-20, -35), Array.of(35, 18), Array.of(-35, 22),
    Array.of(65, -60), Array.of(-65, -65), Array.of(70, 65), Array.of(-75, 65),
    Array.of(0, -95), Array.of(0, 95), Array.of(110, 0), Array.of(-110, 0)
  );

  const bots = botCoords.map(pt => {
    const mesh = buildBotMesh();
    const pos = Array.of(pt.at(0), 0, pt.at(1));
    mesh.root.setPosition(...pos);
    const targetObj = {
      entity: mesh.root,
      hp: 100,
      box: { min: Array.of(pos.at(0) - 0.4, 0, pos.at(2) - 0.4), max: Array.of(pos.at(0) + 0.4, 1.85, pos.at(2) + 0.4) }
    };
    world.targets.push(targetObj);
    return {
      spawn: Array.from(pos), pos, yaw: 0, fireTimer: 1 + Math.random() * 2,
      flashTimer: 0, respawnTimer: 0, mesh, targetObj
    };
  });

  // Player Health HUD Bar
  const hpBox = document.createElement('div');
  Object.assign(hpBox.style, {
    position: 'fixed', bottom: '18px', left: '50%', transform: 'translateX(-50%)',
    padding: '6px 18px', background: 'rgba(15,20,25,0.8)', color: '#4caf50',
    border: '2px solid rgba(255,255,255,0.5)', borderRadius: '20px',
    fontWeight: 'bold', fontSize: '15px', zIndex: '995', display: 'none'
  });
  document.body.appendChild(hpBox);

  function update(dt, player, playing) {
    if (!playing || player.online) {
      hpBox.style.display = 'none';
      return;
    }
    hpBox.style.display = 'block';
    if (player.hp === undefined) player.hp = 100;
    hpBox.textContent = 'HP: ' + Math.max(0, Math.round(player.hp)) + ' / 100';
    hpBox.style.color = player.hp > 40 ? '#4caf50' : '#ff5252';

    for (const b of bots) {
      // Check if killed by player gunfire or vehicle
      if (b.targetObj.hp <= 0) {
        if (b.respawnTimer === 0) {
          b.respawnTimer = 8;
          b.mesh.flash.enabled = false;
          b.mesh.root.setEulerAngles(88, b.yaw, 0);
          b.mesh.root.setPosition(b.pos.at(0), 0.25, b.pos.at(2));
        }
        b.respawnTimer -= dt;
        if (b.respawnTimer <= 0) {
          b.respawnTimer = 0;
          b.targetObj.hp = 100;
          b.pos.splice(0, 3, b.spawn.at(0), 0, b.spawn.at(2));
          b.mesh.root.setEulerAngles(0, 0, 0);
        }
        continue;
      }

      if (b.flashTimer > 0) {
        b.flashTimer -= dt;
        if (b.flashTimer <= 0) b.mesh.flash.enabled = false;
      }

      const dx = player.pos.at(0) - b.pos.at(0);
      const dz = player.pos.at(2) - b.pos.at(2);
      const dist = Math.hypot(dx, dz);

      if (dist < 65 && dist > 1.2) {
        b.yaw = Math.atan2(dx, dz) * 180 / Math.PI;
        b.mesh.root.setEulerAngles(0, b.yaw, 0);

        // Move towards player if far
        if (dist > 14) {
          const vx = (dx / dist) * 3.2 * dt;
          const vz = (dz / dist) * 3.2 * dt;
          move(b.pos, Array.of(vx, 0, vz), 1.8, world.boxes);
        }

        // Shoot at player if line of sight is clear
        b.fireTimer -= dt;
        if (b.fireTimer <= 0) {
          b.fireTimer = 1.1 + Math.random() * 0.9;
          const origin = Array.of(b.pos.at(0), 1.4, b.pos.at(2));
          const dir = Array.of(dx / dist, 0, dz / dist);
          const wallHit = Math.min(65, ...world.boxes.map(box => rayBox(origin, dir, box)));
          if (wallHit >= dist - 0.5) {
            b.mesh.flash.enabled = true;
            b.flashTimer = 0.08;
            const dmg = player.vehicle ? 3 : 8;
            player.hp = Math.max(0, player.hp - dmg);
            if (player.hp <= 0) {
              player.hp = 100;
              player.pos.splice(0, 3, 0, 0, 20);
            }
          }
        }
      }

      b.mesh.root.setPosition(b.pos.at(0), b.pos.at(1), b.pos.at(2));
      b.targetObj.box.min.splice(0, 3, b.pos.at(0) - 0.4, 0, b.pos.at(2) - 0.4);
      b.targetObj.box.max.splice(0, 3, b.pos.at(0) + 0.4, 1.85, b.pos.at(2) + 0.4);
    }
  }

  return { update };
}
