/**
 * Weather via Open-Meteo (free, no API key required).
 * Same interface as before for crowd prediction: condition, temp_c, description.
 */

const OPEN_METEO_BASE = 'https://api.open-meteo.com/v1/forecast';

export interface WeatherResult {
  condition: string;
  temp_c: number;
  description?: string;
}

/**
 * Map WMO weather codes to simple condition + description for AI prompt.
 * @see https://open-meteo.com/en/docs#api_form (Weather codes)
 */
function weatherCodeToCondition(code: number): { condition: string; description: string } {
  const map: Record<number, { condition: string; description: string }> = {
    0: { condition: 'Clear', description: 'Clear sky' },
    1: { condition: 'Clear', description: 'Mainly clear' },
    2: { condition: 'Cloudy', description: 'Partly cloudy' },
    3: { condition: 'Cloudy', description: 'Overcast' },
    45: { condition: 'Fog', description: 'Foggy' },
    48: { condition: 'Fog', description: 'Depositing rime fog' },
    51: { condition: 'Drizzle', description: 'Light drizzle' },
    53: { condition: 'Drizzle', description: 'Moderate drizzle' },
    55: { condition: 'Drizzle', description: 'Dense drizzle' },
    56: { condition: 'Drizzle', description: 'Light freezing drizzle' },
    57: { condition: 'Drizzle', description: 'Dense freezing drizzle' },
    61: { condition: 'Rain', description: 'Slight rain' },
    63: { condition: 'Rain', description: 'Moderate rain' },
    65: { condition: 'Rain', description: 'Heavy rain' },
    66: { condition: 'Rain', description: 'Light freezing rain' },
    67: { condition: 'Rain', description: 'Heavy freezing rain' },
    71: { condition: 'Snow', description: 'Slight snow' },
    73: { condition: 'Snow', description: 'Moderate snow' },
    75: { condition: 'Snow', description: 'Heavy snow' },
    77: { condition: 'Snow', description: 'Snow grains' },
    80: { condition: 'Rain', description: 'Slight rain showers' },
    81: { condition: 'Rain', description: 'Moderate rain showers' },
    82: { condition: 'Rain', description: 'Violent rain showers' },
    85: { condition: 'Snow', description: 'Slight snow showers' },
    86: { condition: 'Snow', description: 'Heavy snow showers' },
    95: { condition: 'Thunderstorm', description: 'Thunderstorm' },
    96: { condition: 'Thunderstorm', description: 'Thunderstorm with slight hail' },
    99: { condition: 'Thunderstorm', description: 'Thunderstorm with heavy hail' },
  };
  return (
    map[code] ?? { condition: 'Unknown', description: `Weather code ${code}` }
  );
}

export async function getWeather(lat: number, lng: number): Promise<WeatherResult> {
  try {
    const url = new URL(OPEN_METEO_BASE);
    url.searchParams.set('latitude', String(lat));
    url.searchParams.set('longitude', String(lng));
    url.searchParams.set('current', 'temperature_2m,weather_code');
    url.searchParams.set('timezone', 'auto');

    const res = await fetch(url.toString());
    const data = (await res.json()) as {
      current?: { temperature_2m?: number; weather_code?: number };
    };

    const temp = data.current?.temperature_2m ?? 20;
    const code = data.current?.weather_code ?? 0;
    const { condition, description } = weatherCodeToCondition(code);

    return {
      condition,
      temp_c: Math.round(temp),
      description,
    };
  } catch {
    return {
      condition: 'unknown',
      temp_c: 20,
      description: 'Weather unavailable',
    };
  }
}
