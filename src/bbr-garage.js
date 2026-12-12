import * as pc from 'playcanvas';
import { mat, shape } from './world.js';

export const BUGGIES = Array.of(
  { id: 'red',    name: 'Skull Crusher', color: Array.of(0.95, 0.16, 0.12), speed: 34, accel: 25, handling: 118, bars: Array.of(4, 3, 4, 4), roofLights: false },
  { id: 'yellow', name: 'Dune Nomad',    color: Array.of(0.98, 0.72, 0.08), speed: 35, accel: 24, handling: 115, bars: Array.of(4, 3, 3, 4), roofLights: true  },
  { id: 'blue',   name: 'Wave Runner',   color: Array.of(0.12, 0.45, 0.95), speed: 36, accel: 26, handling: 122, bars: Array.of(4, 4, 4, 3), roofLights: false },
  { id: 'green',  name: 'Jungle Viper',  color: Array.of(0.16, 0.80, 0.24), speed: 33, accel: 28, handling: 126, bars: Array.of(3, 5, 5, 4), roofLights: true  },
  { id: 'white',  name: 'Arctic Turbo',  color: Array.of(0.94, 0.95, 0.97), speed: 37, accel: 25, handling: 116, bars: Array.of(5, 3, 3, 5), roofLights: false },
  { id: 'black',  name: 'Shadow Beast',  color: Array.of(0.15, 0.16, 0.18), speed: 38, accel: 27, handling: 120, bars: Array.of(5, 4, 4, 5), roofLights: true  }
);

export const MAPS = Array.of(
  { id: 'beach',    name: 'Tropical Beach',   sky: Array.of(0.45, 0.78, 0.98), ground: Array.of(0.96, 0.82, 0.48), track: Array.of(0.88, 0.70, 0.36) },
  { id: 'jungle',   name: 'Jungle Waterfall', sky: Array.of(0.35, 0.72, 0.58), ground: Array.of(0.16, 0.46, 0.18), track: Array.of(0.54, 0.40, 0.24) },
  { id: 'mountain', name: 'Mountain Circuit', sky: Array.of(0.62, 0.80, 0.95), ground: Array.of(0.42, 0.45, 0.48), track: Array.of(0.24, 0.25, 0.28) }
);

export function applyBuggyStyle(buggyEntity, mesh, spec) {
  if (!mesh?.bodyMat) return;
  mesh.bodyMat.diffuse = new pc.Color(...spec.color);
  mesh.bodyMat.update();

  let extras = buggyEntity.findByName('bbrExtras');
  if (extras) extras.destroy();
  extras = new pc.Entity('bbrExtras');
  buggyEntity.addChild(extras);

  const darkMat = mat(0.11, 0.12, 0.14);
  const lampMat = mat(1.0, 0.96, 0.75, true);

  const spare = shape(extras, 'cylinder', Array.of(0, 1.38, -0.75), Array.of(0.85, 0.34, 0.85), darkMat);
  spare.setLocalEulerAngles(35, 0, 0);

  if (spec.roofLights) {
    shape(extras, 'box', Array.of(0, 1.50, 0.35), Array.of(1.25, 0.08, 0.12), darkMat);
    for (const lx of Array.of(-0.45, -0.15, 0.15, 0.45)) {
      const lamp = shape(extras, 'cylinder', Array.of(lx, 1.62, 0.38), Array.of(0.22, 0.14, 0.22), lampMat);
      lamp.setLocalEulerAngles(90, 0, 0);
    }
  }
}

