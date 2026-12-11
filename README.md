# LAST NIGHT AT SCHOOL — Build 7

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

## Build 7 notes
- Existing room-code flow and hosting URL format are retained.
- The server now includes player facing direction in state updates, improved teammate identification, a paced monster damage cooldown, and stricter revive interruption checks.
- Only School Corridor remains playable. Levels 2–5, guard AI, full puzzle progression, reconnect handling, and production anti-cheat are still not included.


## Build 7 visual upgrade
- Reworked the corridor with classroom doors, observation windows, lockers, warning panels, ceiling fixtures, pipes, notice boards and floor detailing.
- Improved atmospheric lighting, fog, tone mapping and mobile-friendly shadow settings.
- Rebuilt the monster silhouette with a hooded face, glowing eyes, long arms, claws, ragged lower robe and subtle idle animation.
- Improved remote teammate models with clothing, hair, backpack, arms, legs and shoes.
- Multiplayer room/server protocol and existing URLs are retained.
- This is a visual upgrade of the existing playable corridor prototype; it does not add the unfinished levels or full character animation system.


Build 7 visual upgrade: procedural worn floor/wall/locker textures, additional corridor details and debris, layered monster robe/chest detail, and improved remote player clothing and limb animation. This remains a lightweight browser 3D prototype and does not yet match the asset fidelity of commercial horror games.


## Build 7 bug fixes
- Moved all three keys to the open center passage so they no longer spawn inside the side wall panels.
- Added matching client/server key coordinates and tighter server-side pickup distance validation.
- Added corridor partition collision checks on both client and server so players cannot walk through the cross-walls; the center opening remains passable.
- Improved floor and wall texture tiling, key visibility with floor markers and glow, and subtle fluorescent light flicker.
- Existing room codes, multiplayer message format, and Render URL pattern are preserved.

Note: this is still a procedural Three.js prototype. It cannot honestly be described as Granny-level photorealism without dedicated professionally made 3D models, textures, and rigged animations.
