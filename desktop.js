// Reusable desktop & tablet (>= 768px) views for Discover, Saved, Ticket & Profile.
const isDesktop = () => window.innerWidth >= 768;
const deskState = { sort: 'featured', featured: 0, ticketTab: 'all', profileTab: 'info', edit: false, err: '', savedQuery: '', zoneVibe: 'For You' };
const defaultProfile = () => ({
  name: '', email: '', phone: '', location: 'Kolkata, India', since: '2026', avatar: ''
});
const defaultPrefs = () => ({ reminders: true, splits: true, updates: false });
function getProfile(){ return Object.assign(defaultProfile(), data.profile || {}); }
function getPrefs(){ return Object.assign(defaultPrefs(), data.prefs || {}); }
function dAvatar(src, name = ''){
  if(src) return `<img class="avatar" src="${escapeHTML(src)}" alt="">`;
  const init = (name || 'U').trim().split(/\s+/).slice(0,2).map(w=>w[0]?.toUpperCase()||'').join('') || 'U';
  return `<span class="avatar" style="display:inline-grid;place-items:center;background:#FFF0F4;color:#FA345D;font-weight:700;font-size:.88em">${escapeHTML(init)}</span>`;
}

function DesktopNavbar(){
  const sess = window.InstantApiClient?.getSession() || { status:'guest', authenticated:false, user:null };
  const u = sess.user || {};
  const p = Object.assign(getProfile(), {
    name: u.full_name || getProfile().name || u.email?.split('@')[0] || '',
    email: u.email || getProfile().email || '',
    avatar: u.profile_pic || getProfile().avatar || ''
  });
  const logged = sess.authenticated;
  const checking = sess.status === 'checking';
  const navTabs = [['home','Discover'],['zone','My Zone'],['live','Live Events'],['hostEvent','Host Event']];
  const dropItems = [
    ['profile','user','My Profile',null],
    ['tickets','ticket','My Tickets',data.tickets.length],
    ['saved','save','Saved Events',data.saved.length]
  ];
  return `<div class="dNavWrap deskOnly"><header class="dNav">
    <a href="#home" class="logo" data-action="close"><img src="img/hype-logo.png" alt="hype"></a>
    <nav class="dNavLinks" aria-label="App pages">${navTabs.map(([id,lbl]) =>
      `<button data-action="${id}" ${state.page===id?'aria-current="page"':''}>${id==='live'?'<i class="dLiveDot" aria-hidden="true"></i>':''}${lbl}</button>`).join('')}
    </nav>
    <div class="dNavRight">
      ${logged ? `
        <button class="dIconBtn" data-action="alerts" aria-label="Notifications">${icon('bell')}</button>
        <div class="dUserMenu">
          <button class="dUserBtn" data-action="profile" aria-haspopup="true">${dAvatar(p.avatar, p.name)}<span>${escapeHTML((p.name||'Account').split(' ')[0])}</span></button>
          <div class="dDrop" role="menu" aria-label="Account menu">
            <div class="dDropHead"><b>${escapeHTML(p.name||'Attendee')}</b><small>${escapeHTML(p.email)}</small></div>
            ${dropItems.map(([id,ic,lbl,cnt]) =>
              `<button role="menuitem" data-action="${id}" ${state.page===id?'aria-current="page"':''}>${icon(ic)}<span>${lbl}</span>${cnt!==null?`<em>${cnt}</em>`:''}</button>`).join('')}
            <hr>
            <button role="menuitem" class="dDropOut" data-action="logout">Logout</button>
          </div>
        </div>
      ` : checking ? `<span class="dUserBtn" style="opacity:.7">Signing in...</span>`
        : `<button class="dUserBtn" onclick="window.InstantAuth?.openAuthPage('login',{returnTo:state.page})">Log in</button>`}
      <button class="dExitBtn" data-action="close">Landing</button>
    </div>
  </header></div>`;
}

function EmptyState(ic, title, desc, btnLabel, action){
  return `<div class="dEmpty">${icon(ic)}<h3>${title}</h3><p>${desc}</p>
    <button class="dBookBtn" data-action="${action}">${btnLabel} ${icon('arrow')}</button></div>`;
}

