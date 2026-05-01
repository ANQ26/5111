const natural = require('natural');

const COMFORT_RANGES = {
  temperature: { min: 22, max: 26, optimal: 24 },
  humidity: { min: 40, max: 60, optimal: 50 },
  lightLevel: { min: 300, max: 1000, optimal: 500 },
  co2: { min: 400, max: 1000, optimal: 600 },
  pm25: { min: 0, max: 35, optimal: 15 }
};

exports.analyzeEnvironmentalData = (data) => {
  const tags = [];
  const { temperature, humidity, lightLevel, airQuality = {} } = data;

  if (temperature !== undefined) {
    if (temperature < 18) tags.push('cold', 'heating_required');
    else if (temperature < 22) tags.push('cool', 'consider_heating');
    else if (temperature <= 26) tags.push('comfortable_temp');
    else if (temperature <= 30) tags.push('warm', 'consider_cooling');
    else tags.push('hot', 'cooling_required');

    const tempDeviation = Math.abs(temperature - COMFORT_RANGES.temperature.optimal);
    if (tempDeviation > 3) tags.push('temp_deviation_high');
    else if (tempDeviation > 1) tags.push('temp_deviation_moderate');
  }

  if (humidity !== undefined) {
    if (humidity < 30) tags.push('dry_air', 'humidification_needed');
    else if (humidity < 40) tags.push('slightly_dry');
    else if (humidity <= 60) tags.push('comfortable_humidity');
    else if (humidity <= 70) tags.push('slightly_humid');
    else tags.push('humid', 'dehumidification_needed');

    if (temperature && humidity) {
      const heatIndex = calculateHeatIndex(temperature, humidity);
      if (heatIndex > 32) tags.push('heat_stress_risk');
      else if (heatIndex > 27) tags.push('perceived_warmer');
    }
  }

  if (lightLevel !== undefined) {
    if (lightLevel < 100) tags.push('very_dark', 'lighting_needed');
    else if (lightLevel < 300) tags.push('dim', 'consider_lighting');
    else if (lightLevel <= 1000) tags.push('optimal_light');
    else if (lightLevel <= 3000) tags.push('bright', 'consider_blinds');
    else tags.push('excessive_light', 'blinds_required');
  }

  if (airQuality.co2 !== undefined) {
    if (airQuality.co2 > 1500) tags.push('poor_air_quality', 'ventilation_urgent');
    else if (airQuality.co2 > 1000) tags.push('moderate_air_quality', 'consider_ventilation');
    else if (airQuality.co2 > 600) tags.push('acceptable_air_quality');
    else tags.push('excellent_air_quality');
  }

  if (airQuality.pm25 !== undefined) {
    if (airQuality.pm25 > 75) tags.push('hazardous_pm25', 'purification_urgent');
    else if (airQuality.pm25 > 35) tags.push('unhealthy_pm25', 'purification_needed');
    else if (airQuality.pm25 > 12) tags.push('moderate_pm25');
    else tags.push('good_pm25');
  }

  const comprehensiveAnalysis = analyzeComfortAndEnergy(tags);
  tags.push(...comprehensiveAnalysis);

  return [...new Set(tags)];
};

function calculateHeatIndex(temperature, humidity) {
  const T = temperature;
  const RH = humidity;
  
  const c1 = -8.78469475556;
  const c2 = 1.61139411;
  const c3 = 2.33854883889;
  const c4 = -0.14611605;
  const c5 = -0.012308094;
  const c6 = -0.0164248277778;
  const c7 = 0.002211732;
  const c8 = 0.00072546;
  const c9 = -0.000003582;

  return c1 + c2 * T + c3 * RH + c4 * T * RH + c5 * T * T + 
         c6 * RH * RH + c7 * T * T * RH + c8 * T * RH * RH + 
         c9 * T * T * RH * RH;
}

function analyzeComfortAndEnergy(tags) {
  const additionalTags = [];
  
  const hasComfortable = tags.some(t => t.includes('comfortable'));
  const hasIssues = tags.some(t => 
    t.includes('_required') || t.includes('risk') || t.includes('urgent')
  );
  
  if (hasComfortable && !hasIssues) {
    additionalTags.push('optimal_environment', 'energy_saving_opportunity');
  }
  
  const needsHeating = tags.includes('heating_required');
  const needsCooling = tags.includes('cooling_required');
  const needsVentilation = tags.includes('ventilation_urgent') || tags.includes('consider_ventilation');
  const needsBlinds = tags.includes('blinds_required') || tags.includes('consider_blinds');
  
  if (needsHeating || needsCooling || needsVentilation || needsBlinds) {
    additionalTags.push('action_needed');
    
    const actions = [];
    if (needsHeating) actions.push('heating');
    if (needsCooling) actions.push('cooling');
    if (needsVentilation) actions.push('ventilation');
    if (needsBlinds) actions.push('shading');
    
    if (actions.length > 1) {
      additionalTags.push('multi_device_coordination_needed');
    }
  }
  
  return additionalTags;
}

exports.generateSemanticDescription = (sensorData) => {
  const tags = exports.analyzeEnvironmentalData(sensorData);
  const { temperature, humidity, lightLevel, airQuality = {} } = sensorData;
  
  const description = {
    summary: '',
    comfortLevel: 'unknown',
    recommendations: [],
    riskLevel: 'low'
  };

  const comfortTags = tags.filter(t => t.includes('comfortable'));
  const warningTags = tags.filter(t => 
    t.includes('_required') || t.includes('_urgent') || t.includes('risk')
  );

  if (warningTags.length > 0) {
    description.comfortLevel = 'poor';
    description.riskLevel = 'high';
    description.summary = 'Environment requires immediate attention';
  } else if (comfortTags.length >= 2) {
    description.comfortLevel = 'excellent';
    description.summary = 'Environment is within optimal comfort range';
  } else if (comfortTags.length === 1) {
    description.comfortLevel = 'good';
    description.summary = 'Environment is mostly comfortable';
  } else {
    description.comfortLevel = 'moderate';
    description.summary = 'Environment conditions need adjustment';
  }

  if (tags.includes('heating_required')) {
    description.recommendations.push('Turn on heating system');
  }
  if (tags.includes('cooling_required')) {
    description.recommendations.push('Activate air conditioning');
  }
  if (tags.includes('ventilation_urgent') || tags.includes('consider_ventilation')) {
    description.recommendations.push('Increase ventilation or open windows');
  }
  if (tags.includes('blinds_required')) {
    description.recommendations.push('Close window blinds to reduce heat');
  }
  if (tags.includes('purification_needed') || tags.includes('purification_urgent')) {
    description.recommendations.push('Activate air purification system');
  }

  description.currentMetrics = {
    temperature: temperature,
    humidity: humidity,
    lightLevel: lightLevel,
    co2: airQuality.co2,
    pm25: airQuality.pm25
  };

  description.semanticTags = tags;

  return description;
};
