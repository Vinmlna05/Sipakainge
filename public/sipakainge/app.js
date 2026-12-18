import {
    kelurahan,
    getKel,
    normalize,
    fmt,
    labels,
    filterProjects,
} from './data.js';
import { mountCity } from './scene.js';
const $ = (s, root = document) => root.querySelector(s),
    app = $('#app'),
    params = new URLSearchParams(location.search),
    preview = location.pathname.startsWith('/sipakainge/');
const paths = {
    landing: preview ? '/sipakainge/index.html' : '/',
    portal: preview ? '/sipakainge/index.html' : '/publik',
    detail: preview ? '/sipakainge/index.html' : '/publik/proyek/',
};
const href = (page, options = {}) => {
    const q = new URLSearchParams();
    if (preview && page !== 'landing') q.set('page', page);
    for (const [k, v] of Object.entries(options))
        if (v && !(page === 'detail' && k === 'id' && !preview)) q.set(k, v);
    return (
        paths[page] +
        (page === 'detail' && !preview ? encodeURIComponent(options.id) : '') +
        (q.size ? '?' + q : '')
    );
};
const page = preview
    ? params.get('page') || 'landing'
    : location.pathname.startsWith('/publik/proyek/')
      ? 'detail'
      : location.pathname.startsWith('/publik')
        ? 'portal'
        : 'landing';
const motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) =>
    String(s ?? '').replace(
        /[&<>"']/g,
        (c) =>
            ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            })[c],
    );
const icons = {
    pin: '<path d="M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    down: '<path d="M12 4v15m-6-6 6 6 6-6"/>',
    map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    calendar:
        '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18"/>',
    road: '<path d="M8 3 3 21M16 3l5 18M12 3v4m0 4v3m0 4v3"/>',
    alert: '<path d="M10.3 4 2.8 18a1 1 0 0 0 .9 1.5h16.6a1 1 0 0 0 .9-1.5L13.7 4a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 3h.01"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    shield: '<path d="m12 3 8 3v6c0 4-4 7-8 9-4-2-8-5-8-9V6z"/><path d="m8 12 3 3 5-6"/>',
    people: '<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 4a3 3 0 0 1 0 6m0 4a5 5 0 0 1 4 5v1"/>',
    link: '<path d="M10 13a4 4 0 0 0 6 1l4-4a4 4 0 0 0-6-6l-2 2m2 5a4 4 0 0 0-6-1l-4 4a4 4 0 0 0 6 6l2-2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9h.01"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    back: '<path d="M19 12H5m6-6-6 6 6 6"/>',
    box: '<path d="m12 3 9 5v8l-9 5-9-5V8zM3 8l9 5 9-5m-9 5v8"/>',
};
const icon = (n, size = 18) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n] || icons.info}</svg>`;
let selected = '';
if (params.has('kel')) selected = getKel(params.get('kel'))?.id || '';
else if (page === 'landing') {
    try {
        selected = getKel(localStorage.getItem('sipakainge.kel'))?.id || '';
    } catch {}
}
const brand = () =>
    `<a class="brand" href="${href('landing')}"><img src="/sipakainge/logo.svg" alt=""><span><b>SIPAKAINGE</b><small>PORTAL WARGA MAKASSAR</small></span></a>`;
const header = () =>
    `<header class="top"><div class="wrap top-inner">${brand()}<div class="top-right">${page === 'landing' ? '<button class="btn ghost quick-kel" data-picker hidden></button>' : ''}<span class="demo">Data simulasi</span></div></div></header>`;
const footer = () =>
    `<footer class="footer"><div class="wrap"><div class="footer-main">${brand()}<div class="footer-links"><a href="${href('portal', { tab: 'peta' })}">Peta pekerjaan</a><a href="${href('portal', { tab: 'info' })}">Tentang layanan</a><a href="/login" ${preview ? 'data-preview-login' : ''}>Petugas instansi</a></div></div><div class="footer-bottom"><span>Makassar Hackathon 2026 · Lontara+ × DevFest</span><span>Data simulasi bukan informasi aktual · Konsep integrasi Lontara+</span></div></div></footer>`;
const picker = () =>
    `<button type="button" class="picker-btn" data-picker aria-haspopup="dialog"><span class="pin">${icon('pin', 20)}</span><span class="picker-text"><strong data-kel-name> ${selected ? esc(getKel(selected).nama) : page === 'landing' ? 'Ketik nama kelurahan…' : 'Semua kelurahan'}</strong><small data-kel-sub>${selected ? 'Kec. ' + esc(getKel(selected).kecamatan) : 'Pilih dari 153 kelurahan di Makassar'}</small></span><span class="end-icon">${icon('chev')}</span></button>`;
const dialog = () =>
    `<dialog class="dialog" id="kel-dialog" aria-labelledby="kel-title"><div class="dialog-head"><h2 id="kel-title">Pilih kelurahan</h2><button class="icon-btn" data-close aria-label="Tutup">${icon('close')}</button></div><label class="search-box">${icon('search')}<input id="kel-search" type="search" placeholder="Cari nama kelurahan atau kecamatan…" aria-label="Cari kelurahan" autocomplete="off"></label><div id="kel-count" class="dialog-count" aria-live="polite"></div><div id="kel-options" class="option-list"></div></dialog>`;
const badge = (p) =>
    `<span class="status" style="--status:${labels[p.statusPelaksanaan].color}"><i></i>${labels[p.statusPelaksanaan].text}</span>`;
const progress = (p) =>
    `<div class="progress-head"><span>Progres fisik</span><b>${p.progres}%</b></div><div class="progress" role="progressbar" aria-label="Progres fisik" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.progres}"><span style="width:${p.progres}%"></span></div>`;
