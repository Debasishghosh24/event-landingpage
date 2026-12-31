// Reusable Physical Two-Piece E-Ticket Component + Landing Page Static Showcase.
(function(global){
  const esc = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const SAMPLES = [
    {
      id:'HYP-1024', status:'active', isSample:true,
      title:'Neon Horizon 2027', city:'Mumbai',
      location:'Jio World Garden', date:'24 Jan 2027', time:'5:00 PM',
      email:'aarav@test.in', holder:'Aarav\nSharma', admission:'1 person',
      ticketType:'General', stripLabel:'GENERAL ACCESS', img:'img/summer-fest.jpg',
      qrPayload:'SAMPLE-DEMO:HYP-1024'
    },
    {
      id:'HYP-1025', status:'active', isSample:true,
      title:'FutureStack AI Summit', city:'Bengaluru',
      location:'Sheraton Grand', date:'12 Feb 2027', time:'9:30 AM',
      email:'priya@test.in', holder:'Priya\nNair', admission:'1 person',
      ticketType:'VIP', stripLabel:'VIP ACCESS', img:'img/esports.jpg',
      qrPayload:'SAMPLE-DEMO:HYP-1025'
    },
    {
      id:'HYP-1026', status:'used', isSample:true,
      title:'Convocation Fest', city:'Kolkata',
      location:'Science City', date:'16 Nov 2026', time:'4:00 PM',
      email:'rohan@test.in', holder:'Rohan\nSen', admission:'1 person',
      ticketType:'Early Bird', stripLabel:'EARLY BIRD', img:'img/convocation.jpg',
      qrPayload:'SAMPLE-DEMO:HYP-1026'
    }
  ];

  function renderPhysicalTicket(t, idx, isSample = false){
    const st = (t.status || 'active').toLowerCase();
    const wrapCls = st === 'used' ? 'is-used' : st === 'expired' ? 'is-expired' : st === 'cancelled' ? 'is-cancelled' : st === 'pending' ? 'is-pending' : '';
    const canScan = st === 'active' && t.qrPayload;
    const qrSVG = canScan && typeof global.ticketQR === 'function' ? global.ticketQR(t.qrPayload, 112)
      : (st === 'used' && typeof global.ticketQR === 'function' ? global.ticketQR(t.qrPayload || t.id, 112) : '');
    const qrBlock = st === 'pending' ? `<div class="ptk-locked">Payment Pending</div>`
      : (st === 'expired' || st === 'cancelled') ? `<div class="ptk-locked">${st === 'expired' ? 'Expired' : 'Cancelled'}</div>`
      : st === 'used' ? `<div class="ptk-qr">${qrSVG}<span class="ptk-used-lbl">Ticket used</span></div>`
      : `<button type="button" class="ptk-qr" ${isSample?`data-sample-qr="${idx}"`:`data-action="receipt" data-id="${idx}"`} aria-label="Expand QR code for ${esc(t.title)}">${qrSVG}</button>`;
    const holderHTML = esc(t.holder || 'Attendee').replace(/\n/g, '<br>');

    return `<article class="ptk-wrap ${wrapCls}">
      <div class="ptk-top">
        <div class="ptk-head">
          <img class="ptk-img" src="${esc(t.img || 'img/crowd.jpg')}" alt="${esc(t.title)}" loading="lazy" onerror="this.src='img/crowd.jpg'">
          <div class="ptk-title">
            <h3>${esc(t.title)}</h3>
            <div class="ptk-sub">${esc(t.city || '')}</div>
          </div>
        </div>
        <div class="ptk-meta">
          <div><span>Venue</span><b>${esc(t.location)}</b></div>
          <div><span>Date</span><b>${esc(t.date)}</b></div>
          <div><span>Time</span><b>${esc(t.time)}</b></div>
          <div><span>Admission</span><b>${esc(t.admission)}</b></div>
          <div><span>Email</span><b>${esc(t.email)}</b></div>
          <div><span>Ticket type</span><b>${esc(t.ticketType)}</b></div>
        </div>
      </div>
      <div class="ptk-seam" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="ptk-stub">
        ${qrBlock}
        <div class="ptk-holder">
          <b>${holderHTML}</b>
          <small>#${esc(t.id)}</small>
        </div>
        <div class="ptk-strip"><span>${esc(t.stripLabel || 'GENERAL ACCESS')}</span></div>
      </div>
    </article>`;
  }

  function downloadSampleSVG(t){
    const qr = typeof global.ticketQR === 'function' ? global.ticketQR(t.qrPayload, 170) : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800"><rect width="600" height="800" fill="#08031F"/><rect x="20" y="20" width="560" height="760" fill="#45415B" rx="36"/><g font-family="Arial,sans-serif" fill="#fff"><text x="55" y="95" font-size="35" font-weight="bold" fill="#FA345D">hype</text><text x="545" y="92" font-size="18" text-anchor="end" fill="#C9C6D8">Sample E-Ticket</text><text x="55" y="170" font-weight="bold" font-size="28">${esc(t.title)}</text><text x="55" y="230" font-size="18" fill="#C9C6D8">${esc(t.date)} · ${esc(t.time)}</text><text x="55" y="265" font-size="18" fill="#C9C6D8">${esc(t.location)}</text><text x="55" y="315" font-size="20">${esc(t.holder.replace('\n',' '))} · ${esc(t.admission)}</text><g transform="translate(215,430)">${qr}</g><text x="300" y="640" font-size="18" text-anchor="middle" letter-spacing="4">#${t.id}</text><text x="300" y="690" fill="#E5BC5B" font-size="15" text-anchor="middle">SAMPLE PREVIEW TICKET · NOT VALID FOR ENTRY</text></g></svg>`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([svg], { type:'image/svg+xml;charset=utf-8' }));
    a.download = `hype-Sample-${t.id}.svg`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  }

  class InstantTicketPreview extends HTMLElement {
    connectedCallback(){
      const heading = this.hasAttribute('no-heading') ? '' : '<h2 class="tkt-heading">Your Booked <strong>E-Tickets</strong></h2>';
      this.innerHTML = `${heading}<div class="ptk-grid">${SAMPLES.map((t, i) => renderPhysicalTicket(t, i, true)).join('')}</div>`;
      this.addEventListener('click', e => {
        const qr = e.target.closest('[data-sample-qr]');
        if(qr){
          const t = SAMPLES[Number(qr.dataset.sampleQr)], m = document.getElementById('qrModal');
          if(!t || !m) return;
          m.innerHTML = `<div class="qrM-head"><div><h3 id="qrMTitle">${esc(t.title)}</h3><small>${esc(t.date)} · Sample Preview</small></div><button type="button" class="qrM-close" onclick="this.closest('dialog').close()" aria-label="Close">×</button></div><div class="qrM-box">${typeof global.ticketQR==='function'?global.ticketQR(t.qrPayload,250):''}</div><div class="qrM-meta"><div>Holder<b>${esc(t.holder.replace('\n',' '))}</b></div><div>Ticket ID<b>#${t.id}</b></div></div><p style="font-size:.78rem;color:#bc2651;margin:0 0 12px">Sample preview ticket · Not valid for entry</p><div class="tkt-actions"><button type="button" class="tkt-btn-ghost" onclick="this.closest('dialog').close()">Close</button><button type="button" class="tkt-btn-dark" id="sampleModalDl">Download SVG</button></div>`;
          m.querySelector('#sampleModalDl')?.addEventListener('click', () => downloadSampleSVG(t));
          m.showModal();
        }
      });
    }
  }
  global.renderPhysicalTicket = renderPhysicalTicket;
  if(!customElements.get('instant-ticket-preview')) customElements.define('instant-ticket-preview', InstantTicketPreview);
})(window);
