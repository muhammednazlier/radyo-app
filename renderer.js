// ---- Radio Browser API ----
// Birden fazla sunucu var; biri çökerse diğerine geçiyoruz.
const API_SERVERS = [
  'https://de1.api.radio-browser.info',
  'https://de2.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
  'https://at1.api.radio-browser.info'
];
let apiBase = API_SERVERS[0];

async function apiGet(pathAndQuery) {
  let lastErr;
  for (const server of [apiBase, ...API_SERVERS.filter(s => s !== apiBase)]) {
    try {
      const res = await fetch(server + pathAndQuery, {
        headers: { 'Content-Type': 'application/json' }
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      apiBase = server; // çalışan sunucuyu hatırla
      return await res.json();
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('Tüm API sunucularına ulaşılamadı');
}

// ---- Durum ----
let currentView = 'popular';
let currentStations = [];
let playingUuid = null;
let favorites = loadFavorites();

// ---- DOM ----
const el = (id) => document.getElementById(id);
const audio = el('audio');
const listEl = el('stationList');
const statusEl = el('status');
const listTitle = el('listTitle');
const playPauseBtn = el('playPauseBtn');

// ---- Favoriler (localStorage) ----
function loadFavorites() {
  try { return JSON.parse(localStorage.getItem('favorites') || '[]'); }
  catch { return []; }
}
function saveFavorites() {
  localStorage.setItem('favorites', JSON.stringify(favorites));
}
function isFav(uuid) { return favorites.some(f => f.stationuuid === uuid); }
function toggleFav(station) {
  if (isFav(station.stationuuid)) {
    favorites = favorites.filter(f => f.stationuuid !== station.stationuuid);
  } else {
    favorites.push(station);
  }
  saveFavorites();
  if (currentView === 'favorites') renderStations(favorites);
  else render(); // ikonları güncelle
}

// ---- Render ----
function setStatus(msg) { statusEl.textContent = msg || ''; }

function renderStations(stations) {
  currentStations = stations;
  listEl.innerHTML = '';
  if (!stations.length) {
    setStatus(currentView === 'favorites'
      ? 'Henüz favori eklemediniz. İstasyonların yanındaki ⭐ ikonuna tıklayın.'
      : 'Sonuç bulunamadı.');
    return;
  }
  setStatus(stations.length + ' istasyon');

  for (const s of stations) {
    const li = document.createElement('li');
    li.className = 'station' + (s.stationuuid === playingUuid ? ' playing' : '');

    const favBtn = document.createElement('button');
    favBtn.className = 'st-fav' + (isFav(s.stationuuid) ? ' on' : '');
    favBtn.textContent = isFav(s.stationuuid) ? '★' : '☆';
    favBtn.title = 'Favori';
    favBtn.onclick = (e) => { e.stopPropagation(); toggleFav(s); };

    const logo = document.createElement('div');
    logo.className = 'st-logo';
    if (s.favicon) {
      const img = document.createElement('img');
      img.src = s.favicon;
      img.style.cssText = 'width:100%;height:100%;border-radius:8px;object-fit:cover';
      img.onerror = () => { logo.textContent = '📻'; };
      logo.appendChild(img);
    } else {
      logo.textContent = '📻';
    }

    const info = document.createElement('div');
    info.className = 'st-info';
    const tags = (s.tags || '').split(',').filter(Boolean).slice(0, 2).join(' · ');
    info.innerHTML = `<div class="st-name"></div><div class="st-sub"></div>`;
    info.querySelector('.st-name').textContent = s.name || 'İsimsiz';
    info.querySelector('.st-sub').textContent =
      [s.country, tags].filter(Boolean).join(' — ') || '—';

    const badge = document.createElement('span');
    badge.className = 'st-badge';
    badge.textContent = s.bitrate ? s.bitrate + ' kbps' : (s.codec || '');

    li.append(favBtn, logo, info, badge);
    li.onclick = () => play(s);
    listEl.appendChild(li);
  }
}

// ---- Çalma ----
function play(station) {
  const url = station.url_resolved || station.url;
  if (!url) { setStatus('Bu istasyonun yayın adresi yok.'); return; }

  playingUuid = station.stationuuid;
  el('npName').textContent = station.name || 'İsimsiz';
  el('npSub').textContent = station.country || '—';

  const cover = el('npCover');
  cover.innerHTML = '';
  if (station.favicon) {
    const img = document.createElement('img');
    img.src = station.favicon;
    img.style.cssText = 'width:100%;height:100%;border-radius:10px;object-fit:cover';
    img.onerror = () => { cover.textContent = '📻'; };
    cover.appendChild(img);
  } else {
    cover.textContent = '📻';
  }

  playPauseBtn.disabled = false;
  playPauseBtn.classList.add('loading');
  audio.src = url;
  audio.play().catch(err => {
    setStatus('Çalınamadı: ' + err.message + ' (yayın çevrimdışı olabilir)');
    playPauseBtn.classList.remove('loading');
  });

  // Radio Browser'a tıklama/oylama sayacı (opsiyonel, hatayı yut)
  apiGet('/json/url/' + station.stationuuid).catch(() => {});

  // listedeki vurguyu güncelle
  document.querySelectorAll('.station').forEach(n => n.classList.remove('playing'));
  const idx = currentStations.findIndex(s => s.stationuuid === station.stationuuid);
  if (idx >= 0) listEl.children[idx]?.classList.add('playing');
}

audio.addEventListener('playing', () => {
  playPauseBtn.textContent = '⏸';
  playPauseBtn.classList.remove('loading');
});
audio.addEventListener('pause', () => { playPauseBtn.textContent = '▶'; });
audio.addEventListener('error', () => {
  playPauseBtn.classList.remove('loading');
  if (playingUuid) setStatus('Yayın yüklenemedi (istasyon çevrimdışı olabilir).');
});

playPauseBtn.onclick = () => {
  if (audio.paused) audio.play().catch(() => {});
  else audio.pause();
};

el('volume').oninput = (e) => { audio.volume = e.target.value / 100; };
audio.volume = 0.8;

// ---- Veri yükleme ----
async function loadPopular() {
  listTitle.textContent = 'Popüler İstasyonlar';
  setStatus('Yükleniyor...');
  const country = el('countryFilter').value;
  let path = '/json/stations/topvote/100';
  try {
    let data = await apiGet(path);
    if (country) data = data.filter(s => s.country === country);
    renderStations(dedupe(data));
  } catch (e) {
    setStatus('Hata: ' + e.message);
  }
}

async function search(term) {
  listTitle.textContent = `"${term}" için sonuçlar`;
  setStatus('Aranıyor...');
  const country = el('countryFilter').value;
  let path = '/json/stations/search?limit=100&order=votes&reverse=true&name='
    + encodeURIComponent(term);
  if (country) path += '&country=' + encodeURIComponent(country);
  try {
    const data = await apiGet(path);
    renderStations(dedupe(data));
  } catch (e) {
    setStatus('Hata: ' + e.message);
  }
}

function dedupe(stations) {
  const seen = new Set();
  return stations.filter(s => {
    const key = (s.name || '').toLowerCase().trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function render() {
  if (currentView === 'favorites') {
    listTitle.textContent = 'Favoriler';
    renderStations(favorites);
  } else {
    loadPopular();
  }
}

// ---- Olaylar ----
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentView = btn.dataset.view;
    if (currentView === 'favorites') { listTitle.textContent = 'Favoriler'; renderStations(favorites); }
    else loadPopular();
  };
});

el('searchBtn').onclick = () => {
  const term = el('searchInput').value.trim();
  if (term) { currentView = 'popular'; search(term); }
};
el('searchInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') el('searchBtn').click();
});
el('countryFilter').onchange = () => {
  if (currentView === 'favorites') return;
  const term = el('searchInput').value.trim();
  if (term) search(term); else loadPopular();
};

if (window.appInfo) el('appVersion').textContent = 'Electron ' + window.appInfo.version;

// Başlangıç
loadPopular();
