const http = require('http');
const WebSocket = require('ws');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/plain' });
  res.end('Last Night at School multiplayer server is running.');
});

const wss = new WebSocket.Server({ server });
const rooms = new Map();
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const KEY_SPOTS = [[0, 18], [0, -3], [0, -24]];
const PARTITION_Z = [15, 3, -9, -21, -33];

function canMove(x, z) {
  if (x < -8.25 || x > 8.25 || z < -39 || z > 29) return false;
  for (const wallZ of PARTITION_Z) {
    if (Math.abs(z - wallZ) < .42 && Math.abs(x) > 1.68) return false;
  }
  return true;
}

function code() {
  let s = '';
  for (let i = 0; i < 6; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return s;
}

function send(ws, obj) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
}

function list(r) {
  return [...r.players.values()].map(p => ({
    id: p.id, ready: p.ready, down: p.down, x: p.x, z: p.z,
    yaw: p.yaw || 0, health: p.health
  }));
}

function state(r) {
  return {
    type: 'state',
    players: Object.fromEntries([...r.players.values()].map(p => [p.id, {
      id: p.id, x: p.x, z: p.z, yaw: p.yaw || 0,
      health: p.health, down: p.down, ready: p.ready
    }])),
    monster: r.monster,
    keyCount: r.keys.size,
    collectedKeys: [...r.keys]
  };
}

function broadcast(r, obj) {
  for (const p of r.players.values()) send(p.ws, obj);
}

function lobby(r) {
  broadcast(r, { type: 'lobby', players: list(r) });
}

function newMonster() {
  return {
    x: 5, z: -31, mode: 'patrol',
    lastX: 0, lastZ: -31, memoryUntil: 0, patrolIndex: 0
  };
}

function makeRoom(ws) {
  let c;
  do { c = code(); } while (rooms.has(c));
  const p = {
    id: Math.random().toString(36).slice(2, 10), ws,
    ready: false, down: false, x: 0, z: 27, yaw: 0,
    health: 100, lastDamage: 0, noiseUntil: 0
  };
  const r = {
    code: c, host: p.id, players: new Map([[p.id, p]]),
    started: false, keys: new Set(), monster: newMonster(), revives: new Map()
  };
  rooms.set(c, r);
  ws.room = c;
  ws.pid = p.id;
  send(ws, { type: 'room-created', code: c, playerId: p.id, host: true, players: list(r) });
}

function joinRoom(ws, c) {
  const r = rooms.get(c);
  if (!r) return send(ws, { type: 'error', message: 'Room not found. Check the code.' });
  if (r.started) return send(ws, { type: 'error', message: 'This mission has already started.' });
  if (r.players.size >= 4) return send(ws, { type: 'error', message: 'Room is full (maximum 4 players).' });
  const p = {
    id: Math.random().toString(36).slice(2, 10), ws,
    ready: false, down: false, x: 0, z: 27, yaw: 0,
    health: 100, lastDamage: 0, noiseUntil: 0
  };
  r.players.set(p.id, p);
  ws.room = c;
  ws.pid = p.id;
  send(ws, { type: 'room-joined', code: c, playerId: p.id, host: false, players: list(r) });
  lobby(r);
}

function leave(ws) {
  const r = rooms.get(ws.room);
  if (!r) return;
  r.players.delete(ws.pid);
  r.revives.delete(ws.pid);
  for (const [id, v] of r.revives) if (v.target === ws.pid) r.revives.delete(id);
  if (!r.players.size) {
    rooms.delete(r.code);
    return;
  }
  if (r.host === ws.pid) r.host = r.players.keys().next().value;
  lobby(r);
}

