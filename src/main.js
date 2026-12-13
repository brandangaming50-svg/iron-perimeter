
import * as pc from 'playcanvas';
import { App } from '@capacitor/app';
import { GRAPHICS } from './config.js';
import { move, body, overlaps } from './physics.js';
import { buildBase } from './world.js';
import { createInput } from './input.js';
import { createWeapons } from './weapons.js';
import { createVehicles } from './vehicle.js';
import { createEnemies } from './enemies.js';
import { createBBRMode } from './bbr-mode.js';
import { setupPause } from './pause.js';
import { sound } from './sound.js';
import { setupNet } from './net.js';

const $ = id => document.getElementById(id);

const canvas = $('game');

const app = new pc.Application(canvas, {
  graphicsDeviceOptions: {
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: false,
    preferWebGl2: true
  }
});

app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);

addEventListener('resize', () => app.resizeCanvas());

const world = buildBase(app);
const vehicles = createVehicles(app, world);
const enemies = createEnemies(app, world);

const camera = new pc.Entity();

camera.addComponent('camera', {
  clearColor: new pc.Color(0.65, 0.75, 0.85),
  fov: 72,
  nearClip: 0.05,
  farClip: 1000
});

app.root.addChild(camera);

const bbr = createBBRMode(app, camera);
const input = createInput(canvas);

const hooks = {};

const weapons = createWeapons(
  app,
  camera,
  world,
  hooks
);

const player = {
  pos: [0, 0, 20],
  yaw: 0,
  pitch: 0,
  vy: 0,
  grounded: true,
  vehicle: null,
  hp: 100,
  paused: false,
  mode: 'free',
  isBBR: false
};

let playing = false;
let cpIndex = 0;
let lap = 1;
let raceTime = 0;

function applyQuality(name) {
  const g = Reflect.get(GRAPHICS, name) || GRAPHICS.Ultra;

  app.graphicsDevice.maxPixelRatio =
    name === 'Ultra'
      ? g.ratio
      : Math.min(devicePixelRatio || 1, g.ratio);

  world.setQuality(g);
  app.resizeCanvas();
}

const pause = setupPause({
  input,
  player,
  applyQuality
});

function start() {
  applyQuality($('gfx').value);

  const selectedMode = player.online
    ? (player.onlineMode || 'survival')
    : ($('mode')?.value || 'free');

  player.mode = selectedMode === 'bbr'
    ? 'racing'
    : selectedMode;

  player.isBBR = selectedMode === 'bbr';

  world.setMode(selectedMode);
  bbr.setActive(player.isBBR);

  player.paused = false;

  input.lock(false);
  pause.arm();

  $('pausebtn').hidden = false;
  $('pause').hidden = true;

  $('net').hidden = !player.online || player.isBBR;

  input.sens = +$('sens').value;
  input.crouch = false;
  input.aim = false;
  input.fire = false;
  input.jump = false;

  $('menu').hidden = true;
  $('hud').hidden = false;

  playing = true;

  if (player.isBBR && vehicles.list.length > 0) {
    bbr.reset(player, vehicles, 0);

  } else if (
    player.mode === 'racing' &&
    vehicles.list.length > 0
  ) {
    cpIndex = 0;
    lap = 1;
    raceTime = 0;

    world.cpEntities.forEach((e, i) => {
      if (e.render) {
        e.render.material =
          i === 0
            ? world.cpActiveMat
            : world.cpMat;
      }
    });

    const buggy = vehicles.list[2] || vehicles.list[0];

    buggy.pos.splice(0, 3, 144, 0, -10);
    buggy.yaw = 0;
    buggy.speed = 0;

    player.pos.splice(0, 3, 144, 0, -10);
    player.vehicle = buggy;
    buggy.driver = player;

  } else if (!player.online) {
    if (player.vehicle) {
      player.vehicle.driver = null;
      player.vehicle = null;
    }

    player.pos.splice(0, 3, 0, 0, 20);
    player.vy = 0;
  }

  setTimeout(() => {
    player.paused = false;
    $('pause').hidden = true;
  }, 150);

  if (document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen()
      .then(() => {
        if (screen.orientation?.lock) {
          return screen.orientation.lock('landscape');
        }
      })
      .catch(() => {});
  }
}

$('play').onclick = start;