const card = (p, map = false) =>
    `<article class="project ${map && chosen === p.id ? 'selected' : ''}" ${map ? 'data-card-id="' + p.id + '"' : ''}><div class="project-top"><span class="agency">${esc(p.instansi)}</span>${badge(p)}</div>${map ? `<button class="map-select" data-select="${p.id}" aria-label="Tampilkan ${esc(p.nama)} di peta">` : ''}<h3>${esc(p.nama)}</h3><div class="road">${icon('pin', 14)}${esc(p.ruas)}</div>${map ? '</button>' : ''}${progress(p)}<div class="project-meta"><div>${icon('calendar', 15)} Estimasi selesai: <b>${fmt(p.tanggalSelesai)}</b></div><div class="${p.dampak !== 'Tidak ada' ? 'impact' : ''}">${icon(p.dampak === 'Tidak ada' ? 'check' : 'alert', 15)}${p.dampak === 'Tidak ada' ? 'Tidak ada gangguan akses' : esc(p.dampak)}</div></div><a class="card-link" href="${href('detail', { id: p.id, kel: selected })}">Detail pekerjaan ${icon('arrow', 16)}</a></article>`;
const empty = (title, desc, action = '') =>
    `<div class="empty"><span class="empty-icon">${icon('map', 25)}</span><h3>${title}</h3><p>${desc}</p>${action}</div>`;
const lontara = () =>
    `<button class="btn secondary" data-lontara>${icon('link', 16)} Lapor masalah di Lontara+</button>`;