function start(r) {
  if (r.players.size < 2) return;
  r.started = true;
  r.keys.clear();
  r.revives.clear();
  for (const p of r.players.values()) {
    p.down = false;
    p.health = 100;
    p.x = 0;
    p.z = 27;
    p.yaw = 0;
    p.lastDamage = 0;
    p.noiseUntil = 0;
  }
  r.monster = newMonster();
  broadcast(r, {
    type: 'started',
    players: Object.fromEntries([...r.players.values()].map(p => [p.id, {
      id: p.id, x: p.x, z: p.z, health: p.health, down: false, ready: p.ready
    }])),
    keyCount: 0
  });
  broadcast(r, state(r));
}

/* The monster uses the centre opening to navigate between corridor sections. */
function monsterWaypoint(monster, target) {
  const dz = target.z - monster.z;
  if (Math.abs(dz) > .8) {
    const barriers = PARTITION_Z
      .filter(z => (z - monster.z) * dz > 0 && (z - target.z) * dz < 0)
      .sort((a, b) => Math.abs(a - monster.z) - Math.abs(b - monster.z));
    if (barriers.length) {
      const wall = barriers[0];
      const crossZ = wall + Math.sign(dz) * .58;
      if (Math.abs(monster.x) > .16) return { x: 0, z: monster.z };
      return { x: 0, z: crossZ };
    }
  }
  return target;
}

function stepRoom(r) {
  if (!r.started) return;
  const now = Date.now();

  for (const [helperId, v] of r.revives) {
    const helper = r.players.get(helperId);
    const targetPlayer = r.players.get(v.target);
    if (!helper || !targetPlayer || helper.down || !targetPlayer.down ||
        now - (v.lastPing || 0) > 900 ||
        Math.hypot(helper.x - targetPlayer.x, helper.z - targetPlayer.z) >= 2.8) {
      r.revives.delete(helperId);
    }
  }

  const alive = [...r.players.values()].filter(p => !p.down);
  if (!alive.length) {
    broadcast(r, { type: 'mission-end', won: false });
    r.started = false;
    return;
  }

  const target = alive.reduce((a, b) =>
    Math.hypot(a.x - r.monster.x, a.z - r.monster.z) <
    Math.hypot(b.x - r.monster.x, b.z - r.monster.z) ? a : b
  );
  const dx = target.x - r.monster.x;
  const dz = target.z - r.monster.z;
  const distance = Math.hypot(dx, dz);

  // Notice nearby players, and investigate recent movement/noise for a short time.
  if (distance < 18 || ((target.noiseUntil || 0) > now && distance < 26)) {
    r.monster.mode = 'chase';
    r.monster.lastX = target.x;
    r.monster.lastZ = target.z;
    r.monster.memoryUntil = now + 6500;
  } else if ((r.monster.memoryUntil || 0) > now) {
    r.monster.mode = 'search';
  } else {
    r.monster.mode = 'patrol';
    const patrolPoints = [
      { x: 0, z: -30 }, { x: 0, z: -16 }, { x: 0, z: -2 },
      { x: 0, z: 12 }, { x: 0, z: 26 }
    ];
    if (r.monster.patrolIndex == null) r.monster.patrolIndex = 0;
    const point = patrolPoints[r.monster.patrolIndex % patrolPoints.length];
    if (Math.hypot(point.x - r.monster.x, point.z - r.monster.z) < 1.1) {
      r.monster.patrolIndex = (r.monster.patrolIndex + 1) % patrolPoints.length;
    }
  }

  const patrolPoints = [
    { x: 0, z: -30 }, { x: 0, z: -16 }, { x: 0, z: -2 },
    { x: 0, z: 12 }, { x: 0, z: 26 }
  ];
  const destination = r.monster.mode === 'patrol'
    ? patrolPoints[(r.monster.patrolIndex || 0) % patrolPoints.length]
    : { x: r.monster.lastX, z: r.monster.lastZ };

  const waypoint = monsterWaypoint(r.monster, destination);
  const vx = waypoint.x - r.monster.x;
  const vz = waypoint.z - r.monster.z;
  const waypointDistance = Math.hypot(vx, vz);
  const speed = r.monster.mode === 'chase'
    ? .082 + r.keys.size * .008
    : r.monster.mode === 'search' ? .052 : .025;

  if (waypointDistance > .08) {
    const step = Math.min(waypointDistance, speed);
    const nx = r.monster.x + vx / waypointDistance * step;
    const nz = r.monster.z + vz / waypointDistance * step;
    if (canMove(nx, r.monster.z)) r.monster.x = nx;
    if (canMove(r.monster.x, nz)) r.monster.z = nz;
  }

  if (distance < 1.65 && r.monster.mode === 'chase' &&
      now - (target.lastDamage || 0) > 900) {
    target.lastDamage = now;
    target.health = Math.max(0, target.health - 10);
    if (target.health === 0 && !target.down) {
      target.down = true;
      broadcast(r, { type: 'player-down', playerId: target.id });
    }
  }

  if (r.keys.size === 3 &&
      alive.some(p => p.z < -36 && Math.abs(p.x) < 2.4)) {
    broadcast(r, { type: 'mission-end', won: true });
    r.started = false;
    return;
  }

  broadcast(r, state(r));
}

