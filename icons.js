// SVG icons shared by the marketing site and the interactive booking screens.
const paths = {
  arrow: 'M5 19 19 5M6 5h13v13',
  menu: 'M3 6h18M3 12h18M3 18h18',
  pause: 'M8 5v14M16 5v14', play:'M6 4v16l13-8z',
  search:'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  filters:'M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0m5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  bell:'M12 3a6 6 0 0 0-6 6c0 6-3 5-3 8q9 2 18 0c0-3-3-2-3-8a6 6 0 0 0-6-6M10 21q2 1.5 4 0',
  chat:'M5 18a9.4 9.4 0 1 1 4 2.5L4 22zM8 12h.1m3.9 0h.1m3.9 0h.1',
  save:'M5 5q0-2 2-2h10q2 0 2 2v16l-7-5-7 5zM9 8h6',
  close:'M6 6l12 12M18 6 6 18', back:'M14.5 5l-7 7 7 7', next:'M9 5l7 7-7 7',
  check:'M4 12l5 5L20 6',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  calendar:'M3 8h18M7 2v4m10-4v4M5 4h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2V6q0-2 2-2M7 12h3m3 0h3M7 16h3',
  pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  home:'M3 10l9-7 9 7v9q0 2-2 2H5q-2 0-2-2zM9 17h6',
  user:'M17 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0M4 21a8 6 0 0 1 16 0z',
  ticket:'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 5v3m0 3v2m0 3v3',
  send:'M3 9 21 3l-6 18-4-8zM11 13 21 3',
  card:'M3 5h18v14H3zM3 10h18M6 15h4', copy:'M8 8h12v13H8zM4 16V3h11',
  apple:'M17.4 1c.2 2.1-1.7 5-4.8 5 .1-2.3 2.2-4.9 4.8-5m4.1 7.5c-4.1 2.6-3.4 7.6.7 9.1-1.5 3.4-3.4 6.3-5.6 5.4-2.9-1.3-3.6-1-6.2.1-3.1 1.3-7.8-5.4-7.8-10.3 0-5.9 4.4-8.3 8.4-6.6 1.9.8 2.4.5 4.2-.1 2.8-1 5.1-.4 6.3 2.4',
  wifi:'M2 8q10-8 20 0M5 12q7-6 14 0M8.5 16q3.5-3 7 0M11.8 19h.4',
  bars:'M3 20v-3m6 3v-7m6 7V9m6 11V5',
  battery:'M2 6h18v12H2zM22 10v4M5 9h12v6H5z'
};
const icon = (id, solid = false) => {
  const fill = solid || id === 'apple' || id === 'play';
  const weight = id === 'apple' ? 0 : ['bars','wifi','pause'].includes(id) ? 2.8 : 1.65;
  return `<svg aria-hidden="true" class="ic" viewBox="0 0 24 24" stroke="currentColor" stroke-width="${weight}" stroke-linejoin="round" stroke-linecap="round" fill="${fill ? 'currentColor' : 'none'}"><path d="${paths[id]}"/></svg>`;
};
const $ = (s, root = document) => s instanceof Element ? s : (typeof s === 'string' ? root.querySelector(s) : null);
const all = (s, root = document) => s instanceof Element ? [s] : (typeof s === 'string' ? [...root.querySelectorAll(s)] : (s ? [...s] : []));
const avatar = n => `<img class="avatar" src="img/p${n}.webp" alt="">`;
const wave = (length = 48) => Array.from({length}, (_,i) => {
  const height = 18 + 22 * (1 + Math.cos(.36 * i + 1.5)) + 27 * Math.abs(Math.sin(7.8 * i));
  return `<i style="height:${height}%"></i>`;
}).join('');
const statusLine = (time = '9:41') => `<span>${time}</span><b></b><span>${icon('bars')}${icon('wifi')}${icon('battery')}</span>`;
all('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));