function toast(text) {
    $('.toast')?.remove();
    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.textContent = text;
    document.body.append(el);
    setTimeout(() => el.remove(), 4200);
}
function layout(content) {
    app.innerHTML = header() + content + footer() + dialog();
    document.addEventListener('click', (e) => {
        const b = e.target.closest('[data-picker]');
        if (b) openPicker(b);
        if (e.target.closest('[data-close]')) $('#kel-dialog').close();
        if (e.target.closest('[data-lontara]'))
            toast('Konsep integrasi — belum terhubung ke Lontara+ produksi.');
        if (e.target.closest('[data-preview-login]')) {
            e.preventDefault();
            toast('Jalankan Laravel untuk mengakses portal petugas.');
        }
    });
    const search = $('#kel-search');
    search.addEventListener('input', renderOptions);
    search.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            $('#kel-options button')?.focus();
        }
    });
    $('#kel-options').addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            const opts = [...$('#kel-options').querySelectorAll('button')],
                i = opts.indexOf(document.activeElement);
            if (i === 0 && e.key === 'ArrowUp') search.focus();
            else
                opts[
                    Math.max(
                        0,
                        Math.min(
                            opts.length - 1,
                            i + (e.key === 'ArrowDown' ? 1 : -1),
                        ),
                    )
                ]?.focus();
        }
    });
    $('#kel-dialog').addEventListener('click', (e) => {
        if (e.target === $('#kel-dialog')) $('#kel-dialog').close();
    });
}
function openPicker() {
    const d = $('#kel-dialog');
    $('#kel-search').value = '';
    renderOptions();
    if (!d.open) d.showModal();
    $('#kel-search').focus();
}
function renderOptions() {
    const q = normalize($('#kel-search').value);
    const list = kelurahan
        .filter(
            (k) =>
                !q ||
                normalize(k.nama).includes(q) ||
                normalize(k.kecamatan).includes(q),
        )
        .sort(
            (a, b) =>
                Number(normalize(b.nama).startsWith(q)) -
                    Number(normalize(a.nama).startsWith(q)) ||
                a.nama.localeCompare(b.nama, 'id'),
        );
    $('#kel-count').textContent = list.length + ' kelurahan ditemukan';
    $('#kel-options').innerHTML =
        (page !== 'landing'
            ? `<button data-kel=""><span><b>Semua kelurahan</b><small>Seluruh Makassar</small></span>${!selected ? icon('check') : ''}</button>`
            : '') +
        list
            .map(
                (k) =>
                    `<button data-kel="${k.id}" class="${selected === k.id ? 'active' : ''}"><span><b>${esc(k.nama)}</b><small>Kec. ${esc(k.kecamatan)}</small></span>${selected === k.id ? icon('check') : icon('arrow', 15)}</button>`,
            )
            .join('') +
        (!list.length
            ? '<p style="padding:12px;color:#566b61">Tidak ada kelurahan yang cocok.</p>'
            : '');
    $('#kel-options')
        .querySelectorAll('[data-kel]')
        .forEach(
            (b) =>
                (b.onclick = () => {
                    choose(b.dataset.kel);
                    $('#kel-dialog').close();
                }),
        );
}
function choose(id) {
    selected = id;
    const u = new URL(location.href);
    if (id) u.searchParams.set('kel', id);
    else if (page === 'portal') u.searchParams.delete('kel');
    else u.searchParams.set('kel', '');
    history.replaceState(null, '', u);
    if (page === 'landing') {
        try {
            localStorage.setItem('sipakainge.kel', id);
        } catch {}
        renderLandingResults();
        updatePicker();
        requestAnimationFrame(() =>
            $('#results').scrollIntoView({
                behavior: motion() ? 'instant' : 'smooth',
            }),
        );
    } else if (page === 'portal') {
        chosen = '';
        updatePicker();
        updatePortal();
        updateTabs();
    }
}
function updatePicker() {
    const k = getKel(selected);
    document
        .querySelectorAll('[data-kel-name]')
        .forEach(
            (el) =>
                (el.textContent = k
                    ? k.nama
                    : page === 'landing'
                      ? 'Ketik nama kelurahan…'
                      : 'Semua kelurahan'),
        );
    document
        .querySelectorAll('[data-kel-sub]')
        .forEach(
            (el) =>
                (el.textContent = k
                    ? 'Kec. ' + k.kecamatan
                    : 'Pilih dari 153 kelurahan di Makassar'),
        );
    const quick = $('.quick-kel');
    if (quick) {
        quick.hidden = !k;
        quick.textContent = k ? 'Kel. ' + k.nama + ' ▾' : '';
    }
}
function renderLanding() {
    layout(
        `<main id="main"><section class="hero"><div class="wrap hero-inner"><div class="hero-copy"><div class="eyebrow">Kota terhubung · Warga terinformasi</div><h1>Cek pekerjaan jalan <em>di kelurahanmu.</em></h1><p>Pilih kelurahan untuk mengetahui galian dan perbaikan jalan yang sedang dikerjakan, siapa pelaksananya, dan kapan selesai.</p><div class="picker-shell"><span class="picker-label">Cari pekerjaan di sekitar kamu</span>${picker()}<div class="under-picker">${icon('shield', 14)} Tanpa login · Data simulasi bukan informasi aktual</div></div><a class="hero-link" href="${href('portal', { tab: 'peta' })}">${icon('map', 16)} Jelajahi peta Makassar ${icon('arrow', 15)}</a></div><div class="visual" aria-hidden="true"><div class="visual-ring"></div><canvas id="city"></canvas><div class="visual-label"><i></i> Visualisasi kota · 3D</div><div class="visual-caption"><span>${icon('box', 16)}</span> Ilustrasi infrastruktur perkotaan</div></div></div><div class="scroll-note">${icon('down', 16)} Gulir untuk mengetahui lebih lanjut</div></section><section class="section results" id="results"><div class="wrap"><div class="section-head"><div><div class="eyebrow">Info pekerjaan jalan</div><h2 id="results-title">Sedang dikerjakan</h2><p id="results-desc" aria-live="polite">Pilih kelurahan di atas untuk melihat pekerjaan jalan di sekitarmu.</p></div><a id="result-map" class="btn secondary" href="${href('portal', { tab: 'peta', kel: selected })}">${icon('map', 17)} Lihat di peta</a></div><div id="result-content"></div></div></section><section class="section about" id="about"><div class="wrap"><div class="eyebrow">Kenali SIPAKAINGE</div><h2>Apa itu SIPAKAINGE?</h2><p class="intro">Saling mengingatkan, untuk jalan yang lebih baik.</p><div class="about-grid"><article class="about-item reveal"><div class="about-icon">${icon('people', 23)}</div><h3>Saling mengingatkan</h3><p>Pemkot dan penyedia utilitas saling mengingatkan agar rencana galian tidak bertabrakan dan jalan tidak dibongkar berulang.</p></article><article class="about-item reveal"><div class="about-icon">${icon('map', 23)}</div><h3>Informasi untuk warga</h3><p>Lihat lokasi pekerjaan, pelaksana, progres, dan perkiraan selesai tanpa perlu membuat akun.</p></article><article class="about-item reveal"><div class="about-icon">${icon('shield', 23)}</div><h3>Hanya yang berizin</h3><p>Hanya pekerjaan berizin ditampilkan. Progres dan estimasi diperbarui oleh pelaksana; estimasi bisa berubah.</p></article></div><div class="about-note">${lontara()}<small>Konsep integrasi, belum terhubung ke Lontara+ produksi.</small></div></div></section></main>`,
    );
    renderLandingResults();
    updatePicker();
    mountCity($('#city'));
    if (!motion() && 'IntersectionObserver' in window) {
        const ob = new IntersectionObserver(
            (entries) =>
                entries.forEach((e) => {
                    if (e.isIntersecting) {
                        e.target.classList.remove('before');
                        ob.unobserve(e.target);
                    }
                }),
            { threshold: 0.08 },
        );
        document.querySelectorAll('.reveal').forEach((el) => {
            el.classList.add('before');
            ob.observe(el);
        });
    }
}
function renderLandingResults() {
    const k = getKel(selected),
        list = filterProjects(selected),
        active = list.filter((p) => p.statusPelaksanaan === 'Sedang berjalan'),
        next = list.filter((p) => p.statusPelaksanaan === 'Direncanakan');
    $('#results-title').textContent = k
        ? 'Sedang dikerjakan di Kel. ' + k.nama
        : 'Sedang dikerjakan';
    $('#results-desc').textContent = k
        ? `Kec. ${k.kecamatan} · ${active.length} sedang berjalan • ${next.length} segera dimulai · Data simulasi`
        : 'Pilih kelurahan di atas untuk melihat pekerjaan jalan di sekitarmu.';
    $('#result-map').href = href('portal', { tab: 'peta', kel: selected });
    $('#result-content').innerHTML = !k
        ? empty(
              'Mulai dari kelurahanmu',
              'Pilih lokasi untuk menemukan pekerjaan yang relevan.',
              `<button class="btn primary" data-picker>${icon('pin', 16)} Pilih kelurahan</button>`,
          )
        : (active.length
              ? `<div class="project-grid">${active.map((p) => card(p)).join('')}</div>`
              : empty(
                    'Belum ada pekerjaan berjalan',
                    `Tidak ada pekerjaan jalan berizin yang sedang berjalan di Kel. ${esc(k.nama)} pada data simulasi.`,
                    `<a class="btn secondary" href="${href('portal', { tab: 'peta' })}">Lihat seluruh Makassar ${icon('arrow', 16)}</a>`,
                )) +
          (next.length
              ? `<details class="upcoming"><summary>${next.length} pekerjaan segera dimulai</summary><div class="project-grid">${next.map((p) => card(p)).join('')}</div></details>`
              : '');
}
let tab = params.get('tab') || 'peta';
if (!['peta', 'proyek', 'info'].includes(tab)) tab = 'peta';
let query = '',
    filterStatus = '',
    chosen = params.get('project') || '',
    mapController = null;
