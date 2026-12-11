import colyseus from 'colyseus';
import { createGame } from './game.js';
const now = () => performance.now() / 1000;
class Arena extends colyseus.Room {
  onCreate(options) {
    this.maxClients = 10;
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    this.roomId = Array.from({ length:5 }, () => chars[Math.random()*chars.length|0]).join('');
    if (!options?.quick) this.setPrivate(true); // Quick Match only finds public rooms
    const game = this.game = createGame((id, type, data) => this.clients.find(c => c.sessionId === id)?.send(type, data));
    for (const type of ['move','shoot','reload'])
      this.onMessage(type, (c, m) => game[type](c.sessionId, m, now()));
    this.onMessage('ready', c => game.ready(c.sessionId, now()));
    this.setSimulationInterval(() => { game.tick(now()); this.broadcast('state', game.snapshot()); }, 1000/15);
  }
  onJoin(c, options) { this.game.join(c.sessionId, options?.name, now()); }
  onLeave(c) { this.game.leave(c.sessionId, now()); }
}
const server = new colyseus.Server();
server.define('arena', Arena);
const port = Number(process.env.PORT) || 2567;
server.listen(port).then(() => console.log(`Multiplayer server running on port ${port}`));
