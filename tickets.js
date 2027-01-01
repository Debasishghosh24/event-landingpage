// Values are whole taka. Give any remainder to the first members so totals match.
function distribute(total, count) {
  return Array.from({length:count}, (_,i) => Math.floor(total / count) + Number(i < total % count));
}
function changeShare(shares, index, amount) {
  const total = shares.reduce((sum,share) => sum + share, 0);
  const value = Math.max(1,Math.min(total - shares.length + 1,Math.round(amount)));
  const next = [...shares];
  let difference = value - shares[index];
  next[index] = value;
  // Preserve earlier edits wherever possible by taking the difference from the next person.
  for(let i = 1; i < next.length && difference !== 0; i++){
    const j = (index+i) % next.length;
    const offset = Math.min(next[j] - 1, difference);
    next[j] -= offset;
    difference -= offset;
  }
  return next;
}
const money = n => '₹' + n.toLocaleString('en-IN');
const listings = [];
const contacts = [
  ['Kevin Nelson',0],['Kathryn Murphy',4],['Jane Adams',3],['Noah Nelson',7],
  ['Daniel Stewart',5],['Jenny Wilson',14],['Theresa Webb',12],['Floyd Miles',9]
];
const methods = ['bKash','Nagad','Upay','Mastercard','Visa'];
const totalCost = (event,qty) => listings[event].price * qty[0] + listings[event].vip * qty[1];
function ticketCount(qty){
  return [qty[0] && qty[0]+' General',qty[1] && qty[1]+' VIP'].filter(Boolean).join(' · ') || 'No tickets';
}
// Code 39 digit patterns and start/stop characters for local sample receipts.
function ticketBars(id){
  const codes = ['nnnwwnwnn','wnnwnnnnw','nnwwnnnnw','wnwwnnnnn','nnnwwnnnw',
    'wnnwwnnnn','nnwwwnnnn','nnnwnnwnw','wnnwnnwnn','nnwwnnwnn'];
  const patterns = ['nwnnwnwnn',...[...id].map(d => codes[Number(d)]),'nwnnwnwnn'];
  let x = 10, rects = '';
  for(const pattern of patterns){
    [...pattern].forEach((bar,i) => {
      const width = bar === 'w' ? 3 : 1;
      if(i % 2 === 0) rects += `<rect x="${x}" width="${width}" height="44"/>`;
      x += width;
    });
    x++;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x+10} 44" width="100%" height="66" role="img" aria-label="Demo ticket ${id}">${rects}</svg>`;
}
function passQR(t,size){
  const raw=t._api?._raw;
  if(!raw) return ticketQR('INSTANT:'+t.id,size);
  if(!raw.qr) return raw.checkedIn?'Checked in':'Unavailable';
  return '<img alt="Entry QR" width="'+size+'" height="'+size+'" src="'+raw.qr+'">';
}
async function displayAssignedPass(t,container){
  if(!container || !t._api?._raw?.qr)return;
  try{
    const design=await window.InstantServices.AccountService.design(t._api._raw.passId);
    if(!container.isConnected || !design.html || !design.width || !design.height)return;
    const frame=document.createElement('iframe');
    frame.title='Event entry ticket';
    frame.setAttribute('sandbox','');
    frame.referrerPolicy='no-referrer';
    frame.srcdoc='<meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; img-src data: https:; style-src &apos;unsafe-inline&apos; https:; font-src data: https:">'+design.html;
    const scale=Math.min(1,container.clientWidth/design.width);
    frame.style.cssText='border:0;display:block;transform-origin:0 0;width:'+design.width+'px;height:'+design.height+'px;transform:scale('+scale+')';
    container.style.cssText='overflow:hidden;height:'+design.height*scale+'px';
    container.replaceChildren(frame);
  }catch{ /* The separate entry QR remains usable if the artwork fails. */ }
}
function downloadTicket(ticket){
  if(ticket._api && !ticket._api._raw.qr)return;
  const xml = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const event = listings[ticket.event];
  const fields = [
    ['Date and time',event.date+' · '+event.time],['Location',event.location],
    ['Admission',ticketCount(ticket.qty)],['Total',money(ticket.total)],
    ['Your payment',money(ticket.paid)+' via '+methods[ticket.method]],
    ['Group',ticket.shares.length === 1 ? 'Individual' : ticket.shares.length+' people']
  ];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
    <rect width="600" height="800" fill="#f6f6f7"/><rect x="20" y="20" width="560" height="760" fill="white" rx="36"/>
    <g font-family="Arial, sans-serif" fill="#151517">
    <text x="55" y="95" font-size="35" font-weight="bold" fill="#fa315d">hype</text>
    <text x="545" y="92" font-size="18" text-anchor="end">E-Receipt</text>
    <text x="55" y="170" font-weight="bold" font-size="31">${xml(event.title)}</text>
    ${fields.map(([label,value],i)=>`<g transform="translate(55,${238+i*50})" font-size="20">
      <text fill="#656568">${label}</text><text x="490" text-anchor="end">${xml(value)}</text></g>`).join('')}
    <path d="M55 538H545" stroke="#aaa" stroke-dasharray="5 6"/>
    <g transform="translate(215,552)">${ticket._api ? `<image href="${xml(ticket._api._raw.qr)}" width="170" height="170"/>` : passQR(ticket,170)}</g>
    <text x="300" y="744" font-size="18" text-anchor="middle" letter-spacing="4">${xml(ticket.id)}</text>
    <text x="300" y="768" fill="#bc2651" font-size="15" text-anchor="middle">${ticket._api?'ENTRY PASS':'DEMO TICKET'}</text></g></svg>`;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
  link.download = 'hype-Ticket-'+ticket.id+'.svg';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href),30000);
}