const legend = () =>
    Object.entries(labels)
        .map(
            ([k, v]) =>
                `<span class="status" style="--status:${v.color}"><i></i>${v.text}</span>`,
        )
        .join('');
const mapMarkup = () =>
    `<div class="map-card" id="map-host"><div class="map-toolbar"><strong>Peta pekerjaan aktif</strong><div class="seg" aria-label="Mode peta"><button data-mode="2d" aria-pressed="true">2D</button><button data-mode="3d" aria-pressed="false">3D</button></div></div><div class="map-stack"><div class="map-fallback"></div><div class="map-view" aria-label="Peta interaktif ArcGIS"></div></div><div class="map-status"><span class="map-message" role="status">Memuat ArcGIS…</span><button class="retry" hidden>Coba lagi</button></div><div class="legend">${legend()}</div></div>`;
function updateTabs() {
    document.querySelectorAll('[data-tab]').forEach((a) => {
        a.href = href('portal', { tab: a.dataset.tab, kel: selected });
        if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
    });
}
function renderPortal() {
    layout(
        `<main class="portal wrap" id="main"><div class="portal-topline"><a class="btn ghost" href="${href('landing', { kel: selected })}">${icon('back', 16)} Beranda</a><span class="eyebrow">Lontara+ / Konsep integrasi</span></div><h1>Info pekerjaan jalan Makassar</h1><p class="portal-intro">Temukan lokasi pekerjaan berizin, progres, dan dampaknya. Data simulasi bukan informasi aktual.</p><div class="filters"><label class="search-box">${icon('search')}<input id="project-search" type="search" placeholder="Cari ruas jalan atau lokasi…" aria-label="Cari pekerjaan jalan"></label>${picker()}</div><nav class="tabs" aria-label="Portal warga">${[
            ['peta', 'map', 'Peta'],
            ['proyek', 'list', 'Proyek'],
            ['info', 'info', 'Info'],
        ]
            .map(
                ([t, i, n]) =>
                    `<a class="tab" data-tab="${t}" href="${href('portal', { tab: t, kel: selected })}">${icon(i, 17)} ${n}</a>`,
            )
            .join('')}</nav><div id="portal-content"></div></main>`,
    );
    updateTabs();
    $('#project-search').addEventListener('input', (e) => {
        query = e.target.value;
        chosen = '';
        updatePortal();
    });
    document.querySelectorAll('[data-tab]').forEach(
        (a) =>
            (a.onclick = (e) => {
                e.preventDefault();
                tab = a.dataset.tab;
                history.replaceState(null, '', a.href);
                updateTabs();
                renderTab();
            }),
    );
    renderTab();
}
async function renderTab() {
    mapController?.destroy();
    mapController = null;
    const root = $('#portal-content');
    if (tab === 'peta') {
        root.innerHTML = `<div id="map-alert"></div><div class="map-layout">${mapMarkup()}<div class="map-list" id="map-list"></div></div>`;
        updatePortal();
        const host = $('#map-host');
        const { makeMap } = await import('./map.js');
        if (!host.isConnected || tab !== 'peta') return;
        mapController = makeMap(host, selectProject);
        mapController.update(filterProjects(selected, query), chosen);
        mapController.start();
    } else if (tab === 'proyek') {
        root.innerHTML = `<div class="chips" aria-label="Filter status">${[
            ['', 'Semua status'],
            ['Sedang berjalan', 'Sedang berjalan'],
            ['Direncanakan', 'Segera dimulai'],
            ['Selesai', 'Baru selesai'],
        ]
            .map(
                ([v, n]) =>
                    `<button class="chip ${v === filterStatus ? 'active' : ''}" data-status="${v}" aria-pressed="${v === filterStatus}">${n}</button>`,
            )
            .join('')}</div><div id="catalog"></div>`;
        root.querySelectorAll('[data-status]').forEach(
            (b) =>
                (b.onclick = () => {
                    filterStatus = b.dataset.status;
                    root.querySelectorAll('[data-status]').forEach((c) => {
                        c.classList.toggle('active', c === b);
                        c.setAttribute('aria-pressed', String(c === b));
                    });
                    updatePortal();
                }),
        );
        updatePortal();
    } else
        root.innerHTML = `<div class="info-grid"><section class="info-box"><h2>Legenda & informasi peta</h2><div class="legend" style="padding:0;border:0">${legend()}</div><p>Warna menunjukkan status pekerjaan, bukan konflik internal. Mode 3D tersedia bila perangkat dan layanan ArcGIS mendukung.</p><p>Data dan koordinat pada demo ini adalah ilustrasi. Tidak digunakan untuk navigasi atau keputusan perjalanan nyata.</p>${lontara()}<p>Konsep integrasi, belum terhubung ke Lontara+ produksi.</p></section><section class="info-box"><h2>Pertanyaan umum</h2>${[
            [
                'Mengapa jalan sering digali berulang?',
                'Karena rencana tiap instansi sering tidak disinkronkan.',
            ],
            [
                'Apa itu gali sekali?',
                'Pekerjaan beberapa instansi digabung atau diurutkan agar jalan dibongkar dan dipulihkan sekali.',
            ],
            [
                'Dari mana data ini?',
                'Dari skenario data simulasi proyek yang berizin.',
            ],
            [
                'Mengapa proyek di dekat saya tidak muncul?',
                'Hanya pekerjaan berizin yang memenuhi kriteria waktu dan status ditampilkan.',
            ],
            [
                'Bagaimana melaporkan masalah?',
                'Melalui fitur aduan Lontara+ setelah integrasi tersedia.',
            ],
        ]
            .map(
                ([q, a]) =>
                    `<details><summary>${q}</summary><p>${a}</p></details>`,
            )
            .join('')}</section></div>`;
}
function selectProject(id) {
    chosen = id;
    mapController?.select(id);
    renderMapList(filterProjects(selected, query));
    const el = document.querySelector(`[data-card-id="${id}"]`);
    if (el && innerWidth <= 900)
        el.scrollIntoView({
            behavior: motion() ? 'instant' : 'smooth',
            block: 'nearest',
        });
}
function renderMapList(list) {
    const root = $('#map-list');
    if (!root) return;
    root.innerHTML =
        `<h2>${list.length} pekerjaan ditemukan</h2>` +
        (list.length
            ? list.map((p) => card(p, true)).join('')
            : empty(
                  'Tidak ada hasil',
                  'Ubah pencarian atau filter kelurahan.',
              ));
    root.querySelectorAll('[data-select]').forEach(
        (b) => (b.onclick = () => selectProject(b.dataset.select)),
    );
}
function updatePortal() {
    if (tab === 'peta') {
        const list = filterProjects(selected, query);
        if (!list.some((p) => p.id === chosen)) chosen = '';
        const alert = $('#map-alert');
        if (!alert) return;
        alert.innerHTML = list.some(
            (p) =>
                p.statusPelaksanaan === 'Sedang berjalan' &&
                p.dampak !== 'Tidak ada',
        )
            ? `<div class="alert">${icon('alert', 18)} Perhatikan gangguan akses jalan pada pekerjaan aktif (simulasi).</div>`
            : '';
        renderMapList(list);
        mapController?.update(list, chosen);
    } else if (tab === 'proyek') {
        const list = filterProjects(selected, query, filterStatus),
            cat = $('#catalog');
        if (cat)
            cat.innerHTML = list.length
                ? `<div class="project-grid">${list.map((p) => card(p)).join('')}</div>`
                : empty(
                      'Tidak ada hasil',
                      'Ubah pencarian atau filter kelurahan.',
                  );
    }
}
function renderDetail() {
    const id = preview
            ? params.get('id')
            : decodeURIComponent(location.pathname.split('/').pop()),
        p = filterProjects().find((x) => x.id === id);
    if (!p) {
        layout(
            `<main class="portal wrap" id="main">${empty('Pekerjaan tidak ditemukan', 'Data tidak tersedia untuk publik.', `<a class="btn primary" href="${href('portal')}">Kembali ke peta</a>`)}</main>`,
        );
        return;
    }
    layout(
        `<main class="portal wrap" id="main"><a class="btn ghost" href="${href('portal', { tab: 'proyek', kel: selected })}">${icon('back', 16)} Kembali ke proyek</a><div style="margin-top:16px">${badge(p)}</div><h1>${esc(p.nama)}</h1><p class="portal-intro">${esc(p.ruas)} · ${p.kelurahanIds.map((k) => esc(getKel(k)?.nama)).join(', ')} · Data simulasi bukan informasi aktual</p><div class="detail-grid"><section class="detail-body"><h2>Informasi pekerjaan</h2><div class="project-meta"><div>${icon('people')} Pelaksana: <b>${esc(p.instansi)}</b></div><div>${icon('road')} Jenis: <b>${esc(p.jenis)}</b></div><div>${icon('calendar')} Mulai: <b>${fmt(p.tanggalMulai)}</b></div><div>${icon('calendar')} Estimasi selesai: <b>${fmt(p.tanggalSelesai)}</b></div><div class="${p.dampak !== 'Tidak ada' ? 'impact' : ''}">${icon('alert')} Dampak akses: ${esc(p.dampak)}</div></div>${progress(p)}<p>${esc(p.ringkasanWarga)}</p><p style="font-size:12px">Ringkasan simulasi, bukan keluaran Gemini. Estimasi dapat berubah.</p></section>${mapMarkup()}</div><div class="detail-actions"><a class="btn primary" href="${href('portal', { tab: 'peta', kel: selected, project: p.id })}">${icon('map')} Lihat di peta</a><button class="btn secondary" id="share">${icon('link')} Bagikan tautan</button>${lontara()}</div></main>`,
    );
    $('#share').onclick = async () => {
        try {
            if (navigator.share)
                await navigator.share({ title: p.nama, url: location.href });
            else if (navigator.clipboard)
                (await navigator.clipboard.writeText(location.href),
                    toast('Tautan disalin.'));
            else prompt('Salin tautan ini:', location.href);
        } catch (e) {
            if (e.name !== 'AbortError')
                prompt('Salin tautan ini:', location.href);
        }
    };
    import('./map.js').then(({ makeMap }) => {
        const m = makeMap($('#map-host'), (id) => m.select(id));
        m.update([p], p.id);
        m.start();
    });
}
if (page === 'landing') renderLanding();
else if (page === 'portal') renderPortal();
else if (page === 'detail') renderDetail();
else renderLanding();
