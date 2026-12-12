import { Client } from 'colyseus.js';
import { serverUrl } from './server-url.js';
import { sound } from './sound.js';
import { createSoldier } from './soldier.js';

const PERMANENT_SERVER = ['wss://', 'iron-perimeter', '.onrender', '.com'].join('');

export function setupNet({ app, world, player, input, weapons, hooks, start, pause, bbr }) {
  const $ = id => document.getElementById(id);
  const others = new Map();
  const netBots = new Map();

  const saved = (localStorage.getItem('server') || '').trim();
  const cleanUrl = (!saved || saved.includes('https://') || saved === 'wss://onrender.com') ? PERMANENT_SERVER : saved;
  $('server').value = cleanUrl;
  localStorage.setItem('server', cleanUrl);
  $('server').onchange = () => localStorage.setItem('server', $('server').value.trim() || PERMANENT_SERVER);

  let room, leaving = false, life = 0, started = false, timer = 0, remoteRacers = [];

  function onState(s) {
    const me = s.players.find(p => p.id === room.sessionId); if (!me) return;
    const isBBR = s.mode === 'bbr';
    $('players').textContent = s.players.map(p => `${p.name}  ${p.ready ? 'Ready' : 'Not ready'}`).join('\n');
    $('ready').textContent = me.ready ? 'Not ready' : 'Ready';
    $('health').textContent = isBBR ? 'BEACH BUGGY RACE' : s.coop ? `Wave ${s.wave} | HP ${me.hp}` : `Health ${me.hp}`;
    $('scores').textContent = 'Player: kills / deaths\n' + [...s.players].sort((a,b) => b.kills-a.kills || a.deaths-b.deaths)
      .map(p => `${p.name}: ${p.kills} / ${p.deaths}`).join('\n');

    if (!player.dead && s.playing && me.hp <= 0 && !isBBR) sound.play('death');
    player.dead = s.playing && me.hp <= 0 && !isBBR;
    if (player.dead) input.fire = false;
    $('dead').hidden = !player.dead;

    remoteRacers = s.players.filter(p => p.id !== room.sessionId);

    for (const p of s.players) {
      if (p.id === room.sessionId) continue;
      let o = others.get(p.id);
      if (!o) { o = createSoldier(app); others.set(p.id, o); o.e.setPosition(...p.p); }
      o.to = p;
      o.e.enabled = s.playing && p.hp > 0 && !isBBR;
    }
    for (const [id, o] of others) if (!s.players.some(p => p.id === id)) { o.e.destroy(); others.delete(id); }

    if (Array.isArray(s.bots) && !isBBR) {
      for (const b of s.bots) {
        let nb = netBots.get(b.id);
        if (!nb) { nb = createSoldier(app); netBots.set(b.id, nb); nb.e.setPosition(...b.p); }
        nb.to = b; nb.e.enabled = s.playing && b.hp > 0;
      }
    }
  }

  async function connect(code, quick) {
    if (room || $('create').disabled) return;
    $('create').disabled = $('join').disabled = true;
    $('status').textContent = 'Connecting...';
    try {
      const targetUrl = $('server').value.trim() || PERMANENT_SERVER;
      const client = new Client(serverUrl(targetUrl, import.meta.env.VITE_SERVER_URL, location.hostname));
      const selectedMode = $('mode')?.value || 'survival';
      const options = { name: $('name').value, quick: !!quick, mode: selectedMode };
      room = quick ? await client.joinOrCreate('arena', options) : code === undefined ? await client.create('arena', options) : await client.joinById(code, options);
    } catch (err) {
      $('status').textContent = `Could not connect. Check the code and that the server is running. (${err.message})`;
      $('create').disabled = $('join').disabled = false;
      return;
    }
    $('menu').hidden = true; $('lobby').hidden = false;
    pause.arm();
    pause.disconnect = () => { leaving = true; return room.leave(); };
    $('roomcode').textContent = `Room ${room.roomId}`;
    for (const t of world.targets) { t.hp = 0; t.entity.enabled = false; }
    room.onMessage('state', onState);
    room.onMessage('spawn', m => {
      if (!started) {
        started = true;
        player.online = true;
        player.onlineMode = m.mode || 'survival';
        $('lobby').hidden = true;
        $('net').hidden = m.mode === 'bbr';
        start();
      }
      life = m.life;
      if (m.mode !== 'bbr') {
        player.pos.splice(0, 3, ...m.p); player.yaw = m.yaw; player.pitch = player.vy = 0;
      }
      player.dead = false; weapons.reset(); sound.play('spawn');
    });
    room.onMessage('correct', m => { if (!player.isBBR) player.pos.splice(0, 3, ...m.p); });
    room.onMessage('hit', () => { $('cross').textContent = '✕'; setTimeout(() => $('cross').textContent = '+', 120); });
    room.onLeave(() => { if (!leaving) { alert('Disconnected from the room.'); pause.leave(); } });
  }

  hooks.shot = (w, dir, aim) => { if (room && !player.isBBR) { send(); room.send('shoot', { w, dir, aim }); } };
  hooks.reload = i => room?.send('reload', i);
  const send = () => room.send('move', { p: player.pos, yaw: player.yaw, low: player.low, w: weapons.index(), life, raceScore: bbr?.getProgress?.() || 0 });

  $('create').onclick = () => connect();
  $('quick').onclick = () => connect(undefined, true);
  $('join').onclick = () => connect($('code').value.trim().toUpperCase());
  $('ready').onclick = () => { document.documentElement.requestFullscreen?.().catch(() => {}); room.send('ready'); };
  $('scorebtn').onclick = () => $('board').hidden = !$('board').hidden;
  for (const b of document.querySelectorAll('.leave')) b.onclick = () => pause.leave();

  app.on('update', dt => {
    if (room && started && (timer += dt) > 1/15) { timer = 0; send(); }
    if (player.isBBR && player.online) bbr?.update(dt, player, remoteRacers);

    const k = Math.min(1, dt*14);
    for (const mapObj of [others, netBots]) {
      for (const { e, to, animate } of mapObj.values()) {
        if (!to || !e.enabled) continue;
        const c = e.getPosition();
        e.setPosition(c.x+(to.p[0]-c.x)*k, c.y+(to.p[1]-c.y)*k, c.z+(to.p[2]-c.z)*k);
        animate(Math.hypot(to.p[0]-c.x, to.p[2]-c.z), dt);
        e.setEulerAngles(0, to.yaw, 0); e.setLocalScale(1, to.low ? 0.65 : 1, 1);
      }
    }
  });
}
