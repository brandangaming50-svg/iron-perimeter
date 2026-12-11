# Iron Perimeter (android-fps-arena)

## Run on an Android phone (Termux)
Put the zip in Downloads, then in Termux:

    pkg install nodejs-lts unzip
    termux-setup-storage
    cd ~ && unzip ~/storage/downloads/android-fps-arena.zip
    cd android-fps-arena
    npm install
    npm run dev

Open http://localhost:5173 in Chrome. Keep Termux running. On a computer: `npm install && npm run dev`.

Desktop keys: WASD move, drag mouse to look/fire, Space jump, C crouch, F aim, R reload, Q swap.

## Plan
1. Practice prototype (this version)
2. server/ with Colyseus: rooms, codes, server-side damage and respawn (src/net.js on the client)
3. Team Deathmatch, Free For All, lobby, scoreboard, results
4. Health HUD, better models and sound, optimisation

## Multiplayer (Stage 2)
Terminal 1: `npm run server` (port 2567). Terminal 2: `npm run dev`.
Phone 1 hosts and opens http://localhost:5173. Phone 2 joins phone 1's hotspot or the same Wi-Fi
and opens http://PHONE1-IP:5173. One creates a room, the other joins with the code; both tap Ready.
This works on a local network only, not across the internet.
