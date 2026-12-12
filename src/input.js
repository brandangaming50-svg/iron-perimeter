export function createInput(canvas) {
  const s = { x:0, y:0, lookX:0, lookY:0, fire:false, aim:false, crouch:false, sprint:false, jump:false, reload:false, swap:false, drive:false, sens:1 };
  const keys = {}, touches = new Map(), knob = document.querySelector('#stick i');

  const down = (e) => {
    e.preventDefault();
    if (s.locked) return;
    const id = e.currentTarget.id;
    e.currentTarget.setPointerCapture(e.pointerId);
    const role = e.currentTarget === canvas ? (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45 ? 'move' : 'look') : id;
    touches.set(e.pointerId, { role, x:e.clientX, y:e.clientY, sx:e.clientX, sy:e.clientY });
    if (role === 'fire' || (e.pointerType === 'mouse' && role === 'look' && e.button === 0)) s.fire = true;
    if (Array.of('aim','crouch','sprint').includes(role)) e.currentTarget.classList.toggle('on', Reflect.set(s, role, !Reflect.get(s, role)));
    if (Array.of('jump','reload','swap','drive').includes(role)) Reflect.set(s, role, true);
  };

  const drag = (e) => {
    const t = touches.get(e.pointerId);
    if (!t) return;
    if (t.role === 'move') {
      let dx = (e.clientX - t.sx) / 55;
      let dy = (e.clientY - t.sy) / 55;
      const mag = Math.hypot(dx, dy);
      if (mag < 0.14) {
        s.x = 0; s.y = 0;
        knob.style.translate = '0px 0px';
      } else {
        const l = Math.max(1, mag);
        s.x = dx / l;
        s.y = -dy / l;
        knob.style.translate = `${s.x * 42}px ${-s.y * 42}px`;
      }
    } else if (t.role === 'look' || t.role === 'fire') {
      const mx = e.clientX - t.x;
      const my = e.clientY - t.y;
      if (Math.hypot(mx, my) < 120) {
        s.lookX += mx * 0.85;
        s.lookY += my * 0.85;
      }
    }
    t.x = e.clientX;
    t.y = e.clientY;
  };

  const up = (e) => {
    const t = touches.get(e.pointerId);
    if (!t) return;
    touches.delete(e.pointerId);
    if (t.role === 'move') { s.x = 0; s.y = 0; knob.style.translate = '0px 0px'; }
    if (t.role === 'fire' || (t.role === 'look' && e.pointerType === 'mouse')) s.fire = false;
  };

  const targets = Array.of(canvas, ...document.querySelectorAll('#hud button'));
  for (const el of targets) {
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', drag);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  addEventListener('keydown', e => {
    if (s.locked) return;
    Reflect.set(keys, e.code, true);
    const a = Reflect.get({ Space:'jump', KeyR:'reload', KeyQ:'swap', KeyE:'drive' }, e.code);
    if (a && !e.repeat) Reflect.set(s, a, true);
    if (e.code === 'KeyC' && !e.repeat) s.crouch = !s.crouch;
    if (e.code === 'KeyF' && !e.repeat) s.aim = !s.aim;
  });

  addEventListener('keyup', e => Reflect.set(keys, e.code, false));

  s.lock = locked => {
    s.locked = locked;
    touches.clear();
    for (const k in keys) Reflect.set(keys, k, false);
    s.x = s.y = s.lookX = s.lookY = 0;
    s.fire = s.jump = s.reload = s.swap = s.drive = false;
    knob.style.translate = '0px 0px';
  };

  s.axes = () => Array.of(
    s.x || (!!keys.KeyD - !!keys.KeyA),
    s.y || (!!keys.KeyW - !!keys.KeyS)
  );
  return s;
}
