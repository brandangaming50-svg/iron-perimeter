// Boxes are {min:[x,y,z], max:[x,y,z]}. No engine code, so the server can reuse this.
export const overlaps = (a, b) => [0,1,2].every(i => a.min[i] < b.max[i] && a.max[i] > b.min[i]);
export const body = (p, h) => ({ min:[p[0]-0.35, p[1], p[2]-0.35], max:[p[0]+0.35, p[1]+h, p[2]+0.35] });
export function move(p, delta, h, boxes) {
  let grounded = false;
  for (const i of [0,2,1]) {
    p[i] += delta[i];
    for (const b of boxes) {
      if (!overlaps(body(p, h), b)) continue;
      if (i === 1) { if (delta[1] <= 0) { p[1] = b.max[1]; grounded = true; } else p[1] = b.min[1] - h; }
      else p[i] = delta[i] > 0 ? b.min[i] - 0.35 : b.max[i] + 0.35;
    }
  }
  if (p[1] <= 0) { p[1] = 0; grounded = true; }
  return grounded;
}
export function rayBox(o, d, b) {
  let near = 0, far = Infinity;
  for (let i = 0; i < 3; i++) {
    let a = (b.min[i] - o[i]) / d[i], c = (b.max[i] - o[i]) / d[i];
    if (a > c) [a, c] = [c, a];
    near = Math.max(near, a); far = Math.min(far, c);
  }
  return near <= far ? near : Infinity;
}
