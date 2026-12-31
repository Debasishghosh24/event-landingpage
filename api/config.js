// Centralized API configuration for TSC Event Attendee API.
(function(global){
  const overrides = global.INSTANT_CONFIG || {};
  const isSameOriginProxy = (location.hostname === 'localhost' && location.port === '8081') || (location.hostname.endsWith('.vercel.app') && location.hostname !== 'tsc-event.vercel.app');
  const isLocalApi = location.hostname === 'localhost' && overrides.USE_LOCAL_API === true;
  const BASE_URL = (overrides.API_BASE_URL || (isSameOriginProxy && !isLocalApi ? '/api/v1' : isLocalApi ? 'http://localhost:8989/api/v1' : 'https://tsc-event.vercel.app/api/v1')).replace(/\/+$/, '');
  const STATUS_ERRORS = {
    400: 'Invalid request. Please check your details.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to perform this action.',
    404: 'Requested resource was not found.',
    409: 'Inventory or booking conflict. Please refresh and try again.',
    410: 'This pass link has expired or been invalidated.',
    429: 'Too many requests. Please wait a moment and try again.',
    500: 'Server error. Please try again shortly.',
    503: 'Service temporarily unavailable. Please try again shortly.'
  };
  global.InstantApiConfig = {
    BASE_URL,
    RAZORPAY_KEY_ID: overrides.RAZORPAY_KEY_ID || '',
    TIMEOUT_MS: 15000,
    STATUS_ERRORS
  };
})(window);