function EventCard(i){
  const ev = listings[i], saved = isSaved(i);
  return `<article class="dCard">
    <div class="dCardMedia">
      ${photo(ev)}
      <span class="dCardCat">${ev.category}</span>
      <button class="dCardPin" data-action="save" data-id="${i}" aria-pressed="${saved}" aria-label="${saved?'Remove bookmark for':'Bookmark'} ${ev.title}">${icon('save',saved)}</button>
    </div>
    <div class="dCardBody">
      <h3>${ev.title}</h3>
      <div class="dCardInfo">
        <span>${icon('calendar')} ${ev.date} · ${ev.time}</span>
        <span>${icon('pin')} ${ev.location}</span>
      </div>
      <div class="dCardFoot">
        <div><strong>${money(ev.price)}</strong><small>General pass</small></div>
        <button class="dBookBtn" data-action="event" data-id="${i}">Book Now ${icon('arrow')}</button>
      </div>
    </div>
  </article>`;
}

function filterListings(indices, query){
  let list = indices.filter(i => {
    const ev = listings[i], q = query.toLowerCase().trim();
    const matchCat = state.category === 'All' || ev.category === state.category;
    const matchQ = !q || [ev.title, ev.location, ev.category, ev.host].join(' ').toLowerCase().includes(q);
    return matchCat && matchQ;
  });
  if(deskState.sort === 'price-asc') list.sort((a,b) => listings[a].price - listings[b].price);
  if(deskState.sort === 'price-desc') list.sort((a,b) => listings[b].price - listings[a].price);
  return list;
}

function desktopDiscover(){
  const cats = ['All', ...new Set(listings.map(e => e.category))];
  const fi = ((deskState.featured % listings.length) + listings.length) % listings.length;
  const feat = listings[fi], featSaved = isSaved(fi);
  const items = filterListings(listings.map((_,i)=>i), state.query);
  return DesktopNavbar() + content(`
    <div class="dHead">
      <div><h1>Discover Events</h1><div class="dHeadSub">${icon('pin')} ${escapeHTML(getProfile().location)} · ${items.length} events available</div></div>
      <div class="dControls">
        <label class="dSearch">${icon('search')}<input type="search" id="dSearchDiscover" placeholder="Search events, venues, or organizers..." value="${escapeHTML(state.query)}"></label>
        <select class="dSelect" id="dSortDiscover" aria-label="Sort events">
          <option value="featured" ${deskState.sort==='featured'?'selected':''}>Sort: Featured</option>
          <option value="price-asc" ${deskState.sort==='price-asc'?'selected':''}>Price: Low to High</option>
          <option value="price-desc" ${deskState.sort==='price-desc'?'selected':''}>Price: High to Low</option>
        </select>
      </div>
    </div>
    <section class="dFeat" aria-label="Featured event">
      <div class="dFeatBody">
        <span class="dFeatTag">${feat.category} · Featured</span>
        <div><h2>${feat.title}</h2><p>${feat.text}</p></div>
        <div class="dFeatMeta"><span>${icon('calendar')} ${feat.date} · ${feat.time}</span><span>${icon('pin')} ${feat.location}</span><span>From ${money(feat.price)}</span></div>
        <div class="dFeatAct">
          <button class="dFeatBook" data-action="event" data-id="${fi}">Book Now ${icon('arrow')}</button>
          <button class="dFeatSave" data-action="save" data-id="${fi}" aria-pressed="${featSaved}" aria-label="Bookmark ${feat.title}">${icon('save',featSaved)}</button>
        </div>
      </div>
      <div class="dFeatMedia">${photo(feat)}<div class="dFeatNav">
        <button data-desk="featPrev" aria-label="Previous featured event">${icon('back')}</button>
        <button data-desk="featNext" aria-label="Next featured event">${icon('next')}</button>
      </div></div>
    </section>
    <div class="dPills" role="tablist" aria-label="Event categories">${cats.map(c =>
      `<button class="dPill ${state.category===c?'active':''}" data-desk="cat" data-value="${c}">${c}</button>`).join('')}</div>
    ${items.length ? `<div class="dGrid">${items.map(EventCard).join('')}</div>`
      : EmptyState('search', 'No matching events', 'Try clearing your search or choosing another category.', 'Reset Filters', 'clear')}
  `, 'dScroll');
}

