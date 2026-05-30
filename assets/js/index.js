// =============================================
// COSMOS SPACE DASHBOARD — index.js
// Fully mapped to the HTML structure
// =============================================

const NASA_API_KEY = "DEMO_KEY"; // استبدلها بـ key من https://api.nasa.gov/
const NASA_APOD_URL = `https://api.nasa.gov/planetary/apod?api_key=${NASA_API_KEY}`;
const LAUNCHES_URL = "https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=10&mode=detailed";
const PLANETS_URL = "https://api.le-systeme-solaire.net/rest/bodies/";

// Track loaded sections
const loaded = { apod: false, launches: false, planets: false };
let planetsData = {}; // cache planet data by name

// =============================================
// SECTION NAVIGATION (Sidebar)
// =============================================

function initNavigation() {
  const navLinks = document.querySelectorAll(".nav-link");
  const sections = document.querySelectorAll(".app-section");

  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();

      const targetSection = link.getAttribute("data-section");

      // Hide all sections
      sections.forEach((s) => s.classList.add("hidden"));

      // Show target section
      const activeSection = document.getElementById(targetSection);
      if (activeSection) activeSection.classList.remove("hidden");

      // Update active nav link styles
      navLinks.forEach((l) => {
        l.classList.remove("bg-blue-500/10", "text-blue-400");
        l.classList.add("text-slate-300", "hover:bg-slate-800");
      });
      link.classList.add("bg-blue-500/10", "text-blue-400");
      link.classList.remove("text-slate-300", "hover:bg-slate-800");

      // Lazy load data for this section (only once)
      if (targetSection === "today-in-space" && !loaded.apod) {
        loaded.apod = true;
        fetchAPOD();
      }
      if (targetSection === "launches" && !loaded.launches) {
        loaded.launches = true;
        fetchLaunches();
      }
      if (targetSection === "planets" && !loaded.planets) {
        loaded.planets = true;
        fetchPlanets();
      }

      // Close mobile sidebar
      const sidebar = document.getElementById("sidebar");
      if (sidebar && window.innerWidth < 1024) {
        sidebar.classList.add("-translate-x-full");
      }
    });
  });

  // Mobile sidebar toggle
  const sidebarToggle = document.getElementById("sidebar-toggle");
  const sidebar = document.getElementById("sidebar");
  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener("click", () => {
      sidebar.classList.toggle("-translate-x-full");
    });
  }
}

// =============================================
// SECTION 1: TODAY IN SPACE (NASA APOD)
// =============================================

// Default placeholder image (Messier 104 - Sombrero Galaxy from NASA)
const DEFAULT_APOD_IMAGE = "https://apod.nasa.gov/apod/image/2405/M104_HubbleNachman_1586.jpg";

async function fetchAPOD(date = null) {
  // Set default image immediately before API responds
  const imgEl = document.getElementById("apod-image");
  if (imgEl && imgEl.src.includes("placeholder")) {
    imgEl.src = DEFAULT_APOD_IMAGE;
  }
  const url = date ? `${NASA_APOD_URL}&date=${date}` : NASA_APOD_URL;

  // Show loading
  const loadingEl = document.getElementById("apod-loading");
  const imageEl   = document.getElementById("apod-image");
  if (loadingEl) loadingEl.classList.remove("hidden");
  if (imageEl)   imageEl.classList.add("hidden");

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`NASA API: ${res.status}`);
    const data = await res.json();
    renderAPOD(data);
  } catch (err) {
    console.error("APOD Error:", err);
    const title = document.getElementById("apod-title");
    if (title) title.textContent = "⚠️ Failed to load. Check API key or try again.";
    if (loadingEl) loadingEl.classList.add("hidden");
    if (imageEl)   imageEl.classList.remove("hidden");
  }
}

