// Interactive Light/Dark/Split phone preview & subtle GSAP entrance for #features.
(function(){
  const center = document.querySelector('#features .fb-center');
  if(!center) return;
  const screenHTML = (dark) => `
    <div class="fb-pstatus"><span>9:41</span><span class="fb-pisland"></span><span>5G 100%</span></div>
    <div class="fb-pnav"><span>‹</span><span>${typeof icon==='function'?icon('bell'):''}<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></span></div>
    <div class="fb-puser"><img src="img/p1.webp" alt=""><b>Emma R.</b></div>
    <div class="fb-pacts"><div class="on">Split Bill</div><div>Expenses</div><div>Groups</div><div>Balance</div></div>
    <div class="fb-pbtn">Split a bill</div>
    <div class="fb-pspend"><small>Total spent</small><b>₹2,400</b>
      <div class="fb-pbars">${[26,32,38,48,58,68,78,88,96].map(h => `<i style="height:${h}%"></i>`).join('')}</div>
    </div>`;
  const lightLayer = center.querySelector('.fb-light-layer');
  const darkLayer = center.querySelector('.fb-dark-layer');
  if(lightLayer) lightLayer.innerHTML = screenHTML(false);
  if(darkLayer) darkLayer.innerHTML = screenHTML(true);

  center.querySelectorAll('[data-theme-btn]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.themeBtn;
      const next = center.dataset.phoneMode === target ? 'split' : target;
      center.dataset.phoneMode = next;
      center.querySelectorAll('[data-theme-btn]').forEach(b => {
        b.setAttribute('aria-pressed', String(b.dataset.themeBtn === next));
      });
    });
  });

  if(window.gsap && window.ScrollTrigger && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    gsap.from('#features .fb-card', {
      y: 24, opacity: 0, duration: .55, stagger: .07, ease: 'power2.out',
      scrollTrigger: { trigger: '#features .fb-grid', start: 'top 88%', once: true }
    });
    gsap.from('#features .fb-segs i', {
      scaleX: 0, transformOrigin: 'left', duration: .5, stagger: .06, ease: 'power2.out',
      scrollTrigger: { trigger: '#features .fb-c3', start: 'top 88%', once: true }
    });
  }
})();
