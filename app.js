const screens = {
  home: document.getElementById('screen-home'),
  virtual: document.getElementById('screen-virtual'),
  map: document.getElementById('screen-map'),
  archives: document.getElementById('screen-archives'),
  audio: document.getElementById('screen-audio'),
  calendar: document.getElementById('screen-calendar')
};

function setActive(tab){
  Object.values(screens).forEach(el=> el.classList.remove('active'));
  (screens[tab]||screens.home).classList.add('active');
  document.querySelectorAll('.tab').forEach(t=>{
    t.classList.toggle('active', t.dataset.nav===tab);
  });
  if(tab==='virtual') initPSV();
  if(tab==='map') initLeaflet();
}

document.querySelectorAll('[data-nav]').forEach(btn=>{
  btn.addEventListener('click', ()=> setActive(btn.dataset.nav));
});

// Language switcher
document.querySelectorAll('.lang-switch .chip').forEach(chip=>{
  chip.addEventListener('click', ()=>{
    document.querySelectorAll('.lang-switch .chip').forEach(c=> c.classList.remove('active'));
    chip.classList.add('active');
  });
});

// Audio toggle glow
const autoToggle = document.getElementById('autoToggle');
const autoStatus = document.getElementById('autoStatus');
if(autoToggle){
  autoToggle.addEventListener('click', ()=>{
    autoToggle.classList.toggle('active');
    const on = autoToggle.classList.contains('active');
    autoStatus.textContent = on ? 'Auto Narration ON' : 'Auto Narration OFF';
  });
}

// Desktop preview toggler (adds a centered max-width)
const desktopToggle = document.getElementById('desktopToggle');
const viewport = document.querySelector('.viewport');
if(desktopToggle){
  desktopToggle.addEventListener('click', ()=>{
    viewport.classList.toggle('desktop');
  });
}

// Unsplash integration
const UNSPLASH_KEY_STORAGE = 'unsplash_access_key';
const unsplashConnect = document.getElementById('unsplashConnect');
const heroImage = document.getElementById('heroImage');
const heroFallback = document.getElementById('heroFallback');
const archivesGrid = document.getElementById('archivesGrid');
const posterCarousel = document.getElementById('posterCarousel');
const attributionEl = document.getElementById('unsplashAttribution');

function getKey(){ return localStorage.getItem(UNSPLASH_KEY_STORAGE) || '' }
function setKey(k){ localStorage.setItem(UNSPLASH_KEY_STORAGE, k) }

function ensureKey(){
  let k = getKey();
  if(!k){
    k = prompt('Enter Unsplash Access Key');
    if(k){ setKey(k) }
  }
  return k;
}

async function unsplashSearch(query, count=6){
  const key = getKey();
  if(!key) return [];
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=${count}&orientation=landscape&content_filter=high`;
  const res = await fetch(url, { headers: { Authorization: `Client-ID ${key}` } });
  if(!res.ok) return [];
  const data = await res.json();
  return (data.results||[]).map(p=>({
    url: p.urls.regular,
    alt: p.alt_description || 'Sikkim monastery',
    author: p.user?.name,
    authorUrl: p.user?.links?.html,
    htmlLink: p.links?.html
  }));
}

function setHeroImage(photo){
  if(!photo || !heroImage) return;
  heroImage.style.background = `url(${photo.url}) center/cover no-repeat`;
  heroImage.style.border = '1px solid var(--stroke)';
  if(heroFallback) heroFallback.style.display = 'none';
  if(attributionEl){
    attributionEl.innerHTML = `Hero image by <a href="${photo.authorUrl}" target="_blank" rel="noopener">${photo.author}</a> on <a href="${photo.htmlLink}" target="_blank" rel="noopener">Unsplash</a>`;
  }
}

function fillArchiveCards(photos){
  if(!archivesGrid) return;
  const cards = archivesGrid.querySelectorAll('.archive-card');
  cards.forEach((card, idx)=>{
    const p = photos[idx % photos.length];
    if(!p) return;
    card.style.background = `url(${p.url}) center/cover no-repeat`;
    card.style.border = '1px solid var(--stroke)';
  });
}

function fillPosters(photos){
  if(!posterCarousel) return;
  const posters = posterCarousel.querySelectorAll('.poster');
  posters.forEach((poster, idx)=>{
    const p = photos[idx % photos.length];
    if(!p) return;
    poster.style.background = `linear-gradient(0deg, rgba(0,0,0,0.25), rgba(0,0,0,0.25)), url(${p.url}) center/cover no-repeat`;
  });
}

async function hydrateImages(){
  const key = getKey();
  if(!key) return;
  const [hero, archives, posters] = await Promise.all([
    unsplashSearch('Sikkim monastery interior 360', 1),
    unsplashSearch('Buddhist manuscript mural thangka Sikkim', 9),
    unsplashSearch('Sikkim festival monastery cham dance', 3)
  ]);
  if(hero?.[0]) setHeroImage(hero[0]);
  if(archives?.length) fillArchiveCards(archives);
  if(posters?.length) fillPosters(posters);
}

if(unsplashConnect){
  unsplashConnect.addEventListener('click', ()=>{
    if(ensureKey()) hydrateImages();
  });
}

// Auto-hydrate if key already present
hydrateImages();

// PhotoSphereViewer initialization
let psvInstance = null;
async function initPSV(){
  if(psvInstance) return;
  const container = document.getElementById('psv');
  if(!container || typeof PhotoSphereViewer === 'undefined') return;
  // Try Unsplash panorama if available else use gradient canvas
  let panoUrl = null;
  const heroPhotos = await unsplashSearch('Buddhist monastery interior panorama', 1);
  if(heroPhotos && heroPhotos[0]) panoUrl = heroPhotos[0].url;
  try{
    psvInstance = new PhotoSphereViewer.Viewer({
      container,
      panorama: panoUrl || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="3000" height="1500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="%23cda56a"/><stop offset="50%" stop-color="%2389a8a4"/><stop offset="100%" stop-color="%23b0756b"/></linearGradient></defs><rect width="100%" height="100%" fill="url(%23g)"/></svg>',
      defaultYaw: '130deg',
      mousewheel: true,
      navbar: ['zoom', 'fullscreen'],
    });
  }catch(e){ /* no-op */ }
}

// Leaflet map initialization
let leafletMapInstance = null;
function initLeaflet(){
  if(leafletMapInstance || typeof L === 'undefined') return;
  const el = document.getElementById('leafletMap');
  if(!el) return;
  leafletMapInstance = L.map(el, { zoomControl: false }).setView([27.3389, 88.6065], 8); // Sikkim
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(leafletMapInstance);
  const monasteries = [
    { name:'Rumtek Monastery', coords:[27.25, 88.62] },
    { name:'Pemayangtse', coords:[27.32, 88.25] },
    { name:'Tashiding', coords:[27.3, 88.32] }
  ];
  monasteries.forEach(m=> L.marker(m.coords).addTo(leafletMapInstance).bindPopup(m.name));
}