function renderAPOD(data) {
  const loadingEl  = document.getElementById("apod-loading");
  const imageEl    = document.getElementById("apod-image");
  const titleEl    = document.getElementById("apod-title");
  const explanEl   = document.getElementById("apod-explanation");
  const dateEl     = document.getElementById("apod-date");
  const dateDetail = document.getElementById("apod-date-detail");
  const dateInfo   = document.getElementById("apod-date-info");
  const copyright  = document.getElementById("apod-copyright");
  const mediaType  = document.getElementById("apod-media-type");
  const container  = document.getElementById("apod-image-container");

  if (loadingEl) loadingEl.classList.add("hidden");

  // Handle image or video
  if (data.media_type === "video") {
    if (container) {
      // Replace img with iframe for video
      const existing = container.querySelector("iframe");
      if (!existing) {
        const iframe = document.createElement("iframe");
        iframe.src = data.url;
        iframe.className = "w-full h-full";
        iframe.setAttribute("frameborder", "0");
        iframe.setAttribute("allowfullscreen", "true");
        if (imageEl) imageEl.style.display = "none";
        container.appendChild(iframe);
      }
    }
    if (mediaType) mediaType.textContent = "Video";
  } else {
    if (imageEl) {
      imageEl.src = data.hdurl || data.url;
      imageEl.alt = data.title;
      imageEl.classList.remove("hidden");
      // Full resolution button
      imageEl.style.cursor = "pointer";
      imageEl.onclick = () => window.open(data.hdurl || data.url, "_blank");
    }
    if (mediaType) mediaType.textContent = "Image";
  }

  if (titleEl)    titleEl.textContent = data.title || "N/A";
  if (explanEl)   explanEl.textContent = data.explanation || "";
  if (copyright)  copyright.innerHTML = data.copyright ? `&copy; ${data.copyright.trim()}` : "&copy; NASA";
  if (dateEl)     dateEl.textContent = `Astronomy Picture of the Day - ${formatDate(data.date)}`;
  if (dateDetail) dateDetail.innerHTML = `<i class="far fa-calendar mr-2"></i>${data.date}`;
  if (dateInfo)   dateInfo.textContent = data.date;

  // Update date input
  const dateInput = document.getElementById("apod-date-input");
  if (dateInput) dateInput.value = data.date;
}

function initAPODControls() {
  // Set max date to today
  const dateInput = document.getElementById("apod-date-input");
  if (dateInput) dateInput.max = new Date().toISOString().split("T")[0];

  // Load by date button
  const loadBtn = document.getElementById("load-date-btn");
  if (loadBtn) {
    loadBtn.addEventListener("click", () => {
      const val = document.getElementById("apod-date-input")?.value;
      if (val) fetchAPOD(val);
    });
  }

  // Today button
  const todayBtn = document.getElementById("today-apod-btn");
  if (todayBtn) {
    todayBtn.addEventListener("click", () => fetchAPOD());
  }
}

// =============================================
// SECTION 2: UPCOMING LAUNCHES (SpaceDevs)
// =============================================

async function fetchLaunches() {
  const grid = document.getElementById("launches-grid");
  const featured = document.getElementById("featured-launch");

  // Show loading state
  if (grid) {
    grid.innerHTML = `
      <div class="col-span-3 flex flex-col items-center justify-center py-20 text-slate-400">
        <i class="fas fa-spinner fa-spin text-4xl text-blue-400 mb-4"></i>
        <p>Loading upcoming launches...</p>
      </div>`;
  }

  try {
    const res = await fetch(LAUNCHES_URL);
    if (!res.ok) throw new Error(`Launches API: ${res.status}`);
    const data = await res.json();
    const launches = data.results || [];

    // Update launches count in header
    const countEl       = document.getElementById("launches-count");
    const countMobileEl = document.getElementById("launches-count-mobile");
    if (countEl)       countEl.textContent       = `${launches.length} Launches`;
    if (countMobileEl) countMobileEl.textContent = `${launches.length}`;

    renderFeaturedLaunch(launches[0]);
    renderLaunchesGrid(launches.slice(1));
  } catch (err) {
    console.error("Launches Error:", err);
    if (grid) {
      grid.innerHTML = `
        <div class="col-span-3 text-center py-20 text-red-400">
          <i class="fas fa-exclamation-triangle text-4xl mb-4"></i>
          <p>⚠️ Failed to load launches. ${err.message}</p>
        </div>`;
    }
  }
}

