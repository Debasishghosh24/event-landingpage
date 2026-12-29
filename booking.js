// This is a local sample account. No passwords, card numbers or contacts are collected.
const booking = $('#booking'), view = $('#view'), sheet = $('#sheet');
const me = ['Sarah Mo',1];
const data = {loggedIn:false,saved:[],tickets:[{event:0,qty:[1,1],total:3700,paid:1850,method:0,shares:[1850,1850],id:'221726345768'}],cards:[]};
try {
  const saved = JSON.parse(sessionStorage.getItem('instant-demo-v3'));
  if(saved) Object.assign(data,saved);
} catch { /* Embedded browsers can disable session storage. */ }
function save(){
  try {sessionStorage.setItem('instant-demo-v3',JSON.stringify(data));} catch { /* Keep the tab usable. */ }
  $('.login').textContent = data.loggedIn ? 'Events' : 'Log in';
  if(typeof renderSavedSection === 'function') renderSavedSection();
  if(typeof renderTicketSection === 'function') renderTicketSection();
}
let savedTab = 'all';
function renderSavedSection(){
  const grid = $('#savedGrid'), count = $('#savedCount');
  if(!grid) return;
  count.textContent = data.saved.length;
  const items = savedTab === 'saved' ? data.saved : listings.map((_,i)=>i);
  if(!items.length){
    grid.innerHTML = `<div class="savedEmpty">${icon('save')}<p>No saved events yet. Tap the bookmark icon on any event to keep it here.</p><button class="black" data-saved-tab="all">Browse all events</button></div>`;
    return;
  }
  grid.innerHTML = items.map(i => {
    const ev = listings[i], saved = isSaved(i);
    return `<article class="savedCard">
      <div class="savedMedia">
        ${photo(ev)}
        <span class="savedCat">${ev.category}</span>
        <button class="savedPin" data-save-toggle="${i}" aria-pressed="${saved}" aria-label="${saved?'Remove bookmark for':'Save'} ${ev.title}">${icon('save',saved)}</button>
      </div>
      <div class="savedMeta">
        <h3>${ev.title}</h3>
        <p>${ev.text}</p>
        <div class="savedInfo">
          <span>${icon('calendar')} ${ev.date} · ${ev.time}</span>
          <span>${icon('pin')} ${ev.location}</span>
        </div>
      </div>
      <div class="savedFoot">
        <div><strong>${money(ev.price)}</strong><small>per General ticket</small></div>
        <button class="black" data-open-event="${i}">Book Ticket ${icon('arrow')}</button>
      </div>
    </article>`;
  }).join('');
}
document.addEventListener('click', e => {
  const tab = e.target.closest('[data-saved-tab]');
  if(tab){
    savedTab = tab.dataset.savedTab;
    all('.savedTabs button').forEach(b => {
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
    const id = Number(openBtn.dataset.openEvent);
    openApp({currentTarget: openBtn});
    openEvent(id);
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
  }
});
function renderTicketSection(){
  const grid = $('#ticketGrid');
  if(!grid) return;
  if(!data.tickets.length){
    grid.innerHTML = `<div class="savedEmpty">${icon('ticket')}<p>No tickets booked yet. Pick an event to get your instant e-ticket.</p><button class="black" data-enter>Book an event</button></div>`;
    return;
  }
  grid.innerHTML = data.tickets.map((t,i) => {
    const ev = listings[t.event];
    const splitLabel = t.shares.length > 1 ? `Split · ${t.shares.length} people` : 'Single payment';
    return `<article class="ticketCard">
      <div class="ticketTop">
        ${photo(ev)}
        <div>
          <span class="ticketBadge">${icon('ticket')} Confirmed · ${splitLabel}</span>
          <h3>${ev.title}</h3>
          <div class="savedInfo"><span>${icon('calendar')} ${ev.date} · ${ev.time}</span><span>${icon('pin')} ${ev.location}</span></div>
        </div>
      </div>
      <div class="ticketMeta">
        <div>Admission<b>${ticketCount(t.qty)}</b></div>
        <div>Your Share<b>${money(t.paid)} via ${methods[t.method]}</b></div>
      </div>
      <div class="ticketStub">${ticketBars(t.id)}<small>${t.id}</small></div>
      <div class="ticketActions">
        <button class="ticketGhost" data-view-ticket="${i}">View E-Receipt</button>
        <button class="black" data-download-ticket="${i}">Download SVG ${icon('arrow')}</button>
      </div>
    </article>`;
  }).join('');
}
const state = {page:'home',event:0,qty:[1,0],selected:[],shares:[],method:3,category:'All',query:'',ticket:0,all:false};
let historyStack = [], lastFocus = null;
const current = () => listings[state.event];
const total = () => totalCost(state.event,state.qty);
const isSaved = i => data.saved.includes(i);
const escapeHTML = s => s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const photo = event => `<div class="poster ${event.art}" role="img" aria-label="${event.title}"></div>`;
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
function details(){
  const event = current();
  return topbar('Event Details',saveButton(state.event)) + content(`
    ${photo(event)}<h3>${event.title}</h3><p>${event.text}</p>
    <div class="infoRow">${icon('calendar')} ${event.date} · ${event.time} <b>${state.event===0?12:8} Going</b></div>
    <div class="infoRow pinkText">${icon('pin')} ${event.location}</div>
    <div class="host">${avatar(event.face)}<div><small>Organizer</small>${event.host}</div>${act('host','Message','chip')}</div>
    ${['General Ticket','VIP Ticket'].map((title,i)=>`<div class="quantity"><div><small>${title}</small>
      <strong>${money(i ? event.vip : event.price)}</strong></div>
      ${ico('minus','minus','Remove '+title,`data-id="${i}"`)}
      <b id="qty${i}">${state.qty[i]}</b>
      ${ico('plus','plus','Add '+title,`data-id="${i}"`)}</div>`).join('')}
    `, 'details') + bottom(`<div class="buyRow"><div aria-live="polite"><strong id="price">${money(total())}</strong>
      <small>Total amount</small></div>${act('buy','Buy ticket','primary accent')}</div>`);
}
function quantities(){
  state.qty.forEach((qty,i) => {
    $('#qty'+i).textContent = qty;
    $('[data-action="minus"][data-id="'+i+'"]').disabled = qty===0;
    $('[data-action="plus"][data-id="'+i+'"]').disabled = qty>=10;
  });
  $('#price').textContent = money(total());
  $('[data-action="buy"]').disabled = total()===0;
}
function listView(page){
  const tickets = page === 'tickets';
  const rows = tickets ? data.tickets.map((ticket,i) => {
    const event = listings[ticket.event];
    return act('receipt',`${photo(event)}<span>${event.title}<small>${event.date} · ${ticketCount(ticket.qty)}</small></span>${icon('next')}`,'ticketLine',`data-id="${i}"`);
  }).join('') : data.saved.map(eventCard).join('');
  return topbar(tickets ? 'My Tickets' : 'Saved Events')+
    content(rows || `<div class="empty">${icon(tickets?'ticket':'save')}No ${tickets?'tickets':'saved events'} yet.${act('home','Discover events','textBtn')}</div>`)+navBar();
}
function profile(){
  return topbar('Profile')+content(`<div class="accountPage">${avatar(me[1])}<h3>${me[0]}</h3><p>Demo account · Kolkata, India</p></div>
    ${act('tickets','My Tickets '+icon('next'),'option')}${act('saved','Saved Events '+icon('next'),'option')}
    ${act('logout','Log out','primary')}<p class="fine">Sample bookings stay in this browser tab. No real account or payment is used.</p>`)+navBar();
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
  Object.assign(state,{event:i,qty:[1,0],selected:[],shares:[],method:3});
  show('details');
}
function openApp(e){
  data.loggedIn = true;
  save();
  booking.showModal();
  resetQuery();
  show('home','root');
  if(e.currentTarget.dataset.enter==='featured') openEvent(0);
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
  saved:()=>show('saved','root'),tickets:()=>show('tickets','root'),profile:()=>show('profile','root'),
  logout:()=>{data.loggedIn=false;save();booking.close();},
  all:()=>{state.all=!state.all;$('.eventResults').innerHTML=results();},
  clear:()=>{resetQuery();show('home','root');},
  filters:()=>popup('Filter events',['All',...listings.map(e=>e.category)].map(value=>
    act('category',value+(value===state.category?icon('check'):''),'option',`data-value="${value}"`)).join('')),
  category:(i,btn)=>{state.category=btn.dataset.value;show('home','root');},
  quick:()=>popup('Quick booking',listings.map((event,i)=>eventLine(i)).join('')),
  messages:()=>popup('Messages',`<p>Sarah, are you joining Convocation Fest this Saturday?</p>${eventLine(0)}`),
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
  plus:i=>{state.qty[i]++;quantities();},
  minus:i=>{state.qty[i]--;quantities();},
  buy:()=>popup('Choose how to pay',act('partners','Split Bill','primary accent')+act('single','Single payment','primary light')),
  receipt:i=>{state.ticket=i;show('receipt');}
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

