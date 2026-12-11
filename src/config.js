// Iron Perimeter V2 weapon and graphics configuration
export const WEAPONS = [
  { name:'Assault rifle', damage:25, delay:0.11, mag:30, reserve:120, reload:2.0, recoil:0.8, spread:1.2, pellets:1, auto:true, length:0.6, sound:'fire-rifle' },
  { name:'SMG', damage:17, delay:0.07, mag:35, reserve:140, reload:1.6, recoil:0.5, spread:2.5, pellets:1, auto:true, length:0.4, sound:'fire-smg' },
  { name:'Sniper', damage:100, delay:1.2, mag:5, reserve:25, reload:2.8, recoil:4, spread:0.1, pellets:1, auto:false, length:0.9, sound:'fire-sniper' },
  { name:'Shotgun', damage:14, delay:0.8, mag:6, reserve:30, reload:2.5, recoil:3, spread:5, pellets:8, auto:false, length:0.55, sound:'fire-shotgun' },
  { name:'Pistol', damage:30, delay:0.25, mag:12, reserve:60, reload:1.2, recoil:1.2, spread:1, pellets:1, auto:false, length:0.22, sound:'fire-pistol' },
];

export const GRAPHICS = {
  Low:    { ratio:0.65, shadows:false, res:512,  dist:25, detail:false, ambient:[0.32,0.36,0.40], fogStart:30, fogEnd:100 },
  Medium: { ratio:0.9,  shadows:true,  res:1024, dist:42, detail:false, ambient:[0.42,0.46,0.50], fogStart:38, fogEnd:130 },
  High:   { ratio:1.0,  shadows:true,  res:1536, dist:55, detail:true,  ambient:[0.48,0.52,0.56], fogStart:45, fogEnd:160 },
};