function renderFeaturedLaunch(launch) {
  if (!launch) return;
  const featured = document.getElementById("featured-launch");
  if (!featured) return;

  const net      = launch.net ? new Date(launch.net) : null;
  const rocket   = launch.rocket?.configuration;
  const provider = launch.launch_service_provider;
  const status   = launch.status;
  const pad      = launch.pad;
  const mission  = launch.mission;
  const image    = launch.image || rocket?.image_url || "";
  const countdown = net ? getCountdown(net) : "TBD";
  const statusColor = getStatusColor(status?.abbrev);

  featured.innerHTML = `
    <div class="relative bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all">
      <div class="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-6 p-6 md:p-8">
        <div class="flex flex-col justify-between">
          <div>
            <div class="flex items-center gap-3 mb-4 flex-wrap">
              <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold flex items-center gap-2">
                <i class="fas fa-star"></i> Featured Launch
              </span>
              <span class="px-4 py-1.5 ${statusColor} rounded-full text-sm font-semibold">
                ${status?.name || "TBD"}
              </span>
            </div>
            <h3 class="text-2xl md:text-3xl font-bold mb-3 leading-tight">${launch.name}</h3>
            <div class="flex flex-wrap gap-4 mb-6 text-slate-400 text-sm">
              ${provider ? `<div class="flex items-center gap-2"><i class="fas fa-building"></i><span>${provider.name}</span></div>` : ""}
              ${rocket   ? `<div class="flex items-center gap-2"><i class="fas fa-rocket"></i><span>${rocket.name}</span></div>` : ""}
              ${pad      ? `<div class="flex items-center gap-2"><i class="fas fa-map-marker-alt"></i><span>${pad.location?.name || pad.name}</span></div>` : ""}
            </div>
            <div class="inline-flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-xl mb-6">
              <i class="fas fa-clock text-2xl text-blue-400"></i>
              <div>
                <p class="text-xl font-bold text-blue-400">${countdown}</p>
                <p class="text-xs text-slate-400">Until Launch</p>
              </div>
            </div>
            <div class="grid sm:grid-cols-2 gap-4 mb-6">
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-calendar"></i> Launch Date</p>
                <p class="font-semibold">${net ? net.toLocaleDateString("en-US",{weekday:"long",year:"numeric",month:"long",day:"numeric"}) : "TBD"}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-clock"></i> Launch Time</p>
                <p class="font-semibold">${net ? net.toUTCString().split(" ").slice(4,5).join(" ") + " UTC" : "TBD"}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-map-marker-alt"></i> Location</p>
                <p class="font-semibold text-sm">${pad?.location?.name || pad?.name || "TBD"}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-globe"></i> Country</p>
                <p class="font-semibold">${pad?.location?.country_code || "N/A"}</p>
              </div>
            </div>
            ${mission?.description ? `<p class="text-slate-300 leading-relaxed mb-6">${mission.description.slice(0,250)}${mission.description.length > 250 ? "..." : ""}</p>` : ""}
          </div>
          <!-- Buttons: View Full Details + Heart + Bell -->
          <div class="flex flex-col md:flex-row gap-3 mt-4">
            <button
              onclick="window.open('${launch.url || "#"}','_blank')"
              class="flex-1 px-6 py-3 bg-blue-500 rounded-xl hover:bg-blue-600 transition-colors font-semibold flex items-center justify-center gap-2">
              <i class="fas fa-info-circle"></i>
              View Full Details
            </button>
            <div class="flex gap-3 self-end md:self-center">
              <button class="px-4 py-3 bg-slate-700 rounded-xl hover:bg-slate-600 transition-colors">
                <i class="far fa-heart"></i>
              </button>
              <button class="px-4 py-3 bg-slate-700 rounded-xl hover:bg-slate-600 transition-colors">
                <i class="fas fa-bell"></i>
              </button>
            </div>
          </div>
        </div>
        <div class="relative">
          <div class="relative h-full min-h-[400px] rounded-2xl overflow-hidden bg-slate-900/50">
            ${image
              ? `<img src="${image}" alt="${launch.name}" class="w-full h-full object-cover" onerror="this.parentElement.innerHTML='<div class=\\'flex items-center justify-center h-full min-h-[400px] bg-slate-800\\'><i class=\\'fas fa-rocket text-9xl text-slate-700/50\\'></i></div>'" />`
              : `<div class="flex items-center justify-center h-full min-h-[400px] bg-slate-800"><i class="fas fa-rocket text-9xl text-slate-700/50"></i></div>`
            }
            <div class="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent"></div>
          </div>
        </div>
      </div>
    </div>`;
}

