const CATEGORY_META = {
  Health: { color: "#E0664C", icon: "heart-pulse" },
  Education: { color: "#7E93D9", icon: "graduation-cap" },
  Business: { color: "#D99A3D", icon: "briefcase" },
  Tourism: { color: "#49AD7C", icon: "palmtree" }
};

const state = {
  points: [],
  lastUpdated: "",
  crs: "EPSG:4326",
  activeCategory: "All",
  search: ""
};

let map;
let clusterGroup;

const els = {
  loading: document.getElementById("loading-screen"),
  search: document.getElementById("search-input"),
  filters: document.getElementById("category-filters"),
  total: document.getElementById("stat-total"),
  categories: document.getElementById("stat-categories"),
  updated: document.getElementById("stat-updated"),
  crsLabel: document.getElementById("crs-label"),
  cursorCoord: document.getElementById("cursor-coord"),
  detailCard: document.getElementById("detail-card"),
  placeholder: document.querySelector(".detail-placeholder"),
  detailBody: document.querySelector(".detail-body"),
  detailIcon: document.getElementById("detail-icon"),
  detailCategory: document.getElementById("detail-category"),
  detailName: document.getElementById("detail-name"),
  detailDescription: document.getElementById("detail-description"),
  detailCity: document.getElementById("detail-city"),
  detailLat: document.getElementById("detail-lat"),
  detailLng: document.getElementById("detail-lng"),
  detailValue: document.getElementById("detail-value"),
  aboutProvinces: document.getElementById("about-provinces"),
  aboutArea: document.getElementById("about-area"),
  aboutPop: document.getElementById("about-pop"),
  aboutCities: document.getElementById("about-cities")
};

function formatCoord(value, positiveSuffix, negativeSuffix) {
  const suffix = value >= 0 ? positiveSuffix : negativeSuffix;
  return `${Math.abs(value).toFixed(2)}°${suffix}`;
}

function initMap() {
  map = L.map("map", {
    zoomControl: true,
    attributionControl: true
  }).setView([-19.0154, 29.1549], 6);

  L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
    attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
    subdomains: "abcd",
    maxZoom: 19
  }).addTo(map);

  L.control.scale({ position: "bottomleft", imperial: false }).addTo(map);

  map.on("mousemove", (e) => {
    const lat = formatCoord(e.latlng.lat, "N", "S");
    const lng = formatCoord(e.latlng.lng, "E", "W");
    els.cursorCoord.textContent = `${lat}, ${lng}`;
  });

  clusterGroup = L.markerClusterGroup({
    showCoverageOnHover: false,
    maxClusterRadius: 46,
    spiderfyOnMaxZoom: true
  });
  map.addLayer(clusterGroup);
}

function createMarker(point) {
  const color = CATEGORY_META[point.category]?.color || "#4FA694";
  const marker = L.circleMarker([point.latitude, point.longitude], {
    radius: 8,
    color,
    weight: 2,
    fillColor: color,
    fillOpacity: 0.85,
    className: "marker-pulse"
  });

  marker.bindPopup(`
    <p class="popup-cat">${point.category} · ${point.city}</p>
    <p class="popup-title">${point.name}</p>
    <p>${point.description}</p>
  `);

  marker.on("click", () => showDetails(point));
  return marker;
}

function filteredPoints() {
  const q = state.search.trim().toLowerCase();
  return state.points.filter((p) => {
    const catOk = state.activeCategory === "All" || p.category === state.activeCategory;
    const searchOk = !q || p.name.toLowerCase().includes(q) || p.city.toLowerCase().includes(q);
    return catOk && searchOk;
  });
}

function renderMarkers() {
  clusterGroup.clearLayers();
  filteredPoints().forEach((point) => clusterGroup.addLayer(createMarker(point)));
}

function categoryCounts() {
  return state.points.reduce((acc, p) => {
    acc[p.category] = (acc[p.category] || 0) + 1;
    return acc;
  }, {});
}

function renderFilters() {
  const counts = categoryCounts();
  const cats = ["All", ...Object.keys(CATEGORY_META)];
  els.filters.innerHTML = cats
    .map((cat) => {
      const count = cat === "All" ? state.points.length : counts[cat] || 0;
      const icon = cat === "All" ? "layers" : CATEGORY_META[cat].icon;
      const active = state.activeCategory === cat ? "active" : "";
      return `
        <button class="cat-btn ${active}" data-category="${cat}" type="button">
          <i data-lucide="${icon}"></i>
          <span>${cat}</span>
          <span class="count">${count}</span>
        </button>
      `;
    })
    .join("");
  if (window.lucide) lucide.createIcons();
}

function setCategory(category) {
  state.activeCategory = category;
  document.querySelectorAll(".cat-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.category === category);
  });
  document.querySelectorAll(".layer-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.layer === category);
  });
  renderMarkers();
}

function showDetails(point) {
  const meta = CATEGORY_META[point.category];
  els.placeholder.hidden = true;
  els.detailBody.hidden = false;
  els.detailCard.classList.remove("empty");
  els.detailCategory.textContent = point.category;
  els.detailName.textContent = point.name;
  els.detailDescription.textContent = point.description;
  els.detailCity.textContent = point.city;
  els.detailLat.textContent = formatCoord(point.latitude, "N", "S");
  els.detailLng.textContent = formatCoord(point.longitude, "E", "W");
  els.detailValue.textContent = Number(point.value).toLocaleString();
  els.detailIcon.innerHTML = `<i data-lucide="${meta.icon}"></i>`;
  els.detailIcon.style.color = meta.color;
  els.detailIcon.style.background = `${meta.color}22`;
  els.detailCategory.style.color = meta.color;
  if (window.lucide) lucide.createIcons();
}

function fillAboutStats() {
  els.aboutProvinces.textContent = 10;
  els.aboutArea.textContent = "390,757";
  els.aboutPop.textContent = "15.2M";
  els.aboutCities.textContent = new Set(state.points.map((p) => p.city)).size;
}

function bindEvents() {
  els.search.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderMarkers();
  });

  els.filters.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-category]");
    if (btn) setCategory(btn.dataset.category);
  });

  document.querySelector(".layer-bar").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-layer]");
    if (btn) setCategory(btn.dataset.layer);
  });
}

async function loadData() {
  const res = await fetch("./data.json");
  if (!res.ok) throw new Error("Could not load data.json");
  const data = await res.json();
  state.points = data.points || [];
  state.lastUpdated = data.lastUpdated || "—";
  state.crs = data.crs || "EPSG:4326";
}

function updateStats() {
  els.total.textContent = state.points.length;
  els.categories.textContent = Object.keys(CATEGORY_META).length;
  els.updated.textContent = state.lastUpdated;
  els.crsLabel.textContent = state.crs.split(" ")[0];
}

async function boot() {
  initMap();
  bindEvents();
  try {
    await loadData();
    renderFilters();
    updateStats();
    fillAboutStats();
    renderMarkers();
    if (window.lucide) lucide.createIcons();
  } catch (err) {
    console.error(err);
    els.loading.querySelector(".loading-sub").textContent =
      "Failed to load data.json. Serve this folder over HTTP (e.g. Netlify).";
    return;
  }
  window.setTimeout(() => {
    els.loading.classList.add("hidden");
    map.invalidateSize();
  }, 400);
}

boot();
