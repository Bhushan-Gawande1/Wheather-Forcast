const STORAGE_KEY = 'weatherly.savedCities';
const LAST_CITY_KEY = 'weatherly.lastCity';
const UNIT_KEY = 'weatherly.unit';
const defaultCity = { name: 'Indore, India', latitude: 22.7196, longitude: 75.8577 };
const cityNameKey = name => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
const sameCity = (first, second) => cityNameKey(first.name) === cityNameKey(second.name)
  || (first.latitude === second.latitude && first.longitude === second.longitude);
const stateSearches = {
  'himachal': {
    city: { name: 'Shimla, India', latitude: 31.10442, longitude: 77.16662 },
    note: 'Showing Shimla as a representative location for Himachal Pradesh.'
  },
  'himachal pradesh': {
    city: { name: 'Shimla, India', latitude: 31.10442, longitude: 77.16662 },
    note: 'Showing Shimla as a representative location for Himachal Pradesh.'
  },
  'uttar pradesh': {
    city: { name: 'Lucknow, India', latitude: 26.83928, longitude: 80.92313 },
    note: 'Showing Lucknow as a representative location for Uttar Pradesh.'
  }
};

const sampleWeather = {
  city: defaultCity,
  todayLabel: 'WEDNESDAY, DECEMBER 9',
  localTime: '10:42 AM',
  current: {
    temperatureC: 28,
    feelsLikeC: 30,
    weatherCode: 2,
    windKph: 13,
    humidity: 64,
    highC: 31,
    lowC: 22,
    uvIndex: 5
  },
  daily: [
    { date: '2026-12-09', weatherCode: 0, highC: 31, lowC: 22, rainChance: 0, windKph: 13, uvIndex: 5 },
    { date: '2026-12-10', weatherCode: 2, highC: 30, lowC: 21, rainChance: 5, windKph: 15, uvIndex: 5 },
    { date: '2026-12-11', weatherCode: 0, highC: 32, lowC: 22, rainChance: 0, windKph: 11, uvIndex: 6 },
    { date: '2026-12-12', weatherCode: 3, highC: 29, lowC: 20, rainChance: 10, windKph: 18, uvIndex: 4 },
    { date: '2026-12-13', weatherCode: 61, highC: 27, lowC: 19, rainChance: 45, windKph: 20, uvIndex: 3 },
    { date: '2026-12-14', weatherCode: 2, highC: 29, lowC: 20, rainChance: 10, windKph: 14, uvIndex: 5 },
    { date: '2026-12-15', weatherCode: 0, highC: 31, lowC: 21, rainChance: 0, windKph: 12, uvIndex: 6 }
  ],
  hourly: [
    { time: '2026-12-09T08:00', temperatureC: 24 },
    { time: '2026-12-09T09:00', temperatureC: 26 },
    { time: '2026-12-09T10:00', temperatureC: 28 },
    { time: '2026-12-09T11:00', temperatureC: 29 },
    { time: '2026-12-09T12:00', temperatureC: 30 },
    { time: '2026-12-09T13:00', temperatureC: 31 },
    { time: '2026-12-09T14:00', temperatureC: 30 },
    { time: '2026-12-09T15:00', temperatureC: 29 }
  ]
};

let savedCities = [];
let activeCity = defaultCity;
let unit = 'C';
let lastCity = defaultCity;
let weatherData = sampleWeather;
let latestRequestId = 0;

try {
  const storedCities = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  if (Array.isArray(storedCities)) {
    const validCities = storedCities.filter(city => city && typeof city.name === 'string' && Number.isFinite(city.latitude) && Number.isFinite(city.longitude));
    savedCities = validCities.filter((city, index) => validCities.findIndex(candidate => sameCity(candidate, city)) === index);
  }
} catch {
  savedCities = [];
}

try {
  const storedLastCity = JSON.parse(localStorage.getItem(LAST_CITY_KEY) || 'null');
  if (storedLastCity && typeof storedLastCity.name === 'string' && Number.isFinite(storedLastCity.latitude) && Number.isFinite(storedLastCity.longitude)) {
    lastCity = storedLastCity;
  }
} catch {
  lastCity = defaultCity;
}

try {
  const storedUnit = localStorage.getItem(UNIT_KEY);
  if (storedUnit === 'C' || storedUnit === 'F') unit = storedUnit;
} catch {
  unit = 'C';
}

const $ = selector => document.querySelector(selector);
const statusMessage = $('#status-message');
const themeToggle = $('#theme-toggle');
const htmlEscape = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[character]));

