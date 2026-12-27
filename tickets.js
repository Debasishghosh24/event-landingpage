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
const money = n => '৳' + n.toLocaleString('en-US');
const listings = [
  {title:'Convocation Fest', art:'concert', price:1200, vip:2500, host:'Sara Brooks', face:6, location:'Science City Auditorium, Kolkata',date:'16 Jan 2027',time:'4:00 PM',category:'Convocation',
   text:'Celebrate graduation night with live performances, alumni dinner and photo booths. VIP tickets include front-row seating and a keepsake kit.'},
  {title:'National Esports Cup', art:'football', price:800, vip:1800, host:'James Wilson', face:0, location:'Salt Lake Arena, Kolkata',date:'23 Jan 2027',time:'3:00 PM',category:'Esports',
   text:'Watch top campus and pro squads battle in the LAN grand finals. VIP passes include backstage meet-and-greet and lounge access.'},
  {title:'Corporate Gala Party', art:'', price:1500, vip:3200, host:'Megan Watson', face:3, location:'Park Street Club, Kolkata',date:'30 Jan 2027',time:'7:00 PM',category:'Corporate',
   text:'An evening of networking, buffet dinner and live acoustic sets for teams and founders. VIP tickets include reserved executive tables.'},
  {title:'AI & Web Hackathon', art:'picnic', price:600, vip:1500, host:'Daniel Stewart', face:5, location:'Sector V Tech Hub, Kolkata',date:'5 Feb 2027',time:'9:00 AM',category:'Hackathon',
   text:'Build, pitch and ship in a 24-hour team sprint with mentors and cloud credits. VIP tickets include dedicated pod seating and swag pack.'}
];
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
function downloadTicket(ticket){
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
    <text x="55" y="95" font-size="35" font-weight="bold" fill="#fa315d">Instant</text>
    <text x="545" y="92" font-size="18" text-anchor="end">E-Receipt</text>
    <text x="55" y="170" font-weight="bold" font-size="31">${event.title}</text>
    ${fields.map(([label,value],i)=>`<g transform="translate(55,${238+i*50})" font-size="20">
      <text fill="#656568">${label}</text><text x="490" text-anchor="end">${value}</text></g>`).join('')}
    <path d="M55 538H545" stroke="#aaa" stroke-dasharray="5 6"/>
    <g transform="translate(0,580)">${ticketBars(ticket.id)}</g>
    <text x="300" y="680" font-size="18" text-anchor="middle" letter-spacing="4">${ticket.id}</text>
    <text x="300" y="735" fill="#bc2651" font-size="16" text-anchor="middle">DEMO TICKET · NOT VALID FOR ENTRY</text></g></svg>`;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
  link.download = 'Instant-Ticket-'+ticket.id+'.svg';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href),30000);
}
