// Services for Discovery (9), Sessions (10), Account (6), Checkout (9) + Adapters.
(function(global){
  const { request, setSession, clearSession } = global.InstantApiClient;
  const EP = global.InstantEndpoints;

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function formatDate(raw){
    if(!raw) return '';
    const m = String(raw).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if(m) return `${Number(m[3])} ${MONTHS[Number(m[2])-1] || m[2]} ${m[1]}`;
    const d = new Date(raw);
    return isNaN(d) ? String(raw) : `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  }
  function formatTime(raw){
    if(!raw) return '';
    const m = String(raw).match(/^(\d{1,2}):(\d{2})/);
    if(!m) return String(raw);
    let h = Number(m[1]); const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m[2]} ${ap}`;
  }
  function formatLocation(loc){
    if(!loc) return 'Location TBA';
    if(typeof loc === 'string') return loc;
    const parts = [loc.venueName, loc.district || loc.state].filter(Boolean);
    if(parts.length) return parts.join(', ').replace(/,\s*([^,]+),\s*\1$/i, ', $1');
    return loc.address || 'Location TBA';
  }
  function adaptEvent(raw){
    if(!raw) return null;
    const id = raw._id || raw.id || '';
    const org = typeof raw.organizerId === 'object' && raw.organizerId ? raw.organizerId : { _id: raw.organizerId };
    const cat = typeof raw.category === 'object' && raw.category ? (raw.category.service_name || raw.category.name) : raw.category;
    const tiers = Array.isArray(raw.ticket_availability) ? raw.ticket_availability : (Array.isArray(raw.tickets) ? raw.tickets : []);
    const prices = tiers.map(t => Number(t.ticketPrice)).filter(n => !isNaN(n));
    const minPrice = prices.length ? Math.min(...prices) : (raw.isTicketed === false ? 0 : (raw.ticketPrice ?? 0));
    const maxPrice = prices.length > 1 ? Math.max(...prices) : minPrice;
    return {
      id,
      _raw: raw,
      title: raw.title || 'Untitled Event',
      category: cat || 'Event',
      type: raw.type || 'Single',
      img: raw.banner_Image || raw.bannerImage || raw.image || '',
      art: 'concert',
      date: formatDate(raw.startDate || raw.date),
      rawDate: raw.startDate || raw.date || '',
      time: formatTime(raw.startTime || raw.time),
      location: formatLocation(raw.location),
      text: raw.description || '',
      host: org.full_name || 'Event Organizer',
      organizerId: org._id || org.id || '',
      face: 6,
      price: minPrice,
      vip: maxPrice,
      isTicketed: raw.isTicketed !== false,
      booked: Boolean(raw.booked),
      bookingStatus: Boolean(raw.booking_status),
      routineCurrentMonthBooked: Boolean(raw.routineCurrentMonthBooked),
      tiers,
      live: Boolean(raw.isLive || raw.live)
    };
  }
  function adaptBooking(raw){
    if(!raw) return null;
    const evObj = raw.eventDetails || (typeof raw.eventId === 'object' ? raw.eventId : null) || {};
    const tktObj = raw.ticketDetails || (typeof raw.ticketId === 'object' ? raw.ticketId : null) || {};
    const id = raw._id || raw.bookingId || raw.id || '';
    const count = Number(raw.ticketsCount || raw.quantity || 1);
    const amount = raw.totalAmount ?? raw.amount ?? raw.paidAmount ?? (tktObj.ticketPrice != null ? Number(tktObj.ticketPrice) * count : null);
    return {
      id,
      bookingId: raw.bookingId || id,
      eventId: evObj._id || evObj.id || (typeof raw.eventId === 'string' ? raw.eventId : ''),
      eventTitle: evObj.title || raw.eventTitle || 'Event Booking',
      eventImg: evObj.banner_Image || evObj.image || '',
      date: formatDate(evObj.startDate || raw.date),
      time: formatTime(evObj.startTime || raw.time),
      location: formatLocation(evObj.location),
      ticketName: tktObj.ticketName || raw.ticketName || 'Ticket',
      ticketsCount: count,
      paid: amount,
      paymentStatus: raw.paymentStatus || 'Pending',
      bookingStatus: raw.booking_status || raw.status || 'Pending',
      transactionId: raw.transactionId || '',
      platformFee: raw.platformfee ?? raw.platformFee ?? null,
      passToken: raw.passToken || raw.token || '',
      _raw: raw
    };
  }

  // 1. Discovery (9)
  const DiscoveryService = {
    getUpcomingEvents: (q = {}) => request(EP.UPCOMING_EVENTS(q), { allowEmpty404: true }),
    getEvents: (q = {}) => request(EP.ALL_EVENTS(q), { allowEmpty404: true }),
    getTopFiveEvents: () => request(EP.TOP_FIVE_EVENTS(), { allowEmpty404: true }),
    viewEventForUsers: (eventId, userId) => request(EP.VIEW_EVENT(eventId, userId || undefined)),
    getOrganizerProfile: organizerId => request(EP.ORGANIZER_PROFILE(organizerId)),
    getAllServices: () => request(EP.SERVICES_ALL()),
    getServiceById: id => request(EP.SERVICE_GET(id)),
    searchLocation: q => request(EP.LOCATION_SEARCH(q)),
    reverseLocation: (lat, lon) => request(EP.LOCATION_REVERSE(lat, lon))
  };

  // 2. Sessions (10)
  const AuthService = {
    async signup(payload){
      const res = await request(EP.SIGNUP(), { method:'POST', body:payload, credentials:true });
      if(res?.token) setSession(res.result, res.token, res.expiresIn);
      return res;
    },
    async login(payload){
      const res = await request(EP.LOGIN(), { method:'POST', body:payload, credentials:true });
      if(res?.token) setSession(res.result, res.token, res.expiresIn);
      return res;
    },
    async anonimusLogin(payload){
      const res = await request(EP.ANONIMUS_LOGIN(), { method:'POST', body:payload, credentials:true });
      if(res?.token) setSession(res.result, res.token, res.expiresIn);
      return res;
    },
    async googleAuth(payload){
      const res = await request(EP.GOOGLE_AUTH(), { method:'POST', body:payload, credentials:true });
      if(res?.token) setSession(res.result, res.token, res.expiresIn);
      return res;
    },
    getOtp: payload => request(EP.GET_OTP(), { method:'POST', body:payload }),
    sendOtp: payload => request(EP.SEND_OTP(), { method:'POST', body:payload }),
    verifyOtp: payload => request(EP.VERIFY_OTP(), { method:'POST', body:payload }),
    me: () => request(EP.ME(), { auth:true }),
    refresh: () => global.InstantApiClient.refreshAccessToken(),
    async logout(){
      try { await request(EP.LOGOUT(), { method:'POST', body:{}, credentials:true, xhr:true, retry401:false }); }
      finally { clearSession(); }
    }
  };

  // 3. Account (6)
  const AccountService = {
    getDetails: () => request(EP.USER_DETAILS(), { auth:true }),
    tickets: (page,bookingIds) => request('/user/tickets?page=' + page, {method:'POST', auth:true, body:bookingIds ? {bookingIds} : undefined}),
    design: id => request('/user/tickets/' + encodeURIComponent(id) + '/design', {auth:true}),
    getBookings: (q = {}) => request(EP.USER_BOOKINGS(q), { auth:true }),
    getProfileWithBookings: (q = {}) => request(EP.USER_PROFILE_BOOKINGS(q)),
    updateProfile: (userId, fields) => request(EP.UPDATE_PROFILE(userId), { method:'PATCH', body:fields }),
    updatePassword: payload => request(EP.UPDATE_PASSWORD(), { method:'PATCH', body:payload, auth:true }),
    deleteAccount: () => request(EP.DELETE_ACCOUNT(), { method:'DELETE', auth:true })
  };

  // 4. Checkout (9)
  let configRequest, configUntil=0;
  const CheckoutService = {
    checkoutConfig(){
      if(!configRequest || Date.now()>=configUntil){
        configUntil=Date.now()+30000;
        configRequest=request('/payment/checkout-config').catch(err=>{configUntil=0;throw err;});
      }
      return configRequest;
    },
    createBooking: (payload, idempotencyKey) => request(EP.CREATE_BOOKING(), {
      method:'POST', auth:true, body:payload, headers: { 'Idempotency-Key': idempotencyKey }
    }),
    createMultipleBookings: (payload, idempotencyKey) => request(EP.CREATE_MULTI_BOOKING(), {
      method:'POST', auth:true, body:payload, headers: { 'Idempotency-Key': idempotencyKey }
    }),
    createPaymentOrder: payload => request(EP.CREATE_ORDER(), { method:'POST', body:payload }),
    verifyPayment: payload => request(EP.VERIFY_PAYMENT(), { method:'POST', body:payload }),
    confirmBooking: (payload,key) => request(EP.CONFIRM_BOOKING(), { method:'PATCH', auth:true, body:payload, headers:{'Idempotency-Key':key} }),
    confirmMultipleBookings: (payload,key) => request(EP.CONFIRM_MULTI_BOOKING(), { method:'PATCH', auth:true, body:payload, headers:{'Idempotency-Key':key} }),
    getUserBookings: userId => request(EP.GET_USER_BOOKINGS(userId)),
    getBookingById: bookingId => request(EP.GET_BOOKING_BY_ID(bookingId)),
    refundBooking: bookingId => request(EP.REFUND_BOOKING(), { method:'PATCH', body:{ bookingId } })
  };

  global.InstantServices = {
    DiscoveryService, AuthService, AccountService, CheckoutService,
    adapters: { adaptEvent, adaptBooking, formatDate, formatTime, formatLocation }
  };
})(window);