function setTheme(theme, persist = false) {
  const dark = theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  themeToggle.innerHTML = dark
    ? '<span class="theme-toggle-icon" aria-hidden="true">☀</span><span>Light</span>'
    : '<span class="theme-toggle-icon" aria-hidden="true">☾</span><span>Dark</span>';
  themeToggle.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
  themeToggle.setAttribute('aria-pressed', String(dark));

  if (persist) {
    try {
      localStorage.setItem('weatherly.theme', dark ? 'dark' : 'light');
    } catch {
      // Keep the selected theme for this page view if storage is unavailable.
    }
  }
}

let initialTheme = 'light';
try {
  initialTheme = localStorage.getItem('weatherly.theme') === 'dark' ? 'dark' : 'light';
} catch {
  initialTheme = 'light';
}
setTheme(initialTheme);

function toFahrenheit(celsius) {
  return celsius * 9 / 5 + 32;
}

function temperatureValue(celsius) {
  return Math.round(unit === 'F' ? toFahrenheit(celsius) : celsius);
}

function describeWeather(code) {
  if (code === 0) return { label: 'Sunny', icon: 'sun' };
  if ([1, 2].includes(code)) return { label: 'Partly cloudy', icon: 'partly' };
  if (code === 3) return { label: 'Cloudy', icon: 'cloud' };
  if ([45, 48].includes(code)) return { label: 'Foggy', icon: 'cloud' };
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: 'Light rain', icon: 'rain' };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: 'Snow', icon: 'snow' };
  if ([95, 96, 99].includes(code)) return { label: 'Thunderstorms', icon: 'storm' };
  return { label: 'Partly cloudy', icon: 'partly' };
}

function getWeatherEmoji(weatherCode) {
  if (weatherCode === 0) return '☀️';
  if ([1, 2].includes(weatherCode)) return '⛅';
  if ([3, 45, 48].includes(weatherCode)) return '☁️';
  if ([51, 53, 55, 56, 57].includes(weatherCode)) return '🌦️';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(weatherCode)) return '🌧️';
  if ([71, 73, 75, 77, 85, 86].includes(weatherCode)) return '❄️';
  if ([95, 96, 99].includes(weatherCode)) return '⛈️';
  return '🌤️';
}

function uvDescription(index) {
  if (index <= 2) return 'Low';
  if (index <= 5) return 'Moderate';
  if (index <= 7) return 'High';
  return 'Very high';
}

async function getCoordinates(city) {
  const params = new URLSearchParams({ name: city, count: '1', language: 'en', format: 'json' });
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
  if (!response.ok) throw new Error(`City lookup failed (${response.status})`);
  return response.json();
}

async function getWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
    hourly: 'temperature_2m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_probability_max,wind_speed_10m_max',
    forecast_days: '7',
    timezone: 'auto'
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!response.ok) throw new Error(`Weather request failed (${response.status})`);
  return response.json();
}

