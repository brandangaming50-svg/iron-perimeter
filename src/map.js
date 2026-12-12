// 400x400 Open World Map: Battleground + Separate Racing Circuit
export const ROOFS = Array.of();

function makeEnterableHouse(cx, cz) {
  return Array.of(
    Array.of(cx, cz - 4.5, 11, 3.6, 0.4, 'concrete', 0),
    Array.of(cx - 3.4, cz + 4.5, 4.2, 3.6, 0.4, 'concrete', 0),
    Array.of(cx + 3.4, cz + 4.5, 4.2, 3.6, 0.4, 'concrete', 0),
    Array.of(cx, cz + 4.5, 2.6, 1.0, 0.4, 'concrete', 2.6),
    Array.of(cx - 5.3, cz, 0.4, 1.1, 2.2, 'concrete', 0),
    Array.of(cx - 5.3, cz, 0.4, 1.0, 2.2, 'concrete', 2.6),
    Array.of(cx - 5.3, cz - 2.8, 0.4, 3.6, 3.4, 'concrete', 0),
    Array.of(cx - 5.3, cz + 2.8, 0.4, 3.6, 3.4, 'concrete', 0),
    Array.of(cx + 5.3, cz, 0.4, 1.1, 2.2, 'concrete', 0),
    Array.of(cx + 5.3, cz, 0.4, 1.0, 2.2, 'concrete', 2.6),
    Array.of(cx + 5.3, cz - 2.8, 0.4, 3.6, 3.4, 'concrete', 0),
    Array.of(cx + 5.3, cz + 2.8, 0.4, 3.6, 3.4, 'concrete', 0),
    Array.of(cx - 1.8, cz - 0.5, 6.8, 3.6, 0.3, 'wood', 0),
    Array.of(cx, cz, 11.4, 0.35, 9.4, 'rust', 3.45),
    Array.of(cx, cz - 4.5, 11.4, 0.8, 0.3, 'concrete', 3.8),
    Array.of(cx - 5.5, cz, 0.3, 0.8, 9.4, 'concrete', 3.8),
    Array.of(cx + 5.5, cz, 0.3, 0.8, 9.4, 'concrete', 3.8),
    Array.of(cx + 6.4, cz + 3.5, 1.6, 0.45, 1.2, 'wood', 0),
    Array.of(cx + 6.4, cz + 2.5, 1.6, 0.90, 1.2, 'wood', 0),
    Array.of(cx + 6.4, cz + 1.5, 1.6, 1.35, 1.2, 'wood', 0),
    Array.of(cx + 6.4, cz + 0.5, 1.6, 1.80, 1.2, 'wood', 0),
    Array.of(cx + 6.4, cz - 0.5, 1.6, 2.25, 1.2, 'wood', 0),
    Array.of(cx + 6.4, cz - 1.5, 1.6, 2.70, 1.2, 'wood', 0),
    Array.of(cx + 6.4, cz - 2.5, 1.6, 3.15, 1.2, 'wood', 0),
    Array.of(cx + 6.4, cz - 3.6, 1.6, 3.55, 1.6, 'wood', 0)
  );
}

const houseLocations = Array.of(
  Array.of(-24, -22), Array.of(28, -18), Array.of(-28, 26),
  Array.of(32, 30), Array.of(-85, -80), Array.of(90, -85),
  Array.of(-95, 85), Array.of(95, 90), Array.of(0, -110), Array.of(0, 115)
);

const houses = Array.of();
for (const loc of houseLocations) {
  for (const part of makeEnterableHouse(loc.at(0), loc.at(1))) houses.push(part);
}

const trees = Array.of();
for (let z = -175; z <= 175; z += 22) {
  for (const x of Array.of(-170, -120, -60, 60, 120, 170)) {
    if (Math.abs(z) > 16 && Math.abs(x) > 16) trees.push(Array.of(x + (z % 7), z, 0.7, 3.8, 0.7, 'wood', 0));
  }
}

const PERIMETER = Array.of(
  Array.of(0, -200, 400, 6, 1.5, 'concrete', 0),
  Array.of(0, 200, 400, 6, 1.5, 'concrete', 0),
  Array.of(-200, 0, 1.5, 6, 400, 'concrete', 0),
  Array.of(200, 0, 1.5, 6, 400, 'concrete', 0)
);

