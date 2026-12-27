# Instant Motion v3

Extract the entire ZIP and open `index.html` in a modern browser. Keep all files together. No build, backend, CDN or dependency installation is needed. For a local server you can also run `python3 -m http.server 8000` in the extracted folder.

## Try a booking

1. Select **Log in** or click the hero phone. This opens the Discover screen as Sarah Mo, a local demo account.
2. Choose Lunch Party or search for another event. Set General and VIP quantities, then choose **Buy ticket**.
3. Choose **Split Bill**, select one or more partners, then press **Next**. Drag the waveforms or use the keyboard to change shares. **Split equally** restores the initial amounts. **Single payment** goes directly to the order summary.
4. Review your share, enable the demo terms switch and select **Payment**. Choose a sample payment option or use **Add Card** to pick a sample card. Press **Continue**.
5. Choose **View Ticket**, then **Download Ticket** to save the e-receipt as an SVG. Check **Tickets** to reopen a booking. Open **Profile** to log out.

This is a front-end demo. Payments, messages, app store buttons, subscription and login are simulated. No real card or credential fields are required. Sample receipts have no admission value. The page keeps its demo data in session storage when available. Closing the tab clears the session.

## Project files

- `index.html`, `style.css` and `devices.css` define the landing page and phone illustrations.
- `motion.js` runs the hero, GSAP ScrollTrigger reveals and testimonial carousel. The pause control stops the ambient hero motion. Reduced-motion mode skips the animations. The static meadow is used when video playback is unavailable.
- `booking.js`, `checkout.js` and `booking.css` implement the event screens and payment flow.
- `tickets.js` holds sample events, whole-taka split calculations and SVG ticket downloads. `icons.js` holds shared UI helpers.
- `gsap.js`, `ScrollTrigger.js`, the Inter fonts, license, portraits and meadow files come from the supplied archive. The replacement lunch and picnic artwork is in `img/events.webp`.

The optional renderer source in `render/` is preserved from v2. The site uses the supplied video and does not need the renderer.
# event-landingpage
