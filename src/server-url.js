const DEFAULT_SERVER = 'wss://https://onrender.com';

export function serverUrl(typed, built, host) {
  const url = (typed || built || DEFAULT_SERVER || '').trim();
  if (!url || host === 'localhost') {
    return DEFAULT_SERVER ? DEFAULT_SERVER : `ws://${host}:2567`;
  }
  return /^wss?:\/\//.test(url) ? url : `wss://${url.replace(/^https?:\/\//, '')}`;
}