export function openGarageModal(onConfirm) {
  let selBuggy = +(localStorage.getItem('bbr_buggy') || 0);
  let selMap = +(localStorage.getItem('bbr_map') || 0);

  const overlay = document.createElement('div');
  Object.assign(overlay.style, {
    position: 'fixed', inset: '0', zIndex: '2000',
    background: 'radial-gradient(circle at center, #1b3b5a 0%, #0a1520 100%)',
    color: '#fff', fontFamily: 'sans-serif', display: 'flex', flexDirection: 'column',
    justifyContent: 'space-between', padding: '16px', overflowY: 'auto'
  });

  const makeBars = n => '🟨'.repeat(n) + '⬛'.repeat(5 - n);

  function render() {
    const b = BUGGIES.at(selBuggy) || BUGGIES.at(0);
    const m = MAPS.at(selMap) || MAPS.at(0);
    overlay.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h2 style="margin:0;color:#ffeb3b;font-size:22px;">🏁 GARAGE & MAP SELECT</h2>
        <span style="background:rgba(255,255,255,0.15);padding:6px 12px;border-radius:12px;font-size:13px;">AAA 3D Edition</span>
      </div>
      <div style="display:flex;gap:14px;flex-wrap:wrap;margin:10px 0;">
        <div style="flex:1;min-width:250px;background:rgba(0,0,0,0.45);border:2px solid #ff9800;border-radius:14px;padding:12px;">
          <div style="font-size:13px;color:#ff9800;font-weight:bold;">SELECTED BUGGY</div>
          <div style="font-size:20px;font-weight:bold;margin:4px 0;">${b.name}</div>
          <div style="font-size:13px;line-height:1.7;">
            SPEED: ${makeBars(b.bars.at(0))}<br>
            ACCEL: ${makeBars(b.bars.at(1))}<br>
            HANDLING: ${makeBars(b.bars.at(2))}<br>
            NITRO: ${makeBars(b.bars.at(3))}
          </div>
          <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap;">
            ${BUGGIES.map((car, i) => `
              <button data-car="${i}" style="padding:8px 10px;border-radius:8px;border:${i === selBuggy ? '2px solid #ffeb3b' : '1px solid #555'};background:rgb(${car.color.map(c => Math.round(c * 255)).join(',')});color:#fff;font-weight:bold;text-shadow:1px 1px 2px #000;cursor:pointer;">
                ${car.name.split(' ').at(0)}
              </button>
            `).join('')}
          </div>
        </div>
        <div style="flex:1;min-width:250px;background:rgba(0,0,0,0.45);border:2px solid #00e5ff;border-radius:14px;padding:12px;">
          <div style="font-size:13px;color:#00e5ff;font-weight:bold;">SELECT RACING TRACK</div>
          <div style="font-size:20px;font-weight:bold;margin:4px 0;">${m.name}</div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
            ${MAPS.map((mp, i) => `
              <button data-map="${i}" style="padding:10px;border-radius:10px;text-align:left;font-weight:bold;font-size:15px;border:${i === selMap ? '2px solid #ffeb3b' : '1px solid #444'};background:${i === selMap ? 'rgba(0,229,255,0.25)' : 'rgba(255,255,255,0.08)'};color:#fff;cursor:pointer;">
                ${i === 0 ? '🏝️' : i === 1 ? '🌊' : '🏔️'} ${mp.name}
              </button>
            `).join('')}
          </div>
        </div>
      </div>
      <button id="bbrStartRace" style="width:100%;padding:14px;font-size:18px;font-weight:bold;background:linear-gradient(90deg,#ff9800,#ffeb3b);color:#000;border:none;border-radius:12px;cursor:pointer;">
        ▶ APPLY & RACE (${b.name} • ${m.name})
      </button>
    `;
    overlay.querySelectorAll('[data-car]').forEach(btn => {
      btn.onclick = () => { selBuggy = +btn.dataset.car; localStorage.setItem('bbr_buggy', selBuggy); render(); };
    });
    overlay.querySelectorAll('[data-map]').forEach(btn => {
      btn.onclick = () => { selMap = +btn.dataset.map; localStorage.setItem('bbr_map', selMap); render(); };
    });
    overlay.querySelector('#bbrStartRace').onclick = () => {
      overlay.remove();
      onConfirm(BUGGIES.at(selBuggy), MAPS.at(selMap));
    };
  }
  render();
  document.body.appendChild(overlay);
}
