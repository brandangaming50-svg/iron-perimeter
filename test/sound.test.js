import assert from 'node:assert';
import { sound } from '../src/sound.js';
const steps = speed => { let n = 0; for (let i = 0; i < 300; i++) n += sound.motion(1/60, speed); return n; };
const walk = steps(4.5), run = steps(7);
assert(run > walk && walk > 0, 'running steps are faster');
assert.equal(steps(0), 0);
console.log('Sound tests passed');
