export function setupPause({ input, player, applyQuality, returnToMenu }) {
  const $ = id => document.getElementById(id);
  let active = false, leaving = false;
  const inGame = () => !$('hud').hidden;
  const view = settings => { $('pausemain').hidden = settings; $('pauseset').hidden = !settings; };
  const fullscreen = () => {
    try {
      const request = document.documentElement.requestFullscreen;
      if (!request) return;
      Promise.resolve(request.call(document.documentElement))
        .then(() => screen.orientation?.lock?.('landscape'))
        .catch(() => {});
    } catch {}
  };
  function open() {
    if (!inGame() || player.paused || leaving) return;
    player.paused = true; input.lock(true); view(false);
    $('pausenote').textContent = player.online ? 'The match is still running. Other players can hit you.' : '';
    $('pause').hidden = false;
  }
  function resume() {
    player.paused = false; input.lock(false); $('pause').hidden = true; fullscreen();
  }
  const api = {
    // called from a tap, so Android accepts the extra history entry that catches Back
    arm() { active = true; if (!history.state?.guard) history.pushState({ guard:true }, ''); },
    disconnect: null,
    // Android app Back button
    back(exit) {
      if (inGame()) { if (player.paused) view(false); else open(); }
      else if (!active) exit();
    },
    async leave() {
      if (leaving) return;
      leaving = true;
      $('quit').disabled = true;

      // Save settings safely; a storage error must not block leaving.
      try {
        for (const id of ['name','sens','gfx']) {
          const el = $(id);
          if (el) sessionStorage.setItem(id, el.value);
        }
      } catch {}

      // Disconnect online match, but never wait forever.
      try {
        await Promise.race([
          Promise.resolve().then(() => api.disconnect?.()).catch(() => {}),
          new Promise(resolve => setTimeout(resolve, 800))
        ]);
      } catch {}

      // Practice mode can return directly without reloading the page.
      if (!api.disconnect && typeof returnToMenu === 'function') {
        active = false;
        leaving = false;
        returnToMenu?.();
        return;
      }

      // Online mode reloads after disconnecting.
      try {
        if (typeof location.replace === 'function') {
          location.replace(location.pathname + location.search);
        } else {
          location.reload();
        }
      } catch {
        location.reload();
      }
    },
  };
  for (const id of ['name','sens','gfx']) { const v = sessionStorage.getItem(id); if (v !== null) $(id).value = v; }
  if (history.state?.guard) history.back(); // tidy up after returning to the menu
  addEventListener('popstate', e => {
    if (!active || leaving || e.state?.guard) return;
    history.forward(); // undo the Back press, staying on the game
    if (player.paused) view(false); else open();
  });
  addEventListener('beforeunload', e => { if (active && !leaving) { e.preventDefault(); e.returnValue = ''; } });
  // in fullscreen, Android's first Back only leaves fullscreen
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) open(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) open(); });
  $('pausebtn').onclick = open;
  $('resume').onclick = resume;
  $('settings').onclick = () => { $('pausegfx').value = $('gfx').value; view(true); };
  $('setback').onclick = () => view(false);
  $('pausegfx').onchange = () => { $('gfx').value = $('pausegfx').value; applyQuality($('gfx').value); };
  $('quit').onclick = () => api.leave();
  return api;
}