function desktopSaved(){
  const items = filterListings(data.saved, deskState.savedQuery);
  return DesktopNavbar() + content(`
    <div class="dHead">
      <div><h1>Saved Events <span class="dHeadCount">${data.saved.length}</span></h1>
        <div class="dHeadSub">Events you bookmarked for quick booking</div></div>
      ${data.saved.length ? `<div class="dControls">
        <label class="dSearch">${icon('search')}<input type="search" id="dSearchSaved" placeholder="Search saved events..." value="${escapeHTML(deskState.savedQuery)}"></label>
        <select class="dSelect" id="dSortSaved" aria-label="Sort saved events">
          <option value="featured" ${deskState.sort==='featured'?'selected':''}>Sort: Recently Saved</option>
          <option value="price-asc" ${deskState.sort==='price-asc'?'selected':''}>Price: Low to High</option>
          <option value="price-desc" ${deskState.sort==='price-desc'?'selected':''}>Price: High to Low</option>
        </select>
      </div>` : ''}
    </div>
    ${!data.saved.length
      ? EmptyState('save', 'No saved events yet', 'Bookmark events you want to attend and they will appear here.', 'Explore Events', 'home')
      : items.length ? `<div class="dGrid">${items.map(EventCard).join('')}</div>`
      : EmptyState('search', 'No saved events match', 'Try a different search term.', 'Clear Search', 'saved')}
  `, 'dScroll');
}

function TicketCard(t, idx){
  const ev = t._api ? { title: t._api.eventTitle, date: t._api.date, time: t._api.time, location: t._api.location, img: t._api.eventImg } : (listings[t.event] || {});
  const p = getProfile();
  const paySt = String(t._api?.paymentStatus || 'Confirmed').toLowerCase();
  const bSt = String(t._api?.bookingStatus || '').toLowerCase();
  const status = bSt === 'cancelled' ? 'cancelled' : bSt === 'used' || t._api?._raw?.checkedIn ? 'used' : bSt === 'expired' ? 'expired' : paySt === 'pending' ? 'pending' : 'confirmed';
  const ticketName = t._api?.ticketName || 'Ticket';
  const strip = /vip/i.test(ticketName) ? 'VIP ACCESS' : /early/i.test(ticketName) ? 'EARLY BIRD' : /premium/i.test(ticketName) ? 'PREMIUM PASS' : 'GENERAL ACCESS';
  const shortVenue = (ev.location || 'Venue TBA').split(',').slice(0, 2).join(', ');
  const venueHead = (ev.location || '').split(',')[0] || '';
  const shortId = t._api?._raw?.passNumber || String(t.id || '').length <= 10 ? t.id : String(t.id).slice(-7).toUpperCase();
  const icoClock = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
  const icoUsers = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
  const icoMail = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>`;
  const cancelSvg = `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#E11D48" stroke-width="1.8" stroke-linecap="round"><path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4z"/><path d="m10 10 4 4m0-4-4 4"/></svg>`;
  const waves = `<svg class="mtk-waves" viewBox="0 0 220 140" preserveAspectRatio="none" aria-hidden="true"><path d="M20 140C70 80 140 110 220 20M50 140C105 90 155 120 220 45M85 140C135 100 175 125 220 70" fill="none" stroke="#fff" stroke-width="1.5"/></svg>`;
  const boxHTML = status === 'confirmed'
    ? `<button type="button" class="mtk-box qr" data-action="receipt" data-id="${idx}" aria-label="View ticket QR">${passQR(t,82)}</button>`
    : status === 'cancelled' ? `<div class="mtk-box cancelled">${cancelSvg}<span>Cancelled</span></div>`
    : status === 'pending' ? `<div class="mtk-box pending">${icoClock}<span>Pending</span></div>`
    : status === 'used' ? `<div class="mtk-box used">${icon('check')}<span>Used</span></div>`
    : `<div class="mtk-box expired">${icon('ticket')}<span>Expired</span></div>`;

  return `<article class="mtk-card">
    <div class="mtk-head">
      ${waves}
      <img class="mtk-img" src="${escapeHTML(ev.img || 'img/crowd.jpg')}" alt="${escapeHTML(ev.title || 'Event')}" loading="lazy" onerror="this.src='img/crowd.jpg'">
      <div class="mtk-htext"><h3>${escapeHTML(ev.title || 'Event Ticket')}</h3><p>${escapeHTML(venueHead)}</p></div>
    </div>
    <div class="mtk-body">
      <div class="mtk-item">${icon('pin')}<div><span>Venue</span><b>${escapeHTML(shortVenue)}</b></div></div>
      <div class="mtk-item">${icon('calendar')}<div><span>Date</span><b>${escapeHTML(ev.date || 'TBA')}</b></div></div>
      <div class="mtk-item">${icoClock}<div><span>Time</span><b>${escapeHTML(ev.time || 'TBA')}</b></div></div>
      <div class="mtk-item">${icoUsers}<div><span>Admission</span><b>${escapeHTML(t._api ? '1 seat' : ticketCount(t.qty))}</b></div></div>
      <div class="mtk-item">${icoMail}<div><span>Email</span><b>${escapeHTML(p.email || '—')}</b></div></div>
      <div class="mtk-item">${icon('ticket')}<div><span>Ticket type</span><b>${escapeHTML(ticketName)}</b></div></div>
    </div>
    <div class="mtk-perf" aria-hidden="true"><i></i><i></i></div>
    <div class="mtk-stub">
      ${boxHTML}
      <div class="mtk-holder"><b>${escapeHTML(t._api?._raw?.participantName || p.name || 'Attendee')}</b><small title="#${escapeHTML(t.id)}">#${escapeHTML(shortId)}</small>${t._api?'<small>Booking #'+escapeHTML(t._api.bookingId.slice(-7).toUpperCase())+'</small>':''}</div>
      <div class="mtk-strip"><span>${escapeHTML(strip)}</span></div>
    </div>
  </article>`;
}

