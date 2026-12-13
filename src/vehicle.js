
import * as pc from 'playcanvas';
import { move } from './physics.js';
import { mat, shape } from './world.js';

export function createVehicles(app, world) {

  // ==========================================
  // PROFESSIONAL SPORTS RACING CAR
  // ==========================================

  function buildDetailedBuggy(color) {

    const root = new pc.Entity();

    const bodyMat = mat(...color);
    bodyMat.gloss = 0.92;
    bodyMat.metalness = 0.65;
    bodyMat.useMetalness = true;
    bodyMat.update();

    const darkMat = mat(0.035, 0.045, 0.06);
    const glassMat = mat(0.08, 0.16, 0.22);
    const carbonMat = mat(0.025, 0.03, 0.035);

    const chromeMat = mat(0.72, 0.76, 0.82);
    chromeMat.metalness = 0.95;
    chromeMat.gloss = 1;
    chromeMat.update();

    const tireMat = mat(0.025, 0.025, 0.03);
    const rimMat = mat(0.65, 0.68, 0.72);
    const headMat = mat(1, 0.94, 0.72, true);
    const tailMat = mat(1, 0.025, 0.015, true);

    // Main chassis
    shape(root, 'box',
      [0, 0.58, 0],
      [1.95, 0.38, 4.35], bodyMat);

    // Front hood
    shape(root, 'box',
      [0, 0.82, 1.18],
      [1.72, 0.22, 1.65], bodyMat);

    // Rear engine cover
    shape(root, 'box',
      [0, 0.83, -1.38],
      [1.7, 0.28, 1.25], bodyMat);

    // Front nose
    shape(root, 'box',
      [0, 0.48, 2.08],
      [1.65, 0.18, 0.48], bodyMat);

    // Front splitter
    shape(root, 'box',
      [0, 0.32, 2.30],
      [2.05, 0.08, 0.48], carbonMat);

    // Side skirts
    for (const x of [-0.94, 0.94]) {
      shape(root, 'box',
        [x, 0.36, 0],
        [0.12, 0.18, 3.1], carbonMat);
    }

    // Racing cabin
    shape(root, 'box',
      [0, 1.02, -0.12],
      [1.42, 0.65, 1.62], bodyMat);

    // Roof
    shape(root, 'box',
      [0, 1.42, -0.25],
      [1.22, 0.12, 1.12], darkMat);

    // Windshield
    const windshield = shape(root, 'box',
      [0, 1.18, 0.55],
      [1.28, 0.46, 0.08], glassMat);

    windshield.setLocalEulerAngles(-24, 0, 0);

    // Rear glass
    const rearGlass = shape(root, 'box',
      [0, 1.18, -0.90],
      [1.20, 0.42, 0.07], glassMat);

    rearGlass.setLocalEulerAngles(24, 0, 0);

    // Side windows
    for (const x of [-0.73, 0.73]) {
      shape(root, 'box',
        [x, 1.19, -0.18],
        [0.055, 0.40, 0.92], glassMat);
    }

    // Racing stripes
    for (const x of [-0.28, 0.28]) {
      shape(root, 'box',
        [x, 1.015, 1.20],
        [0.09, 0.018, 1.35], chromeMat);
    }

    // Headlights
    for (const x of [-0.66, 0.66]) {
      shape(root, 'box',
        [x, 0.78, 2.02],
        [0.43, 0.10, 0.13], headMat);
    }

    // Rear lights
    for (const x of [-0.68, 0.68]) {
      shape(root, 'box',
        [x, 0.77, -2.18],
        [0.48, 0.12, 0.08], tailMat);
    }

    // Rear diffuser
    shape(root, 'box',
      [0, 0.32, -2.17],
      [1.65, 0.16, 0.35], carbonMat);

    // Rear spoiler
    shape(root, 'box',
      [0, 1.50, -1.72],
      [2.15, 0.10, 0.42], carbonMat);

    for (const x of [-0.65, 0.65]) {
      shape(root, 'box',
        [x, 1.25, -1.65],
        [0.10, 0.42, 0.12], chromeMat);
    }

    // Side air vents
    for (const x of [-0.98, 0.98]) {
      shape(root, 'box',
        [x, 0.78, -0.75],
        [0.035, 0.20, 0.65], carbonMat);
    }

    // Front grille
    shape(root, 'box',
      [0, 0.50, 2.28],
      [0.90, 0.15, 0.06], darkMat);

    // ==========================================
    // REALISTIC WHEELS AND ALLOY RIMS
    // ==========================================

    const wheels = [];

    for (const wx of [-1.02, 1.02]) {
      for (const wz of [1.30, -1.35]) {

        // Wheel pivot: axle rotation happens here
        const wheelPivot = new pc.Entity();

        wheelPivot.setLocalPosition(wx, 0.53, wz);
        root.addChild(wheelPivot);

        // Tire
        const tire = shape(wheelPivot, 'cylinder',
          [0, 0, 0],
          [0.94, 0.34, 0.94], tireMat);

        // Keep cylinder axle aligned along X
        tire.setLocalEulerAngles(0, 0, 90);

        // Outer side of wheel
        const side = wx > 0 ? 1 : -1;

        // Alloy rim
        const rim = shape(wheelPivot, 'cylinder',
          [side * 0.18, 0, 0],
          [0.57, 0.035, 0.57], rimMat);

        rim.setLocalEulerAngles(0, 0, 90);

        // Center hub
        const hub = shape(wheelPivot, 'cylinder',
          [side * 0.205, 0, 0],
          [0.19, 0.045, 0.19], chromeMat);

        hub.setLocalEulerAngles(0, 0, 90);

        // Five alloy spokes
        for (let i = 0; i < 5; i++) {

          const a = i * Math.PI * 2 / 5;

          const spoke = shape(wheelPivot, 'box',
            [
              side * 0.225,
              Math.sin(a) * 0.19,
              Math.cos(a) * 0.19
            ],
            [0.035, 0.055, 0.31], chromeMat);

          spoke.setLocalEulerAngles(
            a * 180 / Math.PI,
            0,
            0
          );
        }

        // Wheel bolts
        for (let i = 0; i < 5; i++) {

          const a = i * Math.PI * 2 / 5;

          shape(wheelPivot, 'sphere',
            [
              side * 0.235,
              Math.sin(a) * 0.105,
              Math.cos(a) * 0.105
            ],
            [0.035, 0.035, 0.035], darkMat);
        }

        wheels.push(wheelPivot);
      }
    }

    // ==========================================
    // STEERING WHEEL
    // ==========================================

    const steerPivot = new pc.Entity();

    steerPivot.setLocalPosition(0, 1.05, 0.45);
    steerPivot.setLocalEulerAngles(65, 0, 0);

    root.addChild(steerPivot);

    shape(steerPivot, 'cylinder',
      [0, 0, 0],
      [0.30, 0.055, 0.30], darkMat);

    // ==========================================
    // EXHAUST AND NITRO
    // ==========================================

    for (const x of [-0.38, 0.38]) {

      const exhaust = shape(root, 'cylinder',
        [x, 0.58, -2.25],
        [0.20, 0.35, 0.20], chromeMat);

      exhaust.setLocalEulerAngles(90, 0, 0);
    }

    const flameMat = mat(0.05, 0.75, 1, true);

    const flameL = shape(root, 'cone',
      [-0.38, 0.58, -2.60],
      [0.22, 0.75, 0.22], flameMat);

    const flameR = shape(root, 'cone',
      [0.38, 0.58, -2.60],
      [0.22, 0.75, 0.22], flameMat);

    flameL.setLocalEulerAngles(-90, 0, 0);
    flameR.setLocalEulerAngles(-90, 0, 0);

    flameL.enabled = false;
    flameR.enabled = false;

    app.root.addChild(root);

    return {
      root,
      wheels,
      steerPivot,
      flameL,
      flameR,
      bodyMat
    };
  }

  // ==========================================
  // VEHICLE SPAWN LOCATIONS
  // ==========================================

  const spawns = Array.of(
    {
      pos: Array.of(8, 0, 15),
      yaw: 0,
      color: Array.of(0.95, 0.08, 0.08)
    },
    {
      pos: Array.of(-10, 0, -15),
      yaw: 180,
      color: Array.of(0.05, 0.30, 0.95)
    },
    {
      pos: Array.of(95, 0, -90),
      yaw: 0,
      color: Array.of(0.95, 0.72, 0.05)
    },
    {
      pos: Array.of(-65, 0, -55),
      yaw: 90,
      color: Array.of(0.08, 0.82, 0.32)
    },
    {
      pos: Array.of(95, 0, -75),
      yaw: 0,
      color: Array.of(0.55, 0.12, 0.95)
    }
  );

  const list = spawns.map(s => {

    const mesh = buildDetailedBuggy(s.color);

    mesh.root.setPosition(...s.pos);
    mesh.root.setEulerAngles(0, s.yaw, 0);

    return {
      pos: Array.from(s.pos),
      yaw: s.yaw,
      speed: 0,
      steerAngle: 0,
      wheelRotation: 0,
      nos: false,
      driver: null,
      entity: mesh.root,
      mesh
    };
  });

  // ==========================================
  // MOBILE VEHICLE CONTROLS
  // ==========================================

  const carUI = document.createElement('div');

  Object.assign(carUI.style, {
    position: 'fixed',
    inset: '0',
    pointerEvents: 'none',
    zIndex: '998',
    display: 'none'
  });

  document.body.appendChild(carUI);

  const makeBtn = (text, styles) => {

    const b = document.createElement('button');

    b.textContent = text;

    Object.assign(b.style, {
      position: 'fixed',
      pointerEvents: 'auto',
      fontWeight: 'bold',
      border: '3px solid rgba(255,255,255,0.85)',
      borderRadius: '50%',
      color: '#fff',
      background: 'rgba(20,25,30,0.65)',
      userSelect: 'none',
      touchAction: 'none',
      cursor: 'pointer',
      ...styles
    });

    carUI.appendChild(b);

    return b;
  };

  const btnLeft = makeBtn('⬅', {
    bottom: '26px',
    left: '24px',
    width: '76px',
    height: '76px',
    fontSize: '30px'
  });

  const btnRight = makeBtn('➡', {
    bottom: '26px',
    left: '114px',
    width: '76px',
    height: '76px',
    fontSize: '30px'
  });

  const btnBrake = makeBtn('⬇', {
    bottom: '26px',
    right: '114px',
    width: '72px',
    height: '72px',
    fontSize: '26px',
    background: 'rgba(200,40,40,0.75)'
  });

  const btnGas = makeBtn('⬆', {
    bottom: '26px',
    right: '24px',
    width: '80px',
    height: '80px',
    fontSize: '32px',
    background: 'rgba(40,180,70,0.85)'
  });

  const btnEnterExit = document.createElement('button');

  Object.assign(btnEnterExit.style, {
    position: 'fixed',
    top: '185px',
    right: '25px',
    zIndex: '999',
    padding: '10px 16px',
    fontSize: '14px',
    fontWeight: 'bold',
    background: '#ff9800',
    color: '#000',
    border: '2px solid #fff',
    borderRadius: '10px',
    display: 'none',
    cursor: 'pointer'
  });

  document.body.appendChild(btnEnterExit);

  const ctrl = {
    left: false,
    right: false,
    gas: false,
    brake: false
  };

  const bindHold = (el, key) => {

    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopPropagation();

      ctrl[key] = true;
      el.style.transform = 'scale(0.92)';
    });

    const release = () => {
      ctrl[key] = false;
      el.style.transform = 'scale(1)';
    };

    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('pointerleave', release);
  };

  bindHold(btnLeft, 'left');
  bindHold(btnRight, 'right');
  bindHold(btnGas, 'gas');
  bindHold(btnBrake, 'brake');

  let btnPressed = false;

  btnEnterExit.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    btnPressed = true;
  });

  // ==========================================
  // HUD MANAGEMENT
  // ==========================================

  const hud = document.getElementById('hud');

  const setFootHUDVisible = visible => {

    if (hud) {
      for (const child of hud.children) {
        if (child.id !== 'info') {
          child.style.display = visible ? '' : 'none';
        }
      }
    }
  };

  const toggleGunMeshes = (camera, visible) => {

    if (!camera) return;

    for (const c of camera.children) {
      c.enabled = visible;
    }
  };

  // ==========================================
  // VEHICLE PHYSICS
  // ==========================================

  function update(dt, input, player, camera) {

    dt = Math.min(Math.max(dt, 0), 0.05);

    let nearest = null;
    let minDist = 4.5;

    for (const v of list) {

      const d = Math.hypot(
        v.pos.at(0) - player.pos.at(0),
        v.pos.at(2) - player.pos.at(2)
      );

      if (d < minDist) {
        minDist = d;
        nearest = v;
      }
    }

    // Vehicle HUD
    if (player.vehicle) {

      btnEnterExit.style.display =
        player.mode === 'racing' ? 'none' : 'block';

      btnEnterExit.textContent = 'EXIT CAR';

      carUI.style.display = 'block';

      setFootHUDVisible(false);
      toggleGunMeshes(camera, false);

    } else {

      carUI.style.display = 'none';

      setFootHUDVisible(true);
      toggleGunMeshes(camera, true);

      btnEnterExit.style.display =
        nearest ? 'block' : 'none';

      if (nearest) {
        btnEnterExit.textContent = 'DRIVE';
      }
    }

    // Enter / Exit vehicle
    if ((input.drive || btnPressed) &&
        player.mode !== 'racing') {

      input.drive = false;
      btnPressed = false;

      if (player.vehicle) {

        const v = player.vehicle;
        const rad = v.yaw * Math.PI / 180;

        player.pos.splice(
          0, 3,
          v.pos.at(0) - Math.cos(rad) * 2.5,
          0,
          v.pos.at(2) + Math.sin(rad) * 2.5
        );

        player.yaw = v.yaw;

        v.driver = null;
        player.vehicle = null;

      } else if (nearest && !nearest.driver) {

        player.vehicle = nearest;
        nearest.driver = player;
        player.yaw = nearest.yaw;
      }
    }

    // Update every vehicle
    for (const v of list) {

      if (v.driver === player) {

        const axes = input.axes();

        const ax = axes.at(0);
        const ay = axes.at(1);

        const gasInput =
          ctrl.gas || ay > 0.2 ? 1 : 0;

        const brakeInput =
          ctrl.brake || ay < -0.2 ? 1 : 0;

        const steerInput =
          (ctrl.right || ax > 0.2 ? 1 : 0) -
          (ctrl.left || ax < -0.2 ? 1 : 0);

        // Speed settings
        const racing = player.mode === 'racing';

        const normalMaxSpeed = racing ? 42 : 32;
        const boostMaxSpeed = racing ? 52 : 40;

        const maxSpeed = v.nos
          ? boostMaxSpeed
          : normalMaxSpeed;

        const acceleration = racing ? 28 : 23;
        const brakePower = 42;
        const reverseSpeed = racing ? 16 : 12;
        const friction = 5.5;

        // Acceleration and reverse
        if (gasInput) {

          if (v.speed < -0.5) {

            v.speed = Math.min(
              0,
              v.speed + brakePower * dt
            );

          } else {

            v.speed = Math.min(
              maxSpeed,
              v.speed + acceleration * dt
            );
          }

        } else if (brakeInput) {

          if (v.speed > 0.5) {

            v.speed = Math.max(
              0,
              v.speed - brakePower * dt
            );

          } else {

            v.speed = Math.max(
              -reverseSpeed,
              v.speed - acceleration * 0.7 * dt
            );
          }

        } else {

          if (v.speed > 0) {

            v.speed = Math.max(
              0,
              v.speed - friction * dt
            );

          } else {

            v.speed = Math.min(
              0,
              v.speed + friction * dt
            );
          }
        }

        // Steering smoothing
        const steerStrength =
          Math.min(1, Math.abs(v.speed) / 7);

        const targetSteer = steerInput * 55;

        v.steerAngle +=
          (targetSteer - v.steerAngle) *
          Math.min(1, 12 * dt);

        v.mesh.steerPivot.setLocalEulerAngles(
          65,
          -v.steerAngle,
          0
        );

        // Drift-style turning
        const handbrake =
          brakeInput && Math.abs(v.speed) > 8;

        const turnRate = handbrake ? 145 : 105;

        if (Math.abs(v.speed) > 0.4) {

          v.yaw -=
            steerInput *
            turnRate *
            steerStrength *
            (v.speed > 0 ? 1 : -1) *
            dt;
        }

        // Move vehicle
        const rad = v.yaw * Math.PI / 180;

        const vx = Math.sin(rad) * v.speed * dt;
        const vz = Math.cos(rad) * v.speed * dt;

        const prevX = v.pos.at(0);
        const prevZ = v.pos.at(2);

        // Rotation-aware vehicle collision size
const width = 1.25;
const length = 2.1;

const angle = v.yaw * Math.PI / 180;

const halfX =
  Math.abs(Math.cos(angle)) * width +
  Math.abs(Math.sin(angle)) * length;

const halfZ =
  Math.abs(Math.sin(angle)) * width +
  Math.abs(Math.cos(angle)) * length;

// Move vehicle with rotated collision bounds
move(
  v.pos,
  Array.of(vx, 0, vz),
  1.8,
  world.boxes,
  halfX,
  halfZ
);

        // Collision response
        const movedDistance = Math.hypot(
          v.pos.at(0) - prevX,
          v.pos.at(2) - prevZ
        );

        const requestedDistance = Math.hypot(vx, vz);

        if (
          requestedDistance > 0.001 &&
          movedDistance < requestedDistance * 0.5
        ) {
          v.speed *= 0.35;
        }

        // Smooth realistic wheel rotation
        v.wheelRotation += v.speed * dt * 75;

        for (const wheel of v.mesh.wheels) {
          wheel.setLocalEulerAngles(
            v.wheelRotation,
            0,
            0
          );
        }

        // Nitro effect
        v.mesh.flameL.enabled = !!v.nos;
        v.mesh.flameR.enabled = !!v.nos;

        // Player follows vehicle
        player.pos.splice(
          0, 3,
          v.pos.at(0),
          v.pos.at(1),
          v.pos.at(2)
        );

        // Third-person racing camera
        if (racing) {

          const camDist = v.nos ? 7.8 : 6.5;

          camera.setPosition(
            v.pos.at(0) - Math.sin(rad) * camDist,
            v.pos.at(1) + 3.0,
            v.pos.at(2) - Math.cos(rad) * camDist
          );

          camera.setEulerAngles(
            -13,
            v.yaw + 180,
            0
          );

        } else {

          camera.setPosition(
            v.pos.at(0) +
              Math.sin(rad) * 0.28 +
              Math.cos(rad) * 0.35,

            v.pos.at(1) + 1.34,

            v.pos.at(2) +
              Math.cos(rad) * 0.28 -
              Math.sin(rad) * 0.35
          );

          camera.setEulerAngles(
            -4,
            v.yaw + 180,
            0
          );
        }

      } else {

        // Idle vehicle slowdown
        v.speed *= Math.pow(0.1, dt);

        v.mesh.flameL.enabled = false;
        v.mesh.flameR.enabled = false;
      }

      // Apply transform
      v.entity.setPosition(
        v.pos.at(0),
        v.pos.at(1),
        v.pos.at(2)
      );

      v.entity.setEulerAngles(
        0,
        v.yaw,
        0
      );
    }
  }

  return {
    update,
    list
  };
}
