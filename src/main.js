import * as pc from 'playcanvas';
import { App } from '@capacitor/app';
import { GRAPHICS } from './config.js';
import { move, body, overlaps } from './physics.js';
import { buildBase } from './world.js';
import { createInput } from './input.js';
import { createWeapons } from './weapons.js';
import { createVehicles } from './vehicle.js';
import { createEnemies } from './enemies.js';
import { createModes } from './modes.js';
import { setupPause } from './pause.js';
import { sound } from './sound.js';
import { setupNet } from './net.js';

const $ = id => document.getElementById(id);
const canvas = $('game');
const app = new pc.Application(canvas, {
  graphicsDeviceOptions: {
    antialias: true, alpha: false, preserveDrawingBuffer: false, preferWebGl2: true
  }
});
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);
addEventListener('resize', () => app.resizeCanvas());

const world = buildBase(app);
const vehicles = createVehicles(app, world);
const enemies = createEnemies(app, world);
const modes = createModes(app, vehicles);

const camera = new pc.Entity();
camera.addComponent('camera', { clearColor: new pc.Color(0.65, 0.75, 0.85), fov: 72, nearClip: 0.05, farClip: 800 });
app.root.addChild(camera);

const input = createInput(canvas);
const hooks = {};
const weapons = createWeapons(app, camera, world, hooks);
const player = { pos: Array.of(0, 0, 20), yaw: 0, pitch: 0, vy: 0, grounded: true, vehicle: null, hp: 100 };
let playing = false, currentMode = 'free';

function applyQuality(name) {
  const g = Reflect.get(GRAPHICS, name) || GRAPHICS.Ultra;
  app.graphicsDevice.maxPixelRatio = name === 'Ultra' ? g.ratio : Math.min(devicePixelRatio, g.ratio);
  world.setQuality(g);
  app.resizeCanvas();
}

const pause = setupPause({ input, player, applyQuality });

function start() {
  applyQuality($('gfx').value);
  currentMode = player.online ? 'free' : ($('mode')?.value || 'free');
  pause.arm();
  $('pausebtn').hidden = false;
  input.sens = +$('sens').value;
  input.crouch = false;
  input.aim = false;
  input.fire = false;
  player.hp = 100;
  if (player.vehicle) {
    player.vehicle.driver = null;
    player.vehicle = null;
  }
  enemies.startMode(currentMode);
  modes.startMode(currentMode, player);
  $('menu').hidden = true;
  $('hud').hidden = false;
  playing = true;
  document.documentElement.requestFullscreen?.().then(() => screen.orientation.lock?.('landscape')).catch(() => {});
}
$('play').onclick = start;

app.on('update', dt => {
  dt = Math.min(dt, 0.05);

  if (playing && !player.dead && !(player.paused && !player.online)) {
    vehicles.update(dt, input, player, camera);
    enemies.update(dt, player, playing, currentMode);
    modes.update(dt, player, playing, currentMode);

    if (!player.vehicle) {
      const k = 0.18 * input.sens * (input.aim ? 0.5 : 1);
      player.yaw -= input.lookX * k;
      player.pitch = Math.max(-85, Math.min(85, player.pitch - input.lookY * k));
      input.lookX = 0;
      input.lookY = 0;

      const crouched = input.crouch || (player.low && world.boxes.some(b => overlaps(body(player.pos, 1.8), b)));
      player.low = crouched;
      const axes = input.axes();
      const x = axes.at(0);
      const y = axes.at(1);
      const r = player.yaw * Math.PI / 180;
      const speed = crouched ? 2.5 : input.aim ? 3 : (input.sprint && y > 0) || y > 0.9 ? 7.5 : 4.8;
      const wasGrounded = player.grounded;

      if (input.jump && player.grounded) {
        player.vy = 6;
        sound.play('jump');
      }
      input.jump = false;

      player.vy -= 16 * dt;
      const dx = (x * Math.cos(r) - y * Math.sin(r)) * speed * dt;
      const dz = (-x * Math.sin(r) - y * Math.cos(r)) * speed * dt;
      player.grounded = move(player.pos, Array.of(dx, player.vy * dt, dz), crouched ? 1.1 : 1.8, world.boxes);
      if (player.grounded) player.vy = 0;
      if (player.grounded && !wasGrounded) sound.play('land');

      sound.motion(dt, player.grounded && (x || y) ? speed : 0);
      $('info').textContent = weapons.update(dt, input, player);
      camera.camera.fov = input.aim ? 40 : 72;
      camera.setPosition(player.pos.at(0), player.pos.at(1) + (player.low ? 1 : 1.65), player.pos.at(2));
      camera.setEulerAngles(player.pitch, player.yaw, 0);
    } else {
      input.lookX = 0;
      input.lookY = 0;
      input.fire = false;
      camera.camera.fov = 75;
      const kmh = Math.round(Math.abs(player.vehicle.speed) * 3.6);
      $('info').textContent = 'FPS DRIVING | ' + kmh + ' KM/H';
    }
  } else if (!player.vehicle) {
    camera.setPosition(player.pos.at(0), player.pos.at(1) + (player.low ? 1 : 1.65), player.pos.at(2));
    camera.setEulerAngles(player.pitch, player.yaw, 0);
  }
});

setupNet({ app, world, player, input, weapons, hooks, start, pause });
sound.bind();
App.addListener('backButton', () => pause.back(() => App.exitApp()));
app.start();
window.gameLoaded = true;