function desktopTickets(){
  const now = Date.now();
  const withStatus = data.tickets.map((t, idx) => ({ t, idx, past: Date.parse(listings[t.event].date) < now }));
  const filtered = withStatus.filter(x => deskState.ticketTab === 'all' || (deskState.ticketTab === 'past' ? x.past : !x.past));
  return DesktopNavbar() + content(`
    <div class="dHead">
      <div><h1>My Tickets <span class="dHeadCount">${data.tickets.length}</span></h1>
        <div class="dHeadSub">Your digital passes and payment receipts</div></div>
      <div class="dSeg" role="tablist" aria-label="Ticket status">
        ${[['all','All'],['upcoming','Upcoming'],['past','Past']].map(([id,lbl]) =>
          `<button class="${deskState.ticketTab===id?'active':''}" data-desk="ticketTab" data-value="${id}">${lbl}</button>`).join('')}
      </div>
    </div>
    ${!data.tickets.length
      ? EmptyState('ticket', 'No tickets yet', 'Book an event to receive your digital pass and e-receipt.', 'Explore Events', 'home')
      : filtered.length ? `<div class="mtk-grid">${filtered.map(x => TicketCard(x.t, x.idx)).join('')}</div>`
      : EmptyState('ticket', 'No tickets in this tab', 'Switch tabs or explore upcoming events.', 'View All Tickets', 'tickets')}
  `, 'dScroll');
}

