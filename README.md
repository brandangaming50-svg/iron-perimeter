# LAST NIGHT AT SCHOOL — Build 3

This is a development/test build, not a finished commercial game.

## Included
- Three.js first-person school corridor prototype.
- Mobile joystick, touch-look, flashlight, solo monster chase.
- WebSocket room creation/joining (six-character code, max four players).
- Basic remote teammate avatars and shared key state.
- Server-side monster movement, health/down state, and a server-timed revive check.

## Run locally
1. Install Node.js 18 or newer.
2. In this folder run `npm install`.
3. Run `npm start`.
4. Serve this folder with a static web server (do not open index.html as file://).
5. For local browser testing, open the site with `?server=ws://localhost:2567`.

## Online hosting
Deploy the `server` directory using a persistent Node.js WebSocket service. Set its start command to `npm start` from the project root. Serve the client files as a static site. Open the static site with `?server=wss://YOUR-WEBSOCKET-SERVER`.
The host must support WebSocket connections. A static website host alone cannot run server.js.

## Current limitations
- Only School Corridor is playable; levels 2–5 are placeholders.
- Security guard AI, full objective/puzzle progression, proper animation, matchmaking, anti-cheat, robust reconnects, and production-grade server validation are not complete.
- The server's revive timer is a basic first implementation; it does not yet cancel perfectly on every interruption scenario.
- This build has not been tested against a deployed live server or on two physical phones in this environment.
- No APK is included. An Android APK requires a separate packaging/build pipeline.
