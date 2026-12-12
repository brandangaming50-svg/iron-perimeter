// നിങ്ങളുടെ Render സെർവർ ലിങ്ക് ഇതിൽ ചേർത്തിട്ടുണ്ട്
const DEFAULT_SERVER = 'wss://iron-perimeter.onrender.com';

export function serverUrl(typed, built, host) {
  const url = (typed || built || DEFAULT_SERVER || '').trim();
  if (!url || host === 'localhost') {
    return DEFAULT_SERVER ? DEFAULT_SERVER : `ws://${host}:2567`;
  }
  return /^wss?:\/\//.test(url) ? url : `wss://${url.replace(/^https?:\/\//, '')}`;
}