function desktopProfile(){
  const p = getProfile(), prefs = getPrefs(), tab = deskState.profileTab;
  const sideTabs = [['info','user','Personal Information'],['payments','card','Payment Methods'],['prefs','bell','Notifications'],['privacy','check','Privacy & Terms']];
  let panel = '';
  if(tab === 'info'){
    panel = deskState.edit ? `
      <div class="dPanelHead"><h2>Edit Profile</h2></div>
      <form id="dProfileForm" class="dEditForm" novalidate>
        ${deskState.err ? `<div class="dErr">${deskState.err}</div>` : ''}
        <div class="dEditField"><label for="pName">Full Name</label><input id="pName" required value="${escapeHTML(p.name)}"></div>
        <div class="dEditField"><label for="pEmail">Email Address</label><input id="pEmail" type="email" required value="${escapeHTML(p.email)}"></div>
        <div class="dEditField"><label for="pPhone">Phone Number</label><input id="pPhone" required value="${escapeHTML(p.phone)}"></div>
        <div class="dEditField"><label for="pLoc">Location</label><input id="pLoc" required value="${escapeHTML(p.location)}"></div>
        <div class="dEditField"><label for="pAvatar">Profile Image</label><input id="pAvatar" type="file" accept="image/*"></div>
        <div class="dEditActions">
          <button type="button" class="dGhost dBookBtn" style="background:#efeff2;color:var(--ink)" data-desk="cancelEdit">Cancel</button>
          <button type="submit" class="dBookBtn">Save Changes</button>
        </div>
      </form>` : `
      <div class="dPanelHead"><h2>Personal Information</h2><button class="dBookBtn" data-desk="startEdit">Edit Profile</button></div>
      <div class="dInfoGrid">
        <div class="dInfoItem"><span>Full Name</span><b>${escapeHTML(p.name)}</b></div>
        <div class="dInfoItem"><span>Email Address</span><b>${escapeHTML(p.email)}</b></div>
        <div class="dInfoItem"><span>Phone Number</span><b>${escapeHTML(p.phone)}</b></div>
        <div class="dInfoItem"><span>Location</span><b>${escapeHTML(p.location)}</b></div>
        <div class="dInfoItem"><span>Member Since</span><b>${escapeHTML(p.since)}</b></div>
        <div class="dInfoItem"><span>Saved &amp; Booked</span><b>${data.saved.length} saved · ${data.tickets.length} tickets</b></div>
      </div>`;
  } else if(tab === 'payments'){
    const cards = [...methods.map((m,i)=>({label:m,badge:['b','N','U','●●','V'][i]})), ...data.cards.map(c=>({label:`${methods[c.method]} •• ${c.last}`,badge:c.method===4?'V':'●●'}))];
    panel = `<div class="dPanelHead"><h2>Payment Methods</h2><button class="dBookBtn" data-action="addCard">Add Card</button></div>
      <div class="dInfoGrid">${cards.map(c => `<div class="dInfoItem"><span>Available Method</span><b>${c.label}</b></div>`).join('')}</div>`;
  } else if(tab === 'prefs'){
    panel = `<div class="dPanelHead"><h2>Notifications</h2></div>
      <label class="dPrefRow"><div><b>Event Reminders</b><small>Get notified before your booked events start</small></div><input type="checkbox" data-pref="reminders" ${prefs.reminders?'checked':''}></label>
      <label class="dPrefRow"><div><b>Split Bill Alerts</b><small>Updates when friends pay their share</small></div><input type="checkbox" data-pref="splits" ${prefs.splits?'checked':''}></label>
      <label class="dPrefRow"><div><b>Featured Event Updates</b><small>Curated local events in ${escapeHTML(p.location)}</small></div><input type="checkbox" data-pref="updates" ${prefs.updates?'checked':''}></label>`;
  } else {
    panel = `<div class="dPanelHead"><h2>Privacy &amp; Terms</h2></div>
      <p>Sample bookings, saved events, cards, and profile edits stay in this browser tab via <code>sessionStorage</code>. No real account or payment is processed.</p>`;
  }
  return DesktopNavbar() + content(`
    <div class="dHead"><div><h1>Account &amp; Profile</h1><div class="dHeadSub">Manage your personal details, payments, and preferences</div></div></div>
    <div class="dProfile">
      <aside class="dSide">
        <div class="dSideUser">${dAvatar(p.avatar, p.name)}<h3>${escapeHTML(p.name||'Attendee')}</h3><small>${escapeHTML(p.email)}</small></div>
        <nav class="dSideNav" aria-label="Account sections">${sideTabs.map(([id,ic,lbl]) =>
          `<button data-desk="profileTab" data-value="${id}" aria-current="${tab===id?'true':'false'}">${icon(ic)} ${lbl}</button>`).join('')}</nav>
        <button class="dSideOut" data-action="logout">Log out</button>
      </aside>
      <section class="dPanel">${panel}</section>
    </div>
  `, 'dScroll');
}

