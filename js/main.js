// ==========================================
// COSMOS SPACE APP
// NASA APOD + Launch Library + Planets
// ==========================================

// 1. API LINKS AND CONSTANTS

var NASA_URL = "https://science.nasa.gov/wp-json/wp/v2/apod-basic";

var LAUNCHES_URL = "https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=10&mode=detailed";

var PLANETS_URL = "https://api.agentdatahub.de/api/v1/call/astronomy-solar-system-planets?compact=1";

var AU_IN_KM = 149597870.7;

var PLANET_NAMES = ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"];

var PLANET_COLORS = {
  mercury: "#9ca3af",
  venus: "#d97706",
  earth: "#3b82f6",
  mars: "#ef4444",
  jupiter: "#d6a66a",
  saturn: "#eab308",
  uranus: "#06b6d4",
  neptune: "#6366f1",
};

// 2. GLOBAL VARIABLES

var allPlanets = [];
var allLaunches = [];
var selectedPlanet = "earth";

// 3. HELPER FUNCTIONS

// Get one element by its ID
function getElement(id) {
  return document.getElementById(id);
}

// Format dates
function formatDate(date) {
  if (!date) {
    return "N/A";
  }

  var parsedDate = new Date(date);

  if (isNaN(parsedDate.getTime())) {
    return "N/A";
  }

  return parsedDate.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// Format numbers
function formatNumber(value, digits) {
  if (digits === undefined) {
    digits = 2;
  }

  if (value === null || value === undefined || value === "") {
    return "N/A";
  }

  if (isNaN(Number(value))) {
    return "N/A";
  }

  return Number(value).toLocaleString("en-US", {
    maximumFractionDigits: digits,
  });
}

// Escape API text before putting it inside innerHTML
function escapeHTML(value) {
  var text = String(value || "");

  text = text.replace(/&/g, "&amp;");
  text = text.replace(/</g, "&lt;");
  text = text.replace(/>/g, "&gt;");
  text = text.replace(/"/g, "&quot;");
  text = text.replace(/'/g, "&#039;");

  return text;
}

// Put text inside an HTML element
function setText(id, value) {
  var element = getElement(id);

  if (!element) {
    return;
  }

  if (value === null || value === undefined || value === "") {
    element.textContent = "N/A";
  } else {
    element.textContent = value;
  }
}

// Show an error message
function showMessage(element, message) {
  if (!element) {
    return;
  }

  element.innerHTML = `
    <div class="col-span-full text-center py-10 text-slate-400">
      <i class="fas fa-circle-exclamation text-3xl mb-3"></i>
      <p>${escapeHTML(message)}</p>
    </div>
  `;
}

// Get today's date in YYYY-MM-DD format
function getTodayDate() {
  var date = new Date();

  var year = date.getFullYear();
  var month = String(date.getMonth() + 1).padStart(2, "0");
  var day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Convert YYYY-MM-DD to NASA YYMMDD format
function convertToNASADate(date) {
  var parts = date.split("-");

  if (parts.length !== 3) {
    return "";
  }

  return `${parts[0].slice(2)}${parts[1]}${parts[2]}`;
}

// Get a planet's English name
function getPlanetKey(planet) {
  return String(planet.name || planet.englishName || "").toLowerCase();
}

// Get the local image of a planet
function getPlanetImage(name) {
  return `./images/${name}.png`;
}

// ==========================================
// 4. NASA APOD
// ==========================================

// Get NASA's Astronomy Picture of the Day
async function getAPOD(date) {
  var image = getElement("apod-image");
  var loading = getElement("apod-loading");

  if (loading) {
    loading.classList.remove("hidden");
  }

  if (image) {
    image.classList.add("hidden");
  }

  var oldVideo = getElement("apod-video");

  if (oldVideo) {
    oldVideo.remove();
  }

  try {
    var url = NASA_URL;

    if (date) {
      url = `${NASA_URL}/${convertToNASADate(date)}`;
    } else {
      url = `${NASA_URL}?per_page=1`;
    }

    var response = await fetch(url);

    if (!response.ok) {
      throw new Error(`NASA API Error: ${response.status}`);
    }

    var result = await response.json();

    var data;

    if (Array.isArray(result)) {
      data = result[0];
    } else {
      data = result;
    }

    if (!data) {
      throw new Error("No APOD data found.");
    }

    displayAPOD(data);
  } catch (error) {
    console.log("NASA Error:", error);

    setText("apod-title", "Unable to load NASA picture");
    setText("apod-explanation", "Please try again later.");
  } finally {
    if (loading) {
      loading.classList.add("hidden");
    }
  }
}

// Display NASA data on the page
function displayAPOD(data) {
  var image = getElement("apod-image");
  var imageContainer = getElement("apod-image-container");
  var dateInput = getElement("apod-date-input");

  var oldVideo = getElement("apod-video");

  if (oldVideo) {
    oldVideo.remove();
  }

  // Display text information

  setText("apod-title", data.title);
  setText("apod-explanation", data.explanation);
  setText("apod-copyright", data.copyright || data.credit || "© NASA");
  setText("apod-date-info", data.date);
  setText("apod-date-detail", data.date);
  setText("apod-date", `Astronomy Picture of the Day - ${formatDate(data.date)}`);
  setText("apod-media-type", data.media_type || "Image");

  // Update the date input

  if (dateInput && data.date) {
    dateInput.value = data.date;
  }

  // Update the visible date label

  var dateWrapper = document.querySelector(".date-input-wrapper");

  if (dateWrapper && data.date) {
    var formattedDate = new Date(data.date + "T00:00:00").toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    dateWrapper.setAttribute("data-date", formattedDate);

    var label = dateWrapper.querySelector("span");

    if (label) {
      label.textContent = formattedDate;
    }
  }

  // Display image

  if (data.media_type === "image") {
    var imageURL = data.hdurl;

    if (image && imageURL) {
      image.src = imageURL;
      image.alt = data.title || "NASA Astronomy Picture";

      image.onload = function () {
        image.classList.remove("hidden");
      };

      image.onerror = function () {
        image.classList.add("hidden");
        console.log("NASA image could not be loaded.");
      };
    } else if (image) {
      image.classList.add("hidden");
    }
  }

  // Display video when the API provides an embed URL
  else if (data.media_type === "video" || data.media_type === "iframe") {
    if (image) {
      image.classList.add("hidden");
    }

    if (imageContainer && data.url) {
      var iframe = document.createElement("iframe");

      iframe.id = "apod-video";
      iframe.src = data.url;
      iframe.title = data.title || "NASA video";
      iframe.className = "w-full min-h-[300px]";
      iframe.allowFullscreen = true;

      imageContainer.appendChild(iframe);
    }
  }

  // Full resolution image button

  var fullResolutionButton = getElement("apod-full-resolution");

  if (fullResolutionButton) {
    fullResolutionButton.onclick = function () {
      if (data.hdurl) {
        window.open(data.hdurl, "_blank");
      }
    };
  }
}

// ==========================================
// 5. NASA DATE EVENTS
// ==========================================

function setupAPODEvents() {
  var dateInput = getElement("apod-date-input");
  var loadButton = getElement("load-date-btn");
  var todayButton = getElement("today-apod-btn");

  if (!dateInput) {
    return;
  }

  var today = getTodayDate();

  dateInput.max = today;
  dateInput.min = "1995-06-16";

  // Load the selected date

  if (loadButton) {
    loadButton.addEventListener("click", function () {
      if (!dateInput.value) {
        alert("Please select a date first.");
        return;
      }

      if (dateInput.value > today) {
        alert("Future dates are not available.");
        return;
      }

      getAPOD(dateInput.value);
    });
  }

  // Load today's picture

  if (todayButton) {
    todayButton.addEventListener("click", function () {
      dateInput.value = today;
      getAPOD();
    });
  }

  // Update the date label when the user changes the date

  dateInput.addEventListener("change", function () {
    if (!dateInput.value) {
      return;
    }

    var wrapper = document.querySelector(".date-input-wrapper");

    if (wrapper) {
      var formattedDate = new Date(dateInput.value + "T00:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });

      wrapper.setAttribute("data-date", formattedDate);

      var label = wrapper.querySelector("span");

      if (label) {
        label.textContent = formattedDate;
      }
    }
  });
}

// ==========================================
// 6. LAUNCHES API
// ==========================================

// Get upcoming launches from the API
async function getLaunches() {
  var grid = getElement("launches-grid");

  try {
    var response = await fetch(LAUNCHES_URL);

    if (!response.ok) {
      throw new Error(`Launches API Error: ${response.status}`);
    }

    var data = await response.json();

    allLaunches = data.results || [];

    displayLaunches(allLaunches);
  } catch (error) {
    console.log("Launches Error:", error);

    showMessage(grid, "Unable to load upcoming launches.");
  }
}

// Get a launch image
function getLaunchImage(launch) {
  if (launch.image && launch.image.image_url) {
    return launch.image.image_url;
  }

  if (launch.image && launch.image.thumbnail_url) {
    return launch.image.thumbnail_url;
  }

  if (launch.infographic) {
    return launch.infographic;
  }

  return "";
}

// ==========================================
// 7. DISPLAY LAUNCHES
// ==========================================

function displayLaunches(launches) {
  var grid = getElement("launches-grid");
  var featured = getElement("featured-launch");

  var count = getElement("launches-count");
  var mobileCount = getElement("launches-count-mobile");

  if (!grid) {
    return;
  }

  // Update launches count

  if (count) {
    count.textContent = `${launches.length} Launches`;
  }

  if (mobileCount) {
    mobileCount.textContent = launches.length;
  }

  // Check if there are launches

  if (launches.length === 0) {
    showMessage(grid, "No upcoming launches found.");

    if (featured) {
      featured.innerHTML = "";
    }

    return;
  }

  // The first launch is the featured launch

  displayFeaturedLaunch(launches[0]);

  // Display the remaining launches

  var html = "";

  for (var i = 1; i < launches.length; i++) {
    var launch = launches[i];

    var name = escapeHTML(launch.name || "Unknown Mission");

    var provider = "Unknown Provider";

    if (launch.launch_service_provider) {
      provider = escapeHTML(launch.launch_service_provider.name || "Unknown Provider");
    }

    var status = "Unknown Status";

    if (launch.status) {
      status = escapeHTML(launch.status.name || "Unknown Status");
    }

    var rocket = "Unknown Rocket";

    if (launch.rocket && launch.rocket.configuration) {
      rocket = escapeHTML(launch.rocket.configuration.full_name || "Unknown Rocket");
    }

    var location = "Location TBA";

    if (launch.pad && launch.pad.location) {
      location = escapeHTML(launch.pad.location.name || "Location TBA");
    }

    var date = launch.net ? formatDate(launch.net) : "Date TBA";

    var time = "Time TBA";

    if (launch.net) {
      time = new Date(launch.net).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
        timeZoneName: "short",
      });
    }

    var imageURL = getLaunchImage(launch);

    var imageHTML = `
      <div class="flex items-center justify-center h-full">
        <i class="fas fa-rocket text-5xl text-slate-700"></i>
      </div>
    `;

    if (imageURL) {
      imageHTML = `
        <img
          src="${escapeHTML(imageURL)}"
          alt="${name}"
          class="w-full h-full object-cover"
          loading="lazy"
          onerror="this.style.display='none';"
        >
      `;
    }

    html += `
      <div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all">

        <div class="relative h-48 bg-slate-900/50 overflow-hidden">
          ${imageHTML}

          <div class="absolute top-3 right-3">
            <span class="px-3 py-1 bg-blue-500/90 text-white rounded-full text-xs font-semibold">
              ${status}
            </span>
          </div>
        </div>

        <div class="p-5">

          <h4 class="font-bold text-lg mb-2">
            ${name}
          </h4>

          <p class="text-sm text-slate-400 mb-4">
            <i class="fas fa-building mr-2"></i>
            ${provider}
          </p>

          <div class="space-y-2 text-sm">

            <p>
              <i class="fas fa-calendar text-slate-500 w-4"></i>
              ${date}
            </p>

            <p>
              <i class="fas fa-clock text-slate-500 w-4"></i>
              ${time}
            </p>

            <p>
              <i class="fas fa-map-marker-alt text-slate-500 w-4"></i>
              ${location}
            </p>

            <p>
              <i class="fas fa-rocket text-slate-500 w-4"></i>
              ${rocket}
            </p>

          </div>

        </div>
      </div>
    `;
  }

  grid.innerHTML = html;
}

// ==========================================
// 8. FEATURED LAUNCH
// ==========================================

function displayFeaturedLaunch(launch) {
  var featured = getElement("featured-launch");

  if (!featured || !launch) {
    return;
  }

  var name = escapeHTML(launch.name || "Unknown Mission");

  var provider = "Unknown Provider";

  if (launch.launch_service_provider) {
    provider = escapeHTML(launch.launch_service_provider.name || "Unknown Provider");
  }

  var rocket = "Unknown Rocket";

  if (launch.rocket && launch.rocket.configuration) {
    rocket = escapeHTML(launch.rocket.configuration.full_name || "Unknown Rocket");
  }

  var status = "Unknown Status";

  if (launch.status) {
    status = escapeHTML(launch.status.name || "Unknown Status");
  }

  var location = "Location TBA";
  var country = "Unknown";

  if (launch.pad && launch.pad.location) {
    location = escapeHTML(launch.pad.location.name || "Location TBA");

    if (launch.pad.location.country) {
      country = escapeHTML(launch.pad.location.country.name || "Unknown");
    }
  }

  var description = "No mission description available.";

  if (launch.mission) {
    description = escapeHTML(launch.mission.description || description);
  }

  var date = launch.net ? formatDate(launch.net) : "Date TBA";

  var time = "Time TBA";

  if (launch.net) {
    time = new Date(launch.net).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
      timeZoneName: "short",
    });
  }

  var daysLeft = "TBA";

  if (launch.net) {
    var difference = new Date(launch.net).getTime() - new Date().getTime();
    var days = Math.ceil(difference / (1000 * 60 * 60 * 24));

    if (days >= 0) {
      daysLeft = days;
    }
  }

  var imageURL = getLaunchImage(launch);

  var imageHTML = `
    <div class="flex items-center justify-center h-full">
      <i class="fas fa-rocket text-9xl text-slate-700/50"></i>
    </div>
  `;

  if (imageURL) {
    imageHTML = `
      <img
        src="${escapeHTML(imageURL)}"
        alt="${name}"
        class="w-full h-full object-cover absolute inset-0"
        onerror="this.style.display='none';"
      >
    `;
  }

  featured.innerHTML = `
    <div class="relative bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden">

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 p-8">

        <div>

          <div class="flex items-center gap-3 mb-4">

            <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold">
              <i class="fas fa-star mr-1"></i>
              Featured Launch
            </span>

            <span class="px-4 py-1.5 bg-green-500/20 text-green-400 rounded-full text-sm font-semibold">
              ${status}
            </span>

          </div>

          <h3 class="text-3xl font-bold mb-3">
            ${name}
          </h3>

          <p class="text-slate-400 mb-6">
            <i class="fas fa-building mr-2"></i>
            ${provider}
          </p>

          <p class="text-slate-400 mb-6">
            <i class="fas fa-rocket mr-2"></i>
            ${rocket}
          </p>

          <div class="inline-flex items-center gap-3 px-6 py-3 bg-blue-500/10 rounded-xl mb-6">

            <i class="fas fa-clock text-2xl text-blue-400"></i>

            <div>
              <p class="text-2xl font-bold text-blue-400">
                ${daysLeft}
              </p>

              <p class="text-xs text-slate-400">
                Days Until Launch
              </p>
            </div>

          </div>

          <div class="grid grid-cols-2 gap-4 mb-6">

            <div class="bg-slate-900/50 rounded-xl p-4">
              <p class="text-xs text-slate-400 mb-1">Launch Date</p>
              <p class="font-semibold">${date}</p>
            </div>

            <div class="bg-slate-900/50 rounded-xl p-4">
              <p class="text-xs text-slate-400 mb-1">Launch Time</p>
              <p class="font-semibold">${time}</p>
            </div>

            <div class="bg-slate-900/50 rounded-xl p-4">
              <p class="text-xs text-slate-400 mb-1">Location</p>
              <p class="font-semibold text-sm">${location}</p>
            </div>

            <div class="bg-slate-900/50 rounded-xl p-4">
              <p class="text-xs text-slate-400 mb-1">Country</p>
              <p class="font-semibold">${country}</p>
            </div>

          </div>

          <p class="text-slate-300 leading-relaxed">
            ${description}
          </p>

        </div>

        <div class="relative min-h-[300px] rounded-2xl overflow-hidden bg-slate-900/50 flex items-center justify-center">
          ${imageHTML}
        </div>

      </div>
    </div>
  `;
}

// ==========================================
// 9. PLANETS API
// ==========================================

// Get planets from the API
async function getPlanets() {
  var grid = getElement("planets-grid");

  try {
    var response = await fetch(PLANETS_URL);

    if (!response.ok) {
      throw new Error(`Planets API Error: ${response.status}`);
    }

    var result = await response.json();

    console.log("Planets API Response:", result);

    var planetsData = result.data.planets;

    if (!planetsData || planetsData.length === 0) {
      throw new Error("No planets found in API response.");
    }

    allPlanets = [];

    // Convert API data into objects used by our application

    for (var i = 0; i < planetsData.length; i++) {
      var item = planetsData[i];

      var planet = {
        name: item.name,
        id: item.name.toLowerCase(),

        semimajorAxis: Number(item.semi_major_axis_au),
        meanRadius: Number(item.radius_km),

        mass: Number(item.mass_1e24_kg) * 1000000000000000000000000,

        density: item.density_g_cm3,
        rotation: item.rotation_period_hours,
        orbitalPeriod: item.orbital_period_days,

        moons: Number(item.moons) || 0,
        gravity: Number(item.gravity_m_s2),
        escape: Number(item.escape_velocity_km_s),

        discoveredBy: item.discovered_by || item.discoverer,
        discoveryDate: item.discovery_date,

        bodyType: "Planet",
        volume: item.volume_km3,

        perihelion: item.perihelion_au,
        aphelion: item.aphelion_au,
        eccentricity: item.eccentricity,
        inclination: item.inclination_deg,
        axialTilt: item.axial_tilt_deg,
        temperature: item.mean_temperature_k,
      };

      allPlanets.push(planet);
    }

    // Display planets

    displayPlanets(allPlanets);
    displayPlanetComparison(allPlanets);

    // Select Earth when the data loads

    var earth = null;

    for (var j = 0; j < allPlanets.length; j++) {
      if (allPlanets[j].id === "earth") {
        earth = allPlanets[j];
        break;
      }
    }

    if (earth) {
      selectedPlanet = "earth";
      displayPlanetDetails(earth);
    }

    console.log("Planets loaded:", allPlanets);
  } catch (error) {
    console.log("Planets Error:", error);

    showMessage(grid, "Unable to load planets. Please try again later.");
  }
}

// ==========================================
// 10. DISPLAY PLANET CARDS
// ==========================================

function displayPlanets(planets) {
  var grid = getElement("planets-grid");

  if (!grid) {
    return;
  }

  var html = "";

  for (var i = 0; i < planets.length; i++) {
    var planet = planets[i];

    var name = planet.name;
    var key = planet.id;

    var image = getPlanetImage(key);
    var color = PLANET_COLORS[key] || "#64748b";

    var distance = formatNumber(planet.semimajorAxis, 3);

    html += `
      <button
        type="button"
        class="planet-card bg-slate-800/50 border border-slate-700 rounded-xl p-3 hover:border-blue-500 transition-all text-center"
        data-planet-id="${escapeHTML(key)}">

        <div class="h-20 flex items-center justify-center mb-3">

          <img
            src="${image}"
            alt="${escapeHTML(name)}"
            class="w-20 h-20 object-contain"
            loading="lazy"
            onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
          >

          <div
            class="w-12 h-12 rounded-full items-center justify-center"
            style="display:none; background:${color}">
            <i class="fas fa-globe text-white text-xl"></i>
          </div>

        </div>

        <h4 class="font-semibold text-sm mb-1">
          ${escapeHTML(name)}
        </h4>

        <p class="text-xs text-slate-400">
          ${distance} AU
        </p>

      </button>
    `;
  }

  grid.innerHTML = html;

  setupPlanetCardEvents();
}

// ==========================================
// 11. PLANET CARD EVENTS
// ==========================================

function setupPlanetCardEvents() {
  var cards = document.querySelectorAll(".planet-card");

  for (var i = 0; i < cards.length; i++) {
    cards[i].addEventListener("click", function () {
      var planetId = this.getAttribute("data-planet-id");

      var selected = null;

      for (var j = 0; j < allPlanets.length; j++) {
        if (allPlanets[j].id === planetId) {
          selected = allPlanets[j];
          break;
        }
      }

      if (!selected) {
        return;
      }

      selectedPlanet = planetId;

      displayPlanetDetails(selected);

      // Remove the active style from all cards

      var allCards = document.querySelectorAll(".planet-card");

      for (var k = 0; k < allCards.length; k++) {
        allCards[k].classList.remove("ring-2", "ring-blue-500");
      }

      // Add the active style to the selected card

      this.classList.add("ring-2", "ring-blue-500");
    });
  }
}

// ==========================================
// 12. DISPLAY PLANET DETAILS
// ==========================================

function displayPlanetDetails(planet) {
  if (!planet) {
    return;
  }

  var name = planet.name;

  // Main information

  setText("planet-detail-name", name);

  setText(
    "planet-detail-description",
    `${name} is a planet in our Solar System. Explore its physical and orbital characteristics below.`,
  );

  setText("planet-distance", `${formatNumber(planet.semimajorAxis, 3)} AU`);
  setText("planet-radius", `${formatNumber(planet.meanRadius)} km`);
  setText("planet-mass", `${formatNumber(planet.mass)} kg`);
  setText("planet-density", planet.density ? `${formatNumber(planet.density)} g/cm³` : "N/A");
  setText("planet-orbital-period", `${formatNumber(planet.orbitalPeriod)} days`);
  setText("planet-rotation", planet.rotation ? `${formatNumber(planet.rotation)} hours` : "N/A");
  setText("planet-moons", formatNumber(planet.moons, 0));
  setText("planet-gravity", `${formatNumber(planet.gravity)} m/s²`);

  // Discovery information

  setText("planet-discoverer", planet.discoveredBy || "Not available");
  setText("planet-discovery-date", planet.discoveryDate || "Not available");
  setText("planet-body-type", planet.bodyType);
  setText("planet-volume", planet.volume ? `${formatNumber(planet.volume)} km³` : "N/A");

  // Orbital information

  setText("planet-perihelion", planet.perihelion ? `${formatNumber(planet.perihelion, 3)} AU` : "N/A");
  setText("planet-aphelion", planet.aphelion ? `${formatNumber(planet.aphelion, 3)} AU` : "N/A");
  setText("planet-eccentricity", formatNumber(planet.eccentricity, 4));
  setText("planet-inclination", planet.inclination ? `${formatNumber(planet.inclination)}°` : "N/A");
  setText("planet-axial-tilt", planet.axialTilt ? `${formatNumber(planet.axialTilt)}°` : "N/A");

  // Convert Kelvin to Celsius

  if (planet.temperature !== null && planet.temperature !== undefined) {
    setText("planet-temp", `${formatNumber(planet.temperature - 273.15)} °C`);
  } else {
    setText("planet-temp", "N/A");
  }

  setText("planet-escape", `${formatNumber(planet.escape)} km/s`);

  // Planet image

  var image = getElement("planet-detail-image");

  if (image) {
    image.src = getPlanetImage(planet.id);
    image.alt = name;

    image.onerror = function () {
      image.style.display = "none";
    };

    image.onload = function () {
      image.style.display = "block";
    };
  }

  // Quick facts

  displayPlanetFacts(planet);
}

// ==========================================
// 13. PLANET QUICK FACTS
// ==========================================

function displayPlanetFacts(planet) {
  var facts = getElement("planet-facts");

  if (!facts) {
    return;
  }

  var name = planet.name;

  var factsHTML = `
    <li class="flex items-start">
      <i class="fas fa-check text-green-400 mt-1 mr-2"></i>
      <span class="text-slate-300">
        ${escapeHTML(name)} has a mean radius of ${formatNumber(planet.meanRadius)} km.
      </span>
    </li>

    <li class="flex items-start">
      <i class="fas fa-check text-green-400 mt-1 mr-2"></i>
      <span class="text-slate-300">
        Its orbital period is ${formatNumber(planet.orbitalPeriod)} days.
      </span>
    </li>

    <li class="flex items-start">
      <i class="fas fa-check text-green-400 mt-1 mr-2"></i>
      <span class="text-slate-300">
        It has ${formatNumber(planet.moons, 0)} known moons in the available data.
      </span>
    </li>

    <li class="flex items-start">
      <i class="fas fa-check text-green-400 mt-1 mr-2"></i>
      <span class="text-slate-300">
        Its surface gravity is ${formatNumber(planet.gravity)} m/s².
      </span>
    </li>
  `;

  facts.innerHTML = factsHTML;
}

// ==========================================
// 14. PLANET COMPARISON TABLE
// ==========================================

function displayPlanetComparison(planets) {
  var tbody = getElement("planet-comparison-tbody");

  if (!tbody) {
    return;
  }

  var earthMass = 0;

  // Get Earth's mass to compare the other planets with it

  for (var i = 0; i < planets.length; i++) {
    if (planets[i].id === "earth") {
      earthMass = planets[i].mass;
      break;
    }
  }

  var html = "";

  for (var j = 0; j < planets.length; j++) {
    var planet = planets[j];

    var key = planet.id;
    var name = escapeHTML(planet.name);

    var diameter = planet.meanRadius * 2;

    var massRatio = "N/A";

    if (earthMass > 0) {
      massRatio = formatNumber(planet.mass / earthMass, 4);
    }

    var color = PLANET_COLORS[key] || "#64748b";

    html += `
      <tr class="hover:bg-slate-800/30 transition-colors">

        <td class="px-4 md:px-6 py-3 md:py-4 sticky left-0 bg-slate-800 z-10">

          <div class="flex items-center space-x-2 md:space-x-3">

            <div
              class="w-6 h-6 md:w-8 md:h-8 rounded-full flex-shrink-0"
              style="background-color:${color}">
            </div>

            <span class="font-semibold text-sm md:text-base whitespace-nowrap">
              ${name}
            </span>

          </div>

        </td>

        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm whitespace-nowrap">
          ${formatNumber(planet.semimajorAxis, 3)}
        </td>

        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm whitespace-nowrap">
          ${formatNumber(diameter)}
        </td>

        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm whitespace-nowrap">
          ${massRatio}
        </td>

        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm whitespace-nowrap">
          ${formatNumber(planet.orbitalPeriod)} days
        </td>

        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm whitespace-nowrap">
          ${formatNumber(planet.moons, 0)}
        </td>

        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm whitespace-nowrap">
          Planet
        </td>

      </tr>
    `;
  }

  tbody.innerHTML = html;
}

// ==========================================
// 15. NAVIGATION
// ==========================================

function setupNavigation() {
  var links = document.querySelectorAll(".nav-link");
  var sections = document.querySelectorAll(".app-section");

  for (var i = 0; i < links.length; i++) {
    links[i].addEventListener("click", function (event) {
      event.preventDefault();

      var sectionId = this.getAttribute("data-section");

      // Hide all sections

      for (var j = 0; j < sections.length; j++) {
        sections[j].classList.add("hidden");
      }

      // Show the selected section

      var selectedSection = getElement(sectionId);

      if (selectedSection) {
        selectedSection.classList.remove("hidden");
      }

      // Update active navigation link

      for (var k = 0; k < links.length; k++) {
        links[k].classList.remove("bg-blue-500/10", "text-blue-400");
        links[k].classList.add("text-slate-300");
      }

      this.classList.add("bg-blue-500/10", "text-blue-400");
      this.classList.remove("text-slate-300");

      closeSidebar();
    });
  }
}

// ==========================================
// 16. MOBILE SIDEBAR
// ==========================================

function setupSidebar() {
  var sidebar = getElement("sidebar");
  var toggleButton = getElement("sidebar-toggle");

  if (!sidebar || !toggleButton) {
    return;
  }

  var overlay = document.querySelector(".sidebar-overlay");

  // Create overlay if it does not exist in HTML

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "sidebar-overlay hidden";
    document.body.appendChild(overlay);
  }

  toggleButton.addEventListener("click", function () {
    sidebar.classList.toggle("sidebar-open");
    overlay.classList.toggle("hidden");
  });

  overlay.addEventListener("click", function () {
    closeSidebar();
  });
}

// Close mobile sidebar

function closeSidebar() {
  var sidebar = getElement("sidebar");
  var overlay = document.querySelector(".sidebar-overlay");

  if (sidebar) {
    sidebar.classList.remove("sidebar-open");
  }

  if (overlay) {
    overlay.classList.add("hidden");
  }
}

// ==========================================
// 17. START APPLICATION
// ==========================================

function initApp() {
  setupNavigation();
  setupSidebar();
  setupAPODEvents();

  // Load data from all APIs

  getAPOD();
  getLaunches();
  getPlanets();
}

// Wait until HTML is loaded, then start the application

document.addEventListener("DOMContentLoaded", function () {
  initApp();
});
