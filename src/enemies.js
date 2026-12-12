import * as pc from 'playcanvas';
import { move, rayBox } from './physics.js';
import { mat, shape } from './world.js';

export function createEnemies(app, world) {
  const uniformMat = mat(0.22, 0.28, 0.18);
  const vestMat = mat(0.12, 0.13, 0.14);
  const skinMat = mat(0.82, 0.65, 0.52);
  const helmetMat = mat(0.15, 0.2, 0.14);
  const gunMat = mat(0.08, 0.08, 0.09);
  const flashMat = mat(1, 0.75, 0.2, true);
  const hitBodyMat = mat(1, 0.15, 0.15, true);

  let audioCtx = null;
  function playHitSound(isKill) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isKill ? 950 : 650, now);
      osc.frequency.exponentialRampToValueAtTime(isKill ? 1400 : 300, now + 0.09);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch (e) {}
  }

  // Hitmarker UI on Crosshair + Screen Damage Vignette
  const hitMark = document.createElement('div');
  hitMark.textContent = '✕';
  Object.assign(hitMark.style, {
    position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%, -50%) scale(1.4)',
    color: '#ff2a2a', fontSize: '26px', fontWeight: 'bold', pointerEvents: 'none',
    textShadow: '0 0 8px #000', zIndex: '997', opacity: '0', transition: 'opacity 0.12s ease'
  });
  document.body.appendChild(hitMark);

  const dmgFlash = document.createElement('div');
  Object.assign(dmgFlash.style, {
    position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '996',
    boxShadow: 'inset 0 0 65px rgba(255, 0, 0, 0.75)', opacity: '0', transition: 'opacity 0.15s ease'
  });
  document.body.appendChild(dmgFlash);

  let hitUIReset = 0;
  let dmgUIReset = 0;
  function triggerHitEffect(isKill) {
    hitMark.style.color = isKill ? '#ffeb3b' : '#ff2a2a';
    hitMark.style.opacity = '1';
    hitUIReset = 0.18;
    playHitSound(isKill);
  }

  function buildBotMesh() {
    const root = new pc.Entity();
    shape(root, 'box', Array.of(-0.14, 0.45, 0), Array.of(0.18, 0.9, 0.2), uniformMat);
    shape(root, 'box', Array.of(0.14, 0.45, 0), Array.of(0.18, 0.9, 0.2), uniformMat);
    const torso = shape(root, 'box', Array.of(0, 1.18, 0), Array.of(0.54, 0.64, 0.3), vestMat);
    shape(root, 'sphere', Array.of(0, 1.65, 0), Array.of(0.3, 0.32, 0.3), skinMat);
    shape(root, 'sphere', Array.of(0, 1.72, 0), Array.of(0.34, 0.24, 0.34), helmetMat);
    shape(root, 'box', Array.of(0.24, 1.25, 0.32), Array.of(0.07, 0.12, 0.65), gunMat);
    const flash = shape(root, 'sphere', Array.of(0.24, 1.25, 0.7), Array.of(0.2, 0.2, 0.2), flashMat);
    flash.enabled = false;
    app.root.addChild(root);
    return { root, torso, flash };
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
      box: { min: Array.of(pos.at(0) - 0.55, 0, pos.at(2) - 0.55), max: Array.of(pos.at(0) + 0.55, 1.95, pos.at(2) + 0.55) }
    };
    world.targets.push(targetObj);
    return {
      spawn: Array.from(pos), pos, lastHp: 100, yaw: 0, fireTimer: 1 + Math.random() * 2,
      flashTimer: 0, hitGlowTimer: 0, respawnTimer: 0, mesh, targetObj
    };
  });

  let kills = 0;
  const hpBox = document.createElement('div');
  Object.assign(hpBox.style, {
    position: 'fixed', bottom: '18px', left: '50%', transform: 'translateX(-50%)',
    padding: '6px 18px', background: 'rgba(15,20,25,0.85)', color: '#4caf50',
    border: '2px solid rgba(255,255,255,0.5)', borderRadius: '20px',
    fontWeight: 'bold', fontSize: '14px', zIndex: '995', display: 'none'
  });
  document.body.appendChild(hpBox);

  function update(dt, player, playing) {
    if (hitUIReset > 0) {
      hitUIReset -= dt;
      if (hitUIReset <= 0) hitMark.style.opacity = '0';
    }
    if (dmgUIReset > 0) {
      dmgUIReset -= dt;
      if (dmgUIReset <= 0) dmgFlash.style.opacity = '0';
    }

    if (!playing || player.online) {
      hpBox.style.display = 'none';
      return;
    }
    hpBox.style.display = 'block';
    if (player.hp === undefined) player.hp = 100;
    hpBox.textContent = 'HP: ' + Math.max(0, Math.round(player.hp)) + ' | KILLS: ' + kills;
    hpBox.style.color = player.hp > 40 ? '#4caf50' : '#ff5252';

    for (const b of bots) {
      // Detect when player shoots this bot
      if (b.targetObj.hp < b.lastHp) {
        const isKill = b.targetObj.hp <= 0;
        if (isKill) kills++;
        triggerHitEffect(isKill);
        b.mesh.torso.render.material = hitBodyMat;
        b.hitGlowTimer = 0.15;
        b.lastHp = b.targetObj.hp;
      }

      if (b.hitGlowTimer > 0) {
        b.hitGlowTimer -= dt;
        if (b.hitGlowTimer <= 0) b.mesh.torso.render.material = vestMat;
      }

      if (b.targetObj.hp <= 0) {
        if (b.respawnTimer === 0) {
          b.respawnTimer = 7;
          b.mesh.flash.enabled = false;
          b.mesh.root.setEulerAngles(88, b.yaw, 0);
          b.mesh.root.setPosition(b.pos.at(0), 0.25, b.pos.at(2));
        }
        b.respawnTimer -= dt;
        if (b.respawnTimer <= 0) {
          b.respawnTimer = 0;
          b.targetObj.hp = 100;
          b.lastHp = 100;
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

      if (dist < 70 && dist > 1.2) {
        b.yaw = Math.atan2(dx, dz) * 180 / Math.PI;
        b.mesh.root.setEulerAngles(0, b.yaw, 0);

        if (dist > 14) {
          const vx = (dx / dist) * 3.2 * dt;
          const vz = (dz / dist) * 3.2 * dt;
          move(b.pos, Array.of(vx, 0, vz), 1.8, world.boxes);
        }

        b.fireTimer -= dt;
        if (b.fireTimer <= 0) {
          b.fireTimer = 1.1 + Math.random() * 0.9;
          const origin = Array.of(b.pos.at(0), 1.4, b.pos.at(2));
          const dir = Array.of(dx / dist, 0, dz / dist);
          const wallHit = Math.min(70, ...world.boxes.map(box => rayBox(origin, dir, box)));
          if (wallHit >= dist - 0.5) {
            b.mesh.flash.enabled = true;
            b.flashTimer = 0.08;
            const dmg = player.vehicle ? 3 : 8;
            player.hp = Math.max(0, player.hp - dmg);
            dmgFlash.style.opacity = '1';
            dmgUIReset = 0.2;
            if (player.hp <= 0) {
              player.hp = 100;
              player.pos.splice(0, 3, 0, 0, 20);
            }
          }
        }
      }

      b.mesh.root.setPosition(b.pos.at(0), b.pos.at(1), b.pos.at(2));
      b.targetObj.box.min.splice(0, 3, b.pos.at(0) - 0.55, 0, b.pos.at(2) - 0.55);
      b.targetObj.box.max.splice(0, 3, b.pos.at(0) + 0.55, 1.95, b.pos.at(2) + 0.55);
    }
  }

  return { update };
}