function desktopDetails(){
  const ev = current(), sv = isSaved(state.event), totals = calcTierTotals(ev);
  return DesktopNavbar() + content(`
    <button class="dBackBtn" data-action="back">${icon('back')} Back</button>
    <div class="dDetails">
      <div class="dDetMain">
        <div class="dCardMedia">${photo(ev)}<span class="dCardCat">${ev.category}</span>
          <button class="dCardPin" data-action="save" data-id="${state.event}" aria-pressed="${sv}">${icon('save',sv)}</button></div>
        <h1>${ev.title}</h1>
        <p>${ev.text}</p>
        <div class="dCardInfo">
          <span>${icon('calendar')} ${ev.date} · ${ev.time} · ${ev.going || 12} Going</span>
          <span>${icon('pin')} ${ev.location}</span>
        </div>
        <div class="host">${avatar(ev.face)}<div><small>Organizer</small>${ev.host}</div>${act('host','Message','chip')}</div>
      </div>
      <aside class="dDetSide">
        <h3>Select Tickets</h3>
        ${tierListHTML(ev)}
        <div class="buyRow"><div aria-live="polite"><strong id="price">${money(totals.payable)}</strong>
          <small id="feeSummary">${totals.fee ? `Subtotal ${money(totals.subtotal)} + ${money(totals.fee)} fee` : 'Total amount'}</small></div>${act('buy','Buy ticket','primary accent',totals.count===0?'disabled':'')}</div>
      </aside>
    </div>
  `, 'dScroll');
}

const hashMap = { '#/discover':'home', '#/my-zone':'zone', '#/live-events':'live', '#/host-event':'hostEvent', '#/saved':'saved', '#/tickets':'tickets', '#/profile':'profile' };
const revHash = { home:'#/discover', zone:'#/my-zone', live:'#/live-events', hostEvent:'#/host-event', saved:'#/saved', tickets:'#/tickets', profile:'#/profile' };
if(Array.isArray(data.hosted)) data.hosted.forEach(ev => { if(!listings.some(x => x.title===ev.title && x.date===ev.date)) listings.unshift(ev); });

function desktopZone(){
  const p = getProfile(), vibes = ['For You','Weekend Picks','Tech & Esports','Nightlife & Gala'];
  const who = p.name ? p.name.split(' ')[0] : 'you';
  const vibeMap = {
    'For You':[4,0,6,1,3,9],
    'Weekend Picks':[6,4,5,7,0,9],
    'Tech & Esports':[3,1,8,0,4,5],
    'Nightlife & Gala':[9,2,4,5,6,0]
  };
  const order = (vibeMap[deskState.zoneVibe] || [0,1,2,3,4,5]).filter(i => listings[i]);
  const topIdx = order[0], top = listings[topIdx], topSaved = isSaved(topIdx);
  const rest = order.slice(1);
  return DesktopNavbar() + content(`
    <div class="dHead">
      <div><h1>Your Zone Recommendations</h1>
        <div class="dHeadSub">${icon('pin')} Curated for ${escapeHTML(who)} in ${escapeHTML(p.location)}</div></div>
      <div class="dPills" style="margin:0">${vibes.map(v =>
        `<button class="dPill ${deskState.zoneVibe===v?'active':''}" data-desk="zoneVibe" data-value="${v}">${v}</button>`).join('')}</div>
    </div>
    <article class="dZoneSpot">
      <div class="dZoneMedia">${photo(top)}<span class="dCardCat">${top.category}</span></div>
      <div class="dZoneInfo">
        <span class="dTicketStatus">98% Match · Top Pick for You</span>
        <h2>${top.title}</h2>
        <p>${top.text}</p>
        <div class="dCardInfo">
          <span>${icon('calendar')} ${top.date} · ${top.time}</span>
          <span>${icon('pin')} ${top.location}</span>
        </div>
        <div class="dZoneFoot">
          <div class="dZoneHost">${avatar(top.face)}<div><small>Hosted by</small><b>${top.host}</b></div></div>
          <div class="dFeatAct">
            <button class="dCardPin" style="position:static" data-action="save" data-id="${topIdx}" aria-pressed="${topSaved}">${icon('save',topSaved)}</button>
            <button class="dBookBtn" data-action="event" data-id="${topIdx}">Book ${money(top.price)} ${icon('arrow')}</button>
          </div>
        </div>
      </div>
    </article>
    <h3 class="dZoneSub">More Recommended Near You</h3>
    <div class="dRecGrid">${rest.map(i => {
      const ev = listings[i], sv = isSaved(i);
      return `<article class="dRecCard">
        ${photo(ev)}
        <div class="dRecBody">
          <div class="dRecTop"><span class="dRecCat">${ev.category}</span>
            <button class="dCardPin" style="position:static;width:30px;height:30px" data-action="save" data-id="${i}" aria-pressed="${sv}">${icon('save',sv)}</button></div>
          <h3>${ev.title}</h3>
          <small>${ev.date} · ${ev.location}</small>
          <div class="dRecFoot"><b>${money(ev.price)}</b><button class="dBookBtn" data-action="event" data-id="${i}">View ${icon('arrow')}</button></div>
        </div>
      </article>`;
    }).join('')}</div>
  `, 'dScroll');
}

