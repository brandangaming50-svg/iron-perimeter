// delay = seconds between shots, spread/recoil in degrees
export const WEAPONS = [
  { name:'Assault rifle', damage:25, delay:0.11, mag:30, reserve:120, reload:2.0, recoil:0.8, spread:1.2, pellets:1, auto:true,  length:0.6 },
  { name:'SMG',           damage:17, delay:0.07, mag:35, reserve:140, reload:1.6, recoil:0.5, spread:2.5, pellets:1, auto:true,  length:0.4 },
  { name:'Sniper',        damage:100,delay:1.2,  mag:5,  reserve:25,  reload:2.8, recoil:4,   spread:0.1, pellets:1, auto:false, length:0.9 },
  { name:'Shotgun',       damage:14, delay:0.8,  mag:6,  reserve:30,  reload:2.5, recoil:3,   spread:5,   pellets:8, auto:false, length:0.55 },
  { name:'Pistol',        damage:30, delay:0.25, mag:12, reserve:60,  reload:1.2, recoil:1.2, spread:1,   pellets:1, auto:false, length:0.22 },
];

export const GRAPHICS = {
  Low:    { ratio:1.0,  shadows:false, res:512,  dist:50,  detail:false },
  Medium: { ratio:1.5,  shadows:true,  res:1024, dist:85,  detail:true },
  High:   { ratio:2.0,  shadows:true,  res:2048, dist:130, detail:true },
  Ultra:  { ratio:3.0,  shadows:true,  res:4096, dist:180, detail:true },
};