app.on('update', dt => {
  dt = Math.min(dt, 0.05);

  if (
    playing &&
    !player.dead &&
    !(player.paused && !player.online)
  ) {
    vehicles.update(dt, input, player, camera);

    sound.carAudio(
      !!player.vehicle,
      player.mode === 'racing',
      player.vehicle?.speed || 0
    );

    // BBR must update in both Solo and Online modes.
    if (player.isBBR) {
      bbr.update(dt, player);

    } else if (player.mode !== 'racing') {
      enemies.update(dt, player, playing);
    }

    if (!player.vehicle) {
      const k =
        0.18 *
        input.sens *
        (input.aim ? 0.5 : 1);

      player.yaw -= input.lookX * k;

      player.pitch = Math.max(
        -85,
        Math.min(
          85,
          player.pitch - input.lookY * k
        )
      );

      input.lookX = 0;
      input.lookY = 0;

      const crouched =
        input.crouch ||
        (
          player.low &&
          world.boxes.some(
            b => overlaps(body(player.pos, 1.8), b)
          )
        );

      player.low = crouched;

      const axes = input.axes();
      const x = axes[0];
      const y = axes[1];

      const r = player.yaw * Math.PI / 180;

      const speed = crouched
        ? 2.5
        : input.aim
          ? 3
          : (
              (input.sprint && y > 0) || y > 0.9
            )
            ? 7.5
            : 4.8;

      const wasGrounded = player.grounded;

      if (input.jump && player.grounded) {
        player.vy = 6;
        sound.play('jump');
      }

      input.jump = false;

      player.vy -= 16 * dt;

      const dx =
        (x * Math.cos(r) - y * Math.sin(r)) *
        speed *
        dt;

      const dz =
        (-x * Math.sin(r) - y * Math.cos(r)) *
        speed *
        dt;

      player.grounded = move(
        player.pos,
        [dx, player.vy * dt, dz],
        crouched ? 1.1 : 1.8,
        world.boxes
      );

      if (player.grounded) {
        player.vy = 0;
      }

      if (player.grounded && !wasGrounded) {
        sound.play('land');
      }

      sound.motion(
        dt,
        player.grounded && (x || y)
          ? speed
          : 0
      );

      $('info').textContent = weapons.update(
        dt,
        input,
        player
      );

      camera.camera.fov = input.aim ? 40 : 72;

      camera.setPosition(
        player.pos[0],
        player.pos[1] + (player.low ? 1 : 1.65),
        player.pos[2]
      );

      camera.setEulerAngles(
        player.pitch,
        player.yaw,
        0
      );

    } else {
      input.lookX = 0;
      input.lookY = 0;
      input.fire = false;

      const kmh = Math.round(
        Math.abs(player.vehicle.speed) * 3.6
      );

      if (player.isBBR) {
        $('info').textContent = '';

      } else if (player.mode === 'racing') {
        camera.camera.fov = 75;

        raceTime += dt;

        const cp = world.checkpoints[cpIndex];

        if (
          cp &&
          Math.hypot(
            player.pos[0] - cp[0],
            player.pos[2] - cp[1]
          ) < 16
        ) {
          if (world.cpEntities[cpIndex]?.render) {
            world.cpEntities[cpIndex].render.material =
              world.cpMat;
          }

          cpIndex++;
          sound.play('spawn');

          if (cpIndex >= world.checkpoints.length) {
            cpIndex = 0;
            lap++;
          }

          if (world.cpEntities[cpIndex]?.render) {
            world.cpEntities[cpIndex].render.material =
              world.cpActiveMat;
          }
        }

        $('info').textContent =
          `BEACH RACE | LAP ${lap} | ` +
          `CP ${cpIndex}/${world.checkpoints.length} | ` +
          `${raceTime.toFixed(1)}s | ${kmh} KM/H`;

      } else {
        camera.camera.fov = 75;

        $('info').textContent =
          'FPS DRIVING | ' + kmh + ' KM/H';
      }
    }

  } else {
    sound.carAudio(false);

    if (!player.vehicle) {
      camera.setPosition(
        player.pos[0],
        player.pos[1] + (player.low ? 1 : 1.65),
        player.pos[2]
      );

      camera.setEulerAngles(
        player.pitch,
        player.yaw,
        0
      );
    }
  }
});

setupNet({
  app,
  world,
  player,
  input,
  weapons,
  hooks,
  start,
  pause,
  bbr
});

sound.bind();

App.addListener('backButton', () => {
  pause.back(() => App.exitApp());
});

app.start();

window.gameLoaded = true;
