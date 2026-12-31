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
const listings = [
  {title:'Convocation Fest', art:'concert', img:'img/convocation.jpg', price:1200, vip:2500, host:'Sara Brooks', face:6, location:'Science City, Kolkata',date:'16 Jan 2027',time:'4:00 PM',category:'Convocation',live:true,going:142,
   text:'Celebrate graduation night with live performances, alumni dinner and photo booths. VIP tickets include front-row seating and a keepsake kit.'},
  {title:'National Esports Cup', art:'football', img:'img/esports.jpg', price:499, vip:1499, host:'James Wilson', face:0, location:'Biswa Bangla, Kolkata',date:'18 Jan 2027',time:'6:00 PM',category:'Esports',live:true,going:310,
   text:'Watch top campus and pro squads battle in the LAN grand finals. VIP passes include backstage meet-and-greet and lounge access.'},
  {title:'Kolkata Comedy Open Mic', art:'', img:'img/comedy.jpg', price:349, vip:899, host:'Arjun Mehta', face:7, location:'Park Street, Kolkata',date:'20 Jan 2027',time:'7:30 PM',category:'Comedy',live:false,going:76,
   text:'An unfiltered stand-up showcase featuring eight touring comics testing brand-new sets. VIP includes front-row table seating.'},
  {title:'AI & Web Hackathon', art:'picnic', img:'img/college-org.jpg', price:299, vip:999, host:'Daniel Stewart', face:5, location:'Sector V, Kolkata',date:'22 Jan 2027',time:'10:00 AM',category:'Hackathon',live:true,going:228,
   text:'Build, pitch and ship in a 24-hour team sprint with mentors and cloud credits. VIP tickets include dedicated pod seating and swag pack.'},
  {title:'Sunday Brunch & Vinyl', art:'picnic', img:'img/events.webp', price:899, vip:1699, host:'Ananya Roy', face:10, location:'Ballygunge, Kolkata',date:'24 Jan 2027',time:'11:00 AM',category:'Social',live:false,going:64,
   text:'Artisanal brunch plates, specialty pour-over coffee, and curated vinyl sets in a sunlit heritage courtyard.'},
  {title:'Midnight Jazz & Rooftop', art:'concert', img:'img/jazz.jpg', price:799, vip:1799, host:'Vikram Bose', face:4, location:'Camac Street, Kolkata',date:'29 Jan 2027',time:'9:00 PM',category:'Music',live:false,going:132,
   text:'Intimate quartet jazz under the city skyline with curated mocktails and chef tasting platters.'},
  {title:'Sunburn Indie Sunset', art:'concert', img:'img/summer-fest.jpg', price:1499, vip:2999, host:'Riya Sen', face:11, location:'Eco Park, Kolkata',date:'12 Feb 2027',time:'5:30 PM',category:'Music',live:true,going:480,
   text:'Golden-hour indie electronic and acoustic sets by regional headliners overlooking the lake. VIP includes deck access and welcome drinks.'},
  {title:'Corporate Gala Party', art:'', img:'img/crowd.jpg', price:1500, vip:3200, host:'Megan Watson', face:3, location:'Park Street Club, Kolkata',date:'14 Feb 2027',time:'7:00 PM',category:'Corporate',live:false,going:95,
   text:'An evening of networking, buffet dinner and live acoustic sets for teams and founders. VIP tickets include reserved executive tables.'},
  {title:'Bengal Derby Screening', art:'football', img:'img/meadow.webp', price:399, vip:899, host:'Kabir Das', face:9, location:'South City, Kolkata',date:'21 Feb 2027',time:'6:00 PM',category:'Sports',live:false,going:190,
   text:'Big-screen stadium atmosphere with commentary, team jerseys, and group snack combos for football fans.'},
  {title:'Design Systems Meetup', art:'picnic', img:'img/college-org.jpg', price:350, vip:750, host:'Neha Kapoor', face:12, location:'New Town, Kolkata',date:'27 Feb 2027',time:'10:30 AM',category:'Tech',live:false,going:115,
   text:'Hands-on talks on component tokens, motion choreography, and accessible interfaces with product designers.'}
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
    <g transform="translate(215,552)">${typeof ticketQR==='function'?ticketQR('INSTANT:'+ticket.id,170):ticketBars(ticket.id)}</g>
    <text x="300" y="744" font-size="18" text-anchor="middle" letter-spacing="4">${ticket.id}</text>
    <text x="300" y="768" fill="#bc2651" font-size="15" text-anchor="middle">DEMO TICKET · NOT VALID FOR ENTRY</text></g></svg>`;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
  link.download = 'Instant-Ticket-'+ticket.id+'.svg';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href),30000);
}
