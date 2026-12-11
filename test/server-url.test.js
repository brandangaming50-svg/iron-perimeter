import assert from 'node:assert';
import { serverUrl } from '../src/server-url.js';
assert.equal(serverUrl('', undefined, '192.168.1.5'), 'ws://192.168.1.5:2567');
assert.equal(serverUrl('', 'wss://a.example', 'localhost'), 'wss://a.example');
assert.equal(serverUrl('https://b.example', 'wss://a.example', 'x'), 'wss://b.example');
console.log('Server address tests passed');