function normalizeWeatherResponse(city, apiWeather) {
  const current = apiWeather.current;
  const localDate = new Date(Date.parse(`${current.time}:00Z`) - apiWeather.utc_offset_seconds * 1000);
  const today = apiWeather.daily.time[0];
  const currentHour = current.time.slice(0, 13);
  const hourly = (apiWeather.hourly?.time || [])
    .map((time, index) => ({ time, temperatureC: apiWeather.hourly.temperature_2m[index] }))
    .filter(hour => hour.time.slice(0, 10) === today && hour.time.slice(0, 13) >= currentHour && Number.isFinite(hour.temperatureC))
    .slice(0, 12);

  return {
    city,
    todayLabel: new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(localDate).toUpperCase(),
    localTime: new Intl.DateTimeFormat(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit', timeZone: apiWeather.timezone }).format(localDate),
    current: {
      temperatureC: current.temperature_2m,
      feelsLikeC: current.apparent_temperature,
      weatherCode: current.weather_code,
      windKph: current.wind_speed_10m,
      humidity: current.relative_humidity_2m,
      highC: apiWeather.daily.temperature_2m_max[0],
      lowC: apiWeather.daily.temperature_2m_min[0],
      uvIndex: Math.round(apiWeather.daily.uv_index_max[0])
    },
    hourly,
    daily: apiWeather.daily.time.map((date, index) => ({
      date,
      weatherCode: apiWeather.daily.weather_code[index],
      highC: apiWeather.daily.temperature_2m_max[index],
      lowC: apiWeather.daily.temperature_2m_min[index],
      rainChance: apiWeather.daily.precipitation_probability_max[index] ?? 0,
      windKph: apiWeather.daily.wind_speed_10m_max[index],
      uvIndex: Math.round(apiWeather.daily.uv_index_max[index])
    }))
  };
}

function renderCurrent(data) {
  const current = data.current;
  const condition = describeWeather(current.weatherCode);
  const pageWeather = condition.icon === 'sun' ? 'sunny' : condition.icon === 'rain' ? 'rainy' : 'cloudy';
  const [name, ...country] = data.city.name.split(',').map(part => part.trim());
  const saved = savedCities.some(city => sameCity(city, data.city));

  document.documentElement.dataset.weather = pageWeather;
  $('#today-label').textContent = data.todayLabel;
  $('#current-weather-card').innerHTML = `
    <div class="current-top">
      <div>
        <p class="card-kicker">CURRENT WEATHER</p>
        <div class="city-heading">
          <h2><span>${htmlEscape(name)}</span><span class="country">${country.length ? `, ${htmlEscape(country.join(', '))}` : ''}</span></h2>
          <button class="save-city-button${saved ? ' is-saved' : ''}" id="save-city" type="button" aria-pressed="${saved}" aria-label="${saved ? `Remove ${htmlEscape(data.city.name)} from favorites` : `Save ${htmlEscape(data.city.name)} to favorites`}">${saved ? '✓ Saved' : '+ Save city'}</button>
        </div>
        <p class="current-time">${htmlEscape(data.localTime)} <span>·</span> Local time</p>
      </div>
    </div>
    <div class="current-main">
      <div class="current-temp"><span>${temperatureValue(current.temperatureC)}</span><span>°</span></div>
      <div class="condition-wrap">
        <div class="weather-art ${condition.icon}" aria-hidden="true"><span class="sun-core"></span></div>
        <div><p class="condition">${condition.label}</p><p class="feels">Feels like ${temperatureValue(current.feelsLikeC)}°</p></div>
      </div>
    </div>
    <div class="current-bottom">
      <p class="high-low">H: <strong>${temperatureValue(current.highC)}°</strong> <span>·</span> L: <strong>${temperatureValue(current.lowC)}°</strong></p>
      <div class="details">
        <div class="detail-item"><span class="detail-icon">↗</span><div><small>WIND</small><strong>${Math.round(current.windKph * 0.621371)} <i>mph</i></strong></div></div>
        <div class="detail-item"><span class="detail-icon">◌</span><div><small>HUMIDITY</small><strong>${current.humidity}<i>%</i></strong></div></div>
        <div class="detail-item"><span class="detail-icon">◉</span><div><small>UV INDEX</small><strong>${current.uvIndex} <i>${uvDescription(current.uvIndex)}</i></strong></div></div>
      </div>
    </div>
    <div class="card-decoration decor-one"></div><div class="card-decoration decor-two"></div>`;
}

function renderForecast(days) {
  const container = $('#forecast-cards');
  container.replaceChildren();
  const detailPanel = $('#forecast-detail');
  detailPanel.replaceChildren();
  detailPanel.classList.remove('is-open');

  days.forEach((dayData, index) => {
    const condition = describeWeather(dayData.weatherCode);
    const date = new Date(`${dayData.date}T12:00:00`);
    const day = index === 0 ? 'Today' : new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(date);
    const dateLabel = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'forecast-card';
    card.setAttribute('aria-controls', 'forecast-detail');
    card.setAttribute('aria-expanded', 'false');
    card.innerHTML = `
      <div class="forecast-day">${day}</div>
      <div class="forecast-date">${dateLabel}</div>
      <div class="forecast-icon ${condition.icon}" aria-hidden="true">${getWeatherEmoji(dayData.weatherCode)}</div>
      <div class="forecast-label">${condition.label}</div>
      <div class="forecast-temps"><strong>${temperatureValue(dayData.highC)}°</strong><span>${temperatureValue(dayData.lowC)}°</span></div>`;
    card.addEventListener('click', () => {
      container.querySelectorAll('.forecast-card').forEach(item => {
        item.classList.remove('is-selected');
        item.setAttribute('aria-expanded', 'false');
      });
      card.classList.add('is-selected');
      card.setAttribute('aria-expanded', 'true');
      renderForecastDetail(dayData, day, dateLabel, condition);
    });
    container.append(card);
  });
}

function renderHourly(hours) {
  const chart = $('#hourly-chart');
  chart.replaceChildren();

  if (!hours?.length) {
    chart.innerHTML = '<li class="hourly-empty">Hourly temperatures are unavailable.</li>';
    return;
  }

  const temperatures = hours.map(hour => hour.temperatureC);
  const minTemperature = Math.min(...temperatures);
  const temperatureRange = Math.max(...temperatures) - minTemperature || 1;

  hours.forEach(hour => {
    const point = document.createElement('li');
    point.className = 'hourly-point';
    const value = document.createElement('span');
    value.className = 'hourly-value';
    value.textContent = `${temperatureValue(hour.temperatureC)}°`;
    const track = document.createElement('span');
    track.className = 'hourly-bar-track';
    track.setAttribute('aria-hidden', 'true');
    const bar = document.createElement('span');
    bar.className = 'hourly-bar';
    bar.style.height = `${28 + ((hour.temperatureC - minTemperature) / temperatureRange) * 68}px`;
    track.append(bar);
    const time = document.createElement('span');
    time.className = 'hourly-time';
    time.textContent = new Intl.DateTimeFormat(undefined, { hour: 'numeric', timeZone: 'UTC' })
      .format(new Date(`${hour.time}:00Z`));
    point.setAttribute('aria-label', `${time.textContent}, ${value.textContent}`);
    point.append(value, track, time);
    chart.append(point);
  });
}

function renderForecastDetail(dayData, day, dateLabel, condition) {
  const detailPanel = $('#forecast-detail');
  detailPanel.innerHTML = `
    <div class="forecast-detail-heading">
      <span class="forecast-detail-icon ${condition.icon}" aria-hidden="true">${getWeatherEmoji(dayData.weatherCode)}</span>
      <div><p class="card-kicker">${day}, ${dateLabel}</p><h3>${condition.label}</h3></div>
    </div>
    <div class="forecast-detail-stats">
      <div><small>HIGH / LOW</small><strong>${temperatureValue(dayData.highC)}° / ${temperatureValue(dayData.lowC)}°</strong></div>
      <div><small>RAIN CHANCE</small><strong>${dayData.rainChance}%</strong></div>
      <div><small>WIND</small><strong>${Math.round(dayData.windKph * 0.621371)} <i>mph</i></strong></div>
      <div><small>UV INDEX</small><strong>${dayData.uvIndex} <i>${uvDescription(dayData.uvIndex)}</i></strong></div>
    </div>`;
  detailPanel.classList.add('is-open');
}

function renderDashboard(data) {
  weatherData = data;
  renderCurrent(data);
  renderHourly(data.hourly);
  renderForecast(data.daily);
}

function renderSavedCities() {
  const container = $('#saved-cities');
  const favorites = $('#favorites');
  container.replaceChildren();
  favorites.hidden = savedCities.length === 0;

  savedCities.forEach(city => {
    const chipGroup = document.createElement('div');
    const isActive = sameCity(city, activeCity);
    chipGroup.className = `city-chip-group${isActive ? ' is-active' : ''}`;
    chipGroup.setAttribute('role', 'group');
    chipGroup.setAttribute('aria-label', `${city.name} favorite controls`);
    const loadButton = document.createElement('button');
    loadButton.type = 'button';
    loadButton.className = `city-chip${isActive ? ' is-active' : ''}`;
    loadButton.setAttribute('aria-pressed', String(isActive));
    loadButton.setAttribute('aria-label', `Load weather for ${city.name}`);
    loadButton.textContent = city.name;
    loadButton.addEventListener('click', () => loadWeather({
      name: city.name,
      latitude: city.latitude,
      longitude: city.longitude
    }));

    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'city-chip-remove';
    removeButton.setAttribute('aria-label', `Remove ${city.name} from favorites`);
    removeButton.title = `Remove ${city.name} from favorites`;
    removeButton.textContent = '×';
    removeButton.addEventListener('click', () => {
      setSavedCities(savedCities.filter(savedCity => !sameCity(savedCity, city)));
      statusMessage.textContent = `${city.name} removed from favorites.`;
    });

    chipGroup.append(loadButton, removeButton);
    container.append(chipGroup);
  });
}

function persistSavedCities() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedCities));
    return true;
  } catch {
    statusMessage.textContent = 'Favorites are available for this session, but could not be saved on this device.';
    return false;
  }
}