setInterval(() => {
  for (const r of rooms.values()) stepRoom(r);
}, 50);

wss.on('connection', ws => {
  ws.on('message', raw => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    const r = rooms.get(ws.room);
    const p = r?.players.get(ws.pid);

    if (m.type === 'create-room') return makeRoom(ws);
    if (m.type === 'join-room') return joinRoom(ws, String(m.code || '').toUpperCase());
    if (!r || !p) return;

    if (m.type === 'ready') {
      p.ready = !!m.ready;
      lobby(r);
    }

    if (m.type === 'start') {
      if (r.host !== p.id) return send(ws, { type: 'error', message: 'Only the host can start.' });
      if (r.players.size < 2) return send(ws, { type: 'error', message: 'At least 2 players are required.' });
      start(r);
    }

    if (m.type === 'move' && r.started) {
      const x = Number(m.x);
      const z = Number(m.z);
      if (Number.isFinite(x) && Number.isFinite(z)) {
        const nx = Math.max(-8.1, Math.min(8.1, x));
        const nz = Math.max(-38.5, Math.min(28.5, z));
        const moved = Math.hypot(nx - p.x, nz - p.z);
        if (canMove(nx, p.z)) p.x = nx;
        if (canMove(p.x, nz)) p.z = nz;
        if (moved > .24) p.noiseUntil = Date.now() + 2200;
        const yaw = Number(m.yaw);
        if (Number.isFinite(yaw)) p.yaw = yaw;
      }
    }

    if (m.type === 'collect-key' && r.started) {
      const i = Number(m.index);
      const spot = KEY_SPOTS[i];
      if (Number.isInteger(i) && i >= 0 && i < 3 &&
          Math.hypot(p.x - spot[0], p.z - spot[1]) < 1.9) r.keys.add(i);
    }

    if (m.type === 'revive-cancel') r.revives.delete(p.id);

    if (m.type === 'revive' && r.started) {
      const t = r.players.get(m.target);
      if (t && t.down && !p.down && Math.hypot(t.x - p.x, t.z - p.z) < 2.8) {
        const now = Date.now();
        const v = r.revives.get(p.id);
        if (v && v.target === t.id) {
          v.lastPing = now;
          if (now - v.started >= 5000) {
            t.down = false;
            t.health = 40;
            r.revives.delete(p.id);
            broadcast(r, { type: 'revived', playerId: t.id });
          }
        } else {
          r.revives.set(p.id, { target: t.id, started: now, lastPing: now });
        }
      } else {
        r.revives.delete(p.id);
      }
    }

    if (m.type === 'restart' && r.host === p.id) start(r);
    if (m.type === 'leave') leave(ws);
  });

  ws.on('close', () => leave(ws));
});

const port = process.env.PORT || 2567;
server.listen(port, '0.0.0.0', () => console.log(`Game server listening on ${port}`));
