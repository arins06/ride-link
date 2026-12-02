// app.js: the screens.
//   Sender view:  you open the app, it finds your GPS spot, you tap "Share ride link".
//   Friend view:  your friend opens your link and taps "Open in Uber".

const subtitleEl = document.getElementById("subtitle");
const msgEl = document.getElementById("msg");
const mapEl = document.getElementById("map");
const actionsEl = document.getElementById("actions");

let map = null;
let marker = null;

// ---------- small helpers ----------
function setMessage(text, isError = true) {
  msgEl.textContent = text;
  msgEl.className = isError ? "" : "info";
}

function clearActions() {
  actionsEl.innerHTML = "";
}

function addLink(label, href) {
  const a = document.createElement("a");
  a.className = "btn";
  a.href = href;
  a.textContent = label;
  actionsEl.appendChild(a);
}

function addButton(label, onClick, extraClass = "") {
  const b = document.createElement("button");
  b.className = "btn " + extraClass;
  b.textContent = label;
  b.addEventListener("click", onClick);
  actionsEl.appendChild(b);
}

function showMap(lat, lng) {
  mapEl.style.display = "block";
  if (!map) {
    map = L.map("map");
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(map);
  }
  map.invalidateSize();
  map.setView([lat, lng], 16);
  if (marker) marker.remove();
  marker = L.marker([lat, lng]).addTo(map);
}

// The link your friend receives: this page plus the coordinates after the #
function buildShareUrl(lat, lng) {
  return `${location.origin}${location.pathname}#${lat},${lng}`;
}

async function shareLink(url) {
  if (navigator.share) {
    try {
      await navigator.share({
        title: "Ride Link",
        text: "Tap the link to book a ride to my location",
        url
      });
    } catch (e) { /* the person closed the share sheet */ }
  } else {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied. Paste it into WhatsApp.", false);
    } catch (e) {
      setMessage(url, false);
    }
  }
}

// ---------- the two screens ----------
function showSenderView(lat, lng) {
  subtitleEl.textContent = "Your location is ready to share.";
  setMessage("");
  showMap(lat, lng);
  clearActions();
  addButton("Share ride link", () => shareLink(buildShareUrl(lat, lng)));
}

function showFriendView(lat, lng) {
  subtitleEl.textContent = "A friend shared a destination with you.";
  setMessage("");
  showMap(lat, lng);
  clearActions();
  for (const app of RIDE_APPS) {
    addLink("Open in " + app.name, app.buildUrl(lat, lng));
  }
}

function showLocationError(error) {
  subtitleEl.textContent = "";
  mapEl.style.display = "none";
  setMessage(error.message);
  clearActions();
  addButton("Try again", start);
}

// ---------- deciding which screen to show ----------
async function start() {
  // 1. Opened from a friend's link: the coordinates are after the #
  const fromHash = parseLocation(decodeURIComponent(location.hash.slice(1)));
  if (fromHash) {
    showFriendView(fromHash.lat, fromHash.lng);
    return;
  }

  // 2. Another app shared a location to Ride Link (Android Share menu)
  const params = new URLSearchParams(location.search);
  const shared = [params.get("url"), params.get("text"), params.get("title")]
    .filter(Boolean).join(" ");
  if (shared) {
    history.replaceState(null, "", location.pathname);
    const found = parseLocation(shared);
    if (found) {
      showSenderView(found.lat, found.lng);
      return;
    }
    showLocationError(new Error(
      "Couldn't find a location in what was shared. Open Ride Link directly instead."));
    return;
  }

  // 3. Normal case: opened the app itself, so use the phone's GPS
  setMessage("Getting your location...", false);
  try {
    const here = await getCurrentLocation();
    showSenderView(here.lat, here.lng);
  } catch (error) {
    showLocationError(error);
  }
}

// ---------- start ----------
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
window.addEventListener("hashchange", start);
start();