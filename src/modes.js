import * as pc from 'playcanvas';
import { mat, shape } from './world.js';

export function createModes(app, vehicles) {
  const ringMat = mat(0.1, 0.85, 1.0, true);
  const nextMat = mat(1.0, 0.8, 0.1, true);

  const track = Array.of(
    Array.of(0, -40), Array.of(0, -110), Array.of(90, -110),
    Array.of(90, 0), Array.of(90, 110), Array.of(0, 110),
    Array.of(-90, 110), Array.of(-90, 0), Array.of(-90, -110), Array.of(0, 0)
  );

  const beacon = new pc.Entity();
  shape(beacon, 'cylinder', Array.of(0, 3, 0), Array.of(7.5, 6, 7.5), ringMat).render.castShadows = false;
  const topRing = shape(beacon, 'cylinder', Array.of(0, 6.5, 0), Array.of(8.5, 0.4, 8.5), nextMat);
  topRing.render.castShadows = false;
  beacon.enabled = false;
  app.root.addChild(beacon);

  const raceBanner = document.createElement('div');
  Object.assign(raceBanner.style, {
    position: 'fixed', top: '16px', left: '50%', transform: 'translateX(-50%)',
    padding: '8px 20px', background: 'rgba(10,15,25,0.85)', color: '#ffd54f',
    border: '2px solid #ff9800', borderRadius: '14px', fontWeight: 'bold',
    fontSize: '15px', zIndex: '995', display: 'none', textAlign: 'center'
  });
  document.body.appendChild(raceBanner);

  let cpIndex = 0, raceTime = 0, bestTime = 0, finished = false;

  function startMode(mode, player) {
    if (mode !== 'racing') {
      beacon.enabled = false;
      raceBanner.style.display = 'none';
      return;
    }
    cpIndex = 0;
    raceTime = 0;
    finished = false;
    beacon.enabled = true;
    raceBanner.style.display = 'block';

    // Put player directly inside the fast Buggy at the starting line
    const car = vehicles.list.at(2) || vehicles.list.at(0);
    if (car) {
      car.pos.splice(0, 3, 0, 0, 12);
      car.yaw = 180;
      car.speed = 0;
      player.pos.splice(0, 3, 0, 0, 12);
      player.yaw = 180;
      player.vehicle = car;
      car.driver = player;
    }
    const first = track.at(0);
    beacon.setPosition(first.at(0), 0, first.at(1));
  }

  function update(dt, player, playing, mode) {
    if (!playing || mode !== 'racing') {
      beacon.enabled = false;
      raceBanner.style.display = 'none';
      return;
    }
    beacon.enabled = true;
    raceBanner.style.display = 'block';

    if (!finished) {
      raceTime += dt;
      const target = track.at(cpIndex);
      beacon.setPosition(target.at(0), 0, target.at(1));
      topRing.rotate(0, 120 * dt, 0);

      const dist = Math.hypot(player.pos.at(0) - target.at(0), player.pos.at(2) - target.at(1));
      if (dist < 6.5) {
        cpIndex++;
        if (cpIndex >= track.length) {
          finished = true;
          if (!bestTime || raceTime < bestTime) bestTime = raceTime;
          beacon.enabled = false;
        }
      }
      raceBanner.textContent = 'RACING | CP ' + (cpIndex + 1) + '/' + track.length + ' | TIME: ' + raceTime.toFixed(1) + 's';
    } else {
      raceBanner.textContent = 'FINISH! TIME: ' + raceTime.toFixed(2) + 's (BEST: ' + bestTime.toFixed(2) + 's)';
    }
  }

  return { startMode, update };
}
