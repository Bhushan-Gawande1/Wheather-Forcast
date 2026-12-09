const STORAGE_KEY = 'weatherly.savedCities';
    const defaultCity = { name: 'Indore, India', latitude: 22.7196, longitude: 75.8577 };
    let savedCities = [];
    let activeCity = defaultCity;
    let activeUnit = 'C';

    try {
      const storedCities = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(storedCities)) savedCities = storedCities.filter(city => city && typeof city.name === 'string' && Number.isFinite(city.latitude) && Number.isFinite(city.longitude));
    } catch { savedCities = []; }

    const $ = selector => document.querySelector(selector);
    const cityName = $('#city-name');
    const countryName = $('#country-name');
    const saveButton = $('#save-city');
    const statusMessage = $('#status-message');

    function displayTemperature(value) {
      const converted = activeUnit === 'F' ? value * 9 / 5 + 32 : value;
      return Math.round(converted);
    }

    function describeWeather(code) {
      if (code === 0) return ['Clear sky', 'sun'];
      if ([1, 2].includes(code)) return ['Mostly sunny', 'partly'];
      if (code === 3) return ['Overcast', 'cloud'];
      if ([45, 48].includes(code)) return ['Foggy', 'cloud'];
      if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return ['Rain showers', 'rain'];
      if ([71, 73, 75, 77, 85, 86].includes(code)) return ['Snow', 'snow'];
      if ([95, 96, 99].includes(code)) return ['Thunderstorms', 'storm'];
      return ['Partly cloudy', 'partly'];
    }

    function setCityTitle(city) {
      const parts = city.name.split(',').map(part => part.trim());
      cityName.textContent = parts[0];
      countryName.textContent = parts.length > 1 ? `, ${parts.slice(1).join(', ')}` : '';
      $('#location').value = city.name;
      const isSaved = savedCities.some(item => item.name === city.name);
      saveButton.textContent = isSaved ? '✓ Saved' : '+ Save city';
      saveButton.classList.toggle('is-saved', isSaved);
    }

    function renderSavedCities() {
      const container = $('#saved-cities');
      container.replaceChildren();
      savedCities.forEach(city => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `city-chip${city.name === activeCity.name ? ' is-active' : ''}`;
        chip.textContent = city.name;
        chip.addEventListener('click', () => loadWeather(city));
        container.append(chip);
      });
    }

    function renderForecast(daily) {
      const container = $('#forecast-cards');
      container.replaceChildren();
      daily.time.forEach((date, index) => {
        const [condition, icon] = describeWeather(daily.weather_code[index]);
        const card = document.createElement('article');
        card.className = 'forecast-card';
        const dateObj = new Date(`${date}T12:00:00`);
        const day = index === 0 ? 'Today' : new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(dateObj);
        const dateLabel = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(dateObj);
        card.innerHTML = `<div class="forecast-day">${day}</div><div class="forecast-date">${dateLabel}</div><div class="forecast-icon ${icon}" aria-hidden="true">${icon === 'sun' ? '☀' : icon === 'partly' ? '⛅' : icon === 'rain' ? '🌧' : icon === 'snow' ? '❄' : icon === 'storm' ? '⛈' : '☁'}</div><div class="forecast-label">${condition}</div><div class="forecast-temps"><strong>${displayTemperature(daily.temperature_2m_max[index])}°</strong><span>${displayTemperature(daily.temperature_2m_min[index])}°</span></div>`;
        container.append(card);
      });
    }

    async function loadWeather(city) {
      activeCity = city;
      setCityTitle(city);
      renderSavedCities();
      statusMessage.textContent = 'Loading forecast…';
      const params = new URLSearchParams({
        latitude: city.latitude,
        longitude: city.longitude,
        current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,uv_index_max',
        forecast_days: '7',
        timezone: 'auto'
      });
      try {
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
        if (!response.ok) throw new Error('Forecast request failed');
        const data = await response.json();
        const current = data.current;
        const [condition, icon] = describeWeather(current.weather_code);
        $('#current-temperature').textContent = displayTemperature(current.temperature_2m);
        $('#feels-like').textContent = displayTemperature(current.apparent_temperature);
        $('#current-condition').textContent = condition;
        $('#current-icon').className = `weather-art ${icon}`;
        $('#current-icon').innerHTML = '<span class="sun-core"></span>';
        $('#today-high').textContent = `${displayTemperature(data.daily.temperature_2m_max[0])}°`;
        $('#today-low').textContent = `${displayTemperature(data.daily.temperature_2m_min[0])}°`;
        $('#wind-speed').textContent = Math.round(current.wind_speed_10m * 0.621371);
        $('#humidity').textContent = current.relative_humidity_2m;
        const uv = Math.round(data.daily.uv_index_max[0]);
        $('#uv-index').textContent = uv;
        $('#uv-label').textContent = uv <= 2 ? 'Low' : uv <= 5 ? 'Moderate' : uv <= 7 ? 'High' : 'Very high';
        const localDate = new Date(Date.parse(`${current.time}:00Z`) - data.utc_offset_seconds * 1000);
        $('#local-time').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit', timeZone: data.timezone }).format(localDate);
        $('#today-label').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(localDate).toUpperCase();
        renderForecast(data.daily);
        statusMessage.textContent = '';
      } catch (error) {
        statusMessage.textContent = 'Could not load live weather. Please check your connection and try again.';
      }
    }

    saveButton.addEventListener('click', () => {
      if (!savedCities.some(city => city.name === activeCity.name)) {
        savedCities.push(activeCity);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(savedCities));
      }
      setCityTitle(activeCity);
      renderSavedCities();
    });

    $('#city-search').addEventListener('submit', async event => {
      event.preventDefault();
      const query = $('#location').value.trim();
      if (!query) return;
      statusMessage.textContent = 'Looking up city…';
      try {
        const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`);
        const result = (await response.json()).results?.[0];
        if (!result) throw new Error('City not found');
        loadWeather({ name: `${result.name}${result.country ? `, ${result.country}` : ''}`, latitude: result.latitude, longitude: result.longitude });
      } catch {
        statusMessage.textContent = 'City not found. Try another search.';
      }
    });

    $('#unit-toggle').addEventListener('click', () => {
      activeUnit = activeUnit === 'C' ? 'F' : 'C';
      $('#unit-toggle').innerHTML = activeUnit === 'C' ? '°C <span>/</span> °F' : '°F <span>/</span> °C';
      loadWeather(activeCity);
    });

    renderSavedCities();
    loadWeather(activeCity);