function renderLaunchesGrid(launches) {
  const grid = document.getElementById("launches-grid");
  if (!grid) return;

  if (!launches.length) {
    grid.innerHTML = `<div class="col-span-3 text-center py-10 text-slate-400">No more launches found.</div>`;
    return;
  }

  grid.innerHTML = launches.map((launch) => {
    const net      = launch.net ? new Date(launch.net) : null;
    const rocket   = launch.rocket?.configuration;
    const provider = launch.launch_service_provider;
    const status   = launch.status;
    const pad      = launch.pad;
    const image    = launch.image || rocket?.image_url || "";
    const statusBadge = getStatusBadge(status?.abbrev, status?.name);

    return `
      <div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group cursor-pointer">
        <div class="relative h-48 bg-slate-900/50 flex items-center justify-center overflow-hidden">
          ${image
            ? `<img src="${image}" alt="${launch.name}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                 onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" />
               <div style="display:none" class="w-full h-full flex items-center justify-center"><i class="fas fa-rocket text-5xl text-slate-700"></i></div>`
            : `<i class="fas fa-rocket text-5xl text-slate-700"></i>`
          }
          <div class="absolute top-3 right-3">${statusBadge}</div>
        </div>
        <div class="p-5">
          <div class="mb-3">
            <h4 class="font-bold text-base md:text-lg mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors">${launch.name}</h4>
            <p class="text-sm text-slate-400 flex items-center gap-2">
              <i class="fas fa-building text-xs"></i>
              ${provider?.name || "Unknown"}
            </p>
          </div>
          <div class="space-y-2 mb-4">
            <div class="flex items-center gap-2 text-sm">
              <i class="fas fa-calendar text-slate-500 w-4"></i>
              <span class="text-slate-300">${net ? net.toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}) : "TBD"}</span>
            </div>
            <div class="flex items-center gap-2 text-sm">
              <i class="fas fa-clock text-slate-500 w-4"></i>
              <span class="text-slate-300">${net ? net.toUTCString().split(" ").slice(4,5).join(" ") + " UTC" : "TBD"}</span>
            </div>
            ${rocket ? `<div class="flex items-center gap-2 text-sm">
              <i class="fas fa-rocket text-slate-500 w-4"></i>
              <span class="text-slate-300">${rocket.name}</span>
            </div>` : ""}
            ${pad ? `<div class="flex items-center gap-2 text-sm">
              <i class="fas fa-map-marker-alt text-slate-500 w-4"></i>
              <span class="text-slate-300 line-clamp-1">${pad.location?.name || pad.name}</span>
            </div>` : ""}
          </div>
          <div class="flex items-center gap-2 pt-4 border-t border-slate-700">
            <button
              onclick="window.open('${launch.url || "#"}','_blank')"
              class="flex-1 px-4 py-2 bg-slate-700 rounded-lg hover:bg-blue-600 hover:text-white transition-colors text-sm font-semibold">
              Details
            </button>
            <button class="px-3 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors">
              <i class="far fa-heart"></i>
            </button>
          </div>
        </div>
      </div>`;
  }).join("");
}

