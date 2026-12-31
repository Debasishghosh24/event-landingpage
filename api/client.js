// Centralized fetch HTTP client with in-memory token store & single-flight 401 refresh.
(function(global){
  const { BASE_URL, TIMEOUT_MS, STATUS_ERRORS } = global.InstantApiConfig;
  let accessToken = null, tokenExpiresAt = 0, currentUser = null, refreshPromise = null, authSeq = 0;
  let authStatus = (() => { try { return localStorage.getItem('instant-session-hint') === '1' ? 'checking' : 'guest'; } catch { return 'guest'; } })();
  const authListeners = new Set();

  class ApiError extends Error {
    constructor(status, message, data = null){
      super(message || STATUS_ERRORS[status] || 'Request failed');
      this.status = status; this.data = data;
    }
  }

  function setAuthStatus(status){
    authStatus = status;
    authListeners.forEach(fn => { try { fn(getSession()); } catch {} });
  }
  function setSession(user, token, expiresIn){
    authSeq++;
    currentUser = user || null;
    accessToken = token || null;
    tokenExpiresAt = token && expiresIn ? Date.now() + Number(expiresIn) * 1000 : 0;
    authStatus = (accessToken && currentUser) ? 'authenticated' : 'guest';
    authListeners.forEach(fn => { try { fn(getSession()); } catch {} });
  }
  function clearSession(status = 'guest'){
    authSeq++;
    currentUser = null; accessToken = null; tokenExpiresAt = 0; authStatus = status;
    authListeners.forEach(fn => { try { fn(getSession()); } catch {} });
  }
  function getSession(){
    return { status: authStatus, user: currentUser, token: accessToken, expiresAt: tokenExpiresAt, authenticated: Boolean(accessToken && currentUser) };
  }
  function getAuthSeq(){ return authSeq; }
  function onAuthChange(fn){ authListeners.add(fn); return () => authListeners.delete(fn); }

  async function refreshAccessToken(){
    if(refreshPromise) return refreshPromise;
    const seqAtStart = authSeq;
    refreshPromise = (async () => {
      try {
        const data = await rawRequest('/auth/refresh', { method: 'POST', body: {}, credentials: true, xhr: true, retry401: false });
        if(authSeq !== seqAtStart) return accessToken;
        if(data?.token){ setSession(data.result || currentUser, data.token, data.expiresIn || 900); return data.token; }
        clearSession('guest');
        return null;
      } catch {
        if(authSeq === seqAtStart) clearSession('guest');
        return null;
      } finally { refreshPromise = null; }
    })();
    return refreshPromise;
  }

  async function rawRequest(path, opts = {}){
    const { method = 'GET', body, auth = false, credentials = false, xhr = false, headers = {}, responseType = 'json', signal, allowEmpty404 = false } = opts;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), opts.timeout || TIMEOUT_MS);
    if(signal) signal.addEventListener('abort', () => ctrl.abort(), { once: true });

    const reqHeaders = { ...headers };
    if(body !== undefined && !(body instanceof FormData)) reqHeaders['Content-Type'] = 'application/json';
    if(xhr) reqHeaders['X-Requested-With'] = 'XMLHttpRequest';
    if(auth && accessToken) reqHeaders['Authorization'] = `Bearer ${accessToken}`;

    let res;
    try {
      res = await fetch(BASE_URL + path, {
        method,
        headers: reqHeaders,
        body: body === undefined ? undefined : (body instanceof FormData ? body : JSON.stringify(body)),
        credentials: credentials ? 'include' : 'same-origin',
        signal: ctrl.signal
      });
    } catch (err){
      clearTimeout(timer);
      if(err.name === 'AbortError') throw new ApiError(408, 'Request timed out. Please try again.');
      throw new ApiError(0, navigator.onLine ? 'Unable to reach server (network/CORS error).' : 'You appear to be offline.');
    }
    clearTimeout(timer);

    if(responseType === 'blob'){
      if(!res.ok) throw new ApiError(res.status);
      return await res.blob();
    }
    if(responseType === 'text'){
      const txt = await res.text();
      if(!res.ok) throw new ApiError(res.status, STATUS_ERRORS[res.status], txt);
      return txt;
    }
    const ctype = (res.headers.get('content-type') || '').toLowerCase();
    let payload = null;
    if(ctype.includes('application/json')){
      try { payload = await res.json(); } catch { payload = null; }
    } else {
      const txt = await res.text();
      try { payload = JSON.parse(txt); } catch {
        throw new ApiError(res.status || 502, STATUS_ERRORS[res.status] || 'Temporary service error. Please try again.');
      }
    }
    if(allowEmpty404 && res.status === 404 && Array.isArray(payload?.result) && payload.result.length === 0){
      return { ...payload, result: [] };
    }
    if(!res.ok){
      const msg = payload?.message || payload?.error || STATUS_ERRORS[res.status] || `HTTP ${res.status}`;
      throw new ApiError(res.status, msg, payload);
    }
    return payload;
  }

  async function request(path, opts = {}){
    const isSafeGet = (!opts.method || opts.method === 'GET') && opts.retryGet !== false;
    let attempt = 0;
    while(true){
      try {
        return await rawRequest(path, opts);
      } catch (err){
        if(err.status === 401 && opts.auth && opts.retry401 !== false){
          const newTok = await refreshAccessToken();
          if(newTok) return await rawRequest(path, { ...opts, retry401: false });
        }
        if(isSafeGet && [502, 503, 504].includes(err.status) && attempt < 2){
          attempt++;
          await new Promise(r => setTimeout(r, attempt * 700));
          continue;
        }
        throw err;
      }
    }
  }

  global.InstantApiClient = { request, setSession, setAuthStatus, clearSession, getSession, getAuthSeq, onAuthChange, refreshAccessToken, ApiError };
})(window);
