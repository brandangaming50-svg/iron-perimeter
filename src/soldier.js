import * as pc from 'playcanvas';
import { mat, shape } from './world.js';
import { surface } from './textures.js';
let looks;
// Jointed soldier built to fit the server's hit box (0.7 wide, 1.8 tall)
export function createSoldier(app) {
  looks ||= { camo:surface(app,'camo'), vest:mat(.16,.18,.11), skin:mat(.65,.45,.33), black:mat(.06,.06,.07) };
  const { camo, vest, skin, black } = looks;
  const e = new pc.Entity(); app.root.addChild(e);
  const add = (type, pos, size, m, parent = e, tilt = 0) => { const p = shape(parent, type, pos, size, m); p.setLocalEulerAngles(tilt,0,0); return p; };
  const legs = [-0.13,0.13].map(x => {
    const hip = new pc.Entity(); hip.setLocalPosition(x,0.88,0); e.addChild(hip);
    add('capsule', [0,-0.4,0], [0.22,0.42,0.22], camo, hip);
    add('box', [0,-0.82,-0.05], [0.18,0.14,0.3], black, hip);
    return hip;
  });
  add('capsule', [0,1.17,0], [0.46,0.34,0.3], camo);
  add('box', [0,1.2,0], [0.44,0.4,0.34], vest);
  add('box', [0,1.2,0.24], [0.32,0.36,0.16], vest);      // backpack
  add('box', [0,1.08,-0.2], [0.36,0.12,0.08], black);    // pouches
  add('sphere', [0,1.58,0], [0.24,0.28,0.25], skin);
  add('sphere', [0,1.68,0.01], [0.31,0.22,0.33], vest);  // helmet
  for (const x of [-0.25,0.25]) add('capsule', [x*0.85,1.18,-0.17], [0.13,0.28,0.13], camo, e, 55);
  add('box', [0.1,1.15,-0.4], [0.07,0.11,0.55], black);  // rifle
  add('box', [0.1,1.16,-0.75], [0.03,0.03,0.25], black);
  add('box', [0.1,1.05,-0.42], [0.04,0.14,0.08], black);
  let step = 0;
  const animate = (gap, dt) => {
    const moving = gap > 0.04;
    step = moving ? step + dt*10 : 0;
    legs.forEach((hip, i) => hip.setLocalEulerAngles(moving ? Math.sin(step + i*Math.PI)*32 : 0, 0, 0));
  };
  return { e, animate };
}
