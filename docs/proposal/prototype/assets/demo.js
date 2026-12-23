/* Demo inventory for the Datum prototype. Seed data, fixed clock: 23 Dec 2025. */

window.DEMO = {
  now: "2025-12-23T10:00:00+03:30",
  agency: { name: "Daneshvar Properties", office: "District 2 office, Tehran", agent: "Mina Ahmadi", initials: "MA" },
  listings: [
    {
      ref: "D-1042", address: "No. 12, Sarv-e Gharbi Alley", district: "Saadat Abad", districtNo: 2,
      area: 185, beds: 3, baths: 2, floor: 3, floors: 6, built: 2019, deal: "Sale",
      price: 17800000000, deposit: null, rent: null, ppsqm: 96216216,
      parking: 2, storage: 1, facing: "South", serviceCharge: 1200000,
      status: "published", views: 412, updated: "2025-12-21", lat: 35.7672, lng: 51.3735,
      metro: { name: "Sarv", min: 7, dist: 550 },
      model: { state: "ready", size: "4.2 MB", levels: 6, file: "sarvgharbi-v3.glb", tris: 86400, textures: "KTX2 · 2K ×6" },
      agent: "MA"
    },
    {
      ref: "D-1039", address: "Unit 4, 8 Golestan-e Dovvom", district: "Zafaraniyeh", districtNo: 3,
      area: 142, beds: 2, baths: 2, floor: 4, floors: 5, built: 2015, deal: "Sale",
      price: 19600000000, deposit: null, rent: null, ppsqm: 138028169,
      parking: 1, storage: 1, facing: "South-East", serviceCharge: 950000,
      status: "published", views: 238, updated: "2025-12-19", lat: 35.7727, lng: 51.4302,
      metro: { name: "Zafaraniyeh", min: 4, dist: 300 },
      model: { state: "ready", size: "3.1 MB", levels: 5, file: "golestan-dovvom-v2.glb", tris: 71200, textures: "KTX2 · 2K ×4" },
      agent: "SR"
    },
    {
      ref: "D-1031", address: "No. 21, Ordibehesht Alley", district: "Niavaran", districtNo: 1,
      area: 310, beds: 4, baths: 3, floor: 1, floors: 2, built: 2008, deal: "Sale",
      price: 52000000000, deposit: null, rent: null, ppsqm: 167741935,
      parking: 3, storage: 2, facing: "North", serviceCharge: 1800000,
      status: "published", views: 296, updated: "2025-12-16", lat: 35.8088, lng: 51.4695,
      metro: { name: "Niavaran", min: 9, dist: 700 },
      model: { state: "missing", size: null, levels: 2, file: null, note: "Floor plan PDF only" },
      agent: "PN"
    },
    {
      ref: "D-1044", address: "Apt 11, Vanak Park Tower", district: "Vanak", districtNo: 6,
      area: 118, beds: 2, baths: 2, floor: 11, floors: 18, built: 2017, deal: "Rent",
      price: null, deposit: 2500000000, rent: 38000000, ppsqm: null,
      parking: 1, storage: 1, facing: "West", serviceCharge: 1400000,
      status: "published", views: 351, updated: "2025-12-22", lat: 35.7577, lng: 51.4092,
      metro: { name: "Vanak", min: 3, dist: 220 },
      model: { state: "ready", size: "2.6 MB", levels: 18, file: "vanak-park-v4.glb", tris: 64800, textures: "KTX2 · 2K ×3" },
      agent: "MA"
    },
    {
      ref: "D-1027", address: "No. 5, 3rd Gisha Street", district: "Gisha", districtNo: 2,
      area: 96, beds: 2, baths: 1, floor: 1, floors: 4, built: 2006, deal: "Rent",
      price: null, deposit: 1200000000, rent: 22000000, ppsqm: null,
      parking: 1, storage: 1, facing: "East", serviceCharge: 700000,
      status: "published", views: 187, updated: "2025-12-11", lat: 35.7492, lng: 51.3808,
      metro: { name: "Gisha", min: 6, dist: 480 },
      model: { state: "ready", size: "1.9 MB", levels: 4, file: "gisha-3-v1.glb", tris: 52100, textures: "KTX2 · 2K ×2" },
      agent: "SR"
    },
    {
      ref: "D-1046", address: "Unit 7, Ekbatan Phase 3, Block B", district: "Ekbatan", districtNo: 5,
      area: 84, beds: 2, baths: 1, floor: 7, floors: 11, built: 1978, deal: "Rent",
      price: null, deposit: 900000000, rent: 16000000, ppsqm: null,
      parking: 1, storage: 1, facing: "South-West", serviceCharge: 650000,
      status: "published", views: 164, updated: "2025-12-22", lat: 35.7078, lng: 51.3122,
      metro: { name: "Ekbatan", min: 8, dist: 600 },
      model: { state: "processing", size: "2.9 MB", levels: 11, file: "ekbatan-b3-v1.glb", progress: 62, step: "Compressing textures" },
      agent: "PN"
    },
    {
      ref: "D-1035", address: "No. 30, Jordan Boulevard", district: "Jordan", districtNo: 3,
      area: 156, beds: 3, baths: 2, floor: 2, floors: 5, built: 2012, deal: "Sale",
      price: 23400000000, deposit: null, rent: null, ppsqm: 150000000,
      parking: 1, storage: 1, facing: "North", serviceCharge: 800000,
      status: "published", views: 205, updated: "2025-12-18", lat: 35.7701, lng: 51.4392,
      metro: { name: "Jordan", min: 5, dist: 380 },
      model: { state: "ready", size: "5.0 MB", levels: 5, file: "jordan-30-v2.glb", tris: 93800, textures: "KTX2 · 2K ×5" },
      agent: "MA"
    },
    {
      ref: "D-1022", address: "No. 9, Punak 5th Square", district: "Punak", districtNo: 5,
      area: 128, beds: 3, baths: 2, floor: 5, floors: 8, built: 2010, deal: "Sale",
      price: 9900000000, deposit: null, rent: null, ppsqm: 77343750,
      parking: 1, storage: 1, facing: "East", serviceCharge: 720000,
      status: "published", views: 132, updated: "2025-12-14", lat: 35.7422, lng: 51.3348,
      metro: { name: "Punak", min: 6, dist: 450 },
      model: { state: "failed", size: "84 MB", levels: 8, file: "punak-5-v1.glb", note: "Textures stayed above 80 MB after transcode" },
      agent: "SR"
    },
    {
      ref: "D-1048", address: "Apt 2, 44 Golestan, Shahrak-e Gharb", district: "Shahrak-e Gharb", districtNo: 2,
      area: 205, beds: 4, baths: 3, floor: 2, floors: 6, built: 2021, deal: "Pre-sale",
      price: 28000000000, deposit: null, rent: null, ppsqm: 136585365,
      parking: 2, storage: 2, facing: "South", serviceCharge: 1300000,
      status: "draft", views: 0, updated: "2025-12-20", lat: 35.7620, lng: 51.3563,
      metro: { name: "Shahrak-e Gharb", min: 7, dist: 540 },
      model: { state: "ready", size: "5.4 MB", levels: 6, file: "shahrak-golestan-v1.glb", tris: 101400, textures: "KTX2 · 2K ×6" },
      agent: "MA"
    },
    {
      ref: "D-1049", address: "No. 15, Yadegar Alley, Farmanieh", district: "Farmanieh", districtNo: 3,
      area: 260, beds: 4, baths: 4, floor: 3, floors: 4, built: 2016, deal: "Sale",
      price: 49400000000, deposit: null, rent: null, ppsqm: 190000000,
      parking: 3, storage: 1, facing: "South", serviceCharge: 1600000,
      status: "draft", views: 0, updated: "2025-12-17", lat: 35.7887, lng: 51.4483,
      metro: { name: "Farmanieh", min: 10, dist: 800 },
      model: { state: "missing", size: null, levels: 4, file: null, note: "Survey booked for 27 Dec" },
      agent: "PN"
    },
    {
      ref: "D-1018", address: "Unit 3, 12 Abbas Abad, Resalat", district: "Abbas Abad", districtNo: 3,
      area: 132, beds: 3, baths: 2, floor: 3, floors: 9, built: 2014, deal: "Sale",
      price: 16500000000, deposit: null, rent: null, ppsqm: 125000000,
      parking: 1, storage: 1, facing: "West", serviceCharge: 900000,
      status: "published", views: 84, updated: "2025-12-09", lat: 35.7423, lng: 51.4198,
      metro: { name: "Abbas Abad", min: 4, dist: 310 },
      model: { state: "missing", size: null, levels: 9, file: null, note: "No model ordered" },
      agent: "SR"
    },
    {
      ref: "D-1014", address: "No. 8, Tehranpars 4th Square", district: "Tehranpars", districtNo: 4,
      area: 75, beds: 2, baths: 1, floor: 2, floors: 4, built: 2003, deal: "Rent",
      price: null, deposit: 500000000, rent: 12000000, ppsqm: null,
      parking: 1, storage: 0, facing: "South-East", serviceCharge: 520000,
      status: "published", views: 96, updated: "2025-12-13", lat: 35.7331, lng: 51.4895,
      metro: { name: "Tehranpars", min: 5, dist: 390 },
      model: { state: "ready", size: "1.1 MB", levels: 4, file: "tehranpars-4-v1.glb", tris: 38900, textures: "KTX2 · 2K ×2" },
      agent: "PN"
    }
  ]
};

