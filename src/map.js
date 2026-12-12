// [x, z, width, height, depth, material]
const trees = [];
for (let z = -105; z <= 105; z += 15) {
  for (const x of [-110, -70, 70, 110]) {
    if (Math.abs(z) > 15) trees.push([x, z, 0.7, 3.5, 0.7, 'wood']);
  }
}

export const ROOFS = [
  [-20,-18], [22,-8], [-22,16],
  [-65,-60], [65,-65], [-70,60], [70,65], [0,-80], [0,80]
];

export const SOLIDS = [
  // Outer boundary walls (240x240 arena)
  [0,-120,240,6,1.5,'concrete'], [0,120,240,6,1.5,'concrete'],
  [-120,0,1.5,6,240,'concrete'], [120,0,1.5,6,240,'concrete'],

  // Buildings
  ...ROOFS.map(([x,z]) => [x,z,10,5,8,'concrete']),

  // Shipping Containers
  ...[
    [10,10,'rust'], [13,13,'green'], [-9,-4,'green'], [12,-24,'rust'],
    [-40,-30,'rust'], [45,-35,'green'], [-45,40,'green'], [50,45,'rust'],
    [-85,0,'rust'], [85,10,'green'], [20,-95,'rust'], [-25,95,'green']
  ].map(([x,z,m]) => [x,z,2.5,2.6,6,m]),

  // Low Cover Walls
  ...[
    [0,-10], [-3,6], [5,0], [16,2], [-14,2],
    [-35,-10], [35,15], [-55,20], [55,-20], [0,-50], [0,50]
  ].map(([x,z]) => [x,z,3.5,1.1,0.8,'concrete']),

  ...trees,

  // Sandbag bunkers
  ...[[-8,-28], [8,24], [-50,-50], [50,50], [-50,50], [50,-50]].map(([x,z]) => [x,z,5,1.2,1,'sand']),

  // Rocks
  ...[[26,18], [-26,-6], [6,-34], [-16,28], [-90,-80], [90,-85], [-85,85], [95,80]].map(([x,z]) => [x,z,2.5,1.5,2.5,'rock']),
];

export const BOXES = SOLIDS.map(([x,z,w,h,d]) => ({ min:[x-w/2,0,z-d/2], max:[x+w/2,h,z+d/2] }));

export const SPAWNS = [, [0,-34], [-30,0], [30,0], [-60,-60], [60,60], [60,-60], [-60,60], [0,95], [0,-95]
];
