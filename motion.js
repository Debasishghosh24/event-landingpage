const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const canAnimate = () => !reduced.matches && Boolean(window.gsap);
const mock = {
  discover: `<div class="row mockLocation"><div><span>Find events in</span><br>Kolkata, India</div><div>${icon('chat')}${icon('bell')}</div></div>
    <div class="row mockFind"><div>${icon('search')} Search</div><span>${icon('filters')}</span></div>
    <div class="row mockLabel">Popular Event <small>See All</small></div>
    <div class="poster concert"><span class="mockSave">${icon('save')}</span></div>
    <div class="row mockTitle">Sunburn Indie Sunset <strong>₹1,499</strong></div>
    <span class="mockMuted">Eco Park Amphitheatre, Kolkata</span>
    <div class="mockList">${avatar(7)}Kolkata Comedy Open Mic<strong>₹499</strong></div>
    <div class="mockList">${avatar(0)}National Esports Cup<strong>₹800</strong></div>`,
  receipt: `<center><b>E-Receipt</b></center><div class="poster concert"></div>
    <b>Sunburn Indie Sunset</b>
    <div class="mockList">${icon('calendar')} Fri, 12 Feb · 5:30 PM</div>
    <div class="mockList">${icon('pin')} Eco Park, Kolkata <strong>₹2,998</strong></div>
    <div class="barcode"></div><div class="mockButton">Download Ticket</div>`,
  profile: `<div class="row">${icon('back')} Profile ${icon('bell')}</div>${avatar(1)}
    <b class="mockTitle">Sarah Mo</b><div class="mockMuted">@sarah</div>
    <div class="mockButton">Split a Bill</div><div class="row">Shared expenses <strong>₹2,000</strong></div>`,
  messages: `<div class="row">${icon('back')} Messages ${icon('chat')}</div>
    <div class="bubble">Hey! Just settled my share for the trip.</div>Thanks, Sarah!
    <div class="bubble">See you this weekend!</div>`,
  split: `<div class="row">${icon('back')} Split details ${icon('ticket')}</div>
    <div class="mockList">AI &amp; Web Hackathon <strong>₹2,400</strong></div>
    <div class="mockList">${avatar(1)} Sarah Mo <strong>₹500</strong></div>
    <div class="mockList">${avatar(3)} Megan Watson <strong>₹500</strong></div>
    <div class="mockList">${avatar(5)} Alex Morgan <strong>₹500</strong></div>`
};
all('[data-screen]').forEach(el => el.innerHTML =
  `<div class="system">${statusLine('10:41')}</div>${mock[el.dataset.screen]}`);
all('.wave').forEach(el => el.innerHTML = wave());
$('#faces').innerHTML = [7,5,8,3,6,3,8,5,7].map((height,i) => {
  const secondary = [0,1,7,8].indexOf(i);
  const face = n => `<img alt="" src="img/p${n}.webp">`;
  return `<div style="--size:${height}vw"><i></i>${face(i)}${secondary >= 0 ? face(9+secondary) : ''}</div>`;
}).join('');
all('.badges').forEach(el => {
  el.innerHTML = `<button>${icon('apple')}<span><small>Download on the</small><b>App Store</b></span></button>
    <button>${icon('play')}<span><small>GET IT ON</small><b>Google Play</b></span></button>`;
  el.onclick = e => {
    const button = e.target.closest('button');
    if (button) notice($('b',button).textContent, 'This demo has no store listing yet. Choose Log in to try booking a ticket in your browser.');
  };
});
function notice(title,copy){
  $('#noticeTitle').textContent = title;
  $('#notice p').textContent = copy;
  $('#notice').showModal();
}
$('#newsletter').onsubmit = e => {
  e.preventDefault();
  notice('Newsletter preview','No email address was sent. Subscriptions are disabled in this demo.');
  e.target.reset();
};
const menu = $('#menu');
document.addEventListener('click', e => {
  menu.setAttribute('aria-expanded', String(menu.contains(e.target) && menu.getAttribute('aria-expanded') !== 'true'));
});
document.addEventListener('keydown', e => {
  if(e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true'){
    menu.setAttribute('aria-expanded','false');
    menu.focus();
  }
});
const people = [
  ['Mr. Amanullah','Designer','lead','Instant makes splitting bills after dinners effortless, eliminating awkward follow-ups and letting everyone settle payments quickly and comfortably.','It’s the first thing we open after a team dinner.'],
  ['Durjoy Dash','Developer','p4','We kept the train tickets, meals and hotel in one place for the entire trip.','Even the last-minute changes were easy to follow.'],
  ['Warner Sons','Founder','p7','One shared balance makes team lunches so much easier to organize.','Everyone can check their share before paying.']
];
let active = 0;
function story(delta){
  active = (active + delta + people.length) % people.length;
  const [name,role,image,quote,extra] = people[active];
  for(const [selector,d] of [['#prev',-1],['#next',1]]){
    const p = people[(active + d + people.length) % people.length];
    $(selector).innerHTML = `<img alt="" src="img/${p[2]}.webp"><span>${p[0]}<small>${p[1]}</small></span>${icon(d<0?'back':'next')}`;
    $(selector).onclick = () => story(d);
  }
  $('#review').innerHTML = `<img alt="" src="img/${image}.webp"><div><b>${name}<small>${role}</small></b>
    <p>${quote}</p><button>Read whole review</button></div>`;
  $('#review button').onclick = () => notice(name,quote+' '+extra);
  if(delta && canAnimate()) gsap.fromTo('#review',{opacity:.2,x:delta*30},{opacity:1,x:0,duration:.4,overwrite:true});
}
story(0);

