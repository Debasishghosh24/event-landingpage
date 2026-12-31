// All 60 documented TSC Event Attendee API endpoint paths.
(function(global){
  const qs = (params = {}) => {
    const u = new URLSearchParams();
    Object.entries(params).forEach(([k,v]) => { if(v !== undefined && v !== null && v !== '') u.set(k, String(v)); });
    const s = u.toString();
    return s ? `?${s}` : '';
  };
  const enc = v => encodeURIComponent(String(v));

  global.InstantEndpoints = {
    // 1. Discovery (9)
    UPCOMING_EVENTS: q => `/events/get-upcoming-events${qs(q)}`,
    ALL_EVENTS: q => `/events/get-events${qs(q)}`,
    TOP_FIVE_EVENTS: () => '/events/get-top-five-events',
    VIEW_EVENT: (eventId, userId) => `/events/view-event-for-users${qs({ eventId, userId })}`,
    ORGANIZER_PROFILE: organizerId => `/events/get-organizer-profile${qs({ organizerId })}`,
    SERVICES_ALL: () => '/services/get-all',
    SERVICE_GET: id => `/services/get${qs({ id })}`,
    LOCATION_SEARCH: q => `/location/search${qs(q)}`,
    LOCATION_REVERSE: (lat, lon) => `/location/reverse${qs({ lat, lon })}`,

    // 2. Sessions (10)
    SIGNUP: () => '/auth/user-signup',
    LOGIN: () => '/auth/user-login',
    ANONIMUS_LOGIN: () => '/auth/anonimus-login',
    GOOGLE_AUTH: () => '/auth/google-auth',
    GET_OTP: () => '/auth/get-otp',
    SEND_OTP: () => '/auth/send-otp',
    VERIFY_OTP: () => '/auth/verify-otp',
    ME: () => '/auth/me',
    REFRESH: () => '/auth/refresh',
    LOGOUT: () => '/auth/logout',

    // 3. Account (6)
    USER_DETAILS: () => '/user/details',
    USER_BOOKINGS: q => `/user/bookings${qs(q)}`,
    USER_PROFILE_BOOKINGS: q => `/user/profile-with-bookings${qs(q)}`,
    UPDATE_PROFILE: userId => `/user/update-profile${qs({ userId })}`,
    UPDATE_PASSWORD: () => '/user/update-password',
    DELETE_ACCOUNT: () => '/user/delete-account',

    // 4. Checkout (9)
    CREATE_BOOKING: () => '/bookings/create-booking',
    CREATE_MULTI_BOOKING: () => '/bookings/create-multiple-bookings',
    CREATE_ORDER: () => '/payment/create-order',
    VERIFY_PAYMENT: () => '/payment/verify-payment',
    CONFIRM_BOOKING: () => '/bookings/confirm-booking',
    CONFIRM_MULTI_BOOKING: () => '/bookings/confirm-multiple-bookings',
    GET_USER_BOOKINGS: userId => `/bookings/get-user-bookings${qs({ userId })}`,
    GET_BOOKING_BY_ID: bookingId => `/bookings/${enc(bookingId)}`,
    REFUND_BOOKING: () => '/bookings/refund-booking-bookings',

    // 5. Public pages (7)
    PUBLIC_SHOWCASE: eventId => `/engagement/public/events/${enc(eventId)}/showcase`,
    PUBLIC_FEEDBACK: eventId => `/engagement/public/events/${enc(eventId)}/feedback`,
    VERIFY_CERT_GET: (code, name) => `/certificates/public/verify/${enc(code)}${qs({ name })}`,
    VERIFY_CERT_POST: () => '/certificates/public/verify',
    VIEW_PASS: (token, format) => `/public/passes/view${qs({ token, format })}`,
    RSVP_GET: (token, response) => `/public/rsvp/${enc(token)}${qs({ response })}`,
    RSVP_CONFIRM: token => `/public/rsvp/${enc(token)}/confirm`,

    // 6. Reviews and messaging (9)
    REVIEW_CREATE: () => '/reviews/create',
    REVIEW_EDIT: reviewId => `/reviews/edit/${enc(reviewId)}`,
    REVIEW_FILTER: q => `/reviews/filter${qs(q)}`,
    REVIEW_ALL: () => '/reviews/getAll',
    REVIEW_REPORT: id => `/reviews/report_review${qs({ id })}`,
    REVIEW_DELETE: id => `/reviews/delete${qs({ id })}`,
    CHAT_SEND: () => '/chat/send',
    CHAT_HISTORY: (userId, organizerId) => `/chat/history${qs({ userId, organizerId })}`,
    NOTIFICATIONS: sending_to => `/notifications/get_notification${qs({ sending_to })}`,

    // 7. Participant features (10)
    FORM_SUBMIT: eventId => `/modular/events/${enc(eventId)}/form/submit`,
    PLAYER_PROFILE: () => '/modular/players/profile',
    TEAM_CREATE: eventId => `/modular/events/${enc(eventId)}/teams`,
    TEAM_JOIN: eventId => `/modular/events/${enc(eventId)}/teams/join`,
    TEAM_TRANSFER: (eventId, teamId) => `/modular/events/${enc(eventId)}/teams/${enc(teamId)}/transfer-captain`,
    TEAM_LFP: eventId => `/modular/events/${enc(eventId)}/teams/lfp`,
    SUBMISSION_CREATE: eventId => `/competition/events/${enc(eventId)}/submissions`,
    MENTOR_BOOK: (eventId, sessionId) => `/competition/events/${enc(eventId)}/mentors/sessions/${enc(sessionId)}/book`,
    MATCH_CREDENTIALS: (eventId, matchId) => `/tournament/events/${enc(eventId)}/matches/${enc(matchId)}/room/credentials`,
    MATCH_DISPUTE: (eventId, matchId) => `/tournament/events/${enc(eventId)}/matches/${enc(matchId)}/disputes`
  };
})(window);
