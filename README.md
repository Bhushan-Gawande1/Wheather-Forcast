# Weatherly

Weatherly is a responsive, browser-based weather dashboard. It starts with a forecast for Indore, India, and lets you look up other places or request your device's location.

## Features

- View current conditions, including temperature, feels-like temperature, humidity, wind, today's high and low, and UV index.
- Browse a seven-day forecast. Select a day to see its rain chance, wind speed, UV index, and high/low temperatures.
- Search for cities and Indian state names. Himachal Pradesh is represented by Shimla, and Uttar Pradesh by Lucknow.
- Use browser geolocation to load weather for your current coordinates. The browser may ask you to grant location permission.
- Save and switch between locations using saved-city buttons.
- Remove a city from favorites from its weather card. Favorite cities persist in browser local storage and can be opened with one click.
- Switch between Celsius and Fahrenheit and light and dark themes. Theme and saved-city preferences are stored in browser local storage.
- Adjust the page's appearance to reflect sunny, cloudy, or rainy weather.
- Display sample conditions if live weather cannot be loaded.

## Development history

The repository history records the project being built in three stages:

### Week 1 — Weather dashboard foundation

Created the initial Weatherly page with a current conditions card and seven-day forecast. Added the core HTML, CSS, and JavaScript structure and sample forecast data.

### Week 2 — Layout and responsive polish

Refined the page spacing and presentation, including responsive behavior for smaller screens. Added the project README.

### Week 3 — Search and interactive weather features

Added city and state search, live weather loading, saved locations, temperature unit switching, light/dark themes, and selectable forecast details. The current version also supports device location and weather-specific page backgrounds.

## Data and implementation

- **Frontend:** HTML, CSS, and vanilla JavaScript. No build step or custom backend is required.
- **Geocoding:** [Open-Meteo Geocoding API](https://geocoding-api.open-meteo.com/v1/search) resolves city names to coordinates.
- **Forecasts:** [Open-Meteo Forecast API](https://api.open-meteo.com/v1/forecast) provides current conditions and daily forecast data.
- **Location:** Browser Geolocation API supplies coordinates after the user grants permission.
- **Browser storage:** `localStorage` stores saved cities under `weatherly.savedCities` and the selected theme under `weatherly.theme`.

## Run locally

Open `index.html` in a browser with an internet connection. City search and live forecasts need access to Open-Meteo. Device location generally requires a secure context, such as `localhost` or HTTPS, and browser permission. If a live request fails, the dashboard displays its built-in sample conditions.

## Deploy to GitHub Pages

The `Deploy Weatherly to GitHub Pages` workflow publishes the static app after each push to `master`. In the repository's **Settings → Pages**, set **Source** to **GitHub Actions**. Once the workflow completes, GitHub lists the live site URL in the Pages settings and in the deployment workflow run.

The workflow deploys only `index.html`, `style.css`, and `script.js`. Saved cities and theme choices belong to each visitor's browser and are not shared between users.

## Project files

- `index.html` — Page structure and interface elements.
- `style.css` — Dashboard styling, themes, and responsive layout.
- `script.js` — Weather data loading, rendering, search, saved cities, location, and preferences.
