import * as pc from 'playcanvas';
import { move } from './physics.js';
import { mat, shape } from './world.js';

export function createVehicles(app, world) {
  // Build a detailed 3D off-road vehicle mesh
  function buildCarMesh(color) {
    const root = new pc.Entity();
    const bodyMat = mat(...color);
    bodyMat.shininess = 60;
    bodyMat.metalness = 0.4;
    bodyMat.useMetalness = true;
    bodyMat.update();

    const darkMat = mat(0.12, 0.13, 0.15);
    const glassMat = mat(0.1, 0.2, 0.28);
    const lightMat = mat(1, 0.95, 0.8, true);
    const tailMat = mat(0.9, 0.1, 0.1, true);

    // Chassis & Hood
    shape(root, 'box', [0, 0.65, 0], [2.1, 0.65, 4.2], bodyMat);
    // Cabin / Roof
    shape(root, 'box', [0, 1.25, -0.2], [1.85, 0.65, 2.1], bodyMat);
    // Windshield & Windows
    shape(root, 'box', [0, 1.25, 0.86], [1.7, 0.52, 0.05], glassMat);
    shape(root, 'box', [0, 1.25, -1.26], [1.7, 0.52, 0.05], glassMat);
    // Bumpers
    shape(root, 'box', [0, 0.45, 2.15], [2.2, 0.3, 0.25], darkMat);
    shape(root, 'box', [0, 0.45, -2.15], [2.2, 0.3, 0.25], darkMat);
    // Headlights & Taillights
    shape(root, 'box', [-0.7, 0.7, 2.11], [0.4, 0.2, 0.05], lightMat);
    shape(root, 'box', [0.7, 0.7, 2.11], [0.4, 0.2, 0.05], lightMat);
    shape(root, 'box', [-0.7, 0.7, -2.11], [0.4, 0.2, 0.05], tailMat);
    shape(root, 'box', [0.7, 0.7, -2.11], [0.4, 0.2, 0.05], tailMat);

    // 4 Wheels
    const wheels = [];
    for (const wx of [-1.05, 1.05]) {
      for (const wz of [1.3, -1.3]) {
        const w = shape(root, 'cylinder', [wx, 0.42, wz], [0.84, 0.38, 0.84], darkMat);
        w.setLocalEulerAngles(0, 0, 90);
        wheels.push(w);
      }
    }
    app.root.addChild(root);
    return { root, wheels };
  }

  // Spawn 4 vehicles across the enlarged map
  const spawns = [
    { pos:, yaw: 0, color: [0.85, 0.2, 0.15] },     // Red SUV
    { pos: [-10, 0, -15], yaw: 180, color: [0.15, 0.45, 0.8] }, // Blue SUV
    { pos:, yaw: -90, color: [0.2, 0.65, 0.25] },   // Green Jeep
    { pos: [-55, 0, -45], yaw: 90, color: [0.85, 0.65, 0.1] },  // Yellow Jeep
  ];

  const list = spawns.map(s => {
    const mesh = buildCarMesh(s.color);
    mesh.root.setPosition(...s.pos);
    mesh.root.setEulerAngles(0, s.yaw, 0);
    return {
      pos: [...s.pos],
      yaw: s.yaw,
      speed: 0,
      driver: null,
      entity: mesh.root,
      wheels: mesh.wheels
    };
  });

  // Create on-screen Touch/Click Button for Mobile & Desktop
  const btn = document.createElement('button');
  btn.id = 'veh-btn';
  btn.textContent = 'DRIVE';
  Object.assign(btn.style, {
    position: 'fixed', bottom: '130px', right: '25px', zIndex: '999',
    padding: '12px 20px', fontSize: '15px', fontWeight: 'bold',
    background: '#ff9800', color: '#000', border: '2px solid #fff',
    borderRadius: '10px', boxShadow: '0 4px 10px rgba(0,0,0,0.5)',
    display: 'none', cursor: 'pointer'
  });
  document.body.appendChild(btn);

  let interactPressed = false;
  btn.addEventListener('pointerdown', e => {
    e.stopPropagation();
    interactPressed = true;
  });
  window.addEventListener('keydown', e => {
    if (e.code === 'KeyE') interactPressed = true;
  });

  function update(dt, input, player, camera) {
    // Check nearest vehicle
    let nearest = null;
    let minDist = 4.5;
    for (const v of list) {
      const dx = v.pos[0] - player.pos[0];
      const dz = v.pos[2] - player.pos[2];
      const d = Math.hypot(dx, dz);
      if (d < minDist) { minDist = d; nearest = v; }
    }

    // Show/Hide button
    if (player.vehicle) {
      btn.style.display = 'block';
      btn.textContent = 'EXIT CAR';
      btn.style.background = '#f44336';
      btn.style.color = '#fff';
    } else if (nearest) {
      btn.style.display = 'block';
      btn.textContent = 'DRIVE [E]';
      btn.style.background = '#ff9800';
      btn.style.color = '#000';
    } else {
      btn.style.display = 'none';
    }

    // Enter or Exit Vehicle
    if (interactPressed) {
      interactPressed = false;
      if (player.vehicle) {
        const v = player.vehicle;
        const rad = v.yaw * Math.PI / 180;
        player.pos[0] = v.pos[0] - Math.cos(rad) * 2.5;
        player.pos[2] = v.pos[2] + Math.sin(rad) * 2.5;
        player.pos[1] = 0;
        v.driver = null;
        player.vehicle = null;
      } else if (nearest && !nearest.driver) {
        player.vehicle = nearest;
        nearest.driver = player;
        player.yaw = nearest.yaw;
        player.pitch = -10;
      }
    }

    // Update all vehicles
    for (const v of list) {
      if (v.driver === player) {
        const [steer, throttle] = input.axes();
        const maxSpeed = 24;
        const accel = 18;
        const friction = 8;

        if (throttle > 0.1) v.speed = Math.min(maxSpeed, v.speed + accel * throttle * dt);
        else if (throttle < -0.1) v.speed = Math.max(-maxSpeed * 0.5, v.speed + accel * throttle * dt);
        else {
          if (v.speed > 0) v.speed = Math.max(0, v.speed - friction * dt);
          else if (v.speed < 0) v.speed = Math.min(0, v.speed + friction * dt);
        }

        // Steering only works when moving
        if (Math.abs(v.speed) > 0.5) {
          const dir = v.speed > 0 ? 1 : -1;
          v.yaw -= steer * 110 * dir * dt;
        }

        const rad = v.yaw * Math.PI / 180;
        const vx = Math.sin(rad) * v.speed * dt;
        const vz = Math.cos(rad) * v.speed * dt;

        // Move with map collision
        const prevX = v.pos[0], prevZ = v.pos[2];
        move(v.pos, [vx, 0, vz], 1.8, world.boxes);
        // Stop speed if hit a wall
        if (Math.hypot(v.pos[0] - prevX, v.pos[2] - prevZ) < Math.hypot(vx, vz) * 0.5) {
          v.speed *= 0.2;
        }

        // Sync player to vehicle
        player.pos[0] = v.pos[0];
        player.pos[1] = v.pos[1];
        player.pos[2] = v.pos[2];

        // Third-person chase camera while driving
        const camYaw = (v.yaw + 180) * Math.PI / 180;
        camera.setPosition(
          v.pos[0] + Math.sin(camYaw) * 6.5,
          v.pos[1] + 3.2,
          v.pos[2] + Math.cos(camYaw) * 6.5
        );
        camera.setEulerAngles(-14, v.yaw + 180, 0);
      } else {
        // Friction for unoccupied rolling cars
        v.speed *= Math.pow(0.1, dt);
      }

      v.entity.setPosition(v.pos[0], v.pos[1], v.pos[2]);
      v.entity.setEulerAngles(0, v.yaw, 0);
    }
  }

  return { update, list };
}
