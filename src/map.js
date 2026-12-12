// 400x400 Open World Map with Enterable PUBG-Style Houses
export const ROOFS = Array.of();

function makeEnterableHouse(cx, cz) {
  // Returns walls with doorway & window openings, plus roof & stairs
  return Array.of(
    // Back wall (solid)
    Array.of(cx, cz - 4.5, 11, 3.6, 0.4, 'concrete'),
    // Front wall (left & right of center doorway)
    Array.of(cx - 3.4, cz + 4.5, 4.2, 3.6, 0.4, 'concrete'),
    Array.of(cx + 3.4, cz + 4.5, 4.2, 3.6, 0.4, 'concrete'),
    Array.of(cx, cz + 4.5, 2.6, 1.0, 0.4, 'concrete'), // Door header
    // Left wall with window gap (bottom sill + top header)
    Array.of(cx - 5.3, cz, 0.4, 1.1, 9.0, 'concrete'),
    Array.of(cx - 5.3, cz, 0.4, 1.1, 9.0, 'concrete'),
    Array.of(cx - 5.3, cz - 2.8, 0.4, 3.6, 3.4, 'concrete'),
    Array.of(cx - 5.3, cz + 2.8, 0.4, 3.6, 3.4, 'concrete'),
    // Right wall with window gap
    Array.of(cx + 5.3, cz, 0.4, 1.1, 9.0, 'concrete'),
    Array.of(cx + 5.3, cz - 2.8, 0.4, 3.6, 3.4, 'concrete'),
    Array.of(cx + 5.3, cz + 2.8, 0.4, 3.6, 3.4, 'concrete'),
    // Roof terrace (walkable floor on top)
    Array.of(cx, cz, 11.4, 0.35, 9.4, 'rust'),
    // Roof parapet walls (low cover on terrace)
    Array.of(cx, cz - 4.5, 11.4, 0.8, 0.3, 'concrete'),
    Array.of(cx - 5.5, cz, 0.3, 0.8, 9.4, 'concrete'),
    Array.of(cx + 5.5, cz, 0.3, 0.8, 9.4, 'concrete'),
    // Stepped blocks on the back-right side to climb up to the roof
    Array.of(cx + 6.4, cz + 2.5, 1.5, 0.9, 2.0, 'wood'),
    Array.of(cx + 6.4, cz + 0.5, 1.5, 1.8, 2.0, 'wood'),
    Array.of(cx + 6.4, cz - 1.5, 1.5, 2.7, 2.0, 'wood'),
    Array.of(cx + 6.4, cz - 3.5, 1.5, 3.5, 2.0, 'wood')
  );
}

const houseLocations = Array.of(
  Array.of(-24, -22), Array.of(28, -18), Array.of(-28, 26),
  Array.of(32, 30), Array.of(-85, -80), Array.of(90, -85),
  Array.of(-95, 85), Array.of(95, 90), Array.of(0, -110), Array.of(0, 115)
);

const houses = Array.of();
for (const loc of houseLocations) {
  for (const part of makeEnterableHouse(loc.at(0), loc.at(1))) {
    houses.push(part);
  }
}

const trees = Array.of();
for (let z = -175; z <= 175; z += 22) {
  for (const x of Array.of(-170, -120, -60, 60, 120, 170)) {
    if (Math.abs(z) > 16 && Math.abs(x) > 16) {
      trees.push(Array.of(x + (z % 7), z, 0.7, 3.8, 0.7, 'wood'));
    }
  }
}

export const SOLIDS = Array.of(
  // 400x400 Outer Perimeter Walls
  Array.of(0, -200, 400, 6, 1.5, 'concrete'),
  Array.of(0, 200, 400, 6, 1.5, 'concrete'),
  Array.of(-200, 0, 1.5, 6, 400, 'concrete'),
  Array.of(200, 0, 1.5, 6, 400, 'concrete'),

  ...houses,

  // Military Shipping Containers
  Array.of(12, 12, 2.6, 2.7, 6.2, 'rust'),
  Array.of(15, 15, 2.6, 2.7, 6.2, 'green'),
  Array.of(-14, -8, 2.6, 2.7, 6.2, 'green'),
  Array.of(55, -50, 2.6, 2.7, 6.2, 'rust'),
  Array.of(-60, 55, 2.6, 2.7, 6.2, 'green'),
  Array.of(130, 20, 2.6, 2.7, 6.2, 'rust'),
  Array.of(-135, -25, 2.6, 2.7, 6.2, 'green'),

  // Concrete Barriers & Sandbag Bunkers
  Array.of(0, -12, 4, 1.1, 0.8, 'concrete'),
  Array.of(-5, 8, 4, 1.1, 0.8, 'concrete'),
  Array.of(48, 12, 4, 1.1, 0.8, 'concrete'),
  Array.of(-48, -14, 4, 1.1, 0.8, 'concrete'),
  Array.of(-10, -32, 5, 1.2, 1, 'sand'),
  Array.of(10, 28, 5, 1.2, 1, 'sand'),
  Array.of(-75, -45, 5, 1.2, 1, 'sand'),
  Array.of(75, 45, 5, 1.2, 1, 'sand'),

  // Boulders / Rocks
  Array.of(36, 22, 2.8, 1.6, 2.8, 'rock'),
  Array.of(-36, -12, 2.8, 1.6, 2.8, 'rock'),
  Array.of(115, -115, 3.5, 2.0, 3.5, 'rock'),
  Array.of(-115, 115, 3.5, 2.0, 3.5, 'rock'),

  ...trees
);

export const BOXES = SOLIDS.map(s => {
  const x = s.at(0), z = s.at(1), w = s.at(2), h = s.at(3), d = s.at(4);
  const yMin = (h === 0.35) ? 3.45 : (h === 0.8 && w > 8) ? 3.8 : (h === 0.8 && d > 8) ? 3.8 : 0;
  const yMax = yMin + h;
  return { min: Array.of(x - w / 2, yMin, z - d / 2), max: Array.of(x + w / 2, yMax, z + d / 2) };
});

export const SPAWNS = Array.of(
  Array.of(0, 30), Array.of(0, -34), Array.of(-40, 0), Array.of(40, 0),
  Array.of(-80, -80), Array.of(80, 80), Array.of(80, -80), Array.of(-80, 80),
  Array.of(0, 150), Array.of(0, -150)
);
