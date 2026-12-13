
import colyseus from 'colyseus';
import { createGame } from './game.js';

const now = () => performance.now() / 1000;

class Arena extends colyseus.Room {
  onCreate(options) {
    this.maxClients = 10;

    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    this.roomId = Array.from(
      { length: 5 },
      () => chars[Math.random() * chars.length | 0]
    ).join('');

    if (!options?.quick) this.setPrivate(true);

    const game = this.game = createGame(
      (id, type, data) => {
        const client = this.clients.find(
          c => c.sessionId === id
        );
        client?.send(type, data);
      },
      true
    );

    for (const type of ['move', 'shoot', 'reload']) {
      this.onMessage(type, (client, message) => {
        game[type](client.sessionId, message, now());
      });
    }

    this.onMessage('ready', client => {
      game.ready(client.sessionId, now());
    });

    this.setSimulationInterval(() => {
      game.tick(now());
      this.broadcast('state', game.snapshot());
    }, 1000 / 15);
  }

  onJoin(client, options) {
    this.game.join(client.sessionId, options?.name, now());
  }

  onLeave(client) {
    this.game.leave(client.sessionId, now());
  }
}

const server = new colyseus.Server();
server.define('arena', Arena);

const port = Number(process.env.PORT) || 2567;

server.listen(port).then(() => {
  console.log(`Multiplayer server running on port ${port}`);
});
