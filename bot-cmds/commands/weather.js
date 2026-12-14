export const meta = {
  name: 'weather',
  aliases: ['temp', 'mausam'],
  version: '1.0.0',
  author: 'SIFAT',
  network: true,
  description: 'Weather for any city using the free open-meteo service',
  prefix: 'both',
  category: 'utility',
  role: 'normaluser',
  cooldown: 5,
  guide: ['<city>', 'Example: .weather Dhaka']
};

const WEATHER_CODES = Object.freeze({
  0: '☀️ Clear sky',
  1: '🌤️ Mainly clear',
  2: '⛅ Partly cloudy',
  3: '☁️ Overcast',
  45: '🌫️ Fog',
  48: '🌫️ Rime fog',
  51: '🌦️ Light drizzle',
  53: '🌦️ Drizzle',
  55: '🌧️ Heavy drizzle',
  61: '🌧️ Light rain',
  63: '🌧️ Rain',
  65: '⛈️ Heavy rain',
  71: '🌨️ Light snow',
  73: '🌨️ Snow',
  75: '❄️ Heavy snow',
  80: '🌦️ Rain showers',
  81: '🌧️ Showers',
  82: '⛈️ Violent showers',
  95: '⛈️ Thunderstorm',
  96: '⛈️ Storm with hail',
  99: '🌩️ Severe hailstorm'
});

export function describeWeather(code) {
  return WEATHER_CODES[code] ?? '🌐 Unknown conditions';
}

export function pickLocation(locations, query) {
  const wanted = query.trim().toLowerCase();
  return locations.find(location => location.name.toLowerCase() === wanted) ?? locations[0];
}

export function formatWeather(location, current) {
  const heading = `${describeWeather(current.weather_code)} — <b>${location.name}</b>${location.country_code ? `, ${location.country_code}` : ''}`;
  return [
    heading,
    '',
    `🌡️ Temperature: <b>${current.temperature_2m}°C</b> (feels like ${current.apparent_temperature}°C)`,
    `💧 Humidity: ${current.relative_humidity_2m}%`,
    `💨 Wind: ${current.wind_speed_10m} km/h`,
    `🧭 Pressure: ${current.surface_pressure} hPa`
  ].join('\n');
}

export async function fetchWeather(city, fetchImpl = fetch) {
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const geoResponse = await fetchImpl(geoUrl);
  if (!geoResponse.ok) throw new Error(`Geocoding failed (${geoResponse.status})`);
  const geo = await geoResponse.json();
  const location = geo?.results?.[0];
  if (!location) throw new Error(`Could not find "${city}". Check the spelling.`);

  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,surface_pressure,weather_code,wind_speed_10m`;
  const weatherResponse = await fetchImpl(weatherUrl);
  if (!weatherResponse.ok) throw new Error(`Weather lookup failed (${weatherResponse.status})`);
  const weather = await weatherResponse.json();
  if (!weather?.current) throw new Error('Weather service returned no current data.');
  return { location, current: weather.current };
}

export async function onStart({ args, response }) {
  const city = args.join(' ').trim();
  if (!city) return response.reply('⚠️ Usage: .weather <city>\nExample: .weather Dhaka');

  try {
    const { location, current } = await fetchWeather(city);
    return response.reply(formatWeather(location, current), { parse_mode: 'HTML' });
  } catch (error) {
    return response.reply(`❌ ${error.message}`);
  }
}
