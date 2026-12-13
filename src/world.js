
 // ============================================
 // IRON PERIMETER - OPEN WORLD MAP
 // 400x400 Battleground + Tropical Racing Island
 // ============================================

export const ROOFS = Array.of();

export const FREE_BEACH = {
  centerX: 155,
  centerZ: 150,
  width: 86,
  depth: 93
};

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

// ============================================
// BATTLEGROUND HOUSES
// ============================================

const houseLocations = Array.of(
  Array.of(-24, -22),
  Array.of(28, -18),
  Array.of(-28, 26),
  Array.of(32, 30),
  Array.of(-85, -80),
  Array.of(90, -85),
  Array.of(-95, 85),
  Array.of(95, 90),
  Array.of(0, -110),
  Array.of(0, 115)
);

const houses = Array.of();

for (const loc of houseLocations) {
  for (const part of makeEnterableHouse(loc.at(0), loc.at(1))) {
    houses.push(part);
  }
}

// ============================================
// BATTLEGROUND TREES
// ============================================

const trees = Array.of();

for (let z = -175; z <= 175; z += 22) {
  for (const x of Array.of(-170, -120, -60, 60, 120, 170)) {
    const treeX = x + (z % 7);

    // Reserve south-east area for beach
    if (treeX > 108 && z > 100) continue;

    if (Math.abs(z) > 16 && Math.abs(x) > 16) {
      trees.push(
        Array.of(
          treeX,
          z,
          0.7,
          3.8,
          0.7,
          'wood',
          0
        )
      );
    }
  }
}

// ============================================
// WORLD BOUNDARIES
// ============================================

const PERIMETER = Array.of(
  Array.of(0, -200, 400, 6, 1.5, 'concrete', 0),
  Array.of(0, 200, 400, 6, 1.5, 'concrete', 0),
  Array.of(-200, 0, 1.5, 6, 400, 'concrete', 0),
  Array.of(200, 0, 1.5, 6, 400, 'concrete', 0)
);

// ============================================
// BATTLEGROUND / SURVIVAL OBJECTS
// ============================================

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

// ============================================
// BEACH BUGGY RACING TRACK OBJECTS
// ============================================

export const RACE_SOLIDS = Array.of(
  ...PERIMETER,

  // Outer wooden safety barriers
  Array.of(0, -166, 332, 1.3, 1.4, 'wood', 0),
  Array.of(0, 166, 332, 1.3, 1.4, 'wood', 0),
  Array.of(-166, 0, 1.4, 1.3, 332, 'wood', 0),
  Array.of(166, 0, 1.4, 1.3, 332, 'wood', 0),

  // Inner island track curbs
  Array.of(0, -122, 244, 1.4, 1.8, 'sand', 0),
  Array.of(0, 122, 244, 1.4, 1.8, 'sand', 0),
  Array.of(-122, 0, 1.8, 1.4, 244, 'sand', 0),
  Array.of(122, 0, 1.8, 1.4, 244, 'sand', 0),

  // Start and finish arch
  Array.of(126, 0, 2.4, 8.5, 2.4, 'tiki', 0),
  Array.of(162, 0, 2.4, 8.5, 2.4, 'tiki', 0),
  Array.of(144, 0, 38.0, 1.6, 2.8, 'rust', 7.4),

  // Tiki statues around corners
  Array.of(160, 160, 2.2, 6.5, 2.2, 'tiki', 0),
  Array.of(-160, 160, 2.2, 6.5, 2.2, 'tiki', 0),
  Array.of(-160, -160, 2.2, 6.5, 2.2, 'tiki', 0),
  Array.of(160, -160, 2.2, 6.5, 2.2, 'tiki', 0),

  // Trackside rocks
  Array.of(132, 60, 3.0, 1.8, 3.0, 'rock', 0),
  Array.of(156, -65, 3.0, 1.8, 3.0, 'rock', 0),
  Array.of(-132, 50, 3.0, 1.8, 3.0, 'rock', 0),
  Array.of(-156, -55, 3.0, 1.8, 3.0, 'rock', 0),
  Array.of(50, 156, 3.2, 1.8, 3.2, 'rock', 0),
  Array.of(-60, -156, 3.2, 1.8, 3.2, 'rock', 0),

  // Tropical resort huts
  Array.of(-60, -60, 9, 3.6, 9, 'wood', 0),
  Array.of(-60, -60, 10.6, 0.8, 10.6, 'sand', 3.6),

  Array.of(60, -60, 9, 3.6, 9, 'wood', 0),
  Array.of(60, -60, 10.6, 0.8, 10.6, 'sand', 3.6),

  Array.of(-60, 60, 9, 3.6, 9, 'wood', 0),
  Array.of(-60, 60, 10.6, 0.8, 10.6, 'sand', 3.6),

  Array.of(60, 60, 9, 3.6, 9, 'wood', 0),
  Array.of(60, 60, 10.6, 0.8, 10.6, 'sand', 3.6)
);

// ============================================
// TURBO BOOST PADS
// ============================================

export const RACE_BOOST_PADS = Array.of(
  Array.of(144, 45),
  Array.of(50, 144),
  Array.of(-144, 45),
  Array.of(-50, -144)
);

// ============================================
// RACE CHECKPOINTS
// ============================================

export const RACE_CHECKPOINTS = Array.of(
  Array.of(144, 80),
  Array.of(144, 144),
  Array.of(0, 144),
  Array.of(-144, 144),
  Array.of(-144, 0),
  Array.of(-144, -144),
  Array.of(0, -144),
  Array.of(144, -144),
  Array.of(144, 0)
);

// ============================================
// COLLISION BOX GENERATOR
// ============================================

const toBoxes = list => list.map(s => {
  const x = s.at(0);
  const z = s.at(1);
  const w = s.at(2);
  const h = s.at(3);
  const d = s.at(4);
  const yMin = s.at(6) ?? 0;

  return {
    min: Array.of(
      x - w / 2,
      yMin,
      z - d / 2
    ),
    max: Array.of(
      x + w / 2,
      yMin + h,
      z + d / 2
    )
  };
});

export const BOXES = toBoxes(SOLIDS);
export const RACE_BOXES = toBoxes(RACE_SOLIDS);

// ============================================
// PLAYER SPAWN LOCATIONS
// ============================================

export const SPAWNS = Array.of(
  Array.of(0, 30),
  Array.of(0, -34),
  Array.of(-40, 0),
  Array.of(40, 0),
  Array.of(-80, -80),
  Array.of(80, 80),
  Array.of(80, -80),
  Array.of(-80, 80),
  Array.of(0, 150),
  Array.of(0, -150)
);
