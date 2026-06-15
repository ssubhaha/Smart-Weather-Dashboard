/* ============================================================
   WeatherScope – script.js
   Includes: °C/°F toggle + 3-day forecast
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

// ── DOM refs ──────────────────────────────────────────────────
const cityInput      = document.getElementById('cityInput');
const searchBtn      = document.getElementById('searchBtn');
const spinner        = document.getElementById('spinner');
const weatherResult  = document.getElementById('weatherResult');
const emptyState     = document.getElementById('emptyState');
const historyList    = document.getElementById('historyList');
const historySection = document.getElementById('historySection');
const clearHistoryBtn= document.getElementById('clearHistory');
const toggle         = document.querySelector('.theme-toggle');
const btnC           = document.getElementById('btnC');
const btnF           = document.getElementById('btnF');

// ── State ─────────────────────────────────────────────────────
let currentUnit = 'C';   // 'C' or 'F'
let lastData    = null;   // cache last API response

// ── Clock ─────────────────────────────────────────────────────
function updateTime() {
  document.getElementById('dateTime').textContent =
    new Date().toLocaleString(undefined, {
      weekday: 'short', year: 'numeric',
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
}
setInterval(updateTime, 1000);
updateTime();

// ── Unit helpers ──────────────────────────────────────────────
const toF = c => Math.round(c * 9 / 5 + 32);

function formatTemp(valueC) {
  const val = currentUnit === 'C' ? valueC : toF(valueC);
  return `${val} °${currentUnit}`;
}

// ── Fetch weather ─────────────────────────────────────────────
async function getWeather(city) {
  if (!city) return;
  setLoading(true);

  try {
    const res = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`);
    if (!res.ok) throw new Error('City not found');

    lastData = await res.json();
    renderWeather(city);
    saveHistory(city);

    weatherResult.classList.remove('hidden');
    emptyState.classList.add('hidden');

  } catch (err) {
    showError('Could not fetch weather. Check the city name and try again.');
    console.error(err);
  } finally {
    setLoading(false);
  }
}

// ── Render from cached data (also called on unit switch) ──────
function renderWeather(city) {
  if (!lastData) return;

  const current = lastData.current_condition[0];
  const astro   = lastData.weather[0].astronomy[0];
  const desc    = current.weatherDesc[0].value;

  setText('cityName',   city ? capitalise(city) : document.getElementById('cityName').textContent);
  setText('condition',  desc);
  setText('temp',       formatTemp(parseInt(current.temp_C, 10)));
  setText('feelsLike',  formatTemp(parseInt(current.FeelsLikeC, 10)));
  setText('humidity',   `${current.humidity} %`);
  setText('wind',       `${current.windspeedKmph} km/h`);
  setText('pressure',   `${current.pressure} mb`);
  setText('visibility', `${current.visibility} km`);
  setText('uvIndex',    current.uvIndex);
  setText('sunrise',    astro.sunrise);
  setText('sunset',     astro.sunset);

  setIcon(desc);
  generateTip(parseInt(current.temp_C, 10), desc);
  renderForecast(lastData.weather);

  if (city) {
    document.getElementById('weatherMap').src =
      `https://maps.google.com/maps?q=${encodeURIComponent(city)}&output=embed`;
  }
}

// ── 3-Day Forecast ────────────────────────────────────────────
const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function renderForecast(weatherDays) {
  const grid = document.getElementById('forecastGrid');
  grid.innerHTML = '';

  weatherDays.forEach((day, i) => {
    const date   = new Date(day.date);
    const label  = i === 0 ? 'Today' : DAY_NAMES[date.getDay()];
    const desc   = day.hourly[4]?.weatherDesc[0]?.value || '—';
    const maxC   = parseInt(day.maxtempC, 10);
    const minC   = parseInt(day.mintempC, 10);
    const icon   = getForecastIcon(desc);

    const card = document.createElement('div');
    card.className = 'forecast-card';
    card.innerHTML = `
      <p class="forecast-day">${label}</p>
      <i class="${icon} forecast-icon"></i>
      <p class="forecast-desc">${desc}</p>
      <p class="forecast-temps">
        <span class="forecast-max">${formatTemp(maxC)}</span>
        <span class="forecast-min">${formatTemp(minC)}</span>
      </p>
    `;
    grid.appendChild(card);
  });
}

function getForecastIcon(desc) {
  const d = desc.toLowerCase();
  if (/sun|clear/.test(d))          return 'fa-solid fa-sun';
  if (/rain|drizzle|shower/.test(d))return 'fa-solid fa-cloud-rain';
  if (/snow|blizzard/.test(d))      return 'fa-solid fa-snowflake';
  if (/thunder|storm/.test(d))      return 'fa-solid fa-bolt';
  if (/fog|mist|haze/.test(d))      return 'fa-solid fa-smog';
  return 'fa-solid fa-cloud';
}

// ── UI helpers ────────────────────────────────────────────────
function setLoading(on) {
  spinner.classList.toggle('hidden', !on);
  searchBtn.disabled = on;
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function capitalise(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function showError(msg) {
  setText('weatherTip', msg);
  document.getElementById('tipBanner').style.display = 'flex';
  weatherResult.classList.remove('hidden');
  emptyState.classList.add('hidden');
}

// ── Weather icon + background ─────────────────────────────────
const WEATHER_MAP = [
  { test: /sun|clear/i,          icon: 'fa-solid fa-sun',         cls: 'sunny'  },
  { test: /rain|drizzle|shower/i,icon: 'fa-solid fa-cloud-rain',  cls: 'rainy'  },
  { test: /snow|blizzard/i,      icon: 'fa-solid fa-snowflake',   cls: 'night'  },
  { test: /thunder|storm/i,      icon: 'fa-solid fa-bolt',        cls: 'rainy'  },
  { test: /cloud|overcast/i,     icon: 'fa-solid fa-cloud',       cls: 'cloudy' },
  { test: /fog|mist|haze/i,      icon: 'fa-solid fa-smog',        cls: 'cloudy' },
];

function setIcon(desc) {
  const match = WEATHER_MAP.find(m => m.test.test(desc)) ||
                { icon: 'fa-solid fa-cloud', cls: 'night' };
  document.getElementById('weatherIcon').className = `${match.icon} hero-icon`;
  document.body.classList.remove('sunny', 'rainy', 'cloudy', 'night');
  document.body.classList.add(match.cls);
}

// ── Weather tip ───────────────────────────────────────────────
function generateTip(tempC, desc) {
  let tip;
  if      (tempC >= 40)               tip = '🔥 Extreme heat — stay indoors and keep hydrated.';
  else if (tempC >= 35)               tip = '☀️ Very hot — drink water and avoid midday sun.';
  else if (tempC <= 0)                tip = '🧥 Freezing — layer up and watch for icy surfaces.';
  else if (/rain|shower/i.test(desc)) tip = '☂️ Rain expected — carry an umbrella.';
  else if (/thunder/i.test(desc))     tip = '⛈️ Thunderstorm alert — stay indoors if possible.';
  else if (/snow/i.test(desc))        tip = '❄️ Snowy conditions — drive carefully.';
  else if (tempC >= 25)               tip = '😎 Warm and pleasant — great day to be outside.';
  else                                tip = '🌤️ Comfortable conditions — enjoy your day.';
  setText('weatherTip', tip);
}

// ── Unit toggle ───────────────────────────────────────────────
btnC.addEventListener('click', () => {
  if (currentUnit === 'C') return;
  currentUnit = 'C';
  btnC.classList.add('active');
  btnF.classList.remove('active');
  renderWeather(null);
});

btnF.addEventListener('click', () => {
  if (currentUnit === 'F') return;
  currentUnit = 'F';
  btnF.classList.add('active');
  btnC.classList.remove('active');
  renderWeather(null);
});

// ── Search history ────────────────────────────────────────────
const HISTORY_KEY = 'ws_history';
const MAX_HISTORY = 5;

function getHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; }
  catch { return []; }
}

function saveHistory(city) {
  let history = getHistory().filter(c => c.toLowerCase() !== city.toLowerCase());
  history.unshift(capitalise(city));
  history = history.slice(0, MAX_HISTORY);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  renderHistory();
}

function deleteFromHistory(city) {
  const updated = getHistory().filter(c => c !== city);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  renderHistory();
}

function renderHistory() {
  const history = getHistory();
  historyList.innerHTML = '';

  if (!history.length) { historySection.style.display = 'none'; return; }

  historySection.style.display = 'block';

  history.forEach(city => {
    const li = document.createElement('li');
    li.className = 'history-item';
    li.innerHTML = `
      <span>${city}</span>
      <button class="delete-btn" aria-label="Remove ${city}">✕</button>
    `;
    li.querySelector('span').addEventListener('click', () => getWeather(city));
    li.querySelector('.delete-btn').addEventListener('click', e => {
      e.stopPropagation();
      deleteFromHistory(city);
    });
    historyList.appendChild(li);
  });
}

// ── Events ────────────────────────────────────────────────────
searchBtn.addEventListener('click', () => {
  const city = cityInput.value.trim();
  if (!city) { cityInput.focus(); return; }
  getWeather(city);
});

cityInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') searchBtn.click();
});

clearHistoryBtn.addEventListener('click', () => {
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
});

toggle.addEventListener('click', () => {
  document.body.classList.toggle('dark');
  toggle.querySelector('i').className = document.body.classList.contains('dark')
    ? 'fa-solid fa-sun'
    : 'fa-solid fa-moon';
});

// ── Init ──────────────────────────────────────────────────────
renderHistory();

}); // end DOMContentLoaded