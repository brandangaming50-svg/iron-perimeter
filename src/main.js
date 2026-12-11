import * as pc from 'playcanvas';
import { App } from '@capacitor/app';
import { GRAPHICS } from './config.js';
import { move, body, overlaps } from './physics.js';
import { buildBase } from './world.js';
import { createInput } from './input.js';
import { createWeapons } from './weapons.js';
import { setupPause } from './pause.js';
import { sound } from './sound.js';
import { setupNet } from './net.js';
const $ = id => document.getElementById(id), canvas = $('game');
const app = new pc.Application(canvas);
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);
addEventListener('resize', () => app.resizeCanvas());
const world = buildBase(app);
const camera = new pc.Entity();
camera.addComponent('camera', { clearColor:new pc.Color(.6,.68,.75), fov:70, nearClip:0.05, farClip:400 });
app.root.addChild(camera);
const input = createInput(canvas), hooks = {}, weapons = createWeapons(app, camera, world, hooks);
const player = { pos:[0,0,20], yaw:0, pitch:0, vy:0, grounded:true };
let playing = false;
function applyQuality(name) {
  const g = GRAPHICS[name];
  app.graphicsDevice.maxPixelRatio = Math.min(devicePixelRatio, g.ratio);
  world.setQuality(g);
  app.resizeCanvas();
}
function returnToMenu() {
  playing = false;
  player.paused = false;
  player.online = false;
  player.dead = false;
  player.low = false;
  player.vy = 0;
  player.grounded = true;
  player.pos.splice(0, 3, 0, 0, 20);
  player.yaw = player.pitch = 0;
  input.lock(false);
  input.crouch = input.aim = input.fire = input.jump = input.sprint = false;
  input.reload = input.swap = false;
  weapons.reset();
  for (const t of world.targets) {
    t.hp = 100;
    t.entity.enabled = true;
  }
  $('pause').hidden = true;
  $('pausebtn').hidden = true;
  $('hud').hidden = true;
  $('net').hidden = true;
  $('lobby').hidden = true;
  $('board').hidden = true;
  $('dead').hidden = true;
  $('menu').hidden = false;
  try { if (document.fullscreenElement) document.exitFullscreen?.(); } catch {}
}
const pause = setupPause({ input, player, applyQuality, returnToMenu });
function start() {
  applyQuality($('gfx').value);
  pause.arm(); $('pausebtn').hidden = false;
  input.sens = +$('sens').value;
  input.crouch = input.aim = input.fire = false;
  $('menu').hidden = true; $('hud').hidden = false; playing = true;
  document.documentElement.requestFullscreen?.().then(() => screen.orientation.lock?.('landscape')).catch(() => {});
}
$('play').onclick = start;
app.on('update', dt => {
  dt = Math.min(dt, 0.05);
  // practice freezes when paused; online, gravity and the match keep going
  if (playing && !player.dead && !(player.paused && !player.online)) {
    const k = 0.18 * input.sens * (input.aim ? 0.5 : 1);
    player.yaw -= input.lookX * k;
    player.pitch = Math.max(-85, Math.min(85, player.pitch - input.lookY * k));
    input.lookX = input.lookY = 0;
    // stay crouched if something is overhead
    const crouched = input.crouch || (player.low && world.boxes.some(b => overlaps(body(player.pos, 1.8), b)));
    player.low = crouched;
    const [x, y] = input.axes(), r = player.yaw * Math.PI/180;
    const speed = crouched ? 2.5 : input.aim ? 3 : (input.sprint && y > 0) || y > 0.9 ? 7 : 4.5;
    const wasGrounded = player.grounded;
    if (input.jump && player.grounded) { player.vy = 6; sound.play('jump'); }
    input.jump = false;
    player.vy -= 16 * dt;
    player.grounded = move(player.pos, [(x*Math.cos(r) - y*Math.sin(r))*speed*dt, player.vy*dt, (-x*Math.sin(r) - y*Math.cos(r))*speed*dt], crouched ? 1.1 : 1.8, world.boxes);
    if (player.grounded) player.vy = 0;
    if (player.grounded && !wasGrounded) sound.play('land');
    sound.motion(dt, player.grounded && (x || y) ? speed : 0);
    $('info').textContent = weapons.update(dt, input, player);
    camera.camera.fov = input.aim ? 24 : 70;
    $('scopeview').hidden = !input.aim;
  }
  camera.setPosition(player.pos[0], player.pos[1] + (player.low ? 1 : 1.65), player.pos[2]);
  camera.setEulerAngles(player.pitch, player.yaw, 0);
});
setupNet({ app, world, player, input, weapons, hooks, start, pause });
sound.bind();
App.addListener('backButton', () => pause.back(() => App.exitApp()));
app.start();
window.gameLoaded = true;
