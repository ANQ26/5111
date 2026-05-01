const axios = require('axios');

const CACHE_DURATION = 10 * 60 * 1000;
let cachedForecast = null;
let cacheTimestamp = 0;

const MOCK_WEATHER_DATA = {
  temperature: 25,
  humidity: 55,
  condition: 'partly_cloudy',
  windSpeed: 12,
  visibility: 10,
  uvIndex: 5,
  forecast: [
    { time: '+1h', temp: 26, humidity: 53, condition: 'sunny' },
    { time: '+2h', temp: 27, humidity: 50, condition: 'sunny' },
    { time: '+3h', temp: 25, humidity: 55, condition: 'partly_cloudy' },
    { time: '+4h', temp: 23, humidity: 60, condition: 'cloudy' }
  ]
};

exports.getForecast = async () => {
  const now = Date.now();
  
  if (cachedForecast && (now - cacheTimestamp) < CACHE_DURATION) {
    return cachedForecast;
  }

  try {
    const apiKey = process.env.WEATHER_API_KEY;
    
    if (!apiKey) {
      console.warn('No weather API key configured, using mock data');
      cachedForecast = MOCK_WEATHER_DATA;
      cacheTimestamp = now;
      return cachedForecast;
    }

    const response = await axios.get(
      'https://api.openweathermap.org/data/2.5/weather',
      {
        params: {
          q: 'Beijing',
          appid: apiKey,
          units: 'metric'
        }
      }
    );

    const data = response.data;
    const forecast = {
      temperature: data.main.temp,
      humidity: data.main.humidity,
      condition: data.weather[0].main.toLowerCase(),
      windSpeed: data.wind.speed,
      visibility: data.visibility / 1000,
      forecast: []
    };

    cachedForecast = forecast;
    cacheTimestamp = now;

    return forecast;

  } catch (error) {
    console.error('Error fetching weather data:', error.message);
    cachedForecast = MOCK_WEATHER_DATA;
    cacheTimestamp = now;
    return cachedForecast;
  }
};

exports.getHourlyForecast = async (hours = 24) => {
  const forecast = await exports.getForecast();
  
  if (forecast.forecast && forecast.forecast.length > 0) {
    return forecast.forecast;
  }

  const hourlyData = [];
  const baseTemp = forecast.temperature;
  const baseHumidity = forecast.humidity;

  for (let i = 1; i <= hours; i++) {
    const tempVariation = Math.sin(i / 4) * 3;
    hourlyData.push({
      time: `+${i}h`,
      temp: Math.round((baseTemp + tempVariation) * 10) / 10,
      humidity: Math.min(100, Math.max(20, Math.round(baseHumidity - tempVariation * 2))),
      condition: i < 6 ? 'sunny' : (i < 12 ? 'partly_cloudy' : 'cloudy')
    });
  }

  return hourlyData;
};

exports.analyzeWeatherImpact = async (currentEnv) => {
  const forecast = await exports.getForecast();
  const hourly = await exports.getHourlyForecast(4);

  const analysis = {
    currentMatch: {},
    predictedChanges: [],
    recommendations: []
  };

  const tempDiff = forecast.temperature - (currentEnv?.currentTemp || forecast.temperature);
  const humidDiff = forecast.humidity - (currentEnv?.currentHumidity || forecast.humidity);

  analysis.currentMatch = {
    temperature: forecast.temperature,
    humidity: forecast.humidity,
    condition: forecast.condition,
    tempDiff: tempDiff,
    humidDiff: humidDiff
  };

  for (const hour of hourly) {
    const predictedDiff = hour.temp - (currentEnv?.currentTemp || forecast.temperature);
    analysis.predictedChanges.push({
      time: hour.time,
      temp: hour.temp,
      tempDiff: predictedDiff,
      condition: hour.condition
    });
  }

  const futureTempIncreases = analysis.predictedChanges.some(c => c.tempDiff > 2);
  const futureTempDecreases = analysis.predictedChanges.some(c => c.tempDiff < -2);

  if (futureTempIncreases) {
    analysis.recommendations.push({
      type: 'pre_cooling',
      description: 'Consider pre-cooling before temperature rises',
      priority: 'medium'
    });
    analysis.recommendations.push({
      type: 'shading',
      description: 'Close blinds to reduce solar heat gain',
      priority: 'low'
    });
  }

  if (futureTempDecreases) {
    analysis.recommendations.push({
      type: 'pre_heating',
      description: 'Consider pre-heating before temperature drops',
      priority: 'medium'
    });
  }

  if (forecast.condition === 'rainy' || forecast.condition === 'cloudy') {
    analysis.recommendations.push({
      type: 'lighting',
      description: 'Consider adjusting lighting for cloudy conditions',
      priority: 'low'
    });
  }

  if (forecast.windSpeed > 20) {
    analysis.recommendations.push({
      type: 'ventilation',
      description: 'High winds - consider natural ventilation opportunities',
      priority: 'medium'
    });
  }

  return analysis;
};
