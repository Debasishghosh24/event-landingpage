// Dedicated full-screen Login & Registration UI + Real Session Controller.
(function(global){
  const { AuthService, AccountService } = global.InstantServices;
  const { getSession, setSession, clearSession } = global.InstantApiClient;
  const authPage = $('#authPage');
  const INTENT_KEY = 'hype-pending-booking';
  const INTENT_TTL = 15 * 60 * 1000;
  let mode = 'login', busy = false, pendingReturn = null, returnEvent = null;

  function setPendingBooking(ev){
    if(!ev?.id) return;
    try {
      sessionStorage.setItem(INTENT_KEY, JSON.stringify({
        eventId: String(ev.id), eventTitle: String(ev.title || ''),
        action: 'BOOK_EVENT', source: 'landing-page', createdAt: Date.now()
      }));
    } catch {}
  }
  function getPendingBooking(){
    try {
      const raw = JSON.parse(sessionStorage.getItem(INTENT_KEY) || 'null');
      if(!raw || raw.action !== 'BOOK_EVENT' || !raw.eventId) return null;
      if(!raw.createdAt || (Date.now() - Number(raw.createdAt)) > INTENT_TTL){
        sessionStorage.removeItem(INTENT_KEY);
        return null;
      }
      return raw;
    } catch { return null; }
  }
  function clearPendingBooking(){ try { sessionStorage.removeItem(INTENT_KEY); } catch {} }

  const mailIco = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>`;
  const lockIco = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
  const eyeIco = (open) => open
    ? `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-6.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><path d="m1 1 22 22"/></svg>`
    : `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const ticketArt = `<svg class="auth-tkt" viewBox="0 0 64 52" fill="none" aria-hidden="true"><g transform="rotate(-14 26 30)"><rect x="6" y="14" width="42" height="26" rx="5" stroke="#FA345D" stroke-width="2.4"/><path d="M29 14v5m0 5v4m0 5v7" stroke="#FA345D" stroke-width="2.2" stroke-dasharray="3 3"/><circle cx="6" cy="27" r="4" fill="#fff" stroke="#FA345D" stroke-width="2.2"/></g><path d="M46 10l5-6M52 15l7-2M42 7l1-5" stroke="#FA345D" stroke-width="2.2" stroke-linecap="round"/></svg>`;

  function renderAuth(nextMode = 'login', noticeMsg = '', errMsg = ''){
    mode = nextMode;
    const isSignup = mode === 'signup';
    const intent = getPendingBooking();
    const intentNotice = !noticeMsg && intent
      ? `Log in to continue booking your event.${intent.eventTitle ? ` (${intent.eventTitle})` : ''}`
      : noticeMsg;
    authPage.innerHTML = `<div class="auth-card">
      <div class="auth-hero">
        <img src="img/auth-concert.jpg" alt="Live concert audience">
        <a href="#home" class="auth-brand" data-auth-close><img src="img/hype-logo.png" alt="hype"></a>
        <div class="auth-quote">
          <h2>Book Events.<span>Share <span class="auth-moments">Moments.<svg class="auth-under" viewBox="0 0 210 22" preserveAspectRatio="none" aria-hidden="true"><path d="M4 11c52-7 132-9 202-4" stroke="#FA345D" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M24 18c48-5 112-6 164-3" stroke="#FA345D" stroke-width="3" stroke-linecap="round" fill="none"/></svg></span></span></h2>
        </div>
      </div>
      <div class="auth-panel">
        <button type="button" class="auth-back" data-auth-close>${icon('back')} Back to home</button>
        <div class="auth-box">
          ${ticketArt}
          <h1>${isSignup ? 'Create account<span>.</span>' : 'Welcome back<span>.</span>'}</h1>
          <p class="auth-sub">${isSignup ? 'Sign up to discover and book events on hype.' : 'Log in to manage your events and tickets.'}</p>
          ${intentNotice ? `<div class="auth-ok">${escapeHTML(intentNotice)}</div>` : ''}
          <div id="authErrBox" class="auth-err" ${errMsg ? '' : 'hidden'}>${escapeHTML(errMsg)}</div>
          <form id="instantAuthForm" novalidate>
            ${isSignup ? `
              <label class="auth-field"><span>Full Name</span><div class="auth-inp">${icon('user')}<input name="full_name" autocomplete="name" placeholder="Enter your full name" required></div></label>
              <label class="auth-field"><span>Phone Number</span><div class="auth-inp"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/></svg><input name="phone" type="tel" autocomplete="tel" placeholder="Enter your phone number" required></div></label>
            ` : ''}
            <label class="auth-field"><span>Email address</span><div class="auth-inp">${mailIco}<input name="email" type="email" autocomplete="username" placeholder="Enter your email" required></div></label>
            <label class="auth-field"><span>Password</span><div class="auth-inp">${lockIco}<input id="authPassInp" name="password" type="password" autocomplete="${isSignup?'new-password':'current-password'}" placeholder="Enter your password" required><button type="button" class="auth-eye" id="authEyeBtn" aria-label="Show password">${eyeIco(false)}</button></div></label>
            ${isSignup ? `<label class="auth-field"><span>Confirm Password</span><div class="auth-inp">${lockIco}<input name="confirmPassword" type="password" autocomplete="new-password" placeholder="Confirm your password" required></div></label>` : ''}
            <button type="submit" class="auth-submit" id="authSubmitBtn">${isSignup ? 'Create account' : 'Log in'}</button>
          </form>
          <p class="auth-foot">${isSignup ? 'Already have an account?' : 'New to hype?'}<button type="button" data-auth-switch="${isSignup?'login':'signup'}">${isSignup ? 'Log in' : 'Create an account'}</button></p>
        </div>
      </div>
    </div>`;
    if(window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      gsap.from('.auth-box > *', { y: 14, opacity: 0, stagger: .05, duration: .35, ease: 'power2.out' });
    }
  }

  function openAuthPage(nextMode = 'login', opts = {}){
    if(!opts.isBookingIntent && !opts.preserveIntent) clearPendingBooking();
    if(opts.returnTo) pendingReturn = opts.returnTo;
    if(opts.eventState) returnEvent = opts.eventState;
    if(booking.open) booking.close();
    renderAuth(nextMode, opts.notice || '', opts.error || '');
    authPage.hidden = false;
    document.body.style.overflow = 'hidden';
    const targetHash = nextMode === 'signup' ? '#/signup' : '#/login';
    if(location.hash !== targetHash) history.replaceState(null, '', targetHash);
    $('input[name="email"], input[name="full_name"]', authPage)?.focus();
  }

  function closeAuthPage(goHome = true){
    authPage.hidden = true;
    document.body.style.overflow = '';
    if(goHome && ['#/login','#/signup'].includes(location.hash)) history.replaceState(null, '', '#home');
  }

  function showErr(msg){
    const box = $('#authErrBox', authPage);
    if(box){ box.textContent = msg; box.hidden = false; }
  }

  authPage.addEventListener('click', e => {
    if(e.target.closest('[data-auth-close]')){ e.preventDefault(); pendingReturn = null; returnEvent = null; clearPendingBooking(); closeAuthPage(true); return; }
    const sw = e.target.closest('[data-auth-switch]');
    if(sw){ renderAuth(sw.dataset.authSwitch); history.replaceState(null, '', sw.dataset.authSwitch === 'signup' ? '#/signup' : '#/login'); return; }
    const eye = e.target.closest('#authEyeBtn');
    if(eye){
      const inp = $('#authPassInp', authPage);
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      eye.innerHTML = eyeIco(show);
      eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    }
  });

  authPage.addEventListener('submit', async e => {
    if(e.target.id !== 'instantAuthForm' || busy) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const f = e.target, btn = $('#authSubmitBtn', authPage);
    const email = f.email.value.trim(), password = f.password.value;
    if(mode === 'signup'){
      const full_name = f.full_name.value.trim(), phone = f.phone.value.trim(), confirm = f.confirmPassword.value;
      if(!full_name){ showErr('Please enter your full name.'); return; }
      if(!phone){ showErr('Please enter your phone number.'); return; }
      if(!email){ showErr('Please enter your email address.'); return; }
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ showErr('Please enter a valid email address.'); return; }
      if(!password || password.length < 6){ showErr('Password must be at least 6 characters.'); return; }
      if(password !== confirm){ showErr('Passwords do not match.'); return; }
    } else {
      if(!email){ showErr('Please enter your email address.'); return; }
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ showErr('Please enter a valid email address.'); return; }
      if(!password){ showErr('Please enter your password.'); return; }
    }

    busy = true; btn.disabled = true;
    btn.innerHTML = `<span class="auth-spin"></span> ${mode==='signup'?'Creating account...':'Logging in...'}`;
    try {
      let loginUser = null;
      if(mode === 'signup'){
        const res = await AuthService.signup({ full_name: f.full_name.value.trim(), email, phone: f.phone.value.trim(), password });
        f.password.value = ''; f.confirmPassword.value = '';
        if(!res?.token){
          renderAuth('login', 'Account created! Please log in with your email and password.');
          return;
        }
        loginUser = res.result;
      } else {
        const res = await AuthService.login({ email, password });
        f.password.value = '';
        if(!res?.token) throw new Error('Invalid authentication response.');
        loginUser = res.result;
      }
      // Verify identity via GET /auth/me and merge with login result before navigating
      try {
        const meRes = await AuthService.me();
        if(meRes?.result) loginUser = Object.assign({}, loginUser || {}, meRes.result);
      } catch {}
      if(loginUser && getSession().user?._id === loginUser._id) setSession(loginUser, getSession().token, 900);

      // Render destination modal BEFORE hiding #authPage so zero landing-page flash occurs
      const intent = getPendingBooking();
      if(returnEvent){
        const savedEv = returnEvent; returnEvent = null; pendingReturn = null; clearPendingBooking();
        if(!booking.open) booking.showModal();
        openEvent(savedEv.eventIdx);
        Object.assign(state.tierQty, savedEv.tierQty || {});
        quantities();
      } else if(intent){
        pendingReturn = null;
        if(!listings.length && global.InstantIntegration?.loadUpcomingEvents){
          await global.InstantIntegration.loadUpcomingEvents();
        }
        let idx = listings.findIndex(e => e.id === intent.eventId);
        if(idx < 0){
          idx = listings.length;
          listings.push({ id: intent.eventId, title: intent.eventTitle || 'Event', art:'concert', date:'', time:'', location:'', price:0, vip:0, category:'Event', tiers:[] });
        }
        clearPendingBooking();
        if(!booking.open) booking.showModal();
        openEvent(idx);
      } else {
        const dest = pendingReturn || 'home'; pendingReturn = null;
        if(!booking.open) booking.showModal();
        show(dest, 'root');
      }
      closeAuthPage(false);
      global.InstantIntegration.loadUserBookings();
    } catch (err){
      const msg = err.status === 401 || err.status === 400 ? 'Incorrect email or password.'
        : err.status === 429 ? 'Too many attempts. Please try again later.'
        : err.status === 0 ? 'Please check your internet connection.'
        : (err.message || 'Unable to connect to the server. Please try again.');
      showErr(msg);
      btn.disabled = false;
      btn.textContent = mode === 'signup' ? 'Create account' : 'Log in';
    } finally { busy = false; }
  });

  // Real Server-Side Logout + Cross-Tab Sync
  let loggingOut = false;
  async function performLogout(){
    if(loggingOut) return;
    loggingOut = true;
    clearPendingBooking();
    data.loggedIn = false; data.tickets = []; data.saved = []; data.profile = null;
    if(booking.open) booking.close();
    try {
      await AuthService.logout();
      try { localStorage.removeItem('instant-session-hint'); localStorage.setItem('instant-logout-bc', String(Date.now())); } catch {}
      try { sessionStorage.removeItem('instant-demo-v3'); } catch {}
      if(typeof renderSavedSection === 'function') renderSavedSection();
      if(typeof renderTicketSection === 'function') renderTicketSection();
      history.replaceState(null, '', '#home');
      global.InstantIntegration.toast('Logged out successfully');
    } catch {
      global.InstantIntegration.toast('Could not complete server logout. Please retry.');
    } finally { loggingOut = false; }
  }

  window.addEventListener('storage', e => {
    if(e.key === 'instant-logout-bc'){
      clearSession();
      data.loggedIn = false; data.tickets = []; data.saved = []; data.profile = null;
      if(booking.open) booking.close();
      if(typeof renderSavedSection === 'function') renderSavedSection();
      if(typeof renderTicketSection === 'function') renderTicketSection();
      if(['#/saved','#/tickets','#/profile','#/my-zone'].includes(location.hash)) history.replaceState(null, '', '#home');
    }
  });

  global.InstantAuth = { openAuthPage, closeAuthPage, performLogout, setPendingBooking, getPendingBooking, clearPendingBooking };
})(window);