function getCountdown(date) {
  const diff = date - new Date();
  if (diff <= 0) return "Launched! 🚀";
  const days  = Math.floor(diff / 864e5);
  const hours = Math.floor((diff % 864e5) / 36e5);
  const mins  = Math.floor((diff % 36e5) / 6e4);
  if (days > 0)  return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

function getStatusColor(abbrev) {
  const map = { Go:"bg-green-500/20 text-green-400", TBD:"bg-blue-500/20 text-blue-400",
                TBC:"bg-yellow-500/20 text-yellow-400", Success:"bg-green-500/20 text-green-400",
                Failure:"bg-red-500/20 text-red-400", Hold:"bg-orange-500/20 text-orange-400" };
  return map[abbrev] || "bg-slate-500/20 text-slate-400";
}

function getStatusBadge(abbrev, name) {
  const colors = { Go:"bg-green-500/90", TBD:"bg-blue-500/90", TBC:"bg-yellow-500/90",
                   Success:"bg-green-500/90", Failure:"bg-red-500/90", Hold:"bg-orange-500/90" };
  const bg = colors[abbrev] || "bg-slate-500/90";
  return `<span class="px-3 py-1 ${bg} text-white backdrop-blur-sm rounded-full text-xs font-semibold">${name || abbrev || "TBD"}</span>`;
}

// =============================================
// SECTION 3: PLANETS (Solar System OpenData)
// =============================================

async function fetchPlanets() {
  const grid = document.getElementById("planets-grid");
  // Don't clear the grid — planets cards are static in HTML
  // Just show a small loading indicator in the detail panel
  const detailName = document.getElementById("planet-detail-name");
  if (detailName) detailName.textContent = "Loading...";

  try {
    const res = await fetch(PLANETS_URL);
    if (!res.ok) throw new Error(`Planets API: ${res.status}`);
    const data = await res.json();
    const allBodies = data.bodies || [];

    // Filter only the 8 main planets by name
    const PLANET_NAMES = ["mercury","venus","earth","mars","jupiter","saturn","uranus","neptune"];
    const bodies = allBodies.filter(b => PLANET_NAMES.includes(b.englishName.toLowerCase()));

    // Build lookup map
    bodies.forEach((b) => {
      planetsData[b.englishName.toLowerCase()] = b;
    });

    renderPlanetsGrid();

    // Auto-select Earth as default
    showPlanetDetail("earth");

    // Update comparison table
    renderComparisonTable(bodies);

  } catch (err) {
    console.error("Planets Error:", err);
    // Keep static planet cards visible, show error only in detail area
    const nameEl = document.getElementById("planet-detail-name");
    if (nameEl) nameEl.textContent = "API Error — static data shown";
    // Still allow clicking planets (static cards remain)
    renderPlanetsGrid();
  }
}

let planetsGridInitialized = false;

function renderPlanetsGrid() {
  const grid = document.getElementById("planets-grid");
  if (!grid || planetsGridInitialized) return;
  planetsGridInitialized = true;

  // Event delegation — one listener handles all planet card clicks
  grid.addEventListener("click", (e) => {
    const card = e.target.closest(".planet-card");
    if (!card) return;
    const planetId = card.getAttribute("data-planet-id");
    if (planetId) showPlanetDetail(planetId);
  });
}

const PLANET_DESCRIPTIONS = {
  mercury: "Mercury is the smallest planet in the Solar System and the closest to the Sun. Its orbit around the Sun takes 87.97 Earth days, the shortest of all the planets.",
  venus: "Venus is the second planet from the Sun and is Earth's closest planetary neighbor. It's one of the four inner, terrestrial planets, and it's often called Earth's twin because it's similar in size and density.",
  earth: "Earth is the third planet from the Sun and the only astronomical object known to harbor life. About 29% of Earth's surface is land consisting of continents and islands. The remaining 71% is covered with water.",
  mars: "Mars is the fourth planet from the Sun and the second-smallest planet in the Solar System. Often called the 'Red Planet', it has a thin atmosphere and surface features reminiscent of both the impact craters of the Moon and the valleys, deserts, and polar ice caps of Earth.",
  jupiter: "Jupiter is the fifth planet from the Sun and the largest in the Solar System. It is a gas giant with a mass more than two and a half times that of all the other planets combined.",
  saturn: "Saturn is the sixth planet from the Sun and the second-largest in the Solar System, after Jupiter. It is a gas giant with an average radius of about nine and a half times that of Earth.",
  uranus: "Uranus is the seventh planet from the Sun. It has the third-largest planetary radius and fourth-largest planetary mass in the Solar System. Uranus is similar in composition to Neptune.",
  neptune: "Neptune is the eighth and farthest-known Solar planet from the Sun. In the Solar System, it is the fourth-largest planet by diameter, the third-most-massive planet, and the densest giant planet."
};

function showPlanetDetail(planetId) {
  const planet = planetsData[planetId];

  // Highlight selected card
  document.querySelectorAll("#planets-grid .planet-card").forEach((c) => {
    c.style.borderColor = "#334155";
    c.classList.remove("ring-2", "ring-blue-500");
  });
  const activeCard = document.querySelector(`#planets-grid [data-planet-id="${planetId}"]`);
  if (activeCard) {
    activeCard.style.borderColor = "rgba(59,130,246,0.7)";
    activeCard.classList.add("ring-2", "ring-blue-500");
    activeCard.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }

  // Update detail image
  const detailImg = document.getElementById("planet-detail-image");
  if (detailImg) {
    detailImg.src = `./assets/images/${planetId}.png`;
    detailImg.alt = planetId;
  }

  // Update name
  const nameEl = document.getElementById("planet-detail-name");
  if (nameEl) nameEl.textContent = planet?.englishName || planetId.charAt(0).toUpperCase() + planetId.slice(1);

  // Update description
  const descEl = document.getElementById("planet-detail-description");
  if (descEl) descEl.textContent = PLANET_DESCRIPTIONS[planetId] || "No description available.";

  if (!planet) return; // Rest needs API data

  // Stats
  setText("planet-distance",       planet.semimajorAxis ? `${(planet.semimajorAxis / 1e6).toFixed(1)}M km` : "N/A");
  setText("planet-radius",         planet.meanRadius    ? `${planet.meanRadius.toLocaleString()} km` : "N/A");
  setText("planet-mass",           planet.mass          ? `${planet.mass.massValue.toFixed(2)} × 10^${planet.mass.massExponent} kg` : "N/A");
  setText("planet-density",        planet.density       ? `${planet.density.toFixed(2)} g/cm³` : "N/A");
  setText("planet-orbital-period", planet.sideralOrbit  ? `${planet.sideralOrbit.toFixed(2)} days` : "N/A");
  setText("planet-rotation",       planet.sideralRotation ? `${Math.abs(planet.sideralRotation).toFixed(2)} hours` : "N/A");
  setText("planet-moons",          planet.moons         ? planet.moons.length : "0");
  setText("planet-gravity",        planet.gravity       ? `${planet.gravity.toFixed(2)} m/s²` : "N/A");

  // Discovery info
  setText("planet-discoverer",     planet.discoveredBy  || "Known since antiquity");
  setText("planet-discovery-date", planet.discoveryDate || "Ancient times");
  setText("planet-body-type",      planet.bodyType      || "Planet");
  setText("planet-volume",         planet.vol ? `${planet.vol.volValue.toFixed(5)} × 10^${planet.vol.volExponent} km³` : "N/A");

  // Orbital characteristics
  setText("planet-perihelion",     planet.perihelion    ? `${(planet.perihelion / 1e6).toFixed(1)}M km` : "N/A");
  setText("planet-aphelion",       planet.aphelion      ? `${(planet.aphelion / 1e6).toFixed(1)}M km` : "N/A");
  setText("planet-eccentricity",   planet.eccentricity  != null ? planet.eccentricity.toFixed(5) : "N/A");
  setText("planet-inclination",    planet.inclination   != null ? `${planet.inclination.toFixed(2)}°` : "N/A");
  setText("planet-axial-tilt",     planet.axialTilt     != null ? `${planet.axialTilt.toFixed(2)}°` : "N/A");
  setText("planet-temp",           planet.avgTemp       ? `${(planet.avgTemp - 273.15).toFixed(0)}°C` : "N/A");
  setText("planet-escape",         planet.escape        ? `${(planet.escape / 1000).toFixed(2)} km/s` : "N/A");

  // Quick facts
  renderPlanetFacts(planet, planetId);
}

function renderPlanetFacts(planet, planetId) {
  const factsEl = document.getElementById("planet-facts");
  if (!factsEl) return;

  const facts = [];
  if (planet.moons)          facts.push(`Has ${planet.moons.length} known moon${planet.moons.length !== 1 ? "s" : ""}`);
  if (planet.gravity)        facts.push(`Surface gravity: ${planet.gravity.toFixed(2)} m/s²`);
  if (planet.avgTemp)        facts.push(`Average temperature: ${(planet.avgTemp - 273.15).toFixed(0)}°C`);
  if (planet.sideralOrbit)   facts.push(`Orbits the Sun every ${planet.sideralOrbit.toFixed(1)} days`);
  if (planet.density)        facts.push(`Density: ${planet.density.toFixed(2)} g/cm³`);
  if (PLANET_DESCRIPTIONS[planetId]) facts.push(planetId === "earth" ? "Only known planet with liquid water" :
                                                  planetId === "saturn" ? "Least dense planet — would float on water" :
                                                  planetId === "jupiter" ? "Largest planet in the Solar System" :
                                                  planetId === "mars" ? "Home to Olympus Mons, tallest volcano" : "");

  factsEl.innerHTML = facts.filter(Boolean).slice(0, 4).map((f) =>
    `<li class="flex items-start">
      <i class="fas fa-check text-green-400 mt-1 mr-2 flex-shrink-0"></i>
      <span class="text-slate-300">${f}</span>
    </li>`
  ).join("");
}

function renderComparisonTable(bodies) {
  const tbody = document.getElementById("planet-comparison-tbody");
  if (!tbody) return;

  const ORDER = ["mercury","venus","earth","mars","jupiter","saturn","uranus","neptune"];
  const EARTH_MASS = 5.972e24;

  const PLANET_CONFIG = {
    mercury: { gradient:"linear-gradient(135deg,#bdc3c7,#95a5a6)", glow:"#bdc3c7", type:"Terrestrial" },
    venus:   { gradient:"linear-gradient(135deg,#f39c12,#e67e22)", glow:"#f39c12", type:"Terrestrial" },
    earth:   { gradient:"linear-gradient(135deg,#27ae60,#2980b9)", glow:"#27ae60", type:"Terrestrial" },
    mars:    { gradient:"linear-gradient(135deg,#e74c3c,#c0392b)", glow:"#e74c3c", type:"Terrestrial" },
    jupiter: { gradient:"linear-gradient(135deg,#e67e22,#d35400,#c0392b)", glow:"#e67e22", type:"Gas Giant"  },
    saturn:  { gradient:"linear-gradient(135deg,#f1c40f,#e67e22)", glow:"#f1c40f", type:"Gas Giant"  },
    uranus:  { gradient:"linear-gradient(135deg,#1abc9c,#16a085)", glow:"#1abc9c", type:"Ice Giant"  },
    neptune: { gradient:"linear-gradient(135deg,#2980b9,#8e44ad)", glow:"#2980b9", type:"Ice Giant"  },
  };

  const TYPE_CONFIG = {
    Terrestrial: { bg:"linear-gradient(135deg,#e67e22,#d35400)", text:"#fff",     icon:"🪨" },
    "Gas Giant":  { bg:"linear-gradient(135deg,#8e44ad,#6c3483)", text:"#fff",     icon:"🌀" },
    "Ice Giant":  { bg:"linear-gradient(135deg,#0984e3,#00cec9)", text:"#fff",     icon:"❄️" },
  };

  const rows = ORDER.map((name, idx) => {
    const p   = planetsData[name];
    if (!p) return "";

    const cfg     = PLANET_CONFIG[name];
    const typeCfg = TYPE_CONFIG[cfg.type];
    const label   = p.englishName;
    const au      = p.semimajorAxis ? (p.semimajorAxis / 149597870.7).toFixed(2) : "—";
    const diam    = p.meanRadius    ? Math.round(p.meanRadius * 2).toLocaleString() : "—";
    const period  = p.sideralOrbit  ? formatOrbitalPeriod(p.sideralOrbit) : "—";
    const moons   = p.moons         ? p.moons.length : 0;

    let massRatio = "—";
    if (p.mass) {
      const kg = p.mass.massValue * Math.pow(10, p.mass.massExponent);
      massRatio = (kg / EARTH_MASS).toFixed(3);
    }

    const isEven  = idx % 2 === 0;
    const rowBase = isEven ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.15)";

    return `
      <tr
        style="background:${rowBase};cursor:pointer;transition:all 0.25s;border-bottom:1px solid rgba(255,255,255,0.05)"
        onmouseover="
          this.style.background='rgba(59,130,246,0.12)';
          this.style.transform='scale(1.005)';
          this.style.boxShadow='inset 3px 0 0 #3b82f6'
        "
        onmouseout="
          this.style.background='${rowBase}';
          this.style.transform='scale(1)';
          this.style.boxShadow='none'
        "
        onclick="showPlanetDetail('${name}')">

        <!-- Planet -->
        <td style="padding:14px 20px;position:sticky;left:0;background:inherit;z-index:10">
          <div style="display:flex;align-items:center;gap:14px">
            <div style="
              width:38px;height:38px;border-radius:50%;flex-shrink:0;
              background:${cfg.gradient};
              box-shadow:0 0 12px ${cfg.glow}66,0 0 4px ${cfg.glow}44;
              border:2px solid ${cfg.glow}55
            "></div>
            <div>
              <div style="font-weight:700;font-size:0.95rem;color:#f1f5f9;letter-spacing:0.01em">${label}</div>
              <div style="font-size:0.7rem;color:#64748b;margin-top:1px">${cfg.type}</div>
            </div>
          </div>
        </td>

        <!-- Distance AU -->
        <td style="padding:14px 20px">
          <div style="font-weight:600;font-size:0.9rem;color:#e2e8f0">${au}</div>
          <div style="font-size:0.7rem;color:#475569;margin-top:1px">AU</div>
        </td>

        <!-- Diameter -->
        <td style="padding:14px 20px">
          <div style="font-weight:600;font-size:0.9rem;color:#e2e8f0">${diam}</div>
          <div style="font-size:0.7rem;color:#475569;margin-top:1px">km</div>
        </td>

        <!-- Mass (Earth=1) -->
        <td style="padding:14px 20px">
          <div style="font-weight:600;font-size:0.9rem;color:#e2e8f0">${massRatio}</div>
          <div style="font-size:0.7rem;color:#475569;margin-top:1px">× Earth</div>
        </td>

        <!-- Orbital Period -->
        <td style="padding:14px 20px">
          <div style="font-weight:600;font-size:0.9rem;color:#e2e8f0">${period}</div>
        </td>

        <!-- Moons -->
        <td style="padding:14px 20px">
          <div style="display:inline-flex;align-items:center;gap:6px">
            <span style="
              display:inline-flex;align-items:center;justify-content:center;
              min-width:32px;height:26px;border-radius:8px;
              background:${moons > 0 ? "rgba(251,191,36,0.15)" : "rgba(100,116,139,0.1)"};
              border:1px solid ${moons > 0 ? "rgba(251,191,36,0.3)" : "rgba(100,116,139,0.2)"};
              font-weight:700;font-size:0.85rem;
              color:${moons > 0 ? "#fbbf24" : "#64748b"};
              padding:0 6px
            ">${moons > 0 ? "🌙 " : ""}${moons}</span>
          </div>
        </td>

        <!-- Type badge -->
        <td style="padding:14px 20px;white-space:nowrap">
          <span style="
            display:inline-flex;align-items:center;gap:5px;
            padding:5px 12px;border-radius:999px;
            background:${typeCfg.bg};
            color:${typeCfg.text};
            font-size:0.72rem;font-weight:700;
            letter-spacing:0.04em;
            box-shadow:0 2px 8px rgba(0,0,0,0.3);
            white-space:nowrap
          ">
            ${typeCfg.icon} ${cfg.type}
          </span>
        </td>
      </tr>`;
  }).join("");

  tbody.innerHTML = rows || `
    <tr>
      <td colspan="7" style="text-align:center;padding:3rem;color:#475569">
        <i class="fas fa-spinner fa-spin" style="font-size:1.5rem;margin-bottom:0.5rem;display:block"></i>
        Loading planet data...
      </td>
    </tr>`;
}

function formatOrbitalPeriod(days) {
  if (days >= 365) return `${(days / 365.25).toFixed(1)} years`;
  return `${days.toFixed(1)} days`;
}

// =============================================
// UTILITIES
// =============================================

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric"
  });
}

// =============================================
// INIT
// =============================================

document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initAPODControls();

  // Load Today in Space immediately (default section)
  loaded.apod = true;
  fetchAPOD();
});