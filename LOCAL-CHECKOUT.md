# Local Razorpay test checkout

On the machine running the browser, copy the contents of each folder into the matching checkout of event-landingpage and tsc_event. Back up local edits first. The backend must already include test checkout support from 65bfaba. Only changed checkout files are included.

1. In tsc_event/hypecrew-backend use an isolated development database and sandbox email settings. Background jobs run on startup. Set RAZORPAY_MODE=test and configure RAZORPAY_TEST_KEY_ID and RAZORPAY_TEST_KEY_SECRET in the backend .env only. Use a fresh test key pair. Run npm run start:dev on port 8989.
2. In event-landingpage run node --test tests/checkout.test.mjs then node dev-proxy.mjs.
3. Open http://localhost:8081/api/v1/payment/checkout-config and check testMode is true with an rzp_test_ public key. Sign in at http://localhost:8081/ in a fresh browser session. Select a ticket for a test event and click Buy ticket. Use a new test order. Existing live orders cannot be used.
4. If confirmation is interrupted, use Retry confirmation in the same tab. Do not submit another payment.

This build blocks live checkout. Do not deploy it as a live storefront. No credentials are included.
