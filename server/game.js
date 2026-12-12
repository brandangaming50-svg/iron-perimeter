// Server authoritative game rules: Co-op Team Survival vs AI Bots + PvP
import { WEAPONS } from '../src/config.js';
import { BOXES, SPAWNS } from '../src/map.js';
import { rayBox, body, overlaps, move } from '../src/physics.js';

const full = () => WEAPONS.map(w => ({ mag: w.mag, reserve: w.reserve, readyAt: 0 }));

const BOT_SPAWNS = Array.of(
  Array.of(15, -25), Array.of(-20, -35), Array.of(35, 18), Array.of(-35, 22),
  Array.of(65, -60), Array.of(-65, -65), Array.of(70, 65), Array.of(-75, 65),
  Array.of(0, -95), Array.of(0, 95), Array.of(110, 0), Array.of(-110, 0)
);

export function createGame(emit, coop = false) {
  const players = new Map();
  let playing = false, wave = 1, lastTick = 0;

  const bots = BOT_SPAWNS.map((pt, i) => ({
    id: 'bot_' + i,
    p: Array.of(pt.at(0), 0, pt.at(1)),
    yaw: 0,
    hp: 100,
    fireAt: 0,
    flash: false
  }));

  function spawnBots(wNum) {
    for (let i = 0; i < bots.length; i++) {
      const b = bots.at(i);
      const ang = (i / bots.length) * Math.PI * 2;
      const rad = 32 + (i % 3) * 14;
      b.p.splice(0, 3, Math.cos(ang) * rad, 0, 20 + Math.sin(ang) * rad);
      b.hp = 80 + wNum * 20;
      b.flash = false;
    }
  }

  function spawn(p, now) {
    const others = [...players.values()].filter(o => o !== p && o.hp > 0);
    const space = pt => Math.min(999, ...others.map(o => Math.hypot(o.p.at(0) - pt.at(0), o.p.at(2) - pt.at(1))));
    const chosen = coop ? Array.of((Math.random() - 0.5) * 8, 20 + (Math.random() - 0.5) * 6) : SPAWNS.reduce((a, b) => space(b) > space(a) ? b : a);
    const x = chosen.at(0), z = chosen.at(1);
    Object.assign(p, {
      p: Array.of(x, 0, z), yaw: Math.atan2(x, z) * 180 / Math.PI,
      hp: 100, low: false, ammo: full(), nextShot: 0,
      life: p.life + 1, budget: 14, movedAt: now, respawnAt: 0
    });
    emit(p.id, 'spawn', { p: p.p, yaw: p.yaw, life: p.life });
  }

  function begin(now) {
    if (playing || players.size < 2 || ![...players.values()].every(p => p.ready)) return;
    playing = true;
    wave = 1;
    lastTick = now;
    if (coop) spawnBots(1);
    for (const p of players.values()) spawn(p, now);
  }

  return {
    players,
    get playing() { return playing; },
    join(id, name, now) {
      const p = { id, name: String(name || 'Player').slice(0, 12), ready: false, kills: 0, deaths: 0, hp: 0, p: Array.of(0, 0, 0), yaw: 0, life: 0, w: 0 };
      players.set(id, p);
      if (playing) spawn(p, now);
    },
    leave(id, now) {
      players.delete(id);
      if (!players.size) playing = false;
      else begin(now);
    },
    ready(id, now) {
      const p = players.get(id);
      if (p) { p.ready = !p.ready; begin(now); }
    },
    move(id, m, now) {
      const p = players.get(id);
      if (!p || p.hp <= 0 || m?.life !== p.life || !Array.isArray(m.p) || m.p.length !== 3 || ![...m.p, m.yaw].every(Number.isFinite)) return;
      p.budget = Math.min(22, p.budget + (now - p.movedAt) * 28);
      p.movedAt = now;
      const dist = Math.hypot(m.p.at(0) - p.p.at(0), m.p.at(2) - p.p.at(2));
      const inWall = BOXES.some(b => overlaps(body(Array.of(m.p.at(0), m.p.at(1) + 0.05, m.p.at(2)), 1), b));
      if (dist > p.budget || m.p.at(1) < 0 || m.p.at(1) > 8 || inWall) return emit(id, 'correct', { p: p.p });
      p.budget -= dist;
      p.p = Array.from(m.p);
      p.yaw = m.yaw;
      p.low = !!m.low;
      if (WEAPONS.at(m.w) && m.w !== p.w) { p.w = m.w; p.ammo.at(m.w).readyAt = 0; }
    },
    reload(id, i, now) {
      const a = players.get(id)?.ammo?.at(i);
      if (a && !a.readyAt && a.reserve && a.mag < WEAPONS.at(i).mag) a.readyAt = now + WEAPONS.at(i).reload;
    },
    shoot(id, m, now) {
      const s = players.get(id), w = WEAPONS.at(m?.w);
      if (!s || s.hp <= 0 || !w || !Array.isArray(m.dir) || m.dir.length !== 3 || !m.dir.every(Number.isFinite)) return;
      const a = s.ammo.at(m.w), len = Math.hypot(...m.dir);
      if (a.readyAt && now >= a.readyAt - 0.25) {
        const n = Math.min(w.mag - a.mag, a.reserve);
        a.mag += n; a.reserve -= n; a.readyAt = 0;
      }
      if (!len || a.readyAt || !a.mag || now < s.nextShot - 0.15) return;
      a.mag--;
      s.nextShot = Math.max(s.nextShot, now) + w.delay;
      const origin = Array.of(s.p.at(0), s.p.at(1) + (s.low ? 1 : 1.65), s.p.at(2));
      const spread = w.spread * (m.aim ? 0.3 : 1) * Math.PI / 180;

      for (let k = 0; k < w.pellets; k++) {
        const d = m.dir.map(v => v / len + (Math.random() - 0.5) * spread * 2);
        const l = Math.hypot(...d);
        const dir = d.map(v => v / l);
        let best = Math.min(280, ...BOXES.map(b => rayBox(origin, dir, b))), hitPlayer = null, hitBot = null;

        if (!coop) {
          for (const t of players.values()) {
            const dist = t !== s && t.hp > 0 ? rayBox(origin, dir, body(t.p, t.low ? 1.1 : 1.8)) : Infinity;
            if (dist < best) { best = dist; hitPlayer = t; }
          }
        } else {
          for (const b of bots) {
            if (b.hp <= 0) continue;
            const bBox = { min: Array.of(b.p.at(0) - 0.55, 0, b.p.at(2) - 0.55), max: Array.of(b.p.at(0) + 0.55, 1.95, b.p.at(2) + 0.55) };
            const dist = rayBox(origin, dir, bBox);
            if (dist < best) { best = dist; hitBot = b; }
          }
        }

        if (hitBot) {
          hitBot.hp = Math.max(0, hitBot.hp - w.damage);
          emit(id, 'hit', { kill: hitBot.hp <= 0 });
          if (hitBot.hp <= 0) s.kills++;
        } else if (hitPlayer) {
          hitPlayer.hp = Math.max(0, hitPlayer.hp - w.damage);
          emit(id, 'hit', { kill: hitPlayer.hp <= 0 });
          if (!hitPlayer.hp) { hitPlayer.deaths++; s.kills++; hitPlayer.respawnAt = now + 3; }
        }
      }
    },
    tick(now) {
      const dt = Math.min(0.1, Math.max(0.01, now - (lastTick || now)));
      lastTick = now;

      for (const p of players.values()) {
        if (p.respawnAt && now >= p.respawnAt) spawn(p, now);
      }

      if (!playing || !coop) return;

      const alivePlayers = [...players.values()].filter(p => p.hp > 0);
      if (bots.every(b => b.hp <= 0) && alivePlayers.length > 0) {
        wave++;
        for (const p of alivePlayers) p.hp = Math.min(100, p.hp + 35);
        spawnBots(wave);
      }

      for (const b of bots) {
        b.flash = false;
        if (b.hp <= 0 || !alivePlayers.length) continue;

        let target = null, bestDist = 250;
        for (const p of alivePlayers) {
          const d = Math.hypot(p.p.at(0) - b.p.at(0), p.p.at(2) - b.p.at(2));
          if (d < bestDist) { bestDist = d; target = p; }
        }
        if (!target) continue;

        const dx = target.p.at(0) - b.p.at(0);
        const dz = target.p.at(2) - b.p.at(2);
        b.yaw = Math.atan2(dx, dz) * 180 / Math.PI;

        if (bestDist > 13) {
          const spd = Math.min(5.0, 3.2 + wave * 0.25);
          move(b.p, Array.of((dx / bestDist) * spd * dt, 0, (dz / bestDist) * spd * dt), 1.8, BOXES);
        }

        if (bestDist < 75 && now >= b.fireAt) {
          b.fireAt = now + Math.max(0.6, 1.3 - wave * 0.08) + Math.random() * 0.7;
          const origin = Array.of(b.p.at(0), 1.4, b.p.at(2));
          const dir = Array.of(dx / bestDist, 0, dz / bestDist);
          const wallHit = Math.min(75, ...BOXES.map(box => rayBox(origin, dir, box)));
          if (wallHit >= bestDist - 0.5) {
            b.flash = true;
            target.hp = Math.max(0, target.hp - (6 + wave * 2));
            if (target.hp <= 0) {
              target.deaths++;
              target.respawnAt = now + 4;
            }
          }
        }
      }
    },
    snapshot: () => ({
      playing,
      coop,
      wave,
      players: [...players.values()].map(({ id, name, ready, kills, deaths, hp, p, yaw, low }) => ({ id, name, ready, kills, deaths, hp, p, yaw, low })),
      bots: coop ? bots.map(({ id, p, yaw, hp, flash }) => ({ id, p, yaw, hp, flash })) : Array.of()
    }),
  };
}
