function partnerPage(){
  return topbar('Payment Partners')+content(`
    <div class="selectedPeople"></div>${searchBox('findPerson','Search payment partners')}
    <div class="contacts">${contacts.map(([name,img],i)=>act('partner',`${avatar(img)}<span>${name}</span><i>${icon('check')}</i>`,
      'person',`data-id="${i}"`)).join('')}</div>
    <p id="noContacts" hidden>No matching contacts</p>`)+bottom(act('next','Next'));
}
function syncPartners(){
  const ids = state.selected;
  $('.selectedPeople').innerHTML = ids.length ? ids.map(i=>act('partner',`${avatar(contacts[i][1])}<small>${contacts[i][0].split(' ')[0]}</small>`,
    'picked',`data-id="${i}" aria-label="Remove ${contacts[i][0]}"`)).join('') : '<p>Choose who will split the bill with you.</p>';
  all('.person',view).forEach(el=>el.setAttribute('aria-pressed',String(ids.includes(Number(el.dataset.id)))));
  $('[data-action="next"]').disabled = !ids.length;
}
function adjustPage(){
  return topbar('Split the bill')+content(`
    <div class="row billTitle"><div><b>${current().title}</b><small>${ticketCount(state.qty)}</small></div>
      <div><b>${money(total())}</b><small>Total amount</small></div></div>
    <div class="sectionTitle">Share with ${state.shares.length} people ${act('equal','Split equally','textBtn pinkText')}</div>
    ${[me,...state.selected.map(i=>contacts[i])].map(([name,img],i)=>`
      <div class="share">
        <div class="row">${avatar(img)}${name}${i===0?' (You)':''}<strong id="share${i}"></strong></div>
        <label class="shareRange"><span class="wave">${wave(65)}</span>
          <input aria-label="${name} share" type="range" min="1" max="${total()-state.shares.length+1}" data-share="${i}"></label>
      </div>`).join('')}`)+bottom(act('review','Continue'));
}
function syncShares(){
  const value = total();
  all('[data-share]',view).forEach((el,i) => {
    const amount = state.shares[i];
    el.value = amount;
    el.setAttribute('aria-valuetext', money(amount));
    $('#share'+i).textContent = money(amount);
    const bars = all('.wave i',el.parentElement);
    bars.forEach((bar,j) => bar.classList.toggle('active', j < bars.length * amount/value));
  });
}
function reviewPage(){
  const split = state.shares.length>1;
  const row = (key,value) => `<div class="summaryRow"><span>${key}</span><b>${value}</b></div>`;
  return topbar(split?'Bill Split':'Order Summary')+content(`
    <img src="img/transfer.svg" alt="" class="payArt">
    <div class="group">
      ${row('Event',current().title)}${row('Tickets',ticketCount(state.qty))}
      ${row('Total amount',money(total()))}
      ${split?row('Split with',state.shares.length+' people'):''}${row('Your payment',money(state.shares[0]))}
    </div>
    ${split?`<div class="group">${state.selected.map((i,j)=>row(contacts[i][0],money(state.shares[j+1]))).join('')}</div>`:''}
    <label class="terms"><input type="checkbox" id="terms" ${state.accepted?'checked':''}>
      <span>I agree to the demo terms</span></label>
    <p class="fine">This preview won’t charge anyone, reserve seats or send payment requests.</p>`)+bottom(act('method','Payment','primary',state.accepted?'':'disabled'));
}
function methodPage(){
  const allMethods = [...methods.map((m,i)=>({method:i})),...data.cards];
  return topbar('Payment Method') + content(`
    ${allMethods.map(({method,last},i)=>act('selectMethod',`<span class="brand m${method}" aria-hidden="true">${['b','N','U','●●','V'][method]}</span>
        ${methods[method]}${last?' •• '+last:''}<i></i>`,'method',`data-id="${i}" aria-pressed="${state.method===i}"`)).join('')}
    ${act('addCard',icon('plus')+'Add Card','addCard')}
    <p class="fine">Demo payment only. No money will be transferred.</p>`)+bottom(act('pay','Continue · '+money(state.shares[0])));
}
function cardPage(){
  return topbar('Add Card')+content(`
    <div class="cardFace">
      <div class="row"><img src="img/instant.svg" alt="">Demo card</div>
      <div><b id="number">••••　••••　••••　4821</b><div class="row">${escapeHTML(data.profile?.name||'Cardholder')} <strong id="brandName">VISA</strong></div></div>
    </div>
    <p class="fine">Pick a sample card. Real card details are never needed.</p>
    <label class="cardField">Card number<select id="sampleCard">
      <option value="4">Visa · •••• 4821</option><option value="3">Mastercard · •••• 3096</option></select></label>
    <label class="cardField">Cardholder name<input readonly value="${escapeHTML(data.profile?.name||'Cardholder')}"></label>
    <div class="row">
      <label class="cardField">Expiry date<input readonly value="12 / 30"></label>
      <label class="cardField">CVV<input readonly value="•••"></label>
    </div>`)+bottom(act('saveCard','Save'));
}
function receiptPage(){
  const t = data.tickets[state.ticket], event = listings[t.event];
  const row = (type,label,value) => `<div class="receiptRow">${icon(type)}<div>${label}<small>${value}</small></div></div>`;
  return topbar('E-Receipt')+content(`
    ${photo(event)}<h3>${event.title}</h3>
    ${row('calendar','Time',event.date+' · '+event.time)}
    ${row('pin','Location',event.location)}
    ${row('ticket',t._api ? escapeHTML(t._api.ticketName) : ticketCount(t.qty),t._api ? 'Booking total ('+t._api._raw.bookingQuantity+' seats) '+money(t.total) : money(t.paid)+' paid via '+methods[t.method]+' · Total '+money(t.total))}
    <div data-pass-design></div>
    <div class="receiptCode">${passQR(t,210)}<small>${escapeHTML(t.id)}</small></div>
    ${state.purchaseIds ? data.tickets.map((p,i)=>state.purchaseIds.includes(p._api?.bookingId) && p!==t ? act('purchaseSeat','View '+escapeHTML(p.id),'textBtn','data-id="'+i+'"'):'').join('') : ''}
    `,'receiptPage') + bottom((t._api && !t._api._raw.qr?'':act('download','Download Ticket','primary accent'))+act('home','Back to home','primary light'));
}
function complete(){
  // Receipt snapshots stay independent of later changes to the cart.
  if(state.page!=='method' || !state.accepted || !sheet.hidden) return;
  const method = state.method < methods.length ? state.method : data.cards[state.method-methods.length].method;
  data.tickets.unshift({
    event:state.event,qty:[...state.qty],total:total(),paid:state.shares[0],method,
    shares:[...state.shares],id:String(Date.now()).slice(-12)
  });
  state.ticket=0;
  save();
  popup('Payment Complete',`<img class="payArt" src="img/transfer.svg" alt="">
    <p>${money(state.shares[0])} · ${methods[method]}<br>Demo payment successful</p>
    ${act('viewTicket','View Ticket')}`,false);
}
Object.assign(pages,{
  partners:partnerPage,split:adjustPage,review:reviewPage,method:methodPage,addCard:cardPage,receipt:receiptPage
});
Object.assign(actions,{
  partners:()=>{state.accepted=false;show('partners');},
  single:()=>{state.shares=[total()];state.selected=[];state.accepted=false;show('review');},
  partner:i=>{
    if(state.selected.includes(i)) state.selected = state.selected.filter(id=>id!==i);
    else state.selected.push(i);
    syncPartners();
  },
  next:()=>{state.shares=distribute(total(),state.selected.length+1);show('split');},
  equal:()=>{state.shares=distribute(total(),state.selected.length+1);syncShares();},
  review:()=>{state.accepted=false;show('review');},
  method:()=>{if(state.accepted) show('method');},
  selectMethod:i=>{
    state.method=i;
    all('.method',view).forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)));
  },
  addCard:()=>show('addCard'),
  saveCard:()=>{
    const method = Number($('#sampleCard').value);
    if(!data.cards.some(c=>c.method===method)) data.cards.push({method,last:method===4?'4821':'3096'});
    state.method = methods.length+data.cards.findIndex(c=>c.method===method);
    save();
    show('method','back');
    $('.method[aria-pressed="true"]').scrollIntoView({block:'nearest'});
  },
  purchaseSeat:i=>{state.ticket=i;show("receipt","none");},pay:complete,viewTicket:()=>show('receipt','root'),download:()=>downloadTicket(data.tickets[state.ticket])
});
booking.addEventListener('input', e=>{
  const el=e.target;
  if(el.id==='findPerson'){
    all('.person',view).forEach(row => row.hidden=!row.textContent.toLowerCase().includes(el.value.toLowerCase().trim()));
    $('#noContacts').hidden=Boolean($('.person:not([hidden])',view));
  }
  if(el.hasAttribute('data-share')){
    state.shares=changeShare(state.shares,Number(el.dataset.share),Number(el.value));
    syncShares();
  }
  if(el.id==='terms'){
    state.accepted=el.checked;
    $('[data-action="method"]').disabled=!state.accepted;
  }
  if(el.id==='sampleCard'){
    $('#brandName').textContent=el.value==='4'?'VISA':'Mastercard';
    $('#number').textContent='••••　••••　••••　'+(el.value==='4'?'4821':'3096');
  }
});

