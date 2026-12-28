export interface WeatherReport {
  locationLabel: string;
  temperatureC: number;
  apparentTemperatureC: number;
  humidityPercent: number;
  windKmh: number;
  condition: string;
  observationTime: string;
  timezone: string;
  sourceName: string;
  sourceUrl: string;
}

const WMO_DESCRIPTIONS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Light rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Light snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  80: 'Light rain showers',
  81: 'Moderate rain showers',
  82: 'Heavy rain showers',
  95: 'Thunderstorm',
};

export function getDeviceDateTimeSummary(now = new Date()): {
  dateText: string;
  timeText: string;
  timeZone: string;
  spokenSummary: string;
} {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'local time';
  const dateText = now.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const timeText = now.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return {
    dateText,
    timeText,
    timeZone,
    spokenSummary: `Today is ${dateText}, and the local time on your device is ${timeText} (${timeZone}).`,
  };
}

export async function fetchCurrentWeatherByCoords(
  latitude: number,
  longitude: number,
  locationLabel: string,
): Promise<WeatherReport> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Weather service returned an error.');
  }
  const json = (await response.json()) as {
    timezone?: string;
    current?: {
      time: string;
      temperature_2m: number;
      apparent_temperature: number;
      relative_humidity_2m: number;
      wind_speed_10m: number;
      weather_code: number;
    };
  };
  if (!json.current) {
    throw new Error('Current weather data was missing from the response.');
  }
  return {
    locationLabel,
    temperatureC: Math.round(json.current.temperature_2m),
    apparentTemperatureC: Math.round(json.current.apparent_temperature),
    humidityPercent: Math.round(json.current.relative_humidity_2m),
    windKmh: Math.round(json.current.wind_speed_10m),
    condition: WMO_DESCRIPTIONS[json.current.weather_code] ?? 'Current conditions',
    observationTime: json.current.time,
    timezone: json.timezone ?? 'local',
    sourceName: 'Open-Meteo.com',
    sourceUrl: 'https://open-meteo.com/',
  };
}

export async function fetchCurrentWeatherByCity(city: string): Promise<WeatherReport> {
  const trimmed = city.trim();
  if (!trimmed) {
    throw new Error('Please share a city name first.');
  }
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=1&language=en&format=json`;
  const geoRes = await fetch(geoUrl);
  if (!geoRes.ok) {
    throw new Error('Could not look up that city right now.');
  }
  const geoJson = (await geoRes.json()) as {
    results?: Array<{
      name: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }>;
  };
  const place = geoJson.results?.[0];
  if (!place) {
    throw new Error(`Could not find a location matching “${trimmed}”. Try another city name.`);
  }
  const label = [place.name, place.admin1, place.country].filter(Boolean).join(', ');
  return fetchCurrentWeatherByCoords(place.latitude, place.longitude, label);
}

export function formatWeatherReply(report: WeatherReport): string {
  return `In ${report.locationLabel}, it is ${report.temperatureC}°C (feels like ${report.apparentTemperatureC}°C), ${report.condition.toLowerCase()}, humidity ${report.humidityPercent}%, wind ${report.windKmh} km/h. Observed at ${report.observationTime} (${report.timezone}). Source: ${report.sourceName}.`;
}
