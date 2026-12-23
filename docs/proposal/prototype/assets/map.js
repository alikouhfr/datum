/* MapLibre helper. Style: CARTO Positron (keyless). The app targets MapLibre v6 with
   named imports; this prototype loads the v5 UMD build because it runs without a bundler. */

window.datumMap = ({ container, pins = [], selected = null, center = [35.72, 51.40], zoom = 11, metro = null, onSelect = () => {} }) => {
  if (!window.maplibregl) {
    container.innerHTML = '<div class="map__offline mono">Basemap unavailable · CARTO Positron</div>';
    return null;
  }

  const map = new window.maplibregl.Map({
    container,
    style: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
    center: [center[1], center[0]],
    zoom,
    scrollZoom: false,
    dragRotate: false,
    pitchWithRotate: false,
    attributionControl: false,
    fadeDuration: 120
  });

  window.__maps = [...(window.__maps || []), map];
  const markers = new Map();
  let pinnedMetro = null;

  const el = (l) => {
    const b = document.createElement("button");
    b.className = "pin";
    b.type = "button";
    b.dataset.id = l.ref;
    b.setAttribute("aria-label", `${l.address}, ${l.district}, ${l.area} square metres`);
    b.innerHTML = `<span class="pin__tag">${l.ref} · ${l.area} m²</span><i></i>`;
    b.addEventListener("click", (e) => { e.stopPropagation(); onSelect(l.ref); });
    return b;
  };

  const clear = () => {
    markers.forEach((m) => m.remove());
    markers.clear();
  };

  const draw = (list) => {
    clear();
    list.forEach((l) => {
      const m = new window.maplibregl.Marker({ element: el(l), anchor: "center" })
        .setLngLat([l.lng, l.lat]).addTo(map);
      markers.set(l.ref, m);
    });
  };

  const fit = (list) => {
    if (!list.length) return;
    if (list.length === 1) {
      map.jumpTo({ center: [list[0].lng, list[0].lat], zoom: 14 });
      return;
    }
    const bounds = new window.maplibregl.LngLatBounds();
    list.forEach((l) => bounds.extend([l.lng, l.lat]));
    map.fitBounds(bounds, { padding: 56, maxZoom: 13.4, duration: 0 });
  };

  const setSelected = (ref) => {
    markers.forEach((_, id) => {
      const node = markers.get(id).getElement();
      node.dataset.active = id === ref ? "true" : "false";
    });
  };

  const api = {
    map, markers,
    setPins(list) { draw(list); setSelected(selected); fit(list); },
    setSelected,
    fit(list) { fit(list); },
    zoomIn() { map.zoomIn(); },
    zoomOut() { map.zoomOut(); }
  };

  map.on("load", () => {
    draw(pins);
    setSelected(selected);
    fit(pins);
    if (metro) {
      const mEl = document.createElement("div");
      mEl.className = "pin pin--metro";
      mEl.setAttribute("aria-label", `${metro.name} metro, ${metro.min} minute walk`);
      mEl.innerHTML = `<span class="pin__mtag">${metro.name} Metro · ${metro.min} min walk · ${metro.dist} m</span><i></i>`;
      pinnedMetro = new window.maplibregl.Marker({ element: mEl, anchor: "center" })
        .setLngLat([metro.lng, metro.lat]).addTo(map);
    }
    container.parentElement.classList.add("map--ready");
  });

  map.on("error", (e) => {
    const msg = e && e.error ? e.error.message : "";
    if (msg && /style|Failed to fetch|AJAX/i.test(msg)) {
      container.innerHTML = '<div class="map__offline mono">Basemap unavailable · CARTO Positron</div>';
    }
  });

  map.on("click", () => { if (api.onClear) api.onClear(); });

  return api;
};