// Scope scroll effects and video playback to the motion preference.
if(window.gsap && window.ScrollTrigger){
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const timeline = gsap.timeline({defaults:{duration:.78,ease:'power3.out'}});
    timeline.from('nav',{y:-22,opacity:0},0)
      .from('.intro h1>span,.intro p,.store',{opacity:0,y:26,stagger:.085},.04)
      .from('.backphone',{yPercent:12,opacity:0},.18)
      .from('.frontphone',{yPercent:10,opacity:0},.31)
      .from('.float',{opacity:0,x:i => i ? 45 : -45,stagger:.1},.58);
    const heroScroll = {trigger:'.hero',start:'top top',end:'bottom top',scrub:.5};
    gsap.to('.landscape',{scale:1.065,ease:'none',scrollTrigger:heroScroll});
    gsap.to('.devices',{y:()=>-innerWidth*.042,ease:'none',scrollTrigger:{...heroScroll,invalidateOnRefresh:true}});
    gsap.to('.intro',{yPercent:20,opacity:0,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'46% top',scrub:true}});

    // Each section replays on entry, including long single-column mobile grids.
    const reveal = (trigger,targets,offset=30) => {
      if(!$(trigger) || !all(targets).length) return;
      return gsap.from(targets,{
      y:offset,opacity:0,stagger:.065,duration:.72,ease:'power3.out',
      scrollTrigger:{trigger,start:'top 95%',toggleActions:'play none none reverse'}
    }); };
    reveal('#updates','#updates>*');
    reveal('#faces','#faces>div',-40);
    all('main section:not(.hero)').forEach(section => {
      all(':scope > .tag,:scope > h2,:scope > .black,:scope > p,:scope > .badges',section).forEach(el => reveal(el,el));
    });
    all('#features .grid article').forEach(el => reveal(el,el,50));
    gsap.timeline({
      defaults:{duration:.75,ease:'power3.out'},
      scrollTrigger:{trigger:'#steps .grid',start:'top 88%',toggleActions:'play none none reverse'}
    })
      .from('#steps .grid article',{y:56,scale:.95,opacity:0,stagger:.14})
      .from('#steps .sample',{scale:.84,opacity:0,stagger:.14},.12)
      .from('#steps .grid article > b',{y:-12,opacity:0,stagger:.14},.18);
    reveal('.carousel','.carousel>*');
    reveal('.trio','.trio');
    reveal('footer','footer>*',20);
    gsap.from('.trio .messages,.trio .split',{xPercent:i=>i?-62:62,rotation:0,
      scrollTrigger:{trigger:'#download',start:'top 83%',end:'top 20%',scrub:.45}});
    if($('.bill') && all('.bill .wave i').length) gsap.from('.bill .wave i',{scaleY:.05,stagger:.017,duration:.5,scrollTrigger:{trigger:'.bill',start:'top 90%',toggleActions:'play none none reverse'}});
    const ambient = [
      gsap.to('.float',{yPercent:-7,duration:2.3,stagger:.5,repeat:-1,yoyo:true,ease:'sine.inOut'}),
      gsap.to('.chart .wave i',{scaleY:.4,stagger:{each:.05,repeat:-1,yoyo:true},duration:.68,ease:'sine.inOut'}),
      gsap.to('.frontphone',{y:-7,duration:3,repeat:-1,yoyo:true,ease:'sine.inOut'})
    ];
    const video = $('#meadow'), toggle = $('#motionToggle'), connection = navigator.connection;
    const lowData = connection?.saveData || ['slow-2g','2g','3g'].includes(connection?.effectiveType);
    let paused = false, visible = false;
    toggle.innerHTML = icon('pause');
    toggle.setAttribute('aria-label','Pause hero animation');
    video.defaultMuted = video.muted = true;
    video.onplaying = () => video.classList.add('playing');
    video.onerror = () => video.classList.remove('playing');
    function sync(){
      const run = visible && !paused && !document.hidden && !$('#booking').open;
      ambient.forEach(t => t.paused(!run));
      if(!run){video.pause();return;}
      if(lowData) return;
      if(!video.hasAttribute('src')) video.src = video.dataset.src;
      video.play().catch(() => {});
    }
    toggle.hidden = false;
    toggle.onclick = () => {
      paused = !paused;
      toggle.innerHTML = icon(paused ? 'play' : 'pause');
      toggle.setAttribute('aria-label',(paused?'Play':'Pause')+' hero animation');
      sync();
    };
    const observer = new IntersectionObserver(([entry]) => {visible = entry.isIntersecting;sync();});
    observer.observe($('.hero'));
    document.addEventListener('visibilitychange',sync);
    $('#booking').addEventListener('toggle',sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange',sync);
      $('#booking').removeEventListener('toggle',sync);
      video.pause();
      toggle.hidden = true;
      video.classList.remove('playing');
    };
  });
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
