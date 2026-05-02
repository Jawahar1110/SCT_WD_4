// OpenWeatherMap API Key
const API_KEY = '046606aa614a8914aa18b3e507b3f623';
const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';
const GEO_URL = 'https://api.openweathermap.org/geo/1.0/direct';

// DOM Elements
const cityInput = document.getElementById('city-input');
const suggestionsEl = document.getElementById('suggestions');
const weatherInfo = document.getElementById('weather-info');
const errorMessage = document.getElementById('error-message');
const errorText = document.getElementById('error-text');
const appContainer = document.getElementById('app-container');

// Weather Details Elements
const cityNameEl = document.getElementById('city-name');
const currentDateEl = document.getElementById('current-date');
const tempValueEl = document.getElementById('temp-value');
const tempMaxEl = document.getElementById('temp-max');
const tempMinEl = document.getElementById('temp-min');
const weatherDescEl = document.getElementById('weather-desc');
const feelsLikeEl = document.getElementById('feels-like');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('wind-speed');
const pressureEl = document.getElementById('pressure');

// Initialize App: Request User Location on Load
window.addEventListener('load', () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                fetchWeatherByCoords(position.coords.latitude, position.coords.longitude);
            },
            (error) => {
                // If user denies location or it fails, fallback to a default city
                console.warn('Geolocation failed or denied. Falling back to London.');
                fetchWeather('London');
            }
        );
    } else {
        // Fallback for browsers that don't support geolocation
        fetchWeather('London');
    }
});

// Event Listeners for Search (Enter Key)
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const city = cityInput.value.trim();
        if (city) {
            fetchWeather(city);
            cityInput.blur(); // Dismiss keyboard on mobile after enter
            suggestionsEl.classList.add('hidden');
        }
    }
});

// Event Listener for Autocomplete Suggestions
let debounceTimer;
cityInput.addEventListener('input', (e) => {
    const query = e.target.value.trim();
    clearTimeout(debounceTimer);
    
    if (query.length < 2) {
        suggestionsEl.classList.add('hidden');
        return;
    }
    
    // Debounce to avoid too many API calls while typing
    debounceTimer = setTimeout(() => {
        fetchSuggestions(query);
    }, 300);
});

// Hide suggestions when clicking outside
document.addEventListener('click', (e) => {
    if (!cityInput.contains(e.target) && !suggestionsEl.contains(e.target)) {
        suggestionsEl.classList.add('hidden');
    }
});

// Utility: Format Date
function formatDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return new Date().toLocaleDateString('en-US', options);
}

/**
 * Fetch Autocomplete Suggestions using OpenWeatherMap Geocoding API
 */
async function fetchSuggestions(query) {
    if (!API_KEY) return;
    try {
        const response = await fetch(`${GEO_URL}?q=${query}&limit=5&appid=${API_KEY}`);
        if (!response.ok) throw new Error('Failed to fetch suggestions');
        const data = await response.json();
        
        if (data.length === 0) {
            suggestionsEl.classList.add('hidden');
            return;
        }
        
        suggestionsEl.innerHTML = '';
        data.forEach(city => {
            const li = document.createElement('li');
            li.className = 'suggestion-item';
            
            // Format state and country
            const state = city.state ? `${city.state}, ` : '';
            const country = city.country ? city.country : '';
            
            li.innerHTML = `<span>${city.name}</span> <span class="suggestion-state">${state}${country}</span>`;
            
            // When a suggestion is clicked
            li.addEventListener('click', () => {
                cityInput.value = city.name;
                suggestionsEl.classList.add('hidden');
                fetchWeatherByCoords(city.lat, city.lon);
            });
            
            suggestionsEl.appendChild(li);
        });
        
        suggestionsEl.classList.remove('hidden');
    } catch (error) {
        console.error('Error fetching suggestions:', error);
    }
}

/**
 * Fetch weather data by City Name
 */
async function fetchWeather(city) {
    weatherInfo.classList.add('hidden');
    errorMessage.classList.add('hidden');
    
    if (!API_KEY) {
        showError('API Key is missing.');
        return;
    }

    try {
        const response = await fetch(`${BASE_URL}?q=${city}&units=metric&appid=${API_KEY}`);
        handleWeatherResponse(response);
    } catch (error) {
        showError(error.message);
        updateBackground('default');
    }
}

/**
 * Fetch weather data by Coordinates (Lat, Lon)
 */
async function fetchWeatherByCoords(lat, lon) {
    weatherInfo.classList.add('hidden');
    errorMessage.classList.add('hidden');
    
    if (!API_KEY) {
        showError('API Key is missing.');
        return;
    }

    try {
        const response = await fetch(`${BASE_URL}?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`);
        handleWeatherResponse(response);
    } catch (error) {
        showError(error.message);
        updateBackground('default');
    }
}

/**
 * Handle API Response and Update UI
 */
async function handleWeatherResponse(response) {
    if (!response.ok) {
        if (response.status === 404) {
            throw new Error("We couldn't find that location. Please try again.");
        } else if (response.status === 401) {
            throw new Error("API Key is invalid or not yet active.");
        } else {
            throw new Error("Something went wrong. Please try again later.");
        }
    }

    const data = await response.json();
    
    // Auto-fill input if empty (useful for initial location load)
    if (cityInput.value.trim() === '') {
        cityInput.value = data.name;
    }

    updateUI(data);
}

/**
 * Update the DOM elements with fetched weather data
 */
function updateUI(data) {
    cityNameEl.textContent = data.name;
    currentDateEl.textContent = formatDate();
    
    tempValueEl.textContent = Math.round(data.main.temp);
    tempMaxEl.textContent = Math.round(data.main.temp_max);
    tempMinEl.textContent = Math.round(data.main.temp_min);
    
    weatherDescEl.textContent = data.weather[0].description;
    
    feelsLikeEl.textContent = `${Math.round(data.main.feels_like)}°C`;
    humidityEl.textContent = `${data.main.humidity}%`;
    pressureEl.textContent = `${data.main.pressure} hPa`;
    
    const windSpeedKmh = Math.round(data.wind.speed * 3.6);
    windSpeedEl.textContent = `${windSpeedKmh} km/h`;

    weatherInfo.classList.remove('hidden');
    updateBackground(data.weather[0].main);
}

/**
 * Display an error message
 */
function showError(message) {
    errorText.textContent = message;
    errorMessage.classList.remove('hidden');
}

/**
 * Update the application background based on the weather
 */
function updateBackground(condition) {
    appContainer.className = 'app-container';
    const weatherCondition = condition.toLowerCase();
    
    if (weatherCondition.includes('clear')) {
        appContainer.classList.add('clear-bg');
    } else if (weatherCondition.includes('cloud')) {
        appContainer.classList.add('clouds-bg');
    } else if (weatherCondition.includes('rain') || weatherCondition.includes('drizzle')) {
        appContainer.classList.add('rain-bg');
    } else if (weatherCondition.includes('snow')) {
        appContainer.classList.add('snow-bg');
    } else if (weatherCondition.includes('thunderstorm')) {
        appContainer.classList.add('thunderstorm-bg');
    } else {
        appContainer.classList.add('default-bg');
    }
}