function persistLastCity(city) {
  try {
    localStorage.setItem(LAST_CITY_KEY, JSON.stringify({
      name: city.name,
      latitude: city.latitude,
      longitude: city.longitude
    }));
  } catch {
    // Keep the selected location for this page view if storage is unavailable.
  }
}

function renderUnitToggle() {
  $('#unit-toggle').innerHTML = unit === 'C' ? '°C <span>/</span> °F' : '°F <span>/</span> °C';
  $('#unit-toggle').setAttribute('aria-label', `Switch temperature unit, currently ${unit === 'C' ? 'Celsius' : 'Fahrenheit'}`);
}

function setSavedCities(nextCities) {
  savedCities = nextCities;
  persistSavedCities();
  renderCurrent(weatherData);
  renderSavedCities();
}

async function loadWeather(city, requestId = ++latestRequestId, locationNote = '') {
  statusMessage.textContent = `Loading weather for ${city.name}…`;

  try {
    const apiWeather = await getWeather(city.latitude, city.longitude);
    const data = normalizeWeatherResponse(city, apiWeather);

    if (requestId !== latestRequestId) return false;
    activeCity = city;
    persistLastCity(city);
    $('#location').value = city.name;
    renderDashboard(data);
    renderSavedCities();
    statusMessage.textContent = locationNote;
    return true;
  } catch {
    if (requestId === latestRequestId) {
      activeCity = city;
      persistLastCity(city);
      weatherData = { ...weatherData, city };
      $('#location').value = city.name;
      renderCurrent(weatherData);
      renderSavedCities();
      statusMessage.textContent = `${locationNote ? `${locationNote} ` : ''}Could not load live weather. Check your connection; sample conditions are shown.`;
    }
    return false;
  }
}