function desktopLive(){
  const liveIds = listings.map((_,i)=>i).filter(i => listings[i].live);
  return DesktopNavbar() + content(`
    <div class="dHead">
      <div><h1>Live Events <span class="dHeadCount">${liveIds.length}</span></h1>
        <div class="dHeadSub"><i class="dLiveDot" aria-hidden="true"></i> Happening right now &amp; active streams</div></div>
    </div>
    <div class="dGrid">${liveIds.map(EventCard).join('')}</div>
  `, 'dScroll');
}

function desktopHost(){
  return DesktopNavbar() + content(`
    <div class="dEmpty" style="margin-top:24px;padding:64px 24px">
      <span class="dTicketStatus">${icon('calendar')} Coming Soon</span>
      <h1>Host Events on hype</h1>
      <p>Organizer tools for publishing events, managing guest lists, and tracking split payouts are launching soon.</p>
      <div style="display:flex;gap:10px;margin-top:6px;flex-wrap:wrap;justify-content:center">
        <button class="dBookBtn" data-action="home">Explore Events ${icon('arrow')}</button>
        <button class="dBookBtn" style="background:#efeff2;color:var(--ink)" data-desk="notifyHost">Notify Me</button>
      </div>
    </div>
  `, 'dScroll');
}
function syncHash(page){
  const h = revHash[page];
  if(h && location.hash !== h) history.replaceState(null, '', h);
}
booking.addEventListener('close', () => {
  if(hashMap[location.hash]) history.replaceState(null, '', location.pathname + location.search);
});

booking.addEventListener('click', e => {
  const d = e.target.closest('[data-desk]');
  if(!d) return;
  const act = d.dataset.desk, val = d.dataset.value;
  if(act === 'featPrev'){ deskState.featured--; show('home','none'); }
  else if(act === 'featNext'){ deskState.featured++; show('home','none'); }
  else if(act === 'cat'){ state.category = val; show('home','none'); }
  else if(act === 'zoneVibe'){ deskState.zoneVibe = val; show('zone','none'); }
  else if(act === 'ticketTab'){ deskState.ticketTab = val; show('tickets','none'); }
  else if(act === 'dlTicket'){ const t = data.tickets[Number(d.dataset.id)]; if(t) downloadTicket(t); }
  else if(act === 'profileTab'){ deskState.profileTab = val; deskState.edit = false; deskState.err = ''; show('profile','none'); }
  else if(act === 'startEdit'){ deskState.edit = true; deskState.err = ''; show('profile','none'); }
  else if(act === 'cancelEdit'){ deskState.edit = false; deskState.err = ''; show('profile','none'); }
  else if(act === 'notifyHost'){ popup('Host Event Updates', '<p>Thanks! We’ll notify you when organizer tools launch on hype.</p>' + '<button class="primary" data-action="dismiss">Got it</button>'); }
});

