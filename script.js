const CATEGORY_META = {
  Health: { color: "#00D4FF", icon: "heart-pulse" },
  Education: { color: "#7C6CFF", icon: "graduation-cap" },
  Business: { color: "#FF6B35", icon: "briefcase" },
  Tourism: { color: "#3DFFB0", icon: "palmtree" }
};

const state = {
  points: [],
  lastUpdated: "",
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

  clusterGroup = L.markerClusterGroup({
    showCoverageOnHover: false,
    maxClusterRadius: 48,
    spiderfyOnMaxZoom: true
  });
  map.addLayer(clusterGroup);
}

function createMarker(point) {
  const color = CATEGORY_META[point.category]?.color || "#00D4FF";
  const marker = L.circleMarker([point.latitude, point.longitude], {
    radius: 9,
    color,
    weight: 2,
    fillColor: color,
    fillOpacity: 0.85,
    className: "marker-pulse"
  });

  marker.bindPopup(`
    <p class="popup-cat">${point.category}</p>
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
  els.detailLat.textContent = point.latitude.toFixed(4);
  els.detailLng.textContent = point.longitude.toFixed(4);
  els.detailValue.textContent = Number(point.value).toLocaleString();
  els.detailIcon.innerHTML = `<i data-lucide="${meta.icon}"></i>`;
  els.detailIcon.style.color = meta.color;
  els.detailIcon.style.background = `${meta.color}22`;
  els.detailCategory.style.color = meta.color;
  if (window.lucide) lucide.createIcons();
}

function fillAboutStats() {
  const jitter = (n) => n;
  els.aboutProvinces.textContent = jitter(10);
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
}

function updateStats() {
  els.total.textContent = state.points.length;
  els.categories.textContent = Object.keys(CATEGORY_META).length;
  els.updated.textContent = state.lastUpdated;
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
