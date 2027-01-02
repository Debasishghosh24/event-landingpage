// Razorpay Standard Checkout & customer-facing Booking Status modals.
(function(global){
  const { getSession } = global.InstantApiClient;
  const { CheckoutService } = global.InstantServices;
  const attempts = new Map();
  function getAttempt(key){
    if(attempts.has(key)) return attempts.get(key);
    let attempt;
    try { attempt = JSON.parse(sessionStorage.getItem(key)); } catch {}
    if(!attempt?.idempKey) attempt = { idempKey: 'chk-' + crypto.randomUUID() };
    saveAttempt(key,attempt);
    return attempt;
  }
  function saveAttempt(key,attempt){
    if(attempt) attempts.set(key,attempt);
    else attempts.delete(key);
    try {
      if(attempt) sessionStorage.setItem(key,JSON.stringify(attempt));
      else sessionStorage.removeItem(key);
    } catch {}
  }
  let activeCheckout = false, gatewayOpen = false, lastPending = null;

  const fmtInr = (paise) => '₹' + (Number(paise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function ensureBookingOpen(){
    if(typeof booking !== 'undefined' && booking && !booking.open){
      booking.showModal();
      if(typeof show === 'function' && typeof state !== 'undefined'){
        show(state.page || 'details', 'none');
      }
    }
  }

  function showUnavailableModal(){
    ensureBookingOpen();
    popup('Payment Unavailable', `
      <p style="margin:8px 0 18px;color:#51515B">Online payment is temporarily unavailable. Please try again later.</p>
      <button class="primary light" data-action="dismiss">Close</button>
    `);
  }

  function showProcessingModal(ev, qty, label, confirming=false){
    ensureBookingOpen();
    popup(confirming ? 'Confirming your payment' : 'Reserving your tickets', `
      <div style="display:grid;place-items:center;margin:10px 0 14px">
        <div style="width:36px;height:36px;border:3px solid #ffe4ec;border-top-color:#FF3366;border-radius:50%;animation:rzpSpin .75s linear infinite"></div>
      </div>
      <div class="group" style="text-align:left;margin-bottom:14px">
        <div class="summaryRow"><span>Event</span><b>${escapeHTML(ev.title)}</b></div>
        <div class="summaryRow"><span>Tickets</span><b>${qty} × ${escapeHTML(label)}</b></div>
      </div>
      <style>@keyframes rzpSpin{to{transform:rotate(360deg)}}</style>
    `, false);
  }

  function showSuccessModal(ev, label, qty, paidPaise, ids){
    const owner = getSession().user?._id;
    let ready = global.InstantIntegration.loadUserBookings(true,ids);
    actions.purchasePass = async (_,btn) => {
      btn.disabled=true;
      await ready;
      if(!owner || owner!==getSession().user?._id || !btn.isConnected)return;
      const idx=data.tickets.findIndex(t=>ids.includes(t._api?.bookingId));
      if(idx<0){ ready=global.InstantIntegration.loadUserBookings(true,ids); btn.disabled=false; global.InstantIntegration.toast('Pass unavailable. Refresh My Tickets or contact the organizer.'); return; }
      closeSheet();
      state.ticket=idx;
      state.purchaseIds=ids;
      show('receipt','root');
    };
    ensureBookingOpen();
    popup('Booking Confirmed', `
      <div style="width:48px;height:48px;border-radius:50%;background:#ecfdf5;color:#16a34a;display:grid;place-items:center;margin:0 auto 12px">${icon('check')}</div>
      <div class="group" style="text-align:left;margin-bottom:16px">
        <div class="summaryRow"><span>Event</span><b>${escapeHTML(ev.title)}</b></div>
        <div class="summaryRow"><span>Date &amp; Time</span><b>${escapeHTML(ev.date)} · ${escapeHTML(ev.time)}</b></div>
        <div class="summaryRow"><span>Venue</span><b>${escapeHTML(ev.location)}</b></div>
        <div class="summaryRow"><span>Tickets</span><b>${qty} × ${escapeHTML(label)}</b></div>
        <div class="summaryRow"><span>Amount Paid</span><b>${paidPaise ? fmtInr(paidPaise) : 'Free'}</b></div>
      </div>
      <button class="primary accent" data-action="purchasePass">View this booking</button>
      <button class="primary light" data-action="tickets">All my tickets</button>
    `);
  }

  function showPendingModal(pending){
    ensureBookingOpen();
    popup(pending.proof ? 'Confirmation Pending' : 'Payment Pending', `
      <p style="margin:6px 0 12px;color:#51515B">${pending.proof ? 'Payment details received. Retry confirmation without paying again.' : 'Your booking was reserved and is awaiting payment completion.'}</p>
      <div class="group" style="text-align:left;margin-bottom:16px">
        <div class="summaryRow"><span>Event</span><b>${escapeHTML(pending.ev.title)}</b></div>
        <div class="summaryRow"><span>Tickets</span><b>${pending.qty} × ${escapeHTML(pending.tier.ticketName || 'Standard')}</b></div>
        <div class="summaryRow"><span>${pending.proof ? 'Order total' : 'Amount Due'}</span><b>${fmtInr(pending.payment.amount)}</b></div>
      </div>
      <button class="primary accent" id="rzpResumeBtn">${pending.proof ? 'Retry confirmation' : 'Continue Payment'}</button>
      <button class="primary light" id="rzpCheckBtn">Check Payment Status</button>
      <button class="primary light" data-action="dismiss" style="margin-top:8px">Close</button>
    `);
    $('#rzpResumeBtn')?.addEventListener('click', () => openRazorpay(pending));
    $('#rzpCheckBtn')?.addEventListener('click', () => checkStatus(pending.bookingId));
  }

  function showFailedModal(pending, reason){
    ensureBookingOpen();
    popup('Payment Failed', `
      <p style="margin:6px 0 16px;color:#51515B">${escapeHTML(reason || 'Your payment could not be completed. No amount was charged.')}</p>
      ${pending ? '<button class="primary accent" id="rzpRetryBtn">Retry Payment</button>' : ''}
      <button class="primary light" data-action="dismiss">Close</button>
    `);
    $('#rzpRetryBtn')?.addEventListener('click', () => openRazorpay(pending));
  }

  async function checkStatus(bookingId){
    if(!bookingId) return;
    try {
      const b = await CheckoutService.getBookingById(bookingId);
      await global.InstantIntegration.loadUserBookings();
      if(['paid','completed'].includes(String(b?.paymentStatus).toLowerCase()) || String(b?.booking_status).toLowerCase() === 'confirmed'){
        show('tickets', 'root');
      } else {
        global.InstantIntegration.toast('Payment is still pending.');
      }
    } catch {
      global.InstantIntegration.toast('Unable to check status right now.');
    }
  }

  async function confirmPaid(pending){
    if(pending.confirming) return;
    pending.confirming = true;
    showProcessingModal(pending.ev,pending.qty,pending.label,true);
    try {
      const confirm = () => pending.items.length > 1
        ? CheckoutService.confirmMultipleBookings({
            ...pending.proof, updates: pending.bookingIds.map(bookingId => ({ bookingId }))
          },pending.idempKey)
        : CheckoutService.confirmBooking({ ...pending.proof, bookingId:pending.bookingId },pending.idempKey);
      try {
        await confirm();
      } catch (error) {
        if(error.status !== 503) throw error;
        // Retry only the existing confirmation, never the gateway or order creation.
        await new Promise(resolve => setTimeout(resolve, 1500));
        if(getSession().user?._id !== pending.userId) throw error;
        await confirm();
      }
      saveAttempt(pending.storageKey,null);
      lastPending = null;

    } catch (err) {
      showPendingModal(pending);
      global.InstantIntegration.toast(err.message || 'Confirmation pending. Retry confirmation without paying again.');
      return;
    } finally { pending.confirming = false; }
    showSuccessModal(pending.ev,pending.label,pending.qty,pending.payment.amount,pending.bookingIds);
  }

  function openRazorpay(pending){
    if(getSession().user?._id !== pending.userId) return showFailedModal(null,'Sign in with the account that started this booking.');
    if(pending.proof) return confirmPaid(pending);
    if(!global.Razorpay || !pending.key?.startsWith('rzp_test_')) return showUnavailableModal();
    const user = getSession().user || {};
    const rzp = new global.Razorpay({
      key: pending.key,
      amount: pending.payment.amount,
      currency: pending.payment.currency || 'INR',
      order_id: pending.payment.id,
      name: 'hype',
      description: pending.ev.title,
      prefill: { name: user.full_name || '', email: user.email || '', contact: user.phone || '' },
      theme: { color: '#FF3366' },
      handler: resp => {
        gatewayOpen = false;
        if(resp.razorpay_order_id !== pending.payment.id || !resp.razorpay_payment_id || !resp.razorpay_signature){
          return showFailedModal(null,'Payment reference mismatch. Check your bookings before trying again.');
        }
        pending.proof = {
          razorpay_order_id:resp.razorpay_order_id,
          razorpay_payment_id:resp.razorpay_payment_id,
          razorpay_signature:resp.razorpay_signature
        };
        saveAttempt(pending.storageKey,{idempKey:pending.idempKey,proof:pending.proof});
        return confirmPaid(pending);
      },
      modal: { ondismiss: () => { gatewayOpen = false; if(!pending.proof) showPendingModal(pending); } }
    });
    rzp.on('payment.failed', (resp) => {
      gatewayOpen = false;
      if(pending.proof) return;
      showFailedModal(pending, resp?.error?.description || 'Payment was declined.');
    });
    closeSheet();
    if(typeof booking !== 'undefined' && booking?.open){
      booking.close();
    }
    gatewayOpen = true;
    try { rzp.open(); } catch (error) { gatewayOpen = false; throw error; }
  }

  async function startCheckout(){
    if(activeCheckout || gatewayOpen) return;
    const s = getSession();
    if(!s.authenticated){
      global.InstantAuth?.openAuthPage('login', { eventState: { eventIdx: state.event, tierQty: { ...state.tierQty } } });
      return;
    }
    const ev = current();
    if(!ev.id || !ev.tiers?.length){ global.InstantIntegration.toast('This event has no bookable ticket tier.'); return; }
    const items = [];
    ev.tiers.forEach((t, idx) => {
      const tid = t._id || String(idx), q = Number(state.tierQty[tid] || 0);
      if(q > 0) items.push({ tier: t, qty: q });
    });
    if(!items.length){ global.InstantIntegration.toast('Please select at least 1 ticket.'); return; }
    for(const it of items){
      if(it.tier.available != null && it.qty > it.tier.available){ global.InstantIntegration.toast(`Only ${it.tier.available} ${it.tier.ticketName || ''} tickets remaining.`); return; }
    }
    const qty = items.reduce((a, b) => a + b.qty, 0);
    const label = items.map(x => x.tier.ticketName || 'Standard').join(' + ');
    const isFree = items.every(x => Number(x.tier.ticketPrice) === 0) || ev.isTicketed === false;
    if(!isFree && !global.Razorpay){ showUnavailableModal(); return; }

    const sig = items.map(x => `${x.tier._id}:${x.qty}`).join(',');
    if(lastPending && lastPending.userId === s.user._id && lastPending.eventId === ev.id && lastPending.sig === sig){
      showPendingModal(lastPending);
      return;
    }

    const buyBtn = $('[data-action="buy"]', view);
    activeCheckout = true;
    if(buyBtn) buyBtn.disabled = true;
    showProcessingModal(ev, qty, label);
    try {
      const config = await CheckoutService.checkoutConfig();
      if(config?.testMode !== true || !config.key?.startsWith('rzp_test_')){
        throw Error('Booking stopped. Connect the local Razorpay test backend before buying tickets.');
      }
      const storageKey = JSON.stringify(['test-checkout',config.key,s.user._id,ev.id,sig]);
      const {idempKey,proof} = getAttempt(storageKey);
      const receipt = idempKey;
      const res = items.length > 1
        ? await CheckoutService.createMultipleBookings({
            userId: s.user._id, receipt,
            items: items.map(x => ({ eventId: ev.id, ticketId: x.tier._id, ticketsCount: x.qty }))
          }, idempKey)
        : await CheckoutService.createBooking({
            userId: s.user._id, eventId: ev.id, ticketId: items[0].tier._id, ticketsCount: items[0].qty, receipt
          }, idempKey);
      const bookingIds = Array.isArray(res?.result) ? res.result.map(r => r._id) : [res?.result?._id];
      const bookingId = bookingIds[0];
      if(!bookingIds.length || bookingIds.some(id => !id)) throw Error('The API did not return a booking ID.');
      if(!res.payment){
        if(!isFree) throw Error('Paid booking has no payment order. Check your bookings.');
        saveAttempt(storageKey,null);
        showSuccessModal(ev, label, qty, 0, bookingIds);
        return;
      }
      if(res.key !== config.key || !res.payment.id?.startsWith('order_') || res.payment.currency !== 'INR' ||
         !Number.isSafeInteger(res.payment.amount) || res.payment.amount <= 0 || (proof && proof.razorpay_order_id !== res.payment.id)){
        throw Error('The payment order does not match this test account. Check your booking before retrying.');
      }
      lastPending = { key:res.key, idempKey, storageKey, proof, userId:s.user._id, bookingId, bookingIds, eventId: ev.id, sig, ev, tier: items[0].tier, items, label, qty, payment: res.payment };
      openRazorpay(lastPending);
    } catch (err){
      showFailedModal(null, err.message || 'Could not start checkout.');
    } finally {
      activeCheckout = false;
      if(buyBtn && buyBtn.isConnected) buyBtn.disabled = false;
    }
  }

  global.InstantPayment = { startCheckout, isGatewayOpen: () => gatewayOpen };
})(window);
