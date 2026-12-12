import * as pc from 'playcanvas';
// Original textures drawn at startup, so there is nothing to download
export function texture(app, size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  if (typeof draw === 'function') draw(c.getContext('2d'), size);
  const t = new pc.Texture(app.graphicsDevice, { width:size, height:size, format:pc.PIXELFORMAT_SRGBA8, mipmaps:true, anisotropy:4, addressU:pc.ADDRESS_REPEAT, addressV:pc.ADDRESS_REPEAT });
  t.setSource(c); return t;
}
function speckle(g, s, base, count, dot) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < count; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.09)';
    g.fillRect(Math.random()*s, Math.random()*s, 1+Math.random()*dot, 1+Math.random()*dot);
  }
}
const lines = (g, color, list) => { g.fillStyle = color; list.forEach(r => g.fillRect(...r)); };
export const PAINT = {
  concrete: (g,s) => { speckle(g,s,'#9a998f',2500,4); lines(g,'#6f6e66',[[0,0,s,3],[0,0,3,s]]); },
  brick:    (g,s) => { speckle(g,s,'#9e4735',2200,3); for (let y = 0; y < s; y += 32) { lines(g,'#b8b2a6',[[0,y,s,3]]); for (let x = y % 64 ? 32 : 0; x < s; x += 64) lines(g,'#b8b2a6',[[x,y,3,32]]); } },
  metal:    (g,s) => { speckle(g,s,'#6b747e',1500,3); lines(g,'#454c54',[[0,0,s,4],[0,0,4,s]]); },
  green:    (g,s) => { speckle(g,s,'#55643f',900,3); for (let x = 0; x < s; x += 32) lines(g,'#38452a',[[x,0,8,s]]); },
  rust:     (g,s) => { speckle(g,s,'#8d4a2e',1500,5); for (let x = 0; x < s; x += 32) lines(g,'#5e2f1d',[[x,0,8,s]]); },
  sand:     (g,s) => { speckle(g,s,'#b39c6b',3000,2); for (let y = 0; y < s; y += 64) { lines(g,'#7d6a45',[[0,y,s,5]]); for (let x = y % 128 ? 64 : 0; x < s; x += 128) lines(g,'#7d6a45',[[x,y,5,64]]); } },
  rock:     (g,s) => speckle(g,s,'#74736d',1800,12),
  wood:     (g,s) => { speckle(g,s,'#5a4028',500,3); for (let x = 0; x < s; x += 21) lines(g,'#39271a',[[x,0,4,s]]); },
  grass:    (g,s) => speckle(g,s,'#5b6b34',7000,3),
  road:     (g,s) => { speckle(g,s,'#45464a',5000,2); lines(g,'#d8c878',[[s/2-3,40,6,120]]); },
  camo:     (g,s) => { g.fillStyle = '#6b6a45'; g.fillRect(0,0,s,s); for (let i = 0; i < 90; i++) { g.fillStyle = ['#3f4a2c','#8a7c55','#2e3022'][i%3]; g.beginPath(); g.ellipse(Math.random()*s, Math.random()*s, 8+Math.random()*24, 5+Math.random()*12, Math.random()*3, 0, 7); g.fill(); } },
};
const cache = new Map();
export function surface(app, kind, u = 1, v = 1) {
  const safeKind = PAINT[kind] ? kind : 'concrete';
  const key = `${safeKind} ${u} ${v}`;
  if (cache.has(key)) return cache.get(key);
  if (!cache.has(safeKind)) cache.set(safeKind, texture(app, 256, PAINT[safeKind]));
  const m = new pc.StandardMaterial();
  m.diffuseMap = cache.get(safeKind); m.diffuseMapTiling = new pc.Vec2(u, v); m.update();
  cache.set(key, m); return m;
}
