(() => {
  const els = {
    setupOverlay: document.getElementById('setupOverlay'),
    setupChooseBtn: document.getElementById('setupChooseBtn'),
    rescanBtn: document.getElementById('rescanBtn'),
    changeFolderBtn: document.getElementById('changeFolderBtn'),

    navItems: [...document.querySelectorAll('.nav-item')],
    views: {
      library: document.getElementById('view-library'),
      missing: document.getElementById('view-missing'),
    },

    statTracks: document.getElementById('statTracks'),
    statAlbums: document.getElementById('statAlbums'),
    statMissing: document.getElementById('statMissing'),

    libraryMainHeader: document.querySelector('#view-library .main-header'),
    libraryBackBtn: document.getElementById('libraryBackBtn'),
    viewTitle: document.getElementById('viewTitle'),
    searchInput: document.getElementById('searchInput'),

    libraryBrowse: document.getElementById('libraryBrowse'),
    albumsGrid: document.getElementById('albumsGrid'),
    favoritesList: document.getElementById('favoritesList'),
    singlesList: document.getElementById('singlesList'),
    moodSadList: document.getElementById('moodSadList'),
    moodHappyList: document.getElementById('moodHappyList'),
    browseEmpty: document.getElementById('browseEmpty'),

    libraryAlbumDetail: document.getElementById('libraryAlbumDetail'),
    albumBackBtn: document.getElementById('albumBackBtn'),
    albumDetailCover: document.getElementById('albumDetailCover'),
    albumDetailCoverPlaceholder: document.getElementById('albumDetailCoverPlaceholder'),
    albumDetailName: document.getElementById('albumDetailName'),
    albumDetailRelease: document.getElementById('albumDetailRelease'),
    albumDetailTableBody: document.getElementById('albumDetailTableBody'),

    libraryFlat: document.getElementById('libraryFlat'),
    trackTableBody: document.getElementById('trackTableBody'),
    emptyState: document.getElementById('emptyState'),

    missingList: document.getElementById('missingList'),

    nowCover: document.getElementById('nowCover'),
    nowCoverPlaceholder: document.getElementById('nowCoverPlaceholder'),
    nowTitle: document.getElementById('nowTitle'),
    nowArtist: document.getElementById('nowArtist'),
    vuMeter: document.getElementById('vuMeter'),
    shuffleBtn: document.getElementById('shuffleBtn'),
    prevBtn: document.getElementById('prevBtn'),
    playBtn: document.getElementById('playBtn'),
    nextBtn: document.getElementById('nextBtn'),
    repeatBtn: document.getElementById('repeatBtn'),
    curTime: document.getElementById('curTime'),
    seekBar: document.getElementById('seekBar'),
    durTime: document.getElementById('durTime'),
    volumeBar: document.getElementById('volumeBar'),
    audioEl: document.getElementById('audioEl'),

    lyricsDrawer: document.getElementById('lyricsDrawer'),
    lyricsToggleBtn: document.getElementById('lyricsToggleBtn'),
    queueToggleBtn: document.getElementById('queueToggleBtn'),
    drawerTabLyrics: document.getElementById('drawerTabLyrics'),
    drawerTabQueue: document.getElementById('drawerTabQueue'),
    drawerCloseBtn: document.getElementById('drawerCloseBtn'),
    lyricsBody: document.getElementById('lyricsBody'),
    lyricsSyncBtn: document.getElementById('lyricsSyncBtn'),
    queueBody: document.getElementById('queueBody'),

    fsToggleBtn: document.getElementById('fsToggleBtn'),
    fullscreenOverlay: document.getElementById('fullscreenOverlay'),
    fsCloseBtn: document.getElementById('fsCloseBtn'),
    fsCover: document.getElementById('fsCover'),
    fsCoverPlaceholder: document.getElementById('fsCoverPlaceholder'),
    fsTitle: document.getElementById('fsTitle'),
    fsArtist: document.getElementById('fsArtist'),
    fsLyricsBody: document.getElementById('fsLyricsBody'),
    fsLyricsSyncBtn: document.getElementById('fsLyricsSyncBtn'),
    fsPrevBtn: document.getElementById('fsPrevBtn'),
    fsPlayBtn: document.getElementById('fsPlayBtn'),
    fsNextBtn: document.getElementById('fsNextBtn'),
    fsTimestamp: document.getElementById('fsTimestamp'),
    zoomIndicator: document.getElementById('zoomIndicator'),
  };

  function loadFavorites() {
    try {
      const raw = localStorage.getItem('fo-player-favorites');
      return new Set(raw ? JSON.parse(raw) : []);
    } catch (err) {
      return new Set();
    }
  }

  function loadDismissedMissing() {
    try {
      const raw = localStorage.getItem('fo-player-dismissed-missing');
      return new Set(raw ? JSON.parse(raw) : []);
    } catch (err) {
      return new Set();
    }
  }

  const state = {
    tracks: [],
    favorites: loadFavorites(),
    dismissedMissing: loadDismissedMissing(),

    activeView: 'library',
    libraryMode: 'browse', // browse | album | favorites | singles
    currentAlbumCanonical: null,
    flatBase: [],
    searchQuery: '',
    filtered: [], // whatever list is currently clickable/displayed

    queue: [],
    queueIndex: -1,
    currentTrack: null,
    shuffle: false,
    repeat: 'off',
    isPlaying: false,
    isSeeking: false,

    drawerOpen: false,
    drawerTab: 'lyrics',
    currentLyrics: null,
    parsedLyricLines: [],
    lastLyricsKey: null,
    fullscreenOpen: false,
    lyricsFollowDrawer: true,
    lyricsFollowFs: true,
  };

  // ================= VU meter (visual feedback only) =================
  const VU_BARS = 28;
  let vuLevels = [];
  for (let i = 0; i < VU_BARS; i++) {
    const bar = document.createElement('div');
    bar.className = 'vu-bar';
    els.vuMeter.appendChild(bar);
    vuLevels.push({ el: bar, level: 0, target: 0 });
  }

  function tickVu() {
    vuLevels.forEach((b) => {
      if (state.isPlaying) {
        if (Math.random() < 0.35) b.target = Math.random() * 14;
      } else {
        b.target = 0;
      }
      b.level += (b.target - b.level) * 0.4;
      const h = Math.max(2, b.level);
      b.el.style.height = h + 'px';
      b.el.classList.toggle('hot', h > 10);
    });
    requestAnimationFrame(tickVu);
  }
  requestAnimationFrame(tickVu);

  // ================= Helpers =================
  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function normalizeWords(title) {
    return title
      .replace(/\(\s*(feat\.?|ft\.?|featuring)\b[^)]*\)/gi, '') // drop "(feat. X)" specifically
      .replace(/\b(feat\.?|ft\.?|featuring)\b.*$/i, '') // drop trailing "feat. X" without parens
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  function filenameTitle(fullPath) {
    const base = (fullPath || '').split(/[\\/]/).pop() || '';
    const noExt = base.replace(/\.flac$/i, '');
    // strip a leading track-number prefix like "01 - ", "01. ", "01 "
    return noExt.replace(/^\d{1,3}[\s._-]+/, '');
  }

  function exactWordSetEquals(wordsA, wordsB) {
    if (wordsA.length === 0 || wordsA.length !== wordsB.length) return false;
    const setB = new Set(wordsB);
    return wordsA.every((w) => setB.has(w));
  }

  function ownsCanonicalTitle(canonicalTitle) {
    const variants = [canonicalTitle, ...(TITLE_ALIASES[canonicalTitle] || [])];
    return variants.some((variant) => {
      const canonicalWords = normalizeWords(variant);
      if (canonicalWords.length === 0) return false;
      return state.tracks.some((t) => {
        const titleWords = normalizeWords(t.title);
        const fileWords = normalizeWords(filenameTitle(t.path));
        return exactWordSetEquals(canonicalWords, titleWords) ||
          exactWordSetEquals(canonicalWords, fileWords);
      });
    });
  }

  function safeFilename(name) {
    return name.replace(/[\\/:*?"<>|]/g, '');
  }

  function matchCanonicalAlbum(trackAlbum) {
    const norm = (trackAlbum || '').toLowerCase();
    if (norm.includes('nostalgia')) return 'nostalgia,ULTRA.';
    if (norm.replace(/\s+/g, '').includes('channelorange')) return 'channel ORANGE';
    if (norm.includes('endless')) return 'Endless (CD/LP Edition)';
    if (norm.includes('blonde')) return 'Blonde';
    return null;
  }

  // Separate from matchCanonicalAlbum on purpose — this only ever needs to
  // recognize the one easter-egg entry, and keeping it isolated means it
  // can't accidentally interact with Frank-specific logic (Missing Tracks,
  // mood tags) that assumes matchCanonicalAlbum's null-check means "not on
  // any Frank album".
  function matchEasterEgg(trackAlbum) {
    const norm = (trackAlbum || '').toLowerCase().replace(/\s+/g, '');
    if (norm.includes('becausetheinternet')) return 'Because the Internet';
    return null;
  }

  function getAlbumTracks(canonicalName) {
    return state.tracks
      .filter((t) => matchCanonicalAlbum(t.album) === canonicalName)
      .sort((a, b) => (a.track || 0) - (b.track || 0) || a.title.localeCompare(b.title));
  }

  function getEasterEggTracks(eggAlbumName) {
    return state.tracks
      .filter((t) => matchEasterEgg(t.album) === eggAlbumName)
      .sort((a, b) => (a.track || 0) - (b.track || 0) || a.title.localeCompare(b.title));
  }

  function getSingleTracks() {
    return state.tracks
      .filter((t) => matchCanonicalAlbum(t.album) === null && matchEasterEgg(t.album) === null)
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  function getMoodTracks(mood) {
    const titles = MOOD_TAGS[mood] || [];
    const matched = [];
    titles.forEach((canonicalTitle) => {
      const variants = [canonicalTitle, ...(TITLE_ALIASES[canonicalTitle] || [])];
      state.tracks.forEach((t) => {
        if (matched.includes(t)) return;
        const titleWords = normalizeWords(t.title);
        const fileWords = normalizeWords(filenameTitle(t.path));
        const isMatch = variants.some((variant) => {
          const words = normalizeWords(variant);
          return exactWordSetEquals(words, titleWords) || exactWordSetEquals(words, fileWords);
        });
        if (isMatch) matched.push(t);
      });
    });
    return matched;
  }

  function getFavoriteTracks() {
    return state.tracks.filter((t) => state.favorites.has(t.path));
  }

  function toggleFavorite(path) {
    if (state.favorites.has(path)) state.favorites.delete(path);
    else state.favorites.add(path);
    try {
      localStorage.setItem('fo-player-favorites', JSON.stringify([...state.favorites]));
    } catch (err) {
      // non-fatal
    }
  }

  function dismissMissingTrack(key) {
    state.dismissedMissing.add(key);
    try {
      localStorage.setItem('fo-player-dismissed-missing', JSON.stringify([...state.dismissedMissing]));
    } catch (err) {
      // non-fatal
    }
  }

  function restoreDismissedMissing() {
    state.dismissedMissing.clear();
    try {
      localStorage.setItem('fo-player-dismissed-missing', JSON.stringify([]));
    } catch (err) {
      // non-fatal
    }
  }

  function coverMimeType(dataUri) {
	const match = /^data:([^;]+);base64,/.exec(dataUri || '');
	return match ? match[1] : 'image/png';
  }
  
  function updateMediaSession(t) {
	if (!('mediaSession' in navigator)) return;
	  
	navigator.mediaSession.metadata = new MediaMetadata({
	  title: t.title,
	  artist: t.artist,
	  album: t.album,
	  artwork: t.cover
	    ? [{ src: t.cover, sizes: '512x512', type: coverMimeType(t.cover) }]
		: [],
	});
  }

  // ================= Setup / config flow =================
  async function init() {
    const config = await window.api.getConfig();
    if (!config || !config.libraryPath) {
      els.setupOverlay.classList.remove('hidden');
    } else {
      els.setupOverlay.classList.add('hidden');
      await loadLibrary();
    }
  }

  els.setupChooseBtn.addEventListener('click', async () => {
    const folder = await window.api.chooseLibraryFolder();
    if (!folder) return;
    els.setupOverlay.classList.add('hidden');
    await loadLibrary();
  });

  els.changeFolderBtn.addEventListener('click', async () => {
    const folder = await window.api.chooseLibraryFolder();
    if (!folder) return;
    await loadLibrary();
  });

  els.rescanBtn.addEventListener('click', async () => {
    els.rescanBtn.textContent = 'Scanning…';
    els.rescanBtn.disabled = true;
    await loadLibrary();
    els.rescanBtn.textContent = 'Rescan library';
    els.rescanBtn.disabled = false;
  });

  async function loadLibrary() {
    const result = await window.api.rescanLibrary();
    state.tracks = result.tracks || [];
    updateStats();
    setLibraryMode('browse');
    renderMissingTracks();
  }

  function updateStats() {
    els.statTracks.textContent = state.tracks.length;
    const albumSet = new Set(state.tracks.map((t) => t.album));
    els.statAlbums.textContent = albumSet.size;
  }

  // ================= Top-level nav switching =================
  function switchView(view) {
    state.activeView = view;
    els.navItems.forEach((b) => b.classList.toggle('active', b.dataset.view === view));
    Object.entries(els.views).forEach(([name, el]) => {
      el.classList.toggle('hidden', name !== view);
    });
    if (view === 'library') setLibraryMode('browse');
  }

  els.navItems.forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  // ================= Library modes: browse / album / favorites / singles / mood =================
  function setLibraryMode(mode, param) {
    state.libraryMode = mode;
    state.currentAlbumCanonical = (mode === 'album' || mode === 'easter-egg') ? param : null;

    els.libraryMainHeader.classList.toggle('hidden', mode === 'album' || mode === 'easter-egg');
    els.libraryBackBtn.classList.toggle('hidden', mode === 'browse');

    els.libraryBrowse.classList.toggle('hidden', mode !== 'browse');
    els.libraryAlbumDetail.classList.toggle('hidden', mode !== 'album' && mode !== 'easter-egg');
    els.libraryFlat.classList.toggle('hidden', mode === 'browse' || mode === 'album' || mode === 'easter-egg');

    if (mode === 'browse') {
      renderBrowse();
    } else if (mode === 'favorites') {
      els.viewTitle.textContent = 'Favorites';
      state.searchQuery = '';
      els.searchInput.value = '';
      state.flatBase = getFavoriteTracks();
      renderFlatList();
    } else if (mode === 'mood-sad' || mode === 'mood-happy') {
      els.viewTitle.textContent = mode === 'mood-sad' ? 'Sad' : 'Happy';
      state.searchQuery = '';
      els.searchInput.value = '';
      state.flatBase = getMoodTracks(mode === 'mood-sad' ? 'sad' : 'happy');
      renderFlatList();
    } else if (mode === 'singles') {
      els.viewTitle.textContent = 'Singles';
      state.searchQuery = '';
      els.searchInput.value = '';
      state.flatBase = getSingleTracks();
      renderFlatList();
    } else if (mode === 'album') {
      renderAlbumDetail(param);
    } else if (mode === 'easter-egg') {
      renderEasterEggDetail(param);
    }
  }

  els.libraryBackBtn.addEventListener('click', () => setLibraryMode('browse'));
  els.albumBackBtn.addEventListener('click', () => setLibraryMode('browse'));

  els.searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value.trim().toLowerCase();
    if (['favorites', 'singles', 'mood-sad', 'mood-happy'].includes(state.libraryMode)) {
      renderFlatList();
    }
  });

  function refreshCurrentLibraryView() {
    if (state.libraryMode === 'browse') renderBrowse();
    else if (state.libraryMode === 'album') renderAlbumDetail(state.currentAlbumCanonical);
    else if (state.libraryMode === 'easter-egg') renderEasterEggDetail(state.currentAlbumCanonical);
    else if (['favorites', 'singles', 'mood-sad', 'mood-happy'].includes(state.libraryMode)) renderFlatList();
  }

  // ---------- Browse home: albums grid + favorites/singles preview ----------
  function renderBrowse() {
    els.viewTitle.textContent = 'Your Library';

    els.albumsGrid.innerHTML = '';
    DISCOGRAPHY.filter((a) => a.type !== 'singles').forEach((a) => {
      const albumTracks = getAlbumTracks(a.album);
      const cover = (albumTracks.find((t) => t.cover) || {}).cover || null;

      const card = document.createElement('div');
      card.className = 'album-card';
      card.innerHTML = `
        <div class="album-card-cover">
          ${cover ? `<img src="${cover}" alt="" />` : '<div class="placeholder">◈</div>'}
        </div>
        <div class="album-card-title">${escapeHtml(a.album)}</div>
        <div class="album-card-meta">${albumTracks.length} of ${a.tracks.length} tracks</div>
      `;
      card.addEventListener('click', () => setLibraryMode('album', a.album));
      els.albumsGrid.appendChild(card);
    });

    // Featured alongside Frank's own albums, using the same card style.
    EASTER_EGGS.forEach((egg) => {
      const eggTracks = getEasterEggTracks(egg.album);
      const cover = (eggTracks.find((t) => t.cover) || {}).cover || null;

      const card = document.createElement('div');
      card.className = 'album-card';
      card.innerHTML = `
        <div class="album-card-cover">
          ${cover ? `<img src="${cover}" alt="" />` : '<div class="placeholder">◈</div>'}
        </div>
        <div class="album-card-title">${escapeHtml(egg.album)}</div>
        <div class="album-card-meta">${eggTracks.length} of ${egg.tracks.length} tracks · ${escapeHtml(egg.artist)}</div>
      `;
      card.addEventListener('click', () => setLibraryMode('easter-egg', egg.album));
      els.albumsGrid.appendChild(card);
    });

    renderMiniList(els.favoritesList, getFavoriteTracks(), 5, () => setLibraryMode('favorites'));
    renderMiniList(els.moodSadList, getMoodTracks('sad'), 5, () => setLibraryMode('mood-sad'));
    renderMiniList(els.moodHappyList, getMoodTracks('happy'), 5, () => setLibraryMode('mood-happy'));
    renderMiniList(els.singlesList, getSingleTracks(), 5, () => setLibraryMode('singles'));

    els.browseEmpty.classList.toggle('visible', state.tracks.length === 0);
  }

  function renderMiniList(container, tracks, cap, onViewAll) {
    container.innerHTML = '';
    if (tracks.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'mini-track-empty';
      empty.textContent = 'Nothing here yet.';
      container.appendChild(empty);
      return;
    }
    tracks.slice(0, cap).forEach((track, i) => {
      const row = document.createElement('div');
      row.className = 'mini-track-row';
      row.innerHTML = `<span class="t-title">${escapeHtml(track.title)}</span><span class="t-sub">${escapeHtml(track.album)}</span>`;
      row.addEventListener('click', () => playFromList(tracks, i));
      container.appendChild(row);
    });
    if (tracks.length > cap) {
      const more = document.createElement('div');
      more.className = 'mini-track-row';
      more.innerHTML = `<span class="t-title">View all (${tracks.length}) →</span>`;
      more.addEventListener('click', onViewAll);
      container.appendChild(more);
    }
  }

  // ---------- Album detail ----------
  function renderAlbumDetail(canonicalName) {
    const entry = DISCOGRAPHY.find((a) => a.album === canonicalName);
    const tracks = getAlbumTracks(canonicalName);
    state.filtered = tracks;

    els.albumDetailName.textContent = canonicalName;
    els.albumDetailRelease.textContent = (entry && entry.releaseInfo) || '';

    const cover = (tracks.find((t) => t.cover) || {}).cover || null;
    if (cover) {
      els.albumDetailCover.src = cover;
      els.albumDetailCover.classList.add('visible');
      els.albumDetailCoverPlaceholder.style.display = 'none';
    } else {
      els.albumDetailCover.classList.remove('visible');
      els.albumDetailCoverPlaceholder.style.display = 'flex';
    }

    renderTrackRows(els.albumDetailTableBody, tracks, false);
  }

  // ---------- Easter egg detail (reuses the same album detail UI) ----------
  function renderEasterEggDetail(eggAlbumName) {
    const entry = EASTER_EGGS.find((e) => e.album === eggAlbumName);
    const tracks = getEasterEggTracks(eggAlbumName);
    state.filtered = tracks;

    els.albumDetailName.textContent = eggAlbumName;
    els.albumDetailRelease.textContent = entry
      ? `${entry.releaseInfo} — ${entry.artist} 🥚`
      : '';

    const cover = (tracks.find((t) => t.cover) || {}).cover || null;
    if (cover) {
      els.albumDetailCover.src = cover;
      els.albumDetailCover.classList.add('visible');
      els.albumDetailCoverPlaceholder.style.display = 'none';
    } else {
      els.albumDetailCover.classList.remove('visible');
      els.albumDetailCoverPlaceholder.style.display = 'flex';
    }

    renderTrackRows(els.albumDetailTableBody, tracks, false);
  }

  // ---------- Flat list (favorites / singles / search within them) ----------
  function renderFlatList() {
    let list = state.flatBase;
    if (state.searchQuery) {
      list = list.filter((t) =>
        t.title.toLowerCase().includes(state.searchQuery) ||
        t.artist.toLowerCase().includes(state.searchQuery) ||
        t.album.toLowerCase().includes(state.searchQuery)
      );
    }
    state.filtered = list;
    els.emptyState.classList.toggle('visible', list.length === 0);
    renderTrackRows(els.trackTableBody, list, true);
  }

  // ---------- Shared track row renderer ----------
  function renderTrackRows(tbody, tracks, showAlbumCol) {
    tbody.innerHTML = '';
    tracks.forEach((track, idx) => {
      const row = document.createElement('tr');
      row.className = 'track-row';
      const isCurrent = state.currentTrack && state.currentTrack.path === track.path;
      if (isCurrent) row.classList.add('playing');
      const isFav = state.favorites.has(track.path);

      row.innerHTML = `
        <td class="col-idx">${isCurrent && state.isPlaying ? '▶' : idx + 1}</td>
        <td class="col-title">
          <div class="track-title-cell">
            <span class="t-title">${escapeHtml(track.title)}</span>
            <span class="t-artist">${escapeHtml(track.artist)}</span>
          </div>
        </td>
        ${showAlbumCol ? `<td class="col-album">${escapeHtml(track.album)}</td>` : ''}
        <td class="col-dur">${formatTime(track.duration)}</td>
        <td class="col-fav"><button class="fav-heart ${isFav ? 'active' : ''}">${isFav ? '♥' : '♡'}</button></td>
      `;
      row.addEventListener('click', (e) => {
        if (e.target.closest('.fav-heart')) return;
        playFromList(tracks, idx);
      });
      row.querySelector('.fav-heart').addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(track.path);
        refreshCurrentLibraryView();
      });
      tbody.appendChild(row);
    });
  }

  // ================= Missing tracks (checklist only, no downloading) =================
  function renderMissingTracks() {
    let missingCount = 0;
    let dismissedCount = 0;

    els.missingList.innerHTML = '';

    DISCOGRAPHY.forEach((albumEntry) => {
      const notOwned = albumEntry.tracks.filter((title) => !ownsCanonicalTitle(title));
      const missingTracks = notOwned.filter(
        (title) => !state.dismissedMissing.has(`${albumEntry.album}::${title}`)
      );
      dismissedCount += notOwned.length - missingTracks.length;
      missingCount += missingTracks.length;

      const albumDiv = document.createElement('div');
      albumDiv.className = 'missing-album' + (missingTracks.length === 0 ? ' complete' : '');

      const yearLabel = albumEntry.year ? ` (${albumEntry.year})` : '';
      const header = document.createElement('div');
      header.className = 'missing-album-title';
      const countBadge = missingTracks.length > 0
        ? `<span class="count">${missingTracks.length} of ${albumEntry.tracks.length} missing</span>`
        : '';
      header.innerHTML = `${escapeHtml(albumEntry.album)}${yearLabel} ${countBadge}`;
      albumDiv.appendChild(header);

      missingTracks.forEach((title) => {
        const trackNum = albumEntry.tracks.indexOf(title) + 1;
        const filename = albumEntry.type === 'singles'
          ? `${safeFilename(title)}.flac`
          : `${String(trackNum).padStart(2, '0')} - ${safeFilename(title)}.flac`;
        const key = `${albumEntry.album}::${title}`;

        const row = document.createElement('div');
        row.className = 'missing-track-row';
        row.innerHTML = `
          <span class="missing-track-title">${escapeHtml(title)}</span>
          <span class="missing-track-filename">${escapeHtml(filename)}</span>
          <button class="missing-dismiss-btn" title="I actually have this — stop flagging it">Dismiss</button>
        `;
        row.querySelector('.missing-dismiss-btn').addEventListener('click', () => {
          dismissMissingTrack(key);
          renderMissingTracks();
        });
        albumDiv.appendChild(row);
      });

      els.missingList.appendChild(albumDiv);
    });

    els.statMissing.textContent = missingCount;

    if (dismissedCount > 0) {
      const restoreRow = document.createElement('div');
      restoreRow.className = 'missing-restore-row';
      restoreRow.innerHTML = `${dismissedCount} track${dismissedCount === 1 ? '' : 's'} dismissed <button class="missing-restore-btn">Restore</button>`;
      restoreRow.querySelector('.missing-restore-btn').addEventListener('click', () => {
        restoreDismissedMissing();
        renderMissingTracks();
      });
      els.missingList.appendChild(restoreRow);
    }
  }

  // ================= Playback engine (queue decoupled from whatever list is on screen) =================
  function buildQueueFromList(list, startIdx) {
    const indices = list.map((_, i) => i);
    let orderIdxs;
    let queueIndex;
    if (state.shuffle) {
      const rest = indices.filter((i) => i !== startIdx);
      orderIdxs = [startIdx, ...shuffleArray(rest)];
      queueIndex = 0;
    } else {
      orderIdxs = indices;
      queueIndex = startIdx;
    }
    state.queue = orderIdxs.map((i) => list[i]);
    state.queueIndex = queueIndex;
  }

  function playFromList(list, idx) {
    buildQueueFromList(list, idx);
    loadAndPlay(state.queue[state.queueIndex]);
  }

  function loadAndPlay(track) {
    state.currentTrack = track;
    els.audioEl.src = track.url;
    els.audioEl.play().catch(() => {});
    updateNowPlayingUI();
    loadLyricsForCurrentTrack();
    renderQueueIfOpen();
    sendDiscordPresence();
  }

  function splitFeatures(title) {
    const match = title.match(/\(\s*(feat\.?|ft\.?|featuring)\s+([^)]+)\)/i);
    if (!match) return { cleanTitle: title, features: null };
    const cleanTitle = title.replace(match[0], '').trim();
    return { cleanTitle, features: match[2].trim() };
  }

  function discordSlugify(title) {
    return title
      .replace(/\(\s*(feat\.?|ft\.?|featuring)\s*[^)]*\)/gi, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  function albumToDiscordKey(albumName, title) {
    const canonical = matchCanonicalAlbum(albumName);
    if (!canonical) {
      const egg = matchEasterEgg(albumName);
      if (egg === 'Because the Internet') return 'because_the_internet';
      return `${discordSlugify(title)}_singles`;
    }
    if (canonical.toLowerCase().includes('nostalgia')) return 'nostalgia_ultra';
    if (canonical.includes('channel')) return 'channel_orange';
    if (canonical.includes('Endless')) return 'endless';
    if (canonical.includes('Blonde')) return 'blonde';
    return 'app_icon';
  }

	function sendDiscordPresence() {
	  const t = state.currentTrack;
	  if (!t) {
		window.api.clearDiscordPresence();
		return;
      }
	  const { cleanTitle, features } = splitFeatures(t.title);
      const elapsedSec = els.audioEl.currentTime || 0;
      const durationSec = els.audioEl.duration || t.duration || 0;

	  const timeText = durationSec > 0
		? ` (${formatTime(elapsedSec)} / ${formatTime(durationSec)})`
		: '';

	  const stateLine = features ? `by ${t.artist}, ${features}` : `by ${t.artist}`;

	  window.api.updateDiscordPresence({
		title: `${cleanTitle}${timeText}`,
		stateLine,
		album: t.album,
		albumKey: albumToDiscordKey(t.album, cleanTitle),
		isPlaying: state.isPlaying,
		elapsedMs: Math.round(elapsedSec * 1000),
		durationMs: Math.round(durationSec * 1000),
	  });
  }

  function updateNowPlayingUI() {
    const t = state.currentTrack;
    if (!t) return;
	updateMediaSession(t);
    els.nowTitle.textContent = t.title;
    els.nowArtist.textContent = `${t.artist} — ${t.album}`;
    if (t.cover) {
      els.nowCover.src = t.cover;
      els.nowCover.classList.add('visible');
      els.nowCoverPlaceholder.style.display = 'none';
    } else {
      els.nowCover.classList.remove('visible');
      els.nowCoverPlaceholder.style.display = 'flex';
    }

    els.fsTitle.textContent = t.title;
    els.fsArtist.textContent = `${t.artist} — ${t.album}`;
    if (t.cover) {
      els.fsCover.src = t.cover;
      els.fsCover.classList.add('visible');
      els.fsCoverPlaceholder.style.display = 'none';
    } else {
      els.fsCover.classList.remove('visible');
      els.fsCoverPlaceholder.style.display = 'flex';
    }

    refreshCurrentLibraryView();
  }

  function stepTrack(direction) {
    if (state.queue.length === 0) return;
    let pos = state.queueIndex + direction;
    if (pos < 0) pos = state.repeat === 'all' ? state.queue.length - 1 : 0;
    if (pos >= state.queue.length) {
      if (state.repeat === 'all') pos = 0;
      else return;
    }
    state.queueIndex = pos;
    loadAndPlay(state.queue[state.queueIndex]);
  }

  els.playBtn.addEventListener('click', () => {
    if (!state.currentTrack) {
      if (state.filtered.length > 0) playFromList(state.filtered, 0);
      return;
    }
    if (els.audioEl.paused) els.audioEl.play().catch(() => {});
    else els.audioEl.pause();
  });

  els.nextBtn.addEventListener('click', () => stepTrack(1));
  els.prevBtn.addEventListener('click', () => {
    if (els.audioEl.currentTime > 3) els.audioEl.currentTime = 0;
    else stepTrack(-1);
  });

  els.shuffleBtn.addEventListener('click', () => {
    state.shuffle = !state.shuffle;
    els.shuffleBtn.classList.toggle('active', state.shuffle);
    if (state.queue.length > 0) {
      const played = state.queue.slice(0, state.queueIndex + 1);
      const upcoming = state.queue.slice(state.queueIndex + 1);
      state.queue = [...played, ...(state.shuffle ? shuffleArray(upcoming) : upcoming)];
    }
    renderQueueIfOpen();
  });

  els.repeatBtn.addEventListener('click', () => {
    const modes = ['off', 'all', 'one'];
    const next = modes[(modes.indexOf(state.repeat) + 1) % modes.length];
    state.repeat = next;
    els.repeatBtn.classList.toggle('active', next !== 'off');
    els.repeatBtn.textContent = next === 'one' ? '↻¹' : '↻';
  });
  
  let discordUpdateInterval = null;

  els.audioEl.addEventListener('play', () => {
	state.isPlaying = true;
	els.playBtn.textContent = '❚❚';
	els.fsPlayBtn.textContent = '❚❚';
	if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
	refreshCurrentLibraryView();
	sendDiscordPresence();
	clearInterval(discordUpdateInterval);
	discordUpdateInterval = setInterval(sendDiscordPresence, 15000);
  });

  els.audioEl.addEventListener('pause', () => {
	state.isPlaying = false;
	els.playBtn.textContent = '▶';
	els.fsPlayBtn.textContent = '▶';
	if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
	refreshCurrentLibraryView();
	sendDiscordPresence();
	clearInterval(discordUpdateInterval);
  });

	els.audioEl.addEventListener('ended', () => {
    if (state.repeat === 'one') {
      els.audioEl.currentTime = 0;
      els.audioEl.play().catch(() => {});
    } else {
      stepTrack(1);
    }
  });

  els.audioEl.addEventListener('timeupdate', () => {
    if (state.isSeeking) return;
    const dur = els.audioEl.duration || (state.currentTrack && state.currentTrack.duration) || 0;
    els.curTime.textContent = formatTime(els.audioEl.currentTime);
    els.durTime.textContent = formatTime(dur);
    els.fsTimestamp.textContent = `${formatTime(els.audioEl.currentTime)} / ${formatTime(dur)}`;
    if (dur > 0) els.seekBar.value = Math.floor((els.audioEl.currentTime / dur) * 1000);
    updateActiveLyricLine();
  });

  els.audioEl.addEventListener('loadedmetadata', () => {
    els.durTime.textContent = formatTime(els.audioEl.duration);
  });

  els.seekBar.addEventListener('input', () => { state.isSeeking = true; });
  els.seekBar.addEventListener('change', () => {
    const dur = els.audioEl.duration || 0;
    if (dur > 0) els.audioEl.currentTime = (els.seekBar.value / 1000) * dur;
    state.isSeeking = false;
  });

  els.volumeBar.addEventListener('input', () => {
    els.audioEl.volume = els.volumeBar.value / 100;
  });
  els.audioEl.volume = els.volumeBar.value / 100;
  
  if ('mediaSession' in navigator) {
  navigator.mediaSession.setActionHandler('play', () => els.audioEl.play());
  navigator.mediaSession.setActionHandler('pause', () => els.audioEl.pause());
  navigator.mediaSession.setActionHandler('previoustrack', () => els.prevBtn.click());
  navigator.mediaSession.setActionHandler('nexttrack', () => els.nextBtn.click());
  navigator.mediaSession.setActionHandler('seekto', (details) => {
    if (details.seekTime != null) els.audioEl.currentTime = details.seekTime;
  });
}

  // ================= Lyrics / Queue drawer =================
  function updateDrawerUI() {
    els.lyricsDrawer.classList.toggle('open', state.drawerOpen);
    els.lyricsToggleBtn.classList.toggle('active', state.drawerOpen && state.drawerTab === 'lyrics');
    els.queueToggleBtn.classList.toggle('active', state.drawerOpen && state.drawerTab === 'queue');
    els.drawerTabLyrics.classList.toggle('active', state.drawerTab === 'lyrics');
    els.drawerTabQueue.classList.toggle('active', state.drawerTab === 'queue');
    els.lyricsBody.classList.toggle('hidden', state.drawerTab !== 'lyrics');
    els.queueBody.classList.toggle('hidden', state.drawerTab !== 'queue');
    if (state.drawerOpen && state.drawerTab === 'queue') renderQueue();
  }

  function openDrawer(tab) {
    if (state.drawerOpen && state.drawerTab === tab) {
      state.drawerOpen = false;
    } else {
      state.drawerOpen = true;
      state.drawerTab = tab;
    }
    updateDrawerUI();
  }

  els.lyricsToggleBtn.addEventListener('click', () => openDrawer('lyrics'));
  els.queueToggleBtn.addEventListener('click', () => openDrawer('queue'));
  els.drawerTabLyrics.addEventListener('click', () => openDrawer('lyrics'));
  els.drawerTabQueue.addEventListener('click', () => openDrawer('queue'));
  els.drawerCloseBtn.addEventListener('click', () => {
    state.drawerOpen = false;
    updateDrawerUI();
  });

  function renderQueueIfOpen() {
    if (state.drawerOpen && state.drawerTab === 'queue') renderQueue();
  }

  function renderQueue() {
    els.queueBody.innerHTML = '';
    if (state.queue.length === 0) {
      els.queueBody.innerHTML = '<div class="lyrics-empty">Nothing queued yet — play something to start a queue.</div>';
      return;
    }

    const nowLabel = document.createElement('div');
    nowLabel.className = 'queue-section-label';
    nowLabel.textContent = 'Now Playing';
    els.queueBody.appendChild(nowLabel);
    appendQueueItem(state.queue[state.queueIndex], state.queueIndex, true);

    const upcoming = state.queue.slice(state.queueIndex + 1);
    if (upcoming.length > 0) {
      const upLabel = document.createElement('div');
      upLabel.className = 'queue-section-label';
      upLabel.style.marginTop = '18px';
      upLabel.textContent = 'Up Next';
      els.queueBody.appendChild(upLabel);
      upcoming.forEach((track, i) => appendQueueItem(track, state.queueIndex + 1 + i, false));
    }
  }

  function appendQueueItem(track, queueIdx, isCurrent) {
    const item = document.createElement('div');
    item.className = 'queue-item' + (isCurrent ? ' current' : '');
    item.innerHTML = `
      <span class="queue-item-idx">${isCurrent ? '▶' : queueIdx - state.queueIndex}</span>
      <div>
        <div class="queue-item-title">${escapeHtml(track.title)}</div>
        <div class="queue-item-artist">${escapeHtml(track.artist)}</div>
      </div>
    `;
    item.addEventListener('click', () => {
      state.queueIndex = queueIdx;
      loadAndPlay(state.queue[state.queueIndex]);
    });
    els.queueBody.appendChild(item);
  }

  // ================= Fullscreen Now Playing =================
  let fsHideTimer = null;

  function showFsControls() {
    els.fullscreenOverlay.classList.add('show-controls');
    clearTimeout(fsHideTimer);
    fsHideTimer = setTimeout(() => {
      els.fullscreenOverlay.classList.remove('show-controls');
    }, 2500);
  }

  els.fullscreenOverlay.addEventListener('mousemove', showFsControls);

  function openFullscreen() {
    state.fullscreenOpen = true;
    els.fullscreenOverlay.classList.remove('hidden');
    els.fsToggleBtn.classList.add('active');
    showFsControls();
  }

  function closeFullscreen() {
    state.fullscreenOpen = false;
    els.fullscreenOverlay.classList.add('hidden');
    els.fullscreenOverlay.classList.remove('show-controls');
    els.fsToggleBtn.classList.remove('active');
    clearTimeout(fsHideTimer);
  }

  function toggleFullscreen() {
    if (state.fullscreenOpen) closeFullscreen();
    else openFullscreen();
  }

  els.fsToggleBtn.addEventListener('click', toggleFullscreen);

  els.fsPrevBtn.addEventListener('click', () => els.prevBtn.click());
  els.fsPlayBtn.addEventListener('click', () => els.playBtn.click());
  els.fsNextBtn.addEventListener('click', () => els.nextBtn.click());
  els.fsCloseBtn.addEventListener('click', closeFullscreen);

  // ---------- Ctrl+scroll to zoom the whole interface ----------
  let zoomFactor = parseFloat(localStorage.getItem('fo-player-zoom-factor')) || 1;
  window.api.setZoomFactor(zoomFactor);

  let zoomIndicatorTimer = null;
  function showZoomIndicator() {
    els.zoomIndicator.textContent = Math.round(zoomFactor * 100) + '%';
    els.zoomIndicator.classList.add('visible');
    clearTimeout(zoomIndicatorTimer);
    zoomIndicatorTimer = setTimeout(() => {
      els.zoomIndicator.classList.remove('visible');
    }, 1200);
  }

  document.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.05 : -0.05;
    zoomFactor = Math.min(2, Math.max(0.5, zoomFactor + step));
    window.api.setZoomFactor(zoomFactor);
    showZoomIndicator();
    try {
      localStorage.setItem('fo-player-zoom-factor', zoomFactor.toFixed(2));
    } catch (err) {
      // non-fatal
    }
  }, { passive: false });

  // ================= Lyrics (LRCLIB) =================
  function isSectionLabel(text) {
    const t = (text || '').trim();
    return /^\[[^\]]*\]$/.test(t) || /^\([^)]*\)$/.test(t);
  }

  function parseLrc(lrcText) {
    const lines = lrcText.split('\n');
    const result = [];
    const timeTag = /\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\]/g;

    for (const line of lines) {
      const matches = [...line.matchAll(timeTag)];
      if (matches.length === 0) continue;
      const text = line.replace(timeTag, '').trim();
      if (isSectionLabel(text)) continue; // e.g. "[Chorus]" — skip to the next real lyric
      matches.forEach((m) => {
        const min = parseInt(m[1], 10);
        const sec = parseInt(m[2], 10);
        const frac = m[3] ? parseInt(m[3].padEnd(3, '0'), 10) / 1000 : 0;
        result.push({ time: min * 60 + sec + frac, text });
      });
    }
    return result.sort((a, b) => a.time - b.time);
  }

  function setLyricsBodyHTML(html) {
    els.lyricsBody.innerHTML = html;
    els.fsLyricsBody.innerHTML = html;
  }

  function setFullscreenHasLyrics(hasLyrics) {
    els.fullscreenOverlay.classList.toggle('no-lyrics', !hasLyrics);
  }

  // LRCLIB's exact-match lookup won't necessarily recognize a title exactly
  // as tagged — roman numeral prefixes, bracketed subtitles, and trailing
  // parenthetical notes like "(Solo)" or "(Side A - Acoustic)" often aren't
  // stored the same way. This generates progressively simpler fallback
  // titles to retry with, applied to every track in the library.
  function generateLyricsTitleVariants(title) {
    const variants = [];
    const add = (v) => {
      const trimmed = (v || '').trim();
      if (trimmed && !variants.includes(trimmed)) variants.push(trimmed);
    };

    add(title);

    const noRoman = title.replace(/^(?:I{1,3}|IV|V)\.\s+/i, '').trim();
    add(noRoman);

    // Strip trailing bracket/paren groups one at a time, in case there's
    // more than one stacked (e.g. "Earth: The Oldest Computer (The Last
    // Night) (feat. Azealia Banks)" — though features are usually already
    // split out before this point, this stays safe either way).
    let stripped = noRoman;
    let prev;
    do {
      prev = stripped;
      stripped = stripped.replace(/\s*[\(\[][^)\]]*[\)\]]\s*$/, '').trim();
      add(stripped);
    } while (stripped !== prev && stripped.length > 0);

    const beforeColon = stripped.split(':')[0].trim();
    add(beforeColon);

    return variants;
  }

  function hasUsableLyrics(result) {
    return !!(result && (result.syncedLyrics || result.plainLyrics));
  }

  async function loadLyricsForCurrentTrack() {
    const t = state.currentTrack;
    if (!t) return;
    const key = `${t.artist}::${t.title}::${t.album}`;
    state.lastLyricsKey = key;

    state.lyricsFollowDrawer = true;
    state.lyricsFollowFs = true;
    els.lyricsSyncBtn.classList.remove('visible');
    els.fsLyricsSyncBtn.classList.remove('visible');

    setLyricsBodyHTML('<div class="lyrics-loading">Looking up lyrics…</div>');

    const titleVariants = generateLyricsTitleVariants(t.title);

    let result = null;
    let serviceDown = false;
    for (const titleAttempt of titleVariants) {
      result = await window.api.fetchLyrics({
        artist: t.artist,
        title: titleAttempt,
        album: t.album,
        duration: t.duration,
      });
      if (state.lastLyricsKey !== key) return; // stale response, track changed meanwhile
      if (result && result.unavailable) { serviceDown = true; break; } // service itself is down — more attempts won't help
      if (hasUsableLyrics(result)) break;
    }

    // Exact-match lookup requires the duration to line up closely, which
    // can genuinely miss tracks that exist in LRCLIB's database under a
    // slightly different stored duration. Try their fuzzy search as a last
    // resort before giving up.
    if (!serviceDown && !hasUsableLyrics(result)) {
      const searchResult = await window.api.searchLyrics({
        artist: t.artist,
        title: t.title,
        album: t.album,
      });
      if (state.lastLyricsKey !== key) return;
      if (searchResult && searchResult.unavailable) serviceDown = true;
      else if (hasUsableLyrics(searchResult)) result = searchResult;
    }

    state.currentLyrics = result;

    if (serviceDown) {
      setLyricsBodyHTML('<div class="lyrics-none">LRCLIB looks to be unreachable right now — try again in a bit.</div>');
      state.parsedLyricLines = [];
      setFullscreenHasLyrics(false);
      return;
    }

    if (!hasUsableLyrics(result)) {
      setLyricsBodyHTML('<div class="lyrics-none">No lyrics found for this track on LRCLIB.</div>');
      state.parsedLyricLines = [];
      setFullscreenHasLyrics(false);
      return;
    }

    if (result.syncedLyrics) {
      state.parsedLyricLines = parseLrc(result.syncedLyrics);
      if (state.parsedLyricLines.length > 0) {
        renderLyricLines();
        setFullscreenHasLyrics(true);
      } else {
        setLyricsBodyHTML('<div class="lyrics-none">No lyrics found for this track on LRCLIB.</div>');
        setFullscreenHasLyrics(false);
      }
    } else if (result.plainLyrics) {
      state.parsedLyricLines = [];
      setLyricsBodyHTML(`<div class="lyrics-line no-seek">${escapeHtml(result.plainLyrics).replace(/\n/g, '<br/>')}</div>`);
      setFullscreenHasLyrics(true);
    } else {
      setLyricsBodyHTML('<div class="lyrics-none">No lyrics found for this track on LRCLIB.</div>');
      setFullscreenHasLyrics(false);
    }
  }

  function renderLyricLines() {
    [els.lyricsBody, els.fsLyricsBody].forEach((container) => {
      container.innerHTML = '';
      state.parsedLyricLines.forEach((line, i) => {
        const div = document.createElement('div');
        div.className = 'lyrics-line';
        div.dataset.idx = i;
        div.textContent = line.text || '♪';
        div.style.animationDelay = Math.min(i * 20, 400) + 'ms';
        div.addEventListener('click', () => {
          els.audioEl.currentTime = line.time;
          if (els.audioEl.paused) els.audioEl.play().catch(() => {});
        });
        container.appendChild(div);
      });
    });
  }

  // Set right before we scroll a lyrics container ourselves, so the 'scroll'
  // listener below can tell "the app just auto-scrolled" apart from "the
  // user just scrolled manually" — only the latter should disable follow
  // mode and reveal the Sync button.
  let programmaticScrollDrawer = false;
  let programmaticScrollFs = false;

  function scrollActiveLyricIntoView(el, isFs) {
    if (isFs) programmaticScrollFs = true;
    else programmaticScrollDrawer = true;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    // Smooth scrolling fires several 'scroll' events over ~300-500ms; keep
    // the programmatic flag up long enough to cover all of them.
    setTimeout(() => {
      if (isFs) programmaticScrollFs = false;
      else programmaticScrollDrawer = false;
    }, 600);
  }

  function updateActiveLyricLine() {
    if (state.parsedLyricLines.length === 0) return;
    const t = els.audioEl.currentTime;
    let activeIdx = -1;
    for (let i = 0; i < state.parsedLyricLines.length; i++) {
      if (state.parsedLyricLines[i].time <= t) activeIdx = i;
      else break;
    }

    [els.lyricsBody, els.fsLyricsBody].forEach((container) => {
      const lineEls = container.children;
      for (let i = 0; i < lineEls.length; i++) {
        lineEls[i].classList.toggle('active', i === activeIdx);
      }
    });

    if (activeIdx < 0) return;
    if (state.drawerOpen && state.drawerTab === 'lyrics' && state.lyricsFollowDrawer) {
      const el = els.lyricsBody.children[activeIdx];
      if (el) scrollActiveLyricIntoView(el, false);
    }
    if (state.fullscreenOpen && state.lyricsFollowFs) {
      const el = els.fsLyricsBody.children[activeIdx];
      if (el) scrollActiveLyricIntoView(el, true);
    }
  }

  function jumpToActiveLyricLine(container, isFs) {
    const activeEl = container.querySelector('.lyrics-line.active');
    if (activeEl) scrollActiveLyricIntoView(activeEl, isFs);
  }

  els.lyricsBody.addEventListener('scroll', () => {
    if (programmaticScrollDrawer) return;
    state.lyricsFollowDrawer = false;
    els.lyricsSyncBtn.classList.add('visible');
  });

  els.fsLyricsBody.addEventListener('scroll', () => {
    if (programmaticScrollFs) return;
    state.lyricsFollowFs = false;
    els.fsLyricsSyncBtn.classList.add('visible');
  });

  els.lyricsSyncBtn.addEventListener('click', () => {
    state.lyricsFollowDrawer = true;
    els.lyricsSyncBtn.classList.remove('visible');
    jumpToActiveLyricLine(els.lyricsBody, false);
  });

  els.fsLyricsSyncBtn.addEventListener('click', () => {
    state.lyricsFollowFs = true;
    els.fsLyricsSyncBtn.classList.remove('visible');
    jumpToActiveLyricLine(els.fsLyricsBody, true);
  });

  // ================= Keyboard shortcuts =================
  document.addEventListener('keydown', (e) => {
    if (e.key === 'F11') {
      e.preventDefault();
      window.api.toggleNativeFullscreen();
      return;
    }

    if (e.key === 'Escape' && state.fullscreenOpen) {
      e.preventDefault();
      closeFullscreen();
      return;
    }

    const tag = (e.target.tagName || '').toLowerCase();
    const isTyping = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
    if (isTyping) return;

    if (e.key === 'Escape') {
      window.api.isNativeFullscreen().then((isFs) => {
        if (isFs) window.api.toggleNativeFullscreen();
      });
      return;
    }

    if (e.code === 'Space') {
      e.preventDefault();
      els.playBtn.click();
    } else if (e.ctrlKey && e.code === 'ArrowRight') {
      e.preventDefault();
      els.nextBtn.click();
    } else if (e.ctrlKey && e.code === 'ArrowLeft') {
      e.preventDefault();
      els.prevBtn.click();
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 's') {
      els.shuffleBtn.click();
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'r') {
      els.repeatBtn.click();
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'l') {
      els.lyricsToggleBtn.click();
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      toggleFullscreen();
    }
  });

  // ================= Boot =================
  init();
})();
