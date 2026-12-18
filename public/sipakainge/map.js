import { labels } from './data.js';
const SDK = 'https://js.arcgis.com/4.34/';
let loadPromise;
function loadSDK() {
    if (loadPromise) return loadPromise;
    loadPromise = new Promise((resolve, reject) => {
        const timeout = setTimeout(
            () => reject(new Error('SDK timeout')),
            12000,
        );
        const css = document.createElement('link');
        css.rel = 'stylesheet';
        css.href = SDK + 'esri/themes/light/main.css';
        document.head.append(css);
        const script = document.createElement('script');
        script.src = SDK;
        script.async = true;
        script.onload = () => {
            clearTimeout(timeout);
            resolve();
        };
        script.onerror = () => {
            clearTimeout(timeout);
            reject(new Error('SDK gagal dimuat'));
        };
        document.head.append(script);
    }).catch((e) => {
        loadPromise = null;
        throw e;
    });
    return loadPromise;
}
const modules = (names) =>
    new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('Modul timeout')), 12000);
        window.require(
            names,
            (...m) => {
                clearTimeout(t);
                resolve(m);
            },
            (e) => {
                clearTimeout(t);
                reject(e);
            },
        );
    });
const deadline = (p, ms = 18000) =>
    new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('Peta timeout')), ms);
        Promise.resolve(p).then(
            (x) => {
                clearTimeout(t);
                resolve(x);
            },
            (e) => {
                clearTimeout(t);
                reject(e);
            },
        );
    });
