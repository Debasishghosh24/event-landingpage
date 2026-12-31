// Razorpay Standard Checkout & customer-facing Booking Status modals.
(function(global){
  const { getSession } = global.InstantApiClient;
  const { CheckoutService } = global.InstantServices;
  const cfg = global.InstantApiConfig;
  let activeCheckout = false, lastPending = null;

  const fmtInr = (paise) => '₹' + (Number(paise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function showUnavailableModal(){
    popup('Payment Unavailable', `
      <p style="margin:8px 0 18px;color:#51515B">Online payment is temporarily unavailable. Please try again later.</p>
      <button class="primary light" data-action="dismiss">Close</button>
    `);
  }

  function showProcessingModal(ev, qty, label){
    popup('Preparing your payment', `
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

  function showSuccessModal(ev, label, qty, paidPaise){
    popup('Booking Confirmed', `
      <div style="width:48px;height:48px;border-radius:50%;background:#ecfdf5;color:#16a34a;display:grid;place-items:center;margin:0 auto 12px">${icon('check')}</div>
      <div class="group" style="text-align:left;margin-bottom:16px">
        <div class="summaryRow"><span>Event</span><b>${escapeHTML(ev.title)}</b></div>
        <div class="summaryRow"><span>Date &amp; Time</span><b>${escapeHTML(ev.date)} · ${escapeHTML(ev.time)}</b></div>
        <div class="summaryRow"><span>Venue</span><b>${escapeHTML(ev.location)}</b></div>
        <div class="summaryRow"><span>Tickets</span><b>${qty} × ${escapeHTML(label)}</b></div>
        <div class="summaryRow"><span>Amount Paid</span><b>${paidPaise ? fmtInr(paidPaise) : 'Free'}</b></div>
      </div>
      <button class="primary accent" data-action="tickets">View My Tickets</button>
      <button class="primary light" data-action="receipt" data-id="0">View E-Receipt</button>
    `);
  }

  function showPendingModal(pending){
    popup('Payment Pending', `
      <p style="margin:6px 0 12px;color:#51515B">Your booking was reserved and is awaiting payment completion.</p>
      <div class="group" style="text-align:left;margin-bottom:16px">
        <div class="summaryRow"><span>Event</span><b>${escapeHTML(pending.ev.title)}</b></div>
        <div class="summaryRow"><span>Tickets</span><b>${pending.qty} × ${escapeHTML(pending.tier.ticketName || 'Standard')}</b></div>
        <div class="summaryRow"><span>Amount Due</span><b>${fmtInr(pending.payment.amount)}</b></div>
      </div>
      <button class="primary accent" id="rzpResumeBtn">Continue Payment</button>
      <button class="primary light" id="rzpCheckBtn">Check Payment Status</button>
      <button class="primary light" data-action="dismiss" style="margin-top:8px">Close</button>
    `);
    $('#rzpResumeBtn')?.addEventListener('click', () => openRazorpay(pending));
    $('#rzpCheckBtn')?.addEventListener('click', () => checkStatus(pending.bookingId));
  }

  function showFailedModal(pending, reason){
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
      if(String(b?.paymentStatus).toLowerCase() === 'paid' || String(b?.booking_status).toLowerCase() === 'confirmed'){
        show('tickets', 'root');
      } else {
        global.InstantIntegration.toast('Payment is still pending.');
      }
    } catch {
      global.InstantIntegration.toast('Unable to check status right now.');
    }
  }

  function openRazorpay(pending){
    if(!global.Razorpay || !cfg.RAZORPAY_KEY_ID){ showUnavailableModal(); return; }
    const user = getSession().user || {};
    const rzp = new global.Razorpay({
      key: cfg.RAZORPAY_KEY_ID,
      amount: pending.payment.amount,
      currency: pending.payment.currency || 'INR',
      order_id: pending.payment.id,
      name: 'hype',
      description: pending.ev.title,
      prefill: { name: user.full_name || '', email: user.email || '', contact: user.phone || '' },
      theme: { color: '#FF3366' },
      handler: async (resp) => {
        showProcessingModal(pending.ev, pending.qty, pending.label);
        try {
          await CheckoutService.verifyPayment({
            razorpay_order_id: resp.razorpay_order_id,
            razorpay_payment_id: resp.razorpay_payment_id,
            razorpay_signature: resp.razorpay_signature
          });
          if(pending.items.length > 1){
            await CheckoutService.confirmMultipleBookings({
              transactionId: resp.razorpay_payment_id,
              updates: pending.bookingIds.map((id, i) => ({
                bookingId: id,
                platformfee: Number(pending.items[i]?.tier.platformFee || 0)
              }))
            });
          } else {
            await CheckoutService.confirmBooking({
              bookingId: pending.bookingId,
              transactionId: resp.razorpay_payment_id,
              platformfee: Number(pending.items[0].tier.platformFee || 0) * pending.qty
            });
          }
          lastPending = null;
          await global.InstantIntegration.loadUserBookings();
          showSuccessModal(pending.ev, pending.label, pending.qty, pending.payment.amount);
        } catch {
          showPendingModal(pending);
          global.InstantIntegration.toast('Payment received. Confirming your booking...');
        }
      },
      modal: { ondismiss: () => showPendingModal(pending) }
    });
    rzp.on('payment.failed', (resp) => {
      showFailedModal(pending, resp?.error?.description || 'Payment was declined.');
    });
    closeSheet();
    rzp.open();
  }

  async function startCheckout(){
    if(activeCheckout) return;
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
    if(!isFree && (!cfg.RAZORPAY_KEY_ID || !global.Razorpay)){ showUnavailableModal(); return; }

    const sig = items.map(x => `${x.tier._id}:${x.qty}`).join(',');
    if(lastPending && lastPending.eventId === ev.id && lastPending.sig === sig){
      showPendingModal(lastPending);
      return;
    }

    const buyBtn = $('[data-action="buy"]', view);
    activeCheckout = true;
    if(buyBtn) buyBtn.disabled = true;
    showProcessingModal(ev, qty, label);
    const idempKey = 'chk-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now());
    try {
      const receipt = 'inst-' + Date.now();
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
      if(!res.payment){
        await global.InstantIntegration.loadUserBookings();
        showSuccessModal(ev, label, qty, 0);
        return;
      }
      lastPending = { bookingId, bookingIds, eventId: ev.id, sig, ev, tier: items[0].tier, items, label, qty, payment: res.payment };
      openRazorpay(lastPending);
    } catch (err){
      showFailedModal(null, err.message || 'Could not start checkout.');
    } finally {
      activeCheckout = false;
      if(buyBtn && buyBtn.isConnected) buyBtn.disabled = false;
    }
  }

  global.InstantPayment = { startCheckout };
})(window);
