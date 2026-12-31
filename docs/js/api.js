// Client delle API della community. Il codice personale resta solo su questo dispositivo.
const API = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  ? (window.SM_API || 'https://scacco-matto.iprism-red74.workers.dev')
  : 'https://scacco-matto.iprism-red74.workers.dev';
const KEY = 'sm.token';

export const store = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* spazio pieno o modalità privata */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* niente */ } },
};

export const token = () => store.get(KEY);
export const setToken = (t) => (t ? store.set(KEY, t) : store.del(KEY));

export class ApiError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

async function call(method, path, body, auth = false) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (auth) {
    const t = token();
    if (!t) throw new ApiError(401, 'auth', 'Entra nella community per usare questa funzione.');
    headers.Authorization = 'Bearer ' + t;
  }
  let res;
  try {
    res = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, 'offline', 'Connessione assente. La partita resta salvata su questo dispositivo.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || 'error', data.message || 'Qualcosa non ha funzionato. Riprova.');
  return data;
}

export const api = {
  stats: () => call('GET', '/api/stats'),
  daily: () => call('GET', '/api/daily/'),
  leaderboard: (scope) => call('GET', '/api/leaderboard?scope=' + encodeURIComponent(scope)),
  register: (nick, level, avatar) => call('POST', '/api/register', { nick, level, avatar, consent: true }),
  me: () => call('GET', '/api/me', null, true),
  saveGame: (g) => call('POST', '/api/games', g, true),
  setAvatar: (avatar) => call('POST', '/api/me/avatar', { avatar }, true),
  exportData: () => call('GET', '/api/export', null, true),
  matches: () => call('GET', '/api/matches', null, true),
  matchCreate: (color) => call('POST', '/api/matches', { color }, true),
  matchJoin: (code) => call('POST', '/api/matches/join', { code }, true),
  match: (id) => call('GET', '/api/matches/' + encodeURIComponent(id), null, true),
  matchMove: (id, m) => call('POST', '/api/matches/' + encodeURIComponent(id) + '/move', m, true),
  matchResign: (id) => call('POST', '/api/matches/' + encodeURIComponent(id) + '/resign', {}, true),
  matchClaim: (id) => call('POST', '/api/matches/' + encodeURIComponent(id) + '/claim', {}, true),
  matchCancel: (id) => call('DELETE', '/api/matches/' + encodeURIComponent(id), null, true),
  deleteMe: () => call('DELETE', '/api/me', null, true),
};
