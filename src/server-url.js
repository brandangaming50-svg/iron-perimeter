// typed address wins, then the one built into the APK, then the phone serving the page
export function serverUrl(typed, built, host) {
  const url = (typed || built || '').trim();
  if (!url) return `ws://${host}:2567`;
  return /^wss?:\/\//.test(url) ? url : `wss://${url.replace(/^https?:\/\//, '')}`;
}