/* ---------- helpers ---------- */

window.icon = (name, size = 16, cls = "") => {
  const body = window.DEMO_ICONS[name] || "";
  return `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
};

window.fmt = {
  bn: (v) => (v / 1e9).toFixed(1) + " B",
  mn: (v) => (v / 1e6).toFixed(1) + " M",
  int: (v) => new Intl.NumberFormat("en-US").format(Math.round(v)),
  date: (iso) => {
    const d = new Date(iso + "T12:00:00");
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  },
  floorLabel: (l) => (l.floors <= 2 && l.floor === 1 ? `Villa · ${l.floors} storeys` : `Floor ${l.floor} of ${l.floors}`),
  priceLine: (l) => {
    if (l.deal === "Rent") return { main: `${fmt.bn(l.deposit)} + ${fmt.mn(l.rent)}`, sub: "deposit + /month" };
    return { main: fmt.bn(l.price), sub: `${l.deal === "Pre-sale" ? "pre-sale · " : ""}${fmt.mn(l.ppsqm)} /m²` };
  },
  modelTag: (m) => {
    if (m.state === "ready") return { cls: "tag--ok", label: "3D ready" };
    if (m.state === "processing") return { cls: "tag--accent", label: `Model ${m.progress}%` };
    if (m.state === "failed") return { cls: "tag--danger", label: "Model failed" };
    return { cls: "tag--muted", label: "No model" };
  },
  statusTag: (s) => ({ published: ["tag--ok", "Published"], draft: ["tag--muted", "Draft"], archived: ["tag--muted", "Archived"] }[s] || ["tag--muted", s])
};

/* compact 3D badge for list rows: a square mark or a dash */
window.modelMark = (m) => {
  if (m.state === "ready") return `<span class="tag tag--plain tag--ok" title="3D model ready">3D</span>`;
  if (m.state === "processing") return `<span class="tag tag--plain tag--accent" title="Model processing, ${m.progress}%">3D…</span>`;
  if (m.state === "failed") return `<span class="tag tag--plain tag--danger" title="Model processing failed">3D!</span>`;
  return `<span class="muted" title="No model">—</span>`;
};

/* shared ledger row markup (explore + home) */
window.listRow = (l, i, selected = false) => {
  const p = fmt.priceLine(l);
  return `<a class="ledger__row" href="client-property.html" data-ref="${l.ref}" aria-selected="${selected}">
    <span class="ledger__idx"><i></i> ${String(i + 1).padStart(2, "0")}</span>
    <span>
      <span class="ledger__addr">${l.address}</span>
      <span class="ledger__sub">${l.district}, D${l.districtNo} · ${fmt.floorLabel(l)} · ${l.beds} bed · ${l.baths} bath · built ${l.built}</span>
    </span>
    <span class="ledger__num"><b>${l.area} m²</b><span>${l.deal === "Sale" ? "freehold" : l.deal === "Rent" ? "rent" : "pre-sale"}</span></span>
    <span class="ledger__num"><b>${p.main}</b><span>${p.sub}</span></span>
    <span style="text-align:center">${modelMark(l.model)}</span>
  </a>`;
};

/* hydrate icons: <span class="ico" data-icon="building" data-size="16"></span> */
window.hydrateIcons = () => {
  document.querySelectorAll("[data-icon]").forEach((el) => {
    el.innerHTML = icon(el.dataset.icon, Number(el.dataset.size || 16));
    el.removeAttribute("data-icon");
  });
};
window.hydrateIcons();

/* mobile nav */
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-menu-toggle]");
  if (!t) return;
  const nav = t.closest(".nav");
  nav.classList.toggle("nav--open");
  t.setAttribute("aria-expanded", nav.classList.contains("nav--open") ? "true" : "false");
});

/* search field clear buttons */
document.addEventListener("click", (e) => {
  const c = e.target.closest(".search-clear");
  if (!c) return;
  const wrap = c.closest(".search-wrap");
  const input = wrap.querySelector("input");
  input.value = "";
  wrap.removeAttribute("data-filled");
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.focus();
});
