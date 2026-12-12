export function createInput(canvas) {
  const s = { x:0, y:0, lookX:0, lookY:0, fire:false, aim:false, crouch:false, sprint:false, jump:false, reload:false, swap:false, drive:false, sens:1 };
  const keys = {}, touches = new Map(), knob = document.querySelector('#stick i');

  const down = (e) => {
    e.preventDefault();
    if (s.locked) return;
    const id = e.currentTarget.id;
    e.currentTarget.setPointerCapture(e.pointerId);
    const role = e.currentTarget === canvas ? (e.pointerType !== 'mouse' && e.clientX < innerWidth/2 ? 'move' : 'look') : id;
    touches.set(e.pointerId, { role, x:e.clientX, y:e.clientY, sx:e.clientX, sy:e.clientY });
    if (role === 'fire' || (e.pointerType === 'mouse' && role === 'look' && e.button === 0)) s.fire = true;
    if (['aim','crouch','sprint'].includes(role)) e.currentTarget.classList.toggle('on', s[role] = !s[role]);
    if (['jump','reload','swap','drive'].includes(role)) s[role] = true;
  };

  const drag = (e) => {
    const t = touches.get(e.pointerId); if (!t) return;
    if (t.role === 'move') {
      let dx = (e.clientX - t.sx)/50, dy = (e.clientY - t.sy)/50;
      const l = Math.max(1, Math.hypot(dx, dy)); s.x = dx/l; s.y = -dy/l;
      knob.style.translate = `${s.x*40}px ${-s.y*40}px`;
    } else if (t.role === 'look' || t.role === 'fire') { s.lookX += e.clientX - t.x; s.lookY += e.clientY - t.y; }
    t.x = e.clientX; t.y = e.clientY;
  };

  const up = (e) => {
    const t = touches.get(e.pointerId); if (!t) return;
    touches.delete(e.pointerId);
    if (t.role === 'move') { s.x = s.y = 0; knob.style.translate = '0px 0px'; }
    if (t.role === 'fire' || (t.role === 'look' && e.pointerType === 'mouse')) s.fire = false;
  };

  for (const el of [canvas, ...document.querySelectorAll('#hud button')]) {
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', drag);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }

  addEventListener('keydown', e => {
    if (s.locked) return;
    keys[e.code] = true;
    const a = { Space:'jump', KeyR:'reload', KeyQ:'swap', KeyE:'drive' }[e.code];
    if (a && !e.repeat) s[a] = true;
    if (e.code === 'KeyC' && !e.repeat) s.crouch = !s.crouch;
    if (e.code === 'KeyF' && !e.repeat) s.aim = !s.aim;
  });

  addEventListener('keyup', e => keys[e.code] = false);

  s.lock = locked => {
    s.locked = locked; touches.clear();
    for (const k in keys) keys[k] = false;
    s.x = s.y = s.lookX = s.lookY = 0; s.fire = s.jump = s.reload = s.swap = s.drive = false;
    knob.style.translate = '0px 0px';
  };

  s.axes = () => [s.x || (!!keys.KeyD - !!keys.KeyA), s.y || (!!keys.KeyW - !!keys.KeyS)];
  return s;
}