const bounds = (projects) => {
    const all = projects.flatMap((p) => p.koridor);
    if (!all.length) return [119.435, -5.151, 11];
    const xs = all.map((x) => x[0]),
        ys = all.map((x) => x[1]);
    return [
        (Math.min(...xs) + Math.max(...xs)) / 2,
        (Math.min(...ys) + Math.max(...ys)) / 2,
        projects.length === 1 ? 16 : 12,
    ];
};
export function makeMap(host, onSelect) {
    let view = null,
        layer = null,
        Graphic = null,
        Point = null,
        Polyline = null,
        mode = '2d',
        version = 0,
        projects = [],
        chosen = '',
        disposed = false;
    const live = host.querySelector('.map-view'),
        fallback = host.querySelector('.map-fallback'),
        status = host.querySelector('.map-message'),
        retry = host.querySelector('.retry'),
        toggles = [...host.querySelectorAll('[data-mode]')];
    function schematic() {
        const all = projects.flatMap((p) => p.koridor),
            xs = all.map((x) => x[0]),
            ys = all.map((x) => x[1]);
        let x0 = all.length ? Math.min(...xs) - 0.002 : 119.4,
            x1 = all.length ? Math.max(...xs) + 0.002 : 119.53,
            y0 = all.length ? Math.min(...ys) - 0.002 : -5.2,
            y1 = all.length ? Math.max(...ys) + 0.002 : -5.1;
        let px = ([x, y]) => [
            45 + ((x - x0) / (x1 - x0)) * 510,
            345 - ((y - y0) / (y1 - y0)) * 290,
        ];
        const lines = projects
            .map((p) => {
                let a = p.koridor.map(px),
                    m = a[Math.floor(a.length / 2)],
                    c = labels[p.statusPelaksanaan].color;
                return `<g class="schematic" role="button" tabindex="0" aria-label="Pilih ${p.ruas}" data-map-project="${p.id}"><polyline points="${a.map((v) => v.join(',')).join(' ')}" fill="none" stroke="white" stroke-width="${chosen === p.id ? 16 : 12}" stroke-linecap="round"/><polyline points="${a.map((v) => v.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${chosen === p.id ? 10 : 7}" stroke-linecap="round"/><circle cx="${m[0]}" cy="${m[1]}" r="10" fill="${c}" stroke="white" stroke-width="3"/><text x="${Math.min(m[0] + 12, 480)}" y="${Math.max(m[1] - 13, 30)}" font-size="12" fill="#183b2d" font-weight="700" stroke="#edf3e9" stroke-width="3" paint-order="stroke">${p.id}</text></g>`;
            })
            .join('');
        fallback.innerHTML = `<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid meet" aria-label="Skema koridor simulasi, bukan peta navigasi"><defs><pattern id="grid" width="42" height="42" patternUnits="userSpaceOnUse"><rect width="42" height="42" fill="#e6eee1"/><path d="M42 0H0V42" fill="none" stroke="#d0dfce" stroke-width="1"/></pattern></defs><rect width="600" height="400" fill="url(#grid)"/><path d="M568 49V20l-7 12h14z" fill="#486452"/><text x="568" y="62" text-anchor="middle" fill="#486452" font-size="11">U</text>${lines || '<text x="300" y="200" text-anchor="middle" fill="#587060" font-size="14">Tidak ada koridor pada filter ini</text>'}<text x="300" y="383" text-anchor="middle" fill="#587060" font-size="11">Skema koordinat demo • bukan peta jalan</text></svg><span class="fallback-tag">SKEMA OFFLINE</span>`;
        fallback.querySelectorAll('[data-map-project]').forEach((el) => {
            el.onclick = () => onSelect(el.dataset.mapProject);
            el.onkeydown = (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(el.dataset.mapProject);
                }
            };
        });
    }
    function graphics() {
        if (!layer || !Graphic) return;
        layer.removeAll();
        for (const p of projects) {
            const color = labels[p.statusPelaksanaan].color,
                active = chosen === p.id;
            const mid = p.koridor[Math.floor(p.koridor.length / 2)];
            const geometry = new Polyline({
                paths: [p.koridor],
                spatialReference: { wkid: 4326 },
            });
            const attrs = { id: p.id };
            const line =
                mode === '3d'
                    ? {
                          type: 'line-3d',
                          symbolLayers: [
                              {
                                  type: 'line',
                                  size: active ? 7 : 5,
                                  material: { color },
                              },
                          ],
                      }
                    : {
                          type: 'simple-line',
                          color,
                          width: active ? 7 : 4,
                          cap: 'round',
                      };
            layer.add(
                new Graphic({ geometry, symbol: line, attributes: attrs }),
            );
            const point =
                mode === '3d'
                    ? {
                          type: 'point-3d',
                          symbolLayers: [
                              {
                                  type: 'object',
                                  resource: { primitive: 'sphere' },
                                  width: active ? 24 : 15,
                                  material: { color },
                              },
                          ],
                          verticalOffset: {
                              screenLength: 25,
                              maxWorldLength: 60,
                              minWorldLength: 5,
                          },
                          callout: { type: 'line', color: 'white', size: 1 },
                      }
                    : {
                          type: 'simple-marker',
                          color,
                          size: active ? 14 : 10,
                          outline: { color: 'white', width: 2 },
                      };
            layer.add(
                new Graphic({
                    geometry: new Point({
                        longitude: mid[0],
                        latitude: mid[1],
                    }),
                    symbol: point,
                    attributes: attrs,
                }),
            );
        }
    }
    function move(id) {
        if (!view) return;
        const p = projects.find((p) => p.id === id);
        if (!p) return;
        const [x, y] = p.koridor[Math.floor(p.koridor.length / 2)];
        const opts = {
            animate: !matchMedia('(prefers-reduced-motion: reduce)').matches,
        };
        const target =
            mode === '3d'
                ? {
                      target: new Point({ longitude: x, latitude: y }),
                      zoom: 16,
                      tilt: 55,
                      heading: 25,
                  }
                : { center: [x, y], zoom: 16 };
        view.goTo(target, opts).catch(() => {});
    }
    function resetExtent() {
        if (!view) return;
        const [x, y, z] = bounds(projects);
        const target =
            mode === '3d'
                ? {
                      target: new Point({ longitude: x, latitude: y }),
                      zoom: z,
                      tilt: 48,
                      heading: 20,
                  }
                : { center: [x, y], zoom: z };
        view.goTo(target, { animate: false }).catch(() => {});
    }
    function clear() {
        if (view) {
            view.destroy();
            view = null;
        }
        layer = null;
        live.replaceChildren();
        live.classList.remove('ready');
        fallback.hidden = false;
    }
    async function init(next = '2d') {
        const ticket = ++version;
        clear();
        mode = next;
        toggles.forEach((b) =>
            b.setAttribute('aria-pressed', String(b.dataset.mode === next)),
        );
        status.textContent = `Memuat ArcGIS ${next.toUpperCase()}… Skema cadangan tersedia.`;
        retry.hidden = true;
        let candidate = null;
        try {
            await loadSDK();
            if (disposed || ticket !== version) return;
            const [
                Map,
                MapView,
                SceneView,
                GraphicsLayer,
                G,
                P,
                L,
                TileLayer,
                Basemap,
                config,
                WebScene,
            ] = await modules([
                'esri/Map',
                'esri/views/MapView',
                'esri/views/SceneView',
                'esri/layers/GraphicsLayer',
                'esri/Graphic',
                'esri/geometry/Point',
                'esri/geometry/Polyline',
                'esri/layers/TileLayer',
                'esri/Basemap',
                'esri/config',
                'esri/WebScene',
            ]);
            if (disposed || ticket !== version) return;
            Graphic = G;
            Point = P;
            Polyline = L;
            // Public ArcGIS World Imagery, or optional public WebScene / restricted browser API key.
            const cfg = window.SIPAKAINGE_CONFIG || {};
            if (cfg.arcgisApiKey) config.apiKey = cfg.arcgisApiKey;
            const imagery = new TileLayer({
                url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',
            });
            const base = new Basemap({
                baseLayers: [imagery],
                title: 'Esri World Imagery',
                id: 'sipakainge-imagery',
            });
            if (!(next === '3d' && cfg.webSceneItemId))
                await deadline(imagery.load(), 12000);
            if (disposed || ticket !== version) return;
            const map =
                next === '3d' && cfg.webSceneItemId
                    ? new WebScene({ portalItem: { id: cfg.webSceneItemId } })
                    : new Map({
                          basemap: base,
                          ground: next === '3d' ? 'world-elevation' : undefined,
                      });
            layer = new GraphicsLayer({
                title: 'Koridor pekerjaan (simulasi)',
                elevationInfo: { mode: 'on-the-ground' },
            });
            map.add(layer);
            const [x, y, z] = bounds(projects);
            const C = next === '3d' ? SceneView : MapView;
            candidate = new C({
                container: live,
                map,
                center: [x, y],
                zoom: z,
                ui: { components: ['zoom', 'compass', 'attribution'] },
                ...(next === '3d'
                    ? {
                          qualityProfile: 'low',
                          environment: {
                              atmosphereEnabled: false,
                              starsEnabled: false,
                          },
                          camera: {
                              position: {
                                  longitude: x,
                                  latitude: y - 0.014,
                                  z: projects.length === 1 ? 950 : 9000,
                              },
                              tilt: 45,
                              heading: 0,
                          },
                      }
                    : {}),
            });
            view = candidate;
            graphics();
            await deadline(candidate.when());
            if (disposed || ticket !== version) return;
            live.classList.add('ready');
            fallback.hidden = true;
            status.textContent =
                next === '3d'
                    ? 'ArcGIS SceneView • Koridor simulasi; bangunan 3D bergantung pada WebScene yang tersedia.'
                    : 'ArcGIS MapView • Citra Esri; lokasi koridor adalah simulasi.';
            resetExtent();
            if (chosen) move(chosen);
            candidate.on('click', async (e) => {
                try {
                    const hit = await candidate.hitTest(e, {
                        include: [layer],
                    });
                    const id = hit.results.find(
                        (r) => r.graphic?.attributes?.id,
                    )?.graphic.attributes.id;
                    if (id) onSelect(id);
                } catch {}
            });
        } catch (e) {
            if (disposed || ticket !== version) return;
            clear();
            if (next === '3d') {
                status.textContent = '3D tidak tersedia. Beralih ke peta 2D.';
                init('2d');
                return;
            }
            status.textContent =
                'ArcGIS tidak dapat dimuat. Skema cadangan dan daftar proyek tetap bisa digunakan.';
            retry.hidden = false;
        }
    }
    toggles.forEach(
        (b) =>
            (b.onclick = () => {
                if (mode !== b.dataset.mode || !view) init(b.dataset.mode);
            }),
    );
    retry.onclick = () => init(mode);
    return {
        update(list, id = '', recenter = true) {
            projects = list;
            chosen = id;
            schematic();
            graphics();
            if (recenter) {
                if (id) move(id);
                else resetExtent();
            }
        },
        select(id) {
            chosen = id;
            schematic();
            graphics();
            move(id);
        },
        start() {
            init('2d');
        },
        destroy() {
            disposed = true;
            ++version;
            clear();
        },
    };
}
