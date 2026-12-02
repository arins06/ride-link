// apps.js: how to open each ride app with a destination.
// To add a new app later, add one more entry to RIDE_APPS.

const IS_ANDROID = /Android/i.test(navigator.userAgent);

const RIDE_APPS = [
  {
    id: "uber",
    name: "Uber",
    buildUrl(lat, lng) {
      if (IS_ANDROID) {
        // Android intent link: opens the Uber app with the destination set
        const params =
          `action=setPickup&pickup=my_location` +
          `&dropoff[latitude]=${lat}&dropoff[longitude]=${lng}` +
          `&dropoff[nickname]=Destination`;
        return `intent://?${params}#Intent;scheme=uber;package=com.ubercab;end`;
      }
      // Other devices: Uber's website with the destination set
      const drop = encodeURIComponent(JSON.stringify({
        latitude: lat, longitude: lng, addressLine1: "Destination"
      }));
      return `https://m.uber.com/looking?pickup=my_location&drop%5B0%5D=${drop}`;
    }
  }
  // Example for later:
  // { id: "rapido", name: "Rapido", buildUrl(lat, lng) { return "..."; } }
];