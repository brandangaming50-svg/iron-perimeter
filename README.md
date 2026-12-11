# LAST NIGHT AT SCHOOL — Build 4

This is a development/test build, not a finished commercial game.

## Included
- Three.js first-person school corridor prototype.
- Mobile joystick, touch-look, flashlight, solo monster chase.
- WebSocket room creation/joining (six-character code, max four players).
- Improved remote teammate avatars with player labels and facing direction.
- Shared key state and server-synchronized monster position.
- Server-side monster movement with paced damage, health/down state, and interruption-aware 5-second revive validation.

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
- The revive flow now cancels when the helper stops sending progress, moves away, or the target changes; it remains a prototype and needs live multiplayer testing.
- This package has not been independently tested here against your deployed server; please test with two physical phones after deployment.
- No APK is included. An Android APK requires a separate packaging/build pipeline.

## Build 4 notes
- Existing room-code flow and hosting URL format are retained.
- The server now includes player facing direction in state updates, improved teammate identification, a paced monster damage cooldown, and stricter revive interruption checks.
- Only School Corridor remains playable. Levels 2–5, guard AI, full puzzle progression, reconnect handling, and production anti-cheat are still not included.
