// All game rules. The server alone decides hits, damage, kills and respawns.
import { WEAPONS } from '../src/config.js';
import { BOXES, SPAWNS } from '../src/map.js';
import { rayBox, body, overlaps } from '../src/physics.js';

const full = () => WEAPONS.map(w => ({ mag:w.mag, reserve:w.reserve, readyAt:0 }));

export function createGame(emit) {
  const players = new Map();
  let playing = false;

  function spawn(p, now) {
    const others = [...players.values()].filter(o => o !== p && o.hp > 0);
    const space = ([x,z]) => Math.min(999, ...others.map(o => Math.hypot(o.p[0]-x, o.p[2]-z)));
    const [x,z] = SPAWNS.reduce((a,b) => space(b) > space(a) ? b : a);
    Object.assign(p, { p:[x,0,z], yaw:Math.atan2(x,z)*180/Math.PI, hp:100, low:false, ammo:full(), nextShot:0, life:p.life+1, budget:12, movedAt:now, respawnAt:0 });
    emit(p.id, 'spawn', { p:p.p, yaw:p.yaw, life:p.life });
  }

  function begin(now) {
    if (playing || players.size < 2 || ![...players.values()].every(p => p.ready)) return;
    playing = true;
    for (const p of players.values()) spawn(p, now);
  }

  return {
    players,
    get playing() { return playing; },
    join(id, name, now) {
      const p = { id, name:String(name || 'Player').slice(0,12), ready:false, kills:0, deaths:0, hp:0, p:[0,0,0], yaw:0, life:0, w:0 };
      players.set(id, p);
      if (playing) spawn(p, now);
    },
    leave(id, now) { players.delete(id); if (!players.size) playing = false; else begin(now); },
    ready(id, now) { const p = players.get(id); if (p) { p.ready = !p.ready; begin(now); } },
    move(id, m, now) {
      const p = players.get(id);
      if (!p || p.hp <= 0 || m?.life !== p.life || !Array.isArray(m.p) || m.p.length !== 3 || ![...m.p, m.yaw].every(Number.isFinite)) return;
      // Increased speed budget (26 m/s) to support driving vehicles in multiplayer
      p.budget = Math.min(20, p.budget + (now - p.movedAt) * 26); p.movedAt = now;
      const dist = Math.hypot(m.p[0]-p.p[0], m.p[2]-p.p[2]);
      const inWall = BOXES.some(b => overlaps(body([m.p[0], m.p[1]+0.05, m.p[2]], 1), b));
      if (dist > p.budget || m.p[1] < 0 || m.p[1] > 6 || inWall) return emit(id, 'correct', { p:p.p });
      p.budget -= dist; p.p = [...m.p]; p.yaw = m.yaw; p.low = !!m.low;
      if (WEAPONS[m.w] && m.w !== p.w) { p.w = m.w; p.ammo[m.w].readyAt = 0; }
    },
    reload(id, i, now) {
      const a = players.get(id)?.ammo?.[i];
      if (a && !a.readyAt && a.reserve && a.mag < WEAPONS[i].mag) a.readyAt = now + WEAPONS[i].reload;
    },
    shoot(id, m, now) {
      const s = players.get(id), w = WEAPONS[m?.w];
      if (!s || s.hp <= 0 || !w || !Array.isArray(m.dir) || m.dir.length !== 3 || !m.dir.every(Number.isFinite)) return;
      const a = s.ammo[m.w], len = Math.hypot(...m.dir);
      if (a.readyAt && now >= a.readyAt - 0.25) {
        const n = Math.min(w.mag - a.mag, a.reserve); a.mag += n; a.reserve -= n; a.readyAt = 0;
      }
      if (!len || a.readyAt || !a.mag || now < s.nextShot - 0.15) return;
      a.mag--; s.nextShot = Math.max(s.nextShot, now) + w.delay;
      const origin = [s.p[0], s.p[1] + (s.low ? 1 : 1.65), s.p[2]];
      const spread = w.spread * (m.aim ? 0.3 : 1) * Math.PI/180;
      for (let k = 0; k < w.pellets; k++) {
        const d = m.dir.map(v => v/len + (Math.random()-0.5)*spread*2), l = Math.hypot(...d), dir = d.map(v => v/l);
        // Increased max bullet range from 100 to 260 for the larger map
        let best = Math.min(260, ...BOXES.map(b => rayBox(origin, dir, b))), hit;
        for (const t of players.values()) {
          const dist = t !== s && t.hp > 0 ? rayBox(origin, dir, body(t.p, t.low ? 1.1 : 1.8)) : Infinity;
          if (dist < best) { best = dist; hit = t; }
        }
        if (!hit) continue;
        hit.hp = Math.max(0, hit.hp - w.damage);
        emit(id, 'hit');
        if (!hit.hp) { hit.deaths++; s.kills++; hit.respawnAt = now + 3; }
      }
    },
    tick(now) { for (const p of players.values()) if (p.respawnAt && now >= p.respawnAt) spawn(p, now); },
    snapshot: () => ({ playing, players:[...players.values()].map(({ id,name,ready,kills,deaths,hp,p,yaw,low }) => ({ id,name,ready,kills,deaths,hp,p,yaw,low })) }),
  };
}
