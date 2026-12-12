// [x, z, width, height, depth, material]
const trees = [];
for (let z = -32; z <= 32; z += 8) for (const x of [-35,35]) trees.push([x,z,0.6,3,0.6,'wood']);
export const ROOFS = [[-20,-18],[22,-8],[-22,16]];
export const SOLIDS = [
  [0,-40,80,4,1,'concrete'], [0,40,80,4,1,'concrete'], [-40,0,1,4,80,'concrete'], [40,0,1,4,80,'concrete'],
  ...ROOFS.map(([x,z]) => [x,z,10,5,8,'concrete']),
  ...[[10,10,'rust'],[13,13,'green'],[-9,-4,'green'],[12,-24,'rust']].map(([x,z,m]) => [x,z,2.5,2.6,6,m]),
  ...[[0,-10],[-3,6],[5,0],[16,2],[-14,2]].map(([x,z]) => [x,z,3,1,0.8,'concrete']),
  ...trees,
  // sandbag bunkers and rocks (the server uses these for collision and hits too)
  ...[[-8,-28],[8,24]].map(([x,z]) => [x,z,5,1.2,1,'sand']),
  ...[[26,18],[-26,-6],[6,-34],[-16,28]].map(([x,z]) => [x,z,2,1.3,2,'rock']),
];
export const BOXES = SOLIDS.map(([x,z,w,h,d]) => ({ min:[x-w/2,0,z-d/2], max:[x+w/2,h,z+d/2] }));
export const SPAWNS = [[0,30], [0,-34], [-30,0], [30,0], [-60,-60], [60,60], [60,-60], [-60,60], [0,95], [0,-95]];