booking.addEventListener('input', e => {
  const el = e.target;
  if(el.id === 'dSearchDiscover'){ state.query = el.value; const pos = el.selectionStart; show('home','none'); const inp = $('#dSearchDiscover'); if(inp){ inp.focus(); inp.setSelectionRange(pos,pos); } }
  if(el.id === 'dSearchSaved'){ deskState.savedQuery = el.value; const pos = el.selectionStart; show('saved','none'); const inp = $('#dSearchSaved'); if(inp){ inp.focus(); inp.setSelectionRange(pos,pos); } }
});

booking.addEventListener('change', e => {
  const el = e.target;
  if(el.id === 'dSortDiscover' || el.id === 'dSortSaved'){ deskState.sort = el.value; show(state.page,'none'); }
  if(el.hasAttribute('data-pref')){
    data.prefs = Object.assign(getPrefs(), { [el.dataset.pref]: el.checked });
    save();
  }
  if(el.id === 'pAvatar' && el.files?.[0]){
    const r = new FileReader();
    r.onload = () => { data.profile = Object.assign(getProfile(), { avatar: r.result }); save(); show('profile','none'); };
    r.readAsDataURL(el.files[0]);
  }
});

booking.addEventListener('submit', e => {
  if(e.target.id === 'dHostForm'){
    e.preventDefault();
    const title = $('#hTitle').value.trim(), category = $('#hCat').value.trim(), date = $('#hDate').value.trim(),
      time = $('#hTime').value.trim(), location = $('#hLoc').value.trim(),
      price = Number($('#hPrice').value), vip = Number($('#hVip').value), text = $('#hText').value.trim();
    if(!title || !category || !date || !time || !location || !price || !vip || !text){
      deskState.err = 'Please fill in all event details.';
      show('hostEvent','none');
      return;
    }
    const ev = { title, art:'concert', price, vip, host:getProfile().name, face:1, location, date, time, category, text, live:true };
    listings.unshift(ev);
    data.hosted = [ev, ...(data.hosted || [])];
    deskState.err = '';
    save();
    show('home','root');
    return;
  }
  if(e.target.id !== 'dProfileForm') return;
  e.preventDefault();
  const name = $('#pName').value.trim(), email = $('#pEmail').value.trim(), phone = $('#pPhone').value.trim(), loc = $('#pLoc').value.trim();
  if(!name || !email.includes('@') || !phone || !loc){
    deskState.err = 'Please fill in a valid name, email, phone number, and location.';
    show('profile','none');
    return;
  }
  data.profile = Object.assign(getProfile(), { name, email, phone, location: loc });
  deskState.edit = false; deskState.err = '';
  save();
  show('profile','none');
});

let lastDesk = isDesktop();
window.addEventListener('resize', () => {
  const now = isDesktop();
  if(now !== lastDesk){ lastDesk = now; if(booking.open && ['home','saved','tickets','profile'].includes(state.page)) show(state.page,'none'); }
});

function routeFromHash(){
  if(location.hash === '#/login'){ window.InstantAuth?.openAuthPage('login', { preserveIntent: true }); return; }
  if(location.hash === '#/signup'){ window.InstantAuth?.openAuthPage('signup', { preserveIntent: true }); return; }
  const target = hashMap[location.hash];
  if(!target) return;
  const protectedPages = ['saved','tickets','profile'];
  const isAuthed = Boolean(window.InstantApiClient?.getSession()?.authenticated);
  if(protectedPages.includes(target) && !isAuthed){
    const hasHint = (() => { try { return localStorage.getItem('instant-session-hint') === '1'; } catch { return false; } })();
    if(!hasHint){ window.InstantAuth?.openAuthPage('login', { returnTo: target }); return; }
  }
  data.loggedIn = isAuthed;
  if(!booking.open) booking.showModal();
  show(target, 'root');
}
window.addEventListener('hashchange', routeFromHash);
routeFromHash();