$('#current-weather-card').addEventListener('click', event => {
  const saveButton = event.target.closest('#save-city');
  if (!saveButton) return;
  const isSaved = savedCities.some(city => sameCity(city, activeCity));
  const nextCities = isSaved
    ? savedCities.filter(city => !sameCity(city, activeCity))
    : [...savedCities, {
      name: activeCity.name,
      latitude: activeCity.latitude,
      longitude: activeCity.longitude
    }];
  setSavedCities(nextCities);
});

$('#city-search').addEventListener('submit', async event => {
  event.preventDefault();
  const requestId = ++latestRequestId;
  const form = event.currentTarget;
  const currentCard = $('#current-weather-card');
  const query = $('#location').value.trim();
  if (!query) {
    statusMessage.textContent = 'Enter a city name to search.';
    $('#location').focus();
    return;
  }

  statusMessage.textContent = `Searching for ${query}…`;
  form.setAttribute('aria-busy', 'true');
  form.dataset.searchRequestId = String(requestId);
  currentCard.setAttribute('aria-busy', 'true');

  const normalizedQuery = query.toLowerCase().replace(/\s+/g, ' ');
  const stateSearch = stateSearches[normalizedQuery];

  try {
    if (stateSearch) {
      await loadWeather(stateSearch.city, requestId, stateSearch.note);
      return;
    }

    const coordinates = await getCoordinates(query);
    if (requestId !== latestRequestId) return;
    const result = coordinates.results?.[0];
    if (!result) {
      statusMessage.textContent = `No city found for “${query}”. Check the spelling and try again.`;
      return;
    }
    await loadWeather({
      name: `${result.name}${result.country ? `, ${result.country}` : ''}`,
      latitude: result.latitude,
      longitude: result.longitude
    }, requestId);
  } catch {
    if (requestId === latestRequestId) {
      statusMessage.textContent = 'City search could not connect. Check your internet connection and try again.';
    }
  } finally {
    if (form.dataset.searchRequestId === String(requestId)) {
      form.removeAttribute('aria-busy');
      delete form.dataset.searchRequestId;
      currentCard.removeAttribute('aria-busy');
    }
  }
});

$('#use-location').addEventListener('click', () => {
  if (!navigator.geolocation) {
    statusMessage.textContent = 'Your browser does not support location access.';
    return;
  }

  const requestId = ++latestRequestId;
  statusMessage.textContent = 'Finding your location…';
  navigator.geolocation.getCurrentPosition(
    position => {
      if (requestId !== latestRequestId) return;
      const { latitude, longitude } = position.coords;
      loadWeather({ name: 'My location', latitude, longitude }, requestId);
    },
    error => {
      if (requestId !== latestRequestId) return;
      if (error.code === 1) {
        statusMessage.textContent = 'Location permission was denied. Allow location access and try again.';
      } else if (error.code === 3) {
        statusMessage.textContent = 'Location request timed out. Please try again.';
      } else {
        statusMessage.textContent = 'Your location is unavailable. Check your device location settings and try again.';
      }
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
  );
});

$('#unit-toggle').addEventListener('click', () => {
  unit = unit === 'C' ? 'F' : 'C';
  try {
    localStorage.setItem(UNIT_KEY, unit);
  } catch {
    // Keep the selected unit for this page view if storage is unavailable.
  }
  renderUnitToggle();
  renderDashboard(weatherData);
});

themeToggle.addEventListener('click', () => {
  const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(nextTheme, true);
});

renderDashboard(sampleWeather);
renderSavedCities();
renderUnitToggle();
loadWeather(lastCity);
