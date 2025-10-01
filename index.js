class Toast {
  addToast(message, type) {
    const messageElement = document.createElement("div");
    messageElement.classList.add(...["toast", `toast-${type}`]);
    messageElement.innerHTML = message;
    document.body.appendChild(messageElement);
    setTimeout(() => {
      document.body.removeChild(messageElement);
    }, 3000);
  }
  error(message) {
    this.addToast(`❌ ${message}`, "error");
  }
  success(message) {
    this.addToast(`✅ ${message}`, "success");
  }
}
function createState(initialValue) {
  let value = initialValue;
  const listeners = [];

  return {
    get: () => value,
    set: (newValue) => {
      value = newValue;
      listeners.forEach((listener) => listener(value));
    },
    subscribe: (listener) => listeners.push(listener),
  };
}

function filterData(result) {
  const features = result?.features[0];
  if (!features) return;
  const {
    country = null,
    postcode = null,
    city = null,
    lat = null,
    lon = null,
  } = features?.properties || {};
  const {
    name = null,
    offset_DST,
    offset_STD,
    offset_DST_seconds,
    offset_STD_seconds,
  } = features?.properties?.timezone || {};
  const data = {
    timeZone: name,
    offset_DST,
    offset_STD,
    offset_DST_seconds,
    offset_STD_seconds,
    country,
    postcode,
    city,
    lat: lat,
    long: lon,
  };

  return data;
}
const toast = new Toast();
const result = createState({});

const TimezonNotFound = `<p class="red">Timezone could not be found</p>`;
const renderData = (data) =>
  `
        <p><span>Name of Time Zone:</span><span>${data.timeZone}</span></p>
        <p class="location">
            <span>
                <span>Lat:</span><span>${data.lat}</span>
            </span>
            <span>
                <span>Long:</span><span>${data.long}</span>
            </span>
        </p>
        <p><span>Offset STD:</span><span>${data.offset_STD}</span></p>
        <p><span>Offset STD Seconds:</span><span>${data.offset_STD_seconds}</span></p>
        <p><span>Offset DST:</span><span>${data.offset_DST}</span></p>
        <p><span>Offset DST Seconds:</span><span>${data.offset_DST_seconds}</span></p>
        <p><span>Country:</span><span>${data.country}</span></p>
        <p><span>Postcode:</span><span>${data.postcode}</span></p>
        <p><span>City:</span><span>${data.city}</span></p>
  
  `;
result.subscribe((data) => {
  topTimeZone.innerHTML = "";
  if (data) {
    topTimeZone.innerHTML = renderData(data);
  } else {
    topTimeZone.innerHTML = TimezonNotFound;
  }
});

const topTimeZone = document.querySelector(".top-timezone");
const addressInput = document.getElementById("address");
const submitButton = document.querySelector("button[type='submit']");
const searchTimeZone = document.getElementById("searchTimeZone");
const loader = document.querySelector("#loader");

const cache = {};

(() => {
  if (navigator.geolocation) {
    searchTimeZone.style.border = "none";
    navigator.geolocation.getCurrentPosition(getCurrentLocation, onError);
  }
})();

function getCurrentLocation(position) {
  const { latitude, longitude } = position.coords;
  const data = JSON.parse(sessionStorage.getItem(`${latitude}-${longitude}`));
  if (!data) {
    var requestOptions = {
      method: "GET",
    };

    fetch(
      `https://api.geoapify.com/v1/geocode/reverse?lat=${latitude}&lon=${longitude}&apiKey=ac850577ea944e208b8c314f2091dce3`,
      requestOptions
    )
      .then((response) => {
        if (response.status === 403 || response.status === 401) {
          toast.error("Invalid or missing API key.");
          throw new Error("Unauthorized access");
        }
        return response.json();
      })
      .then((responseData) => {
        const data = filterData(responseData);
        if (data) {
          sessionStorage.setItem(
            `${latitude}-${longitude}`,
            JSON.stringify(data)
          );
          result.set(data);
        } else {
          topTimeZone.innerHTML = TimezonNotFound;
        }
      })
      .catch((error) => console.log("error", error));
  } else {
    result.set(data);
  }
}
function onError(error) {
  let message = "";
  console.log(error.PERMISSION_DENIED);
  switch (error.code) {
    case error.PERMISSION_DENIED:
      message = "User denied the request for Geolocation.";
      break;
    case error.POSITION_UNAVAILABLE:
      message = "Location information is unavailable.";
      break;
    case error.TIMEOUT:
      message = "The request to get user location timed out.";
      break;
    case error.UNKNOWN_ERROR:
      message = "An unknown error occurred.";
      break;
  }
  toast.error(message);
}

function onSubmit(e) {
  e.preventDefault();
  const query = addressInput.value.trim();

  if (cache[query]) {
    searchTimeZone.innerHTML = renderData(cache[query]);
    searchTimeZone.style.padding = "0.5em 2em";
    return;
  }
  if (query) {
    fetchTimeZone(query);
  } else {
    searchTimeZone.innerHTML = `<p class="red">Please enter an address!</p>`;
  }
}
function fetchTimeZone(address) {
  loader.innerHTML = "&#9692;";
  const requestOptions = {
    method: "GET",
  };
  fetch(
    `https://api.geoapify.com/v1/geocode/search?text=${address}&apiKey=ac850577ea944e208b8c314f2091dce3`,
    requestOptions
  )
    .then((response) => {
      if (response.status === 403 || response.status === 401) {
        toast.error("Invalid or missing API key.");
        throw new Error("Unauthorized access");
      }
      return response.json();
    })
    .then((result) => {
      const data = filterData(result);
      if (!data) {
        searchTimeZone.innerHTML = TimezonNotFound;
        return;
      }
      searchTimeZone.innerHTML = renderData(data);
      searchTimeZone.style.padding = "0.5em 2em";
      searchTimeZone.style.border = "1px solid white";
      cache[address] = data;
    })
    .catch((error) => {
      searchTimeZone.style.padding = "";
      searchTimeZone.style.border = "none";
      searchTimeZone.innerHTML = TimezonNotFound;
      console.log("error", error);
    })
    .finally(() => {
      loader.innerHTML = "";
    });
}
