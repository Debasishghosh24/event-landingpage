# TSC Event Attendee API — Integration Report

## 1. Summary
- **Total documented API operations:** 60 (Discovery: 9, Sessions: 10, Account: 6, Checkout: 9, Public pages: 7, Reviews & messaging: 9, Participant features: 10).
- **API operations implemented in endpoint/service layer:** 60 / 60 (`api/endpoints.js`, `api/services.js`, `api/extra-services.js`).
- **UI-connected operations:** Discovery (`get-upcoming-events`, `view-event-for-users`), Sessions (`user-login`, `user-signup`, `get-otp`, `verify-otp`, `refresh`, `logout`), Account (`user/details`, `user/bookings`, `update-profile`), Checkout (`create-booking`, `verify-payment`, `confirm-booking`), Messaging/Notifications (`chat/history`, `chat/send`, `notifications/get_notification`).
- **Service-ready operations without dedicated UI pages:** `get-events`, `get-top-five-events`, `get-organizer-profile`, `services/get`, `location/search`, `location/reverse`, `anonimus-login`, `google-auth`, `send-otp`, `auth/me`, `user/profile-with-bookings`, `update-password`, `delete-account`, `create-multiple-bookings`, `payment/create-order`, `confirm-multiple-bookings`, `bookings/get-user-bookings`, `bookings/:bookingId`, `refund-booking-bookings`, all 7 Public Page operations, Reviews CRUD (`reviews/*`), and all 10 Participant Feature operations (`modular/*`, `competition/*`, `tournament/*`).

## 2. Testing Status (Safe Read-Only vs. Unexecuted Writes)
- **Tested live (read-only GETs on `https://tsc-event.vercel.app/api/v1`):**
  - `GET /events/get-upcoming-events?page=1&limit=2` — HTTP 200 (`totalEvents: 3`, `banner_Image`, `location` object, `category` object, `organizerId` object).
  - `GET /services/get-all` — HTTP 200 (`Music & Concerts`, `Tech & Conferences`).
  - `GET /events/view-event-for-users?eventId=6b35f5581b54323e3e4e7efd` — HTTP 200 (returned event details & `isTicketed: true`).
- **Implemented, awaiting sandbox/test-backend verification (not executed against live production):**
  - All `POST`/`PUT`/`PATCH`/`DELETE` operations (Auth signup/login/OTP/refresh/logout, Profile update/password/delete, Booking creation/verification/confirmation/refund, Chat send, Reviews, and Participant features).

## 3. Environment Variables Required (`.env.example`)
- `API_BASE_URL`: `https://tsc-event.vercel.app/api/v1` (or `http://localhost:8989/api/v1` for local backend).
- `RAZORPAY_KEY_ID`: Public Razorpay key ID (must be set via `window.INSTANT_CONFIG.RAZORPAY_KEY_ID` and Razorpay `checkout.js` script before live paid checkout). Secret keys must never be placed in frontend code.

## 4. Missing Backend Contracts & Action Items for Backend Team
1. **Saved Events / Wishlist Sync:** No wishlist/bookmark endpoint exists in the 60 operations. Saved event IDs are currently persisted per-user in browser `localStorage` (`instant-saved-<userId>`).
2. **OTP-to-Session Exchange:** `POST /auth/verify-otp` returns `result: "<encrypted string>"` without a `token`. The frontend does not fake a session after OTP verification; a backend login/session exchange contract is needed if passwordless OTP login is desired.
3. **CORS & Refresh Cookie on Cross-Origin:** `POST /auth/refresh` and `POST /auth/logout` require `credentials: 'include'` + `X-Requested-With: XMLHttpRequest`. When serving the frontend from a different origin (`http://localhost:8081`), the backend must allow credentialed CORS (`Access-Control-Allow-Credentials: true`, explicit `Access-Control-Allow-Origin`) and `SameSite=None; Secure` cookies (or use a same-origin `/api` proxy).
4. **QR Gate Validation & Pass Token:** `GET /user/bookings` does not guarantee a `passToken` for `GET /public/passes/view?token=...`. The frontend QR code currently encodes `INSTANT:<bookingId>` deterministically; confirm the backend gate-scanner verification payload before treating QR codes as valid entry passes.
5. **Multi-Quantity Platform Fee Allocation:** `PATCH /bookings/confirm-booking` subtracts `platformfee` once while `confirm-multiple-bookings` multiplies by count; confirm exact multi-quantity fee math with backend before enabling batch paid checkout.
6. **Route-Level Ownership Checks:** Several routes (`update-profile`, `create-booking`, `confirm-booking`, `chat/*`, `reviews/*`) do not declare route JWTs in the collection; ensure server-side ownership checks are enforced before production rollout.

## 5. Files Created & Modified
- **Created:** `.env.example`, `api/config.js` (23 lines), `api/client.js` (101 lines), `api/endpoints.js` (86 lines), `api/services.js` (169 lines), `api/extra-services.js` (45 lines), `api/integration.js` (311 lines), `API_INTEGRATION_REPORT.md`.
- **Modified:** `index.html` (linked the 6 `api/*.js` modules without altering any UI layout or styles).

## 6. Verification Results
- `node --check` passed with exit code `0` on all 6 `event-landingpage/api/*.js` files.
- All created source files are under 400 lines.
- No TypeScript/build pipeline exists in `event-landingpage/` (zero-build static HTML/CSS/JS architecture).
