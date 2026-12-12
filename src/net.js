import * as pc from 'playcanvas';
import { Client } from 'colyseus.js';
import { serverUrl } from './server-url.js';
import { sound } from './sound.js';
import { createSoldier } from './soldier.js';
import { mat, shape } from './world.js';

const DEFAULT_SERVER = 'wss://' + 'iron-perimeter-fps-99' + '.onrender.com';

export function setupNet({ app, world, player, input, weapons, hooks, start, pause }) {
  const $ = id => document.getElementById(id);
  const others = new Map();
  const netBots = new Map();

  const saved = localStorage.getItem('server');
  $('server').value = (saved && saved.includes('iron-perimeter-fps-99')) ? saved : DEFAULT_SERVER;
  $('server').onchange = () => localStorage.setItem('server', $('server').value.trim());
  $('server').onchange = () => localStorage.setItem('server', $('server').value.trim());

  // Sound for online hitmarker
  let audioCtx = null;
  function playNetHit(isKill) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isKill ? 950 : 650, now);
      osc.frequency.exponentialRampToValueAtTime(isKill ? 1400 : 300, now + 0.09);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.09);
    } catch (e) {}
  }

  function makeNetBotEntity() {
    const root = new pc.Entity();
    const uMat = mat(0.22, 0.28, 0.18), vMat = mat(0.12, 0.13, 0.14), sMat = mat(0.82, 0.65, 0.52), fMat = mat(1, 0.75, 0.2, true);
    shape(root, 'box', Array.of(-0.14, 0.45, 0), Array.of(0.18, 0.9, 0.2), uMat);
    shape(root, 'box', Array.of(0.14, 0.45, 0), Array.of(0.18, 0.9, 0.2), uMat);
    shape(root, 'box', Array.of(0, 1.18, 0), Array.of(0.54, 0.64, 0.3), vMat);
    shape(root, 'sphere', Array.of(0, 1.65, 0), Array.of(0.3, 0.32, 0.3), sMat);
    const flash = shape(root, 'sphere', Array.of(0.24, 1.25, 0.7), Array.of(0.2, 0.2, 0.2), fMat);
    flash.enabled = false;
    app.root.addChild(root);
    return { e: root, flash, to: null };
  }

  let room, leaving = false, life = 0, started = false, timer = 0;

  function onState(s) {
    const me = s.players.find(p => p.id === room.sessionId);
    if (!me) return;
    $('players').textContent = s.players.map(p => `${p.name || 'Player'}  ${p.ready ? 'Ready' : 'Not ready'}`).join('\n');
    $('ready').textContent = me.ready ? 'Not ready' : 'Ready';
    $('health').textContent = (s.coop ? `WAVE ${s.wave} | ` : '') + `HP: ${me.hp} | KILLS: ${me.kills}`;
    $('scores').textContent = 'TEAM SCOREBOARD (Kills / Deaths)\n' + [...s.players]
      .sort((a, b) => b.kills - a.kills || a.deaths - b.deaths)
      .map(p => `${p.name || 'Player'}: ${p.kills} / ${p.deaths}`).join('\n');

    if (!player.dead && s.playing && me.hp <= 0) sound.play('death');
    player.dead = s.playing && me.hp <= 0;
    if (player.dead) input.fire = false;
    $('dead').hidden = !player.dead;

    for (const p of s.players) {
      if (p.id === room.sessionId) continue;
      let o = others.get(p.id);
      if (!o) {
        o = createSoldier(app);
        others.set(p.id, o);
        o.e.setPosition(...p.p);
      }
      o.to = p;
      o.e.enabled = s.playing && p.hp > 0;
    }
    for (const [id, o] of others) {
      if (!s.players.some(p => p.id === id)) { o.e.destroy(); others.delete(id); }
    }

    // Sync Co-op AI Bots
    const botList = s.bots || Array.of();
    for (const b of botList) {
      let nb = netBots.get(b.id);
      if (!nb) {
        nb = makeNetBotEntity();
        netBots.set(b.id, nb);
        nb.e.setPosition(...b.p);
      }
      nb.to = b;
      nb.e.enabled = s.playing;
      nb.flash.enabled = !!b.flash && b.hp > 0;
      if (b.hp <= 0) {
        nb.e.setEulerAngles(88, b.yaw, 0);
        nb.e.setPosition(b.p.at(0), 0.25, b.p.at(2));
      } else {
        nb.e.setEulerAngles(0, b.yaw, 0);
      }
    }
  }

  async function connect(code, quick) {
    if (room || $('create').disabled) return;
    $('create').disabled = $('join').disabled = true;
    $('status').textContent = 'Connecting to Co-op Server...';

    try {
      const url = serverUrl($('server').value.trim() || DEFAULT_SERVER, import.meta.env.VITE_SERVER_URL, location.hostname);
      const client = new Client(url);
      const playerName = $('name').value.trim() || 'Player_' + Math.floor(100 + Math.random() * 900);
      const options = { name: playerName, quick: !!quick };

      room = quick
        ? await client.joinOrCreate('arena', options)
        : code === undefined
          ? await client.create('arena', options)
          : await client.joinById(code, options);
    } catch (err) {
      $('status').textContent = `Server waking up... Wait 25s and tap again. (${err.message})`;
      $('create').disabled = $('join').disabled = false;
      return;
    }

    $('menu').hidden = true;
    $('lobby').hidden = false;
    pause.arm();
    pause.disconnect = () => { leaving = true; return room.leave(); };
    $('roomcode').textContent = `Co-op Room: ${room.roomId}`;

    for (const t of world.targets) { t.hp = 0; t.entity.enabled = false; }

    room.onMessage('state', onState);
    room.onMessage('spawn', m => {
      if (!started) {
        started = true;
        player.online = true;
        $('lobby').hidden = true;
        $('net').hidden = false;
        start();
      }
      life = m.life;
      player.pos.splice(0, 3, ...m.p);
      player.yaw = m.yaw;
      player.pitch = player.vy = 0;
      player.dead = false;
      weapons.reset();
      sound.play('spawn');
    });

    room.onMessage('correct', m => player.pos.splice(0, 3, ...m.p));
    room.onMessage('hit', m => {
      const isKill = !!m?.kill;
      $('cross').textContent = '✕';
      $('cross').style.color = isKill ? '#ffeb3b' : '#ff2a2a';
      playNetHit(isKill);
      setTimeout(() => { $('cross').textContent = '+'; $('cross').style.color = ''; }, 140);
    });
    room.onLeave(() => {
      if (!leaving) {
        alert('Disconnected from the room.');
        pause.leave();
      }
    });
  }

  hooks.shot = (w, dir, aim) => { if (room) { send(); room.send('shoot', { w, dir, aim }); } };
  hooks.reload = i => room?.send('reload', i);
  const send = () => room.send('move', { p: player.pos, yaw: player.yaw, low: player.low, w: weapons.index(), life });

  $('create').onclick = () => connect();
  $('quick').onclick = () => connect(undefined, true);
  $('join').onclick = () => connect($('code').value.trim().toUpperCase());
  $('ready').onclick = () => { document.documentElement.requestFullscreen?.().catch(() => {}); room.send('ready'); };
  $('scorebtn').onclick = () => $('board').hidden = !$('board').hidden;
  for (const b of document.querySelectorAll('.leave')) b.onclick = () => pause.leave();

  app.on('update', dt => {
    if (room && started && (timer += dt) > 1 / 15) { timer = 0; send(); }
    const k = Math.min(1, dt * 14);
    for (const { e, to, animate } of others.values()) {
      if (!to) continue;
      const c = e.getPosition();
      e.setPosition(c.x + (to.p.at(0) - c.x) * k, c.y + (to.p.at(1) - c.y) * k, c.z + (to.p.at(2) - c.z) * k);
      animate(Math.hypot(to.p.at(0) - c.x, to.p.at(2) - c.z), dt);
      e.setEulerAngles(0, to.yaw, 0);
      e.setLocalScale(1, to.low ? 0.65 : 1, 1);
    }
    for (const nb of netBots.values()) {
      if (!nb.to || nb.to.hp <= 0) continue;
      const c = nb.e.getPosition();
      nb.e.setPosition(c.x + (nb.to.p.at(0) - c.x) * k, 0, c.z + (nb.to.p.at(2) - c.z) * k);
    }
  });
}
