// This is a local sample account. No passwords, card numbers or contacts are collected.
const booking = $('#booking'), view = $('#view'), sheet = $('#sheet');
const me = ['Guest',1];
const data = {loggedIn:false,saved:[],tickets:[],cards:[]};
try {
  const saved = JSON.parse(sessionStorage.getItem('instant-demo-v3'));
  if(saved && Array.isArray(saved.cards)) data.cards = saved.cards;
} catch { /* Embedded browsers can disable session storage. */ }
function save(){
  try {sessionStorage.setItem('instant-demo-v3',JSON.stringify(data));} catch { /* Keep the tab usable. */ }
  $('.login').textContent = data.loggedIn ? 'Events' : 'Log in';
  if(typeof renderSavedSection === 'function') renderSavedSection();
  if(typeof renderTicketSection === 'function') renderTicketSection();
}
let savedTab = 'all', savedExpanded = false, lastSeLim = 0;
function seLimit(){ return window.innerWidth < 768 ? 3 : window.innerWidth < 1024 ? 4 : 6; }
window.addEventListener('resize', () => { const lim = seLimit(); if(lim !== lastSeLim){ lastSeLim = lim; renderSavedSection(); } });
function renderSavedSection(){
  const grid = $('#savedGrid'), count = $('#savedCount'), moreWrap = $('#savedMoreWrap');
  if(!grid) return;
  count.textContent = data.saved.length;
  const allItems = savedTab === 'saved' ? data.saved : listings.map((_,i)=>i);
  const limit = seLimit(), visible = savedExpanded ? allItems : allItems.slice(0, limit);
  if(!allItems.length){
    grid.innerHTML = `<div class="se-empty"><svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="#FF246B" stroke-width="1.8"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg><p>No saved events yet. Tap the heart on any event to keep it ready.</p><button class="black" data-saved-tab="all">Explore Events</button></div>`;
    if(moreWrap) moreWrap.innerHTML = '';
    return;
  }
  const clock = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
  const heart = on => `<svg viewBox="0 0 24 24" width="20" height="20" fill="${on?'#FF246B':'none'}" stroke="${on?'#FF246B':'#111'}" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
  const catIco = cat => /tech|hack|ai|esport/i.test(cat)
    ? `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 1v3m6-3v3M9 20v3m6-3v3M1 9h3m-3 6h3m16-6h3m-3 6h3"/></svg>`
    : `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
  const fallbacks = { Concert:'img/summer-fest.jpg', Music:'img/jazz.jpg', Esports:'img/esports.jpg', Hackathon:'img/college-org.jpg', Comedy:'img/comedy.jpg' };
  grid.classList.toggle('has-3', visible.length >= 3);
  grid.innerHTML = visible.map(i => {
    const ev = listings[i], saved = isSaved(i);
    const [day='16', mon='JAN'] = (ev.date||'').split(' ');
    const src = ev.img || fallbacks[ev.category] || 'img/crowd.jpg';
    const priceHTML = ev.price === 0 ? '<strong>Free</strong>' : `<strong>${money(ev.price)}</strong><span> / person</span>`;
    return `<article class="se-card">
      <div class="se-img">
        <img src="${src}" alt="${escapeHTML(ev.title)}" loading="lazy" onerror="this.src='img/crowd.jpg'">
        <div class="se-date"><b>${day}</b><span>${mon}</span></div>
        <button class="se-fav" data-save-toggle="${i}" aria-pressed="${saved}" aria-label="${saved?'Remove':'Save'} ${escapeHTML(ev.title)}">${heart(saved)}</button>
        <span class="se-cat">${catIco(ev.category)} ${escapeHTML(ev.category || 'Event')}</span>
      </div>
      <div class="se-info">
        <h3>${escapeHTML(ev.title)}</h3>
        <div class="se-meta"><span>${clock} ${escapeHTML(ev.time || 'TBA')}</span><span class="se-sep" aria-hidden="true">|</span><span>${icon('pin')} ${escapeHTML(ev.location)}</span></div>
      </div>
      <div class="se-perf" aria-hidden="true"></div>
      <div class="se-foot">
        <div class="se-price">${priceHTML}</div>
        <button class="se-book" data-open-event="${i}">${icon('ticket')} Book now</button>
      </div>
    </article>`;
  }).join('');
  if(moreWrap){
    const rem = allItems.length - limit;
    moreWrap.innerHTML = rem > 0 ? `<button class="se-more" data-saved-more aria-expanded="${savedExpanded}">${savedExpanded?'Show less':`Show ${rem} more events`} <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg></button>` : '';
  }
}
document.addEventListener('click', e => {
  const more = e.target.closest('[data-saved-more]');
  if(more){ savedExpanded = !savedExpanded; renderSavedSection(); return; }
  const tab = e.target.closest('[data-saved-tab]');
  if(tab){
    savedTab = tab.dataset.savedTab; savedExpanded = false;
    all('.se-tabs button').forEach(b => {
      const on = b.dataset.savedTab === savedTab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    renderSavedSection();
    return;
  }
  const pin = e.target.closest('[data-save-toggle]');
  if(pin){
    const id = Number(pin.dataset.saveToggle);
    data.saved = isSaved(id) ? data.saved.filter(x => x !== id) : [id, ...data.saved];
    save();
    return;
  }
  const openBtn = e.target.closest('[data-open-event]');
  if(openBtn){
    const idx = Number(openBtn.dataset.openEvent), ev = listings[idx];
    if(!ev) return;
    (async () => {
      const api = window.InstantApiClient;
      if(api?.getSession()?.status === 'checking' && window.InstantIntegration?.waitForInit){
        await window.InstantIntegration.waitForInit();
      }
      if(api?.getSession()?.status === 'checking'){
        window.InstantIntegration?.toast('Reconnecting to your account. Please try again shortly.');
        return;
      }
      if(!api?.getSession()?.authenticated){
        window.InstantAuth?.setPendingBooking(ev);
        window.InstantAuth?.openAuthPage('login', { isBookingIntent: true });
        return;
      }
      openApp({currentTarget: openBtn});
      openEvent(idx);
    })();
    return;
  }
  const dlBtn = e.target.closest('[data-download-ticket]');
  if(dlBtn){
    const t = data.tickets[Number(dlBtn.dataset.downloadTicket)];
    if(t) downloadTicket(t);
    return;
  }
  const viewBtn = e.target.closest('[data-view-ticket]');
  if(viewBtn){
    const idx = Number(viewBtn.dataset.viewTicket);
    openApp({currentTarget: viewBtn});
    state.ticket = idx;
    show('receipt','root');
    return;
  }
  const copyBtn = e.target.closest('[data-copy-id]');
  if(copyBtn){
    const id = copyBtn.dataset.copyId;
    navigator.clipboard?.writeText(id).catch(()=>{});
    copyBtn.classList.add('copied');
    copyBtn.innerHTML = icon('check');
    const toast = $('#tktToast');
    if(toast){ toast.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(()=>toast.classList.remove('show'), 2000); }
    setTimeout(()=>{ copyBtn.classList.remove('copied'); copyBtn.innerHTML = icon('copy'); }, 2000);
    return;
  }
  const expBtn = e.target.closest('[data-expand-qr]');
  if(expBtn){
    const idx = Number(expBtn.dataset.expandQr), t = data.tickets[idx], ev = t && listings[t.event], m = $('#qrModal');
    if(!t || !m) return;
    m.innerHTML = `
      <div class="qrM-head"><div><h3 id="qrMTitle">${ev.title}</h3><small>${ev.date} · ${ev.time}</small></div>
        <button class="qrM-close" onclick="this.closest('dialog').close()" aria-label="Close QR modal">${icon('close')}</button></div>
      <div class="qrM-box">${passQR(t, 280)}</div>
      <div class="tkt-id-row" style="justify-content:center;margin-bottom:12px">
        <span class="tkt-id-val">${t.id}</span>
        <button class="tkt-copy" data-copy-id="${t.id}" aria-label="Copy ticket ID">${icon('copy')}</button>
      </div>
      <div class="qrM-meta"><div>Admission<b>${ticketCount(t.qty)}</b></div><div>Venue<b>${ev.location}</b></div></div>
      <div class="tkt-actions">
        <button class="tkt-btn-ghost" onclick="this.closest('dialog').close()">Close</button>
        <button class="tkt-btn-dark" data-download-ticket="${idx}">Download SVG</button>
      </div>`;
    m.showModal();
  }
});
$('#qrModal')?.addEventListener('click', e => { if(e.target === e.currentTarget) e.currentTarget.close(); });
function renderTicketSection(){
  const grid = $('#ticketGrid');
  if(!grid) return;
  if(!data.tickets.length){
    grid.innerHTML = `<div class="savedEmpty">${icon('ticket')}<p>No tickets booked yet. Pick an event to get your instant e-ticket.</p><button class="black" data-enter>Book an event</button></div>`;
    return;
  }
  const expandIco = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-6 6M3 21l6-6"/></svg>`;
  const dlIco = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>`;
  const rcptIco = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6M9 16h4"/></svg>`;
  const waves = `<svg class="tkt-waves" viewBox="0 0 220 140" preserveAspectRatio="none" aria-hidden="true"><path d="M20 140C70 80 140 110 220 20M50 140C105 90 155 120 220 45M85 140C135 100 175 125 220 70" fill="none" stroke="#FFB5CD" stroke-width="1.4"/></svg>`;
  grid.innerHTML = data.tickets.map((t,i) => {
    const ev = t._api ? { title: t._api.eventTitle, date: t._api.date, time: t._api.time, location: t._api.location, img: t._api.eventImg, art:'concert' } : listings[t.event];
    if(!ev) return '';
    const isPending = t._api && String(t._api.paymentStatus).toLowerCase() === 'pending';
    const splitLabel = t.shares.length > 1 ? `Split · ${t.shares.length} people` : 'Single payment';
    const badgeText = t._api?._raw?.checkedIn ? 'Checked in' : t._api?.bookingStatus==='expired'?'Expired': isPending ? 'Payment Pending' : `Confirmed · ${splitLabel}`;
    const qrSvg = isPending ? '<div style="font-size:.7rem;font-weight:600;color:#9a3412;text-align:center;padding:8px">Payment Pending</div>' : (typeof ticketQR === 'function' ? passQR(t, 98) : ticketBars(t.id));
    return `<article class="tkt-card">
      <div class="tkt-top">
        ${photo(ev)}
        <div>
          <span class="tkt-badge" ${isPending?'style="background:#fff7ed;color:#c2410c"':''}>${icon('ticket')} ${badgeText}</span>
          <h3>${ev.title}</h3>
          <div class="tkt-sub"><span>${icon('calendar')} ${ev.date} · ${ev.time}</span><span>${icon('pin')} ${ev.location}</span></div>
        </div>
      </div>
      <div class="tkt-meta">
        <div>Admission<b>${ticketCount(t.qty)}</b></div>
        <div>Your Share<b>${money(t.paid)} via ${methods[t.method]}</b></div>
      </div>
      <div class="tkt-qr-panel">
        ${waves}
        ${isPending ? `<div class="tkt-qr-box" style="cursor:default">${qrSvg}</div>` : `<button class="tkt-qr-box" data-expand-qr="${i}" aria-label="Expand QR code for ${ev.title}">${qrSvg}</button>`}
        <div class="tkt-perf" aria-hidden="true"></div>
        <div class="tkt-qr-info">
          <strong>${isPending ? 'Awaiting payment' : 'Scan at entry'}</strong>
          <span class="tkt-id-lbl">Ticket ID</span>
          <div class="tkt-id-row">
            <span class="tkt-id-val">${t.id}</span>
            <button class="tkt-copy" data-copy-id="${t.id}" aria-label="Copy ticket ID ${t.id}">${icon('copy')}</button>
          </div>
        </div>
        ${isPending ? '' : `<button class="tkt-expand" data-expand-qr="${i}" aria-label="Expand QR code">${expandIco}</button>`}
      </div>
      <div class="tkt-actions">
        <button class="tkt-btn-ghost" data-view-ticket="${i}">${rcptIco} View E-Receipt</button>
        <button class="tkt-btn-dark" data-download-ticket="${i}" ${isPending?'disabled':''}>${dlIco} Download SVG</button>
      </div>
    </article>`;
  }).join('');
}
const state = {page:'home',event:0,qty:[1,0],tierQty:{},selected:[],shares:[],method:3,category:'All',query:'',ticket:0,all:false};
let historyStack = [], lastFocus = null;
const current = () => listings[state.event];
const total = () => totalCost(state.event,state.qty);
const isSaved = i => data.saved.includes(i);
const escapeHTML = s => s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const photo = event => !event ? '<div class="poster concert"></div>' : (event.img ? `<div class="poster" role="img" aria-label="${escapeHTML(event.title)}" style="background-image:url('${escapeHTML(event.img)}');background-size:cover;background-position:center"></div>` : `<div class="poster ${event.art || 'concert'}" role="img" aria-label="${escapeHTML(event.title)}"></div>`);
save();
const act = (action,label,cls='primary',attrs='') => `<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const ico = (action,name,label,extra='') => act(action,icon(name),'iconBtn',`aria-label="${label}" ${extra}`);
const navButton = (action,name,label) => act(action,icon(name,action===state.page)+label,'',action===state.page?'aria-current="page"':'');
const topbar = (title,right='') => `<header class="appHead">${ico('back','back','Go back')}<h2>${title}</h2><div>${right}</div></header>`;
const content = (body,cls='') => `<div class="scroll ${cls}">${body}</div>`;
const bottom = body => `<div class="bottom">${body}</div>`;
const searchBox = (id,description,value='') => `<label class="searchBox">${icon('search')}<input type="search" autocomplete="off" aria-label="${description}" id="${id}" placeholder="Search" value="${escapeHTML(value)}"></label>`;
const navBar = () => `<div class="dock" role="navigation" aria-label="Events">
  ${navButton('home','home','Discover')}${navButton('saved','save','Saved')}
  ${act('quick','<img src="img/instant.svg" alt="">','quick','aria-label="Quick booking"')}
  ${navButton('tickets','ticket','Tickets')}${navButton('profile','user','Profile')}</div>`;
function saveButton(i){
  return act('save',icon('save',isSaved(i)),'saveBtn',
    `aria-label="${isSaved(i)?'Remove bookmark for':'Bookmark'} ${listings[i].title}" aria-pressed="${isSaved(i)}" data-id="${i}"`);
}
function eventCard(i){
  const event = listings[i];
  return `<div class="eventCard"><button data-action="event" data-id="${i}">${photo(event)}
    <span class="trend">${[0,3,4].map(avatar).join('')}${i===0?'12 Going':'8 Going'}</span>
    <span class="evLabel"><span class="dateChip">${event.date.slice(0,6)}</span>
      <span><b>${event.title}</b><small>${event.location}</small></span><strong>${money(event.price)}</strong>
    </span></button>${saveButton(i)}</div>`;
}
function eventLine(i){
  const event = listings[i];
  return `<button class="eventLine" data-action="event" data-id="${i}">
    <span><b>${event.title}</b><small>${event.date} · ${event.time}</small></span>
    <span><b>${money(event.price)}</b><small>${event.category}</small></span></button>`;
}
function results(){
  const matches = listings.map((event,i) => i).filter(i => {
    const event = listings[i];
    const text = [event.title,event.location,event.category,event.host].join(' ').toLowerCase();
    return (state.category === 'All' || event.category === state.category) && text.includes(state.query.toLowerCase().trim());
  });
  if(!matches.length) return `<div class="empty">No events match your search.${act('clear','Clear filters','textBtn')}</div>`;
  const heading = state.category !== 'All' ? state.category : state.all ? 'All Events' : 'Popular Event';
  return `<div class="sectionTitle">${heading} ${matches.length>1 ? act('all',state.all?'Show Less':'See All','textBtn'):''}</div>
    ${state.all ? matches.map(eventCard).join('') : eventCard(matches[0])}
    ${!state.all && matches.length>1 ? '<div class="sectionTitle">Upcoming Events</div>'+matches.slice(1).map(eventLine).join('') : ''}`;
}
function discover(){
  return `<div class="location"><div><small>Find events in</small>Kolkata, India</div>
    <span>${ico('messages','chat','Messages')}${ico('alerts','bell','Notifications')}</span></div>
    <div class="searchRow">${searchBox('findEvent','Search events',state.query)}
      ${act('filters',icon('filters'),'filterBtn',`aria-label="Filter events" aria-pressed="${state.category!=='All'}"`)}</div>
    ${content(results(),'eventResults')}${navBar()}`;
}
function tierListHTML(ev){
  const tiers = ev.tiers || [];
  if(!tiers.length) return '<p class="fine">Ticket tiers are currently unavailable for this event.</p>';
  return tiers.map((t, idx) => {
    const tid = t._id || String(idx);
    const q = Number(state.tierQty[tid] || 0);
    const avail = t.available != null ? Number(t.available) : 10;
    const priceLabel = Number(t.ticketPrice) === 0 ? 'Free' : money(Number(t.ticketPrice));
    const sub = avail > 0 ? `${avail} left${t.platformFee ? ` · +${money(t.platformFee)} fee` : ''}` : 'Sold out';
    return `<div class="quantity"><div><b>${escapeHTML(t.ticketName || 'Standard')}</b><small>${sub}</small>
      <strong>${priceLabel}</strong></div>
      ${ico('minus','minus','Remove '+(t.ticketName||'ticket'),`data-tier-id="${escapeHTML(tid)}" ${q<=0?'disabled':''}`)}
      <b data-tier-qty="${escapeHTML(tid)}">${q}</b>
      ${ico('plus','plus','Add '+(t.ticketName||'ticket'),`data-tier-id="${escapeHTML(tid)}" ${q>=avail||avail<=0?'disabled':''}`)}</div>`;
  }).join('');
}
function calcTierTotals(ev){
  const tiers = ev.tiers || [];
  let count = 0, subtotal = 0, fee = 0;
  tiers.forEach((t, idx) => {
    const q = Number(state.tierQty[t._id || String(idx)] || 0);
    if(q > 0){
      count += q;
      subtotal += Number(t.ticketPrice || 0) * q;
      fee += Number(t.platformFee || 0) * q;
    }
  });
  return { count, subtotal, fee, payable: subtotal + fee };
}
function details(){
  const event = current(), totals = calcTierTotals(event);
  return topbar('Event Details',saveButton(state.event)) + content(`
    ${photo(event)}<h3>${event.title}</h3><p>${event.text}</p>
    <div class="infoRow">${icon('calendar')} ${event.date} · ${event.time} <b>${event.going || 12} Going</b></div>
    <div class="infoRow pinkText">${icon('pin')} ${event.location}</div>
    <div class="host">${avatar(event.face)}<div><small>Organizer</small>${event.host}</div>${act('host','Message','chip')}</div>
    ${tierListHTML(event)}
    `, 'details') + bottom(`<div class="buyRow"><div aria-live="polite"><strong id="price">${money(totals.payable)}</strong>
      <small id="feeSummary">${totals.fee ? `Subtotal ${money(totals.subtotal)} + ${money(totals.fee)} fee` : 'Total amount'}</small></div>${act('buy','Buy ticket','primary accent',totals.count===0?'disabled':'')}</div>`);
}
function quantities(){
  const ev = current();
  if(!ev?.tiers?.length) return;
  if(!Object.keys(state.tierQty).length){
    const firstAvail = ev.tiers.find(t => (t.available == null || t.available > 0));
    if(firstAvail) state.tierQty[firstAvail._id || '0'] = 1;
  }
  ev.tiers.forEach((t, idx) => {
    const tid = t._id || String(idx), q = Number(state.tierQty[tid] || 0), avail = t.available != null ? Number(t.available) : 10;
    const qtyEl = $(`[data-tier-qty="${tid}"]`); if(qtyEl) qtyEl.textContent = q;
    const mBtn = $(`[data-action="minus"][data-tier-id="${tid}"]`); if(mBtn) mBtn.disabled = q <= 0;
    const pBtn = $(`[data-action="plus"][data-tier-id="${tid}"]`); if(pBtn) pBtn.disabled = q >= avail || avail <= 0;
  });
  const totals = calcTierTotals(ev);
  if($('#price')) $('#price').textContent = money(totals.payable);
  if($('#feeSummary')) $('#feeSummary').textContent = totals.fee ? `Subtotal ${money(totals.subtotal)} + ${money(totals.fee)} fee` : 'Total amount';
  if($('[data-action="buy"]')) $('[data-action="buy"]').disabled = totals.count === 0;
}
function listView(page){
  const tickets = page === 'tickets';
  const rows = tickets ? data.tickets.map((ticket,i) => {
    const event = listings[ticket.event];
    return act('receipt',`${photo(event)}<span>${event.title}<small>${event.date} · ${ticket._api ? escapeHTML(ticket.id) : ticketCount(ticket.qty)}</small></span>${icon('next')}`,'ticketLine',`data-id="${i}"`);
  }).join('') : data.saved.map(eventCard).join('');
  return topbar(tickets ? 'My Tickets' : 'Saved Events')+
    content(rows || `<div class="empty">${icon(tickets?'ticket':'save')}No ${tickets?'tickets':'saved events'} yet.${act('home','Discover events','textBtn')}</div>`)+navBar();
}
function profile(){
  if(!data.loggedIn){
    return topbar('Profile')+content(`<div class="accountPage"><h3>Guest Mode</h3><p>Log in to manage your tickets, saved events, and profile.</p><button class="primary accent" style="margin-top:16px" onclick="window.InstantAuth?.openAuthPage('login',{returnTo:'profile'})">Log in</button></div>`)+navBar();
  }
  const p = data.profile || {};
  return topbar('Profile')+content(`<div class="accountPage">${typeof dAvatar==='function'?dAvatar(p.avatar,p.name):''}<h3>${escapeHTML(p.name||'Attendee')}</h3><p>${escapeHTML(p.email||'')}</p></div>
    ${act('tickets','My Tickets '+icon('next'),'option')}${act('saved','Saved Events '+icon('next'),'option')}
    ${act('logout','Log out','primary')}<p class="fine">Signed in with your Instant account.</p>`)+navBar();
}
const pages = {home:discover,details,profile,saved:()=>listView('saved'),tickets:()=>listView('tickets')};
function show(name,mode='forward'){
  const scroll = $('.scroll',view)?.scrollTop || 0;
  let restore = 0;
  if(mode==='root') historyStack = [];
  else if(mode==='back'){
    const prev = historyStack.pop();
    name = prev?.name || 'home';
    restore = prev?.scroll || 0;
  }else if(mode==='forward') historyStack.push({name:state.page,scroll});
  closeSheet();
  state.page = name;
  const deskPages = {home:desktopDiscover,zone:desktopZone,live:desktopLive,hostEvent:desktopHost,saved:desktopSaved,tickets:desktopTickets,profile:desktopProfile,details:desktopDetails};
  const useDesk = typeof isDesktop === 'function' && isDesktop() && deskPages[name];
  booking.classList.toggle('isDesk', Boolean(useDesk));
  view.innerHTML = useDesk ? deskPages[name]() : pages[name]();
  if(name==='receipt') void displayAssignedPass(data.tickets[state.ticket],view.querySelector('[data-pass-design]'));
  if(useDesk && typeof syncHash === 'function') syncHash(name);
  if(name==='details') quantities();
  if(name==='partners') syncPartners();
  if(name==='split') syncShares();
  view.tabIndex = -1;
  view.focus({preventScroll:true});
  if(restore) $('.scroll',view).scrollTop = restore;
  if(canAnimate()){
    gsap.fromTo(view,{x:mode==='back'?-22:22,opacity:.38},{x:0,opacity:1,duration:.32,ease:'power2.out',overwrite:true});
    gsap.from(all('.scroll > *',view).slice(0,8),{y:10,opacity:.35,stagger:.028,duration:.28,ease:'power2.out'});
  }
}
function popup(title,html,closable=true){
  if(sheet.hidden) lastFocus = document.activeElement;
  view.inert = true;
  sheet.hidden = false;
  sheet.innerHTML = `<div class="drawer" role="dialog" aria-label="${title}">
    ${closable?ico('dismiss','close','Dismiss'):''}<h3>${title}</h3>${html}</div>`;
  $('button',sheet)?.focus({preventScroll:true});
  if(canAnimate()) gsap.from($('.drawer',sheet),{y:28,opacity:.38,duration:.28,ease:'power3.out'});
}
function closeSheet(){
  if(sheet.hidden) return;
  view.inert = false;
  sheet.hidden = true;
  sheet.innerHTML = '';
  if(lastFocus?.isConnected) lastFocus.focus({preventScroll:true});
}
function resetQuery(){Object.assign(state,{query:'',category:'All',all:false});}
function openEvent(i){
  Object.assign(state,{event:i,qty:[1,0],tierQty:{},selected:[],shares:[],method:3});
  show('details');
}
function openApp(e){
  data.loggedIn = Boolean(window.InstantApiClient?.getSession()?.authenticated);
  save();
  booking.showModal();
  resetQuery();
  show('home','root');
  if(e.currentTarget?.dataset?.enter==='featured') openEvent(0);
  if(canAnimate()) gsap.fromTo(booking,{scale:.96,opacity:.6},{scale:1,opacity:1,duration:.38,overwrite:true});
}
$('.system',booking).innerHTML = statusLine();
all('[data-enter]').forEach(el => el.onclick = openApp);
booking.oncancel = e => {
  if(sheet.hidden) return;
  e.preventDefault();
  if($('[data-action="dismiss"]',sheet)) closeSheet();
  else show('receipt','root');
};
booking.onclose = () => {closeSheet();view.innerHTML = '';};
const actions = {
  close:()=>booking.close(),dismiss:closeSheet,back:()=>show('home','back'),
  home:()=>{resetQuery();show('home','root');},
  zone:()=>show('zone','root'),live:()=>show('live','root'),hostEvent:()=>{deskState.err='';show('hostEvent','root');},
  saved:()=>show('saved','root'),tickets:()=>{show('tickets','root');void window.InstantIntegration?.loadUserBookings();},profile:()=>show('profile','root'),
  logout:()=>{data.loggedIn=false;save();booking.close();},
  all:()=>{state.all=!state.all;$('.eventResults').innerHTML=results();},
  clear:()=>{resetQuery();show('home','root');},
  filters:()=>popup('Filter events',['All',...listings.map(e=>e.category)].map(value=>
    act('category',value+(value===state.category?icon('check'):''),'option',`data-value="${value}"`)).join('')),
  category:(i,btn)=>{state.category=btn.dataset.value;show('home','root');},
  quick:()=>popup('Quick booking',listings.map((event,i)=>eventLine(i)).join('')),
  messages:()=>popup('Messages',`<p>Are you joining Convocation Fest this Saturday?</p>${eventLine(0)}`),
  alerts:()=>popup('Notifications',`<p>Your invitation to Convocation Fest is ready.</p>${eventLine(0)}`),
  host:()=>popup(current().host,`<p>Doors open 30 minutes before the event. Please bring your ticket.</p>${act('dismiss','Got it')}`),
  event:openEvent,
  save:(i,btn)=>{
    if(isSaved(i)) data.saved=data.saved.filter(id=>id!==i);
    else data.saved.unshift(i);
    save();
    if(booking.classList.contains('isDesk')) show(state.page,'none');
    else if(state.page==='saved') show('saved','root');
    else btn.outerHTML=saveButton(i);
  },
  plus:(i,btn)=>{ const tid=btn?.dataset?.tierId; if(tid){ state.tierQty[tid]=(state.tierQty[tid]||0)+1; quantities(); } },
  minus:(i,btn)=>{ const tid=btn?.dataset?.tierId; if(tid && state.tierQty[tid]>0){ state.tierQty[tid]--; quantities(); } },
  buy:()=>popup('Choose how to pay',act('partners','Split Bill','primary accent')+act('single','Single payment','primary light')),
  receipt:i=>{state.purchaseIds=null;state.ticket=i;show('receipt');}
};
booking.addEventListener('click', e => {
  if(e.target === booking) return booking.close();
  if(e.target === sheet && $('[data-action="dismiss"]',sheet)) return closeSheet();
  const btn = e.target.closest('[data-action]');
  if(btn && !btn.disabled) actions[btn.dataset.action]?.(Number(btn.dataset.id),btn);
});
booking.addEventListener('input', e => {
  if(e.target.id==='findEvent'){
    state.query=e.target.value;
    $('.eventResults').innerHTML=results();
    $('.eventResults').scrollTop=0;
  }
});

