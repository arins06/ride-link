// location.js: everything about finding coordinates.

const NUM = "(-?\\d+(?:\\.\\d+)?)";

// The shapes a location can take inside shared text or a link
const LOCATION_PATTERNS = [
  new RegExp("@" + NUM + "," + NUM),                    // .../@18.92,72.83,17z
  new RegExp("!3d" + NUM + "!4d" + NUM),                // ...!3d18.92!4d72.83
  new RegExp("[?&](?:q|ll|query|destination|daddr)=" + NUM + "(?:,|%2C)\\s*" + NUM), // ?q=18.92,72.83
  new RegExp("^\\s*" + NUM + "\\s*[, ]\\s*" + NUM + "\\s*$")  // plain "18.92, 72.83"
];

// Rejects swapped, empty and 0,0 values (the "middle of the ocean" bug)
function isValid(lat, lng) {
  return !isNaN(lat) && !isNaN(lng) &&
         Math.abs(lat) <= 90 && Math.abs(lng) <= 180 &&
         !(lat === 0 && lng === 0);
}

// Finds coordinates inside any text. Returns {lat, lng} or null.
function parseLocation(text) {
  for (const pattern of LOCATION_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      const lat = parseFloat(match[1]);
      const lng = parseFloat(match[2]);
      if (isValid(lat, lng)) return { lat, lng };
    }
  }
  return null;
}

// Asks the phone for its GPS position. Returns a Promise of {lat, lng}.
function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("This browser can't get your location."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Math.round(pos.coords.latitude * 1e6) / 1e6;
        const lng = Math.round(pos.coords.longitude * 1e6) / 1e6;
        if (isValid(lat, lng)) resolve({ lat, lng });
        else reject(new Error("Got an invalid location. Please try again."));
      },
      (err) => {
        reject(new Error(err.code === 1
          ? "Location permission was denied. Allow location for this site in your browser settings, then reload."
          : "Couldn't get your location. Check that GPS is on and try again."));
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  });
}