
// Boxes are {min:[x,y,z], max:[x,y,z]}.
// Shared collision physics for players and vehicles.

export const overlaps = (a, b) =>
  [0, 1, 2].every(
    i => a.min[i] < b.max[i] && a.max[i] > b.min[i]
  );

export const body = (p, h, halfX = 0.35, halfZ = halfX) => ({
  min: [p[0] - halfX, p[1], p[2] - halfZ],
  max: [p[0] + halfX, p[1] + h, p[2] + halfZ]
});

export function move(
  p,
  delta,
  h,
  boxes,
  halfX = 0.35,
  halfZ = halfX
) {
  let grounded = false;

  for (const i of [0, 2, 1]) {
    p[i] += delta[i];

    for (const b of boxes) {
      if (!overlaps(body(p, h, halfX, halfZ), b)) continue;

      if (i === 1) {
        if (delta[1] <= 0) {
          p[1] = b.max[1];
          grounded = true;
        } else {
          p[1] = b.min[1] - h;
        }
      } else if (i === 0) {
        p[0] = delta[0] > 0
          ? b.min[0] - halfX
          : b.max[0] + halfX;
      } else {
        p[2] = delta[2] > 0
          ? b.min[2] - halfZ
          : b.max[2] + halfZ;
      }
    }
  }

  if (p[1] <= 0) {
    p[1] = 0;
    grounded = true;
  }

  return grounded;
}

export function rayBox(o, d, b) {
  let near = 0;
  let far = Infinity;

  for (let i = 0; i < 3; i++) {
    let a = (b.min[i] - o[i]) / d[i];
    let c = (b.max[i] - o[i]) / d[i];

    if (a > c) [a, c] = [c, a];

    near = Math.max(near, a);
    far = Math.min(far, c);
  }

  return near <= far ? near : Infinity;
}
