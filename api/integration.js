// Connects TSC Event Attendee API services to existing Instant UI components.
(function(global){
  const { getSession, onAuthChange, setSession } = global.InstantApiClient;
  const { DiscoveryService, AuthService, AccountService, CheckoutService, ReviewChatService, adapters } = global.InstantServices;
  const cfg = global.InstantApiConfig;

  const toast = (msg) => {
    const el = $('#tktToast');
    if(!el) return;
    if(booking.open && el.parentElement !== booking) booking.appendChild(el);
    else if(!booking.open && el.parentElement === booking) document.body.appendChild(el);
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2800);
  };

  function savedKey(){ return 'instant-saved-' + (getSession().user?._id || 'guest'); }
  function loadSavedIds(){
    try { const arr = JSON.parse(localStorage.getItem(savedKey()) || '[]'); return Array.isArray(arr) ? [...new Set(arr)] : []; }
    catch { return []; }
  }
  function persistSavedIds(ids){
    try { localStorage.setItem(savedKey(), JSON.stringify([...new Set(ids)])); } catch {}
  }

  // Sync listings from GET /events/get-upcoming-events
  // Keep ticket indexes and checkout selections stable while discovery changes.
  let loading = null, refreshPending = false, lastSync = 0;
  function canRefresh(){
    if(global.InstantPayment?.isGatewayOpen?.()) return false;
    return !booking.open || (sheet.hidden && ['home','zone','live'].includes(state.page));
  }
  function loadUpcomingEvents(){
    if(loading) return loading;
    loading = readUpcoming().finally(() => { loading = null; });
    return loading;
  }
  async function readUpcoming(){
    const grid = $('#savedGrid');
    if(grid && !listings._loadedOnce){
      grid.innerHTML = Array.from({length:3}, () => '<div class="se-card" style="min-height:340px;opacity:.55;padding:20px"><div style="height:170px;background:#ececf1;border-radius:12px"></div><div style="height:22px;width:65%;background:#ececf1;border-radius:8px;margin-top:16px"></div><div style="height:16px;width:45%;background:#ececf1;border-radius:8px;margin-top:10px"></div></div>').join('');
    }
    try {
      const res = await DiscoveryService.getUpcomingEvents({ page: 1, limit: 6, isPrivate: false });
      if(listings._loadedOnce && !canRefresh()){ refreshPending = true; return; }
      const ticketEvents = data.tickets.map(ticket => listings[ticket.event]);
      lastSync = Date.now();
      const rawList = Array.isArray(res?.result) ? res.result : [];
      const adapted = rawList.map(adapters.adaptEvent).filter(Boolean);
      listings.length = 0;
      listings.push(...adapted);
      data.tickets.forEach((ticket,index) => {
        const previous = ticketEvents[index];
        if(!previous) return;
        const next = listings.findIndex(event => event.id === previous.id);
        ticket.event = next < 0 ? listings.push(previous) - 1 : next;
      });
      listings._loadedOnce = true;
      data.saved = loadSavedIds().map(id => listings.findIndex(e => e.id === id)).filter(i => i >= 0);
      if(typeof renderSavedSection === 'function') renderSavedSection();
      if(booking.open && ['home','zone','live'].includes(state.page)) show(state.page, 'none');
    } catch (err){
      if(listings._loadedOnce) return;
      if(grid){
        grid.innerHTML = `<div class="se-empty"><p>${err.message || 'Could not load upcoming events.'}</p><button class="black" onclick="window.InstantIntegration.loadUpcomingEvents()">Retry</button></div>`;
      }
      toast(err.message || 'Failed to load events');
    }
  }

  // Load real event details (including ticket_availability) when opening an event
  const origOpenEvent = global.openEvent;
  global.openEvent = async function(i){
    origOpenEvent(i);
    const ev = listings[i];
    if(!ev?.id) return;
    try {
      const uid = getSession().user?._id;
      if(uid) void CheckoutService.checkoutConfig().catch(()=>{});
      const res = await DiscoveryService.viewEventForUsers(ev.id, uid);
      if(res?.result){
        const updated = adapters.adaptEvent(res.result);
        Object.assign(listings[i], updated);
        if(state.page === 'details') show('details', 'none');
      }
    } catch (err){
      toast(err.message || 'Could not load event details');
    }
  };

  // Load user bookings into #myTickets and #/tickets (deduplicated)
  let bookingsPromise = null;
  async function loadUserBookings(refresh=false, bookingIds){
    if(refresh && bookingsPromise) await bookingsPromise;
    if(bookingsPromise) return bookingsPromise;
    const s = getSession();
    if(!s.authenticated){ data.tickets = []; if(typeof renderTicketSection === 'function') renderTicketSection(); return; }
    bookingsPromise = (async () => {
      try {
        const records = new Map();
        for(let page=1;;page++){
          const res=await AccountService.tickets(page,bookingIds);
          if(s.user._id !== getSession().user?._id) return;
          for(const pass of res.result || []) records.set(pass.passId,pass);
          if(!res.hasMore) break;
        }
        if(!getSession().authenticated || s.user._id !== getSession().user._id) return;
        const arr = Array.from(records.values());
        const loaded = arr.map(b => {
          const ab = adapters.adaptBooking(b);
          let evIdx = listings.findIndex(e => e.id === ab.eventId);
          if(evIdx < 0){
            evIdx = listings.length;
            listings.push({ id: ab.eventId, title: ab.eventTitle, img: ab.eventImg, art:'concert', date: ab.date, time: ab.time, location: ab.location, price: ab.paid || 0, vip: ab.paid || 0, category:'Event', tiers:[] });
          }
          return { event: evIdx, qty:[ab.ticketsCount, 0], total: ab.paid ?? 0, paid: ab.paid ?? 0, method: 4, shares:[ab.paid ?? 0], id: b.passNumber, _api: ab };
        });
        data.tickets = bookingIds
          ? [...loaded,...data.tickets.filter(t=>!bookingIds.includes(t._api?.bookingId))]
          : loaded;
        if(typeof renderTicketSection === 'function') renderTicketSection();
        if(booking.open && state.page === 'tickets') show('tickets', 'none');
      } catch (err){
        toast(err.message || 'Could not load bookings');
      } finally { bookingsPromise = null; }
    })();
    return bookingsPromise;
  }

  function openAuthDrawer(mode = 'login', opts = {}){
    if(global.InstantAuth) global.InstantAuth.openAuthPage(mode, opts);
  }

  let pendingChallenge = null;
  document.addEventListener('click', async e => {
    const authTab = e.target.closest('[data-auth-tab]');
    if(authTab){ openAuthDrawer(authTab.dataset.authTab); return; }
    const pin = e.target.closest('[data-save-toggle], [data-action="save"]');
    if(pin){
      setTimeout(() => {
        const ids = data.saved.map(idx => listings[idx]?.id).filter(Boolean);
        persistSavedIds(ids);
      }, 0);
    }
  });

  document.addEventListener('submit', async e => {
    if(e.target.id !== 'authForm') return;
    e.preventDefault();
    const f = e.target, mode = f.dataset.mode, errEl = $('#authErr', f), btn = $('button[type="submit"]', f);
    errEl.hidden = true; btn.disabled = true;
    try {
      if(mode === 'login'){
        await AuthService.login({ email: f.email.value.trim(), password: f.password.value });
        closeSheet();
        toast('Signed in successfully');
        await loadUserBookings();
        show(state.page || 'home', 'root');
      } else if(mode === 'signup'){
        await AuthService.signup({ full_name: f.full_name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), password: f.password.value });
        closeSheet();
        toast('Account created');
        await loadUserBookings();
        show(state.page || 'home', 'root');
      } else if(mode === 'otp'){
        if(!pendingChallenge){
          const r = await AuthService.getOtp({ phone: f.phone.value.trim(), purpose: 'USER_LOGIN' });
          pendingChallenge = r.challengeId || 'sent';
          $('#otpStep', f).hidden = false;
          btn.textContent = 'Verify OTP';
        } else {
          await AuthService.verifyOtp({ phone: f.phone.value.trim(), otp: f.otp.value.trim(), challengeId: pendingChallenge === 'sent' ? undefined : pendingChallenge, purpose: 'USER_LOGIN' });
          pendingChallenge = null;
          errEl.textContent = 'OTP verified, but backend does not issue an access token from OTP alone. Please sign in with email & password.';
          errEl.hidden = false;
        }
      }
    } catch (err){
      errEl.textContent = err.message || 'Authentication failed';
      errEl.hidden = false;
    } finally { btn.disabled = false; }
  });

  // Override Log in button behavior to use real Auth when unauthenticated
  all('.login').forEach(btn => btn.onclick = () => {
    if(getSession().authenticated) openApp({ currentTarget: btn });
    else openAuthDrawer('login');
  });

  // Wire Profile Update, Logout, Notifications & Organizer Chat
  if(typeof actions === 'object'){
    const origBuy = actions.buy;
    actions.buy = () => {
      const ev = current();
      if(ev?.id && ev?.tiers?.length && global.InstantPayment) return global.InstantPayment.startCheckout();
      return origBuy();
    };
    actions.logout = () => global.InstantAuth?.performLogout();
    const origAlerts = actions.alerts;
    actions.alerts = async () => {
      const s = getSession();
      if(!s.authenticated) return origAlerts();
      try {
        const res = await ReviewChatService.getNotifications(s.user._id);
        const list = Array.isArray(res?.result) ? res.result : [];
        popup('Notifications', list.length ? list.map(n => `<div class="eventLine"><span><b>${n.title || 'Update'}</b><small>${n.message || n.text || ''}</small></span></div>`).join('') : '<p>No new notifications.</p>');
      } catch (e){ toast(e.message); }
    };
    const origHost = actions.host;
    actions.host = async () => {
      const s = getSession(), ev = current();
      if(!s.authenticated || !ev?.organizerId) return origHost();
      try {
        const res = await ReviewChatService.getChatHistory(s.user._id, ev.organizerId);
        const msgs = Array.isArray(res?.result) ? res.result : [];
        popup(ev.host, `<div id="chatMsgs" style="max-height:200px;overflow:auto;text-align:left;margin-bottom:12px">${msgs.length ? msgs.map(m => `<p style="margin:6px 0"><b>${m.sender==='user'?'You':ev.host}:</b> ${m.message}</p>`).join('') : '<p>Start a conversation with the organizer.</p>'}</div>
          <form id="chatSendForm" style="display:flex;gap:8px"><input name="message" required placeholder="Ask a question..." style="flex:1;border:1px solid #ddd;border-radius:99px;padding:8px 14px"><button class="primary" type="submit" style="width:auto;min-height:40px;padding:0 18px">Send</button></form>`);
      } catch (e){ toast(e.message); }
    };
  }

  document.addEventListener('submit', async e => {
    if(e.target.id === 'chatSendForm'){
      e.preventDefault();
      const s = getSession(), ev = current(), msg = e.target.message.value.trim();
      if(!s.authenticated || !ev?.organizerId || !msg) return;
      try {
        await ReviewChatService.sendChat({ userId: s.user._id, organizerId: ev.organizerId, sender: 'user', message: msg });
        e.target.reset();
        actions.host();
      } catch (err){ toast(err.message); }
    }
    if(e.target.id === 'dProfileForm' && getSession().authenticated){
      const s = getSession();
      try {
        const res = await AccountService.updateProfile(s.user._id, {
          full_name: $('#pName')?.value.trim(),
          address: $('#pLoc')?.value.trim(),
          phone: $('#pPhone')?.value.trim()
        });
        const active = getSession();
        if(res?.result && active.user?._id === s.user._id) {
          setSession(res.result, active.token, Math.max(1, (active.expiresAt - Date.now()) / 1000));
        }
        toast('Profile updated');
      } catch (err){ toast(err.message); }
    }
  });

  let restoring = getSession().status === 'checking';
  onAuthChange(s => {
    data.loggedIn = s.authenticated;
    try { if(s.authenticated) localStorage.setItem('instant-session-hint','1'); else if(s.status==='guest') localStorage.removeItem('instant-session-hint'); } catch {}
    if(s.user){
      data.profile = Object.assign(data.profile || {}, {
        name: s.user.full_name || s.user.email?.split('@')[0] || 'Attendee',
        email: s.user.email || '',
        phone: s.user.phone || '',
        location: s.user.address || 'Kolkata, India',
        avatar: s.user.profile_pic || ''
      });
    } else if(s.status === 'guest'){
      data.profile = null;
      data.tickets = [];
      if(typeof renderTicketSection === 'function') renderTicketSection();
    }
    all('.login').forEach(btn => btn.textContent = s.authenticated ? 'Events' : 'Log in');
    if(booking.open && ['home','zone','live','hostEvent','saved','tickets','profile','details'].includes(state.page)){
      show(state.page, 'none');
    }
    if(restoring && s.status !== 'checking'){
      restoring = false;
      if(s.authenticated) void loadUserBookings();
      else if(['#/saved','#/tickets','#/profile'].includes(location.hash)) global.InstantAuth?.openAuthPage('login', { returnTo: location.hash.slice(2) });
    }
  });

  // Initialize on load: load upcoming events; only attempt refresh if user had an active session
  const initPromise = (async function init(){
    loadUpcomingEvents();
    let hasHint = false;
    try { hasHint = localStorage.getItem('instant-session-hint') === '1'; } catch {}
    if(!hasHint) return;
    await AuthService.refresh();
    if(bookingsPromise) await bookingsPromise;
  })();

  // Wait for a public listing change without repeatedly downloading the catalog.
  // Resync periodically for a missed notification or another backend instance.
  let marker = 0, controller, delay = 1000, timer;
  async function watch(){
    if(document.hidden || controller || !canRefresh()) return;
    const active = new AbortController();
    controller = active;
    const timeout = setTimeout(() => active.abort(), 27000);
    let retry = 0;
    try {
      const res = await fetch(cfg.BASE_URL + '/events/listing-changes?since=' + marker, {
        cache:'no-store', signal:active.signal, credentials:'omit'
      });
      if(!res.ok) throw new Error('Discovery unavailable');
      const {version} = await res.json();
      if(!Number.isSafeInteger(version)) throw new Error('Invalid listing marker');
      if(version > marker){ marker = version; refreshPending = true; }
      delay = 1000;
    } catch {
      retry = delay;
      delay = Math.min(30000, delay * 2);
    } finally {
      clearTimeout(timeout);
      controller = null;
      if(!document.hidden && canRefresh()) timer = setTimeout(watch, retry);
    }
    // A failed long poll already has a backoff timer. Avoid a second retry loop.
    if(!retry && !document.hidden && (refreshPending || Date.now() - lastSync > 60000)) syncIfSafe();
  }
  function syncIfSafe(){
    if(!loading && !document.hidden && canRefresh()){
      refreshPending = false;
      void loadUpcomingEvents();
    }
  }
  document.addEventListener('visibilitychange', () => {
    clearTimeout(timer);
    if(document.hidden){ controller?.abort(); return; }
    if(Date.now() - lastSync > 5000 || refreshPending) syncIfSafe();
    void watch();
  });
  // A change during checkout is applied once discovery is visible again.
  let discoveryVisible = canRefresh();
  new MutationObserver(() => {
    const visible = canRefresh();
    if(visible && !discoveryVisible && !document.hidden){
      clearTimeout(timer);
      if(Date.now() - lastSync > 60000) refreshPending = true;
      void watch();
    }
    discoveryVisible = visible;
    if(refreshPending && !loading) syncIfSafe();
  }).observe(booking, {attributes:true, childList:true, subtree:true, attributeFilter:['open','hidden']});
  void watch();

  global.InstantIntegration = { loadUpcomingEvents, loadUserBookings, openAuthDrawer, toast, waitForInit: () => initPromise };
})(window);