// 1. BATTLEGROUND / SURVIVAL SOLIDS
export const SOLIDS = Array.of(
  ...PERIMETER,
  ...houses,
  Array.of(12, 12, 2.6, 2.7, 6.2, 'rust', 0),
  Array.of(15, 15, 2.6, 2.7, 6.2, 'green', 0),
  Array.of(-14, -8, 2.6, 2.7, 6.2, 'green', 0),
  Array.of(55, -50, 2.6, 2.7, 6.2, 'rust', 0),
  Array.of(-60, 55, 2.6, 2.7, 6.2, 'green', 0),
  Array.of(130, 20, 2.6, 2.7, 6.2, 'rust', 0),
  Array.of(-135, -25, 2.6, 2.7, 6.2, 'green', 0),
  Array.of(0, -12, 4, 1.1, 0.8, 'concrete', 0),
  Array.of(-5, 8, 4, 1.1, 0.8, 'concrete', 0),
  Array.of(48, 12, 4, 1.1, 0.8, 'concrete', 0),
  Array.of(-48, -14, 4, 1.1, 0.8, 'concrete', 0),
  Array.of(-10, -32, 5, 1.2, 1, 'sand', 0),
  Array.of(10, 28, 5, 1.2, 1, 'sand', 0),
  Array.of(-75, -45, 5, 1.2, 1, 'sand', 0),
  Array.of(75, 45, 5, 1.2, 1, 'sand', 0),
  Array.of(36, 22, 2.8, 1.6, 2.8, 'rock', 0),
  Array.of(-36, -12, 2.8, 1.6, 2.8, 'rock', 0),
  Array.of(115, -115, 3.5, 2.0, 3.5, 'rock', 0),
  Array.of(-115, 115, 3.5, 2.0, 3.5, 'rock', 0),
  ...trees
);

// 2. DEDICATED RACING ARENA SOLIDS (Track Barriers, Chicane Walls, Start/Finish Arch)
export const RACE_SOLIDS = Array.of(
  ...PERIMETER,
  // Outer Track Guardrails (320x320 Grand Circuit)
  Array.of(0, -165, 330, 1.6, 1.5, 'rust', 0),
  Array.of(0, 165, 330, 1.6, 1.5, 'rust', 0),
  Array.of(-165, 0, 1.5, 1.6, 330, 'rust', 0),
  Array.of(165, 0, 1.5, 1.6, 330, 'rust', 0),

  // Inner Track Infield Walls (Leaves a wide 35m racing lane all around)
  Array.of(0, -125, 250, 1.8, 2.0, 'concrete', 0),
  Array.of(0, 125, 250, 1.8, 2.0, 'concrete', 0),
  Array.of(-125, 0, 2.0, 1.8, 250, 'concrete', 0),
  Array.of(125, 0, 2.0, 1.8, 250, 'concrete', 0),

  // Start / Finish Line Overhead Arch on East Straight (x = 145, z = 0)
  Array.of(130, 0, 1.5, 7.0, 1.5, 'metal', 0),
  Array.of(160, 0, 1.5, 7.0, 1.5, 'metal', 0),
  Array.of(145, 0, 32.0, 1.2, 2.2, 'rust', 6.5),

  // Infield Drift & Slalom Pillars (Center Arena)
  Array.of(-50, -50, 6, 3.0, 6, 'brick', 0),
  Array.of(50, -50, 6, 3.0, 6, 'brick', 0),
  Array.of(-50, 50, 6, 3.0, 6, 'brick', 0),
  Array.of(50, 50, 6, 3.0, 6, 'brick', 0),
  Array.of(0, 0, 12, 4.0, 12, 'metal', 0)
);

// 8 Racing Checkpoints around the Grand Circuit
export const RACE_CHECKPOINTS = Array.of(
  Array.of(145, 75),
  Array.of(145, 145),
  Array.of(0, 145),
  Array.of(-145, 145),
  Array.of(-145, 0),
  Array.of(-145, -145),
  Array.of(0, -145),
  Array.of(145, 0) // Finish Line
);

const toBoxes = list => list.map(s => {
  const x = s.at(0), z = s.at(1), w = s.at(2), h = s.at(3), d = s.at(4);
  const yMin = s.at(6) ?? 0;
  return { min: Array.of(x - w / 2, yMin, z - d / 2), max: Array.of(x + w / 2, yMin + h, z + d / 2) };
});

export const BOXES = toBoxes(SOLIDS);
export const RACE_BOXES = toBoxes(RACE_SOLIDS);

export const SPAWNS = Array.of(
  Array.of(0, 30), Array.of(0, -34), Array.of(-40, 0), Array.of(40, 0),
  Array.of(-80, -80), Array.of(80, 80), Array.of(80, -80), Array.of(-80, 80),
  Array.of(0, 150), Array.of(0, -150)
);
