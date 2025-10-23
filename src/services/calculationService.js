const Calculation = require('../models/Calculation');
const asyncHandler = require('express-async-handler');
const logger = require('../utils/logger');

// Calculate energy performance
const calculateEnergyPerformance = asyncHandler(async (inputs) => {
  const { buildingArea, energyConsumption, period = 'yearly' } = inputs;
  
  // Validate inputs
  if (!buildingArea || !energyConsumption) {
    throw new Error('Building area and energy consumption are required');
  }
  
  // Calculate Energy Performance Index (EPI)
  // EPI = Total Energy Consumption (kWh) / Total Built-up Area (m²)
  let epi = energyConsumption / buildingArea;
  
  // Adjust based on period
  if (period === 'monthly') {
    epi = epi * 12; // Convert to yearly
  } else if (period === 'quarterly') {
    epi = epi * 4; // Convert to yearly
  }
  
  // Calculate carbon footprint
  // Approximate conversion factor: 0.82 kg CO2 per kWh (India average)
  const carbonFootprint = energyConsumption * 0.82;
  
  // Determine compliance based on ECBC (Energy Conservation Building Code) benchmarks
  let compliance = false;
  let benchmark = null;
  
  // Building type benchmarks (kWh/m²/year)
  const benchmarks = {
    office: 200,
    retail: 250,
    hospital: 300,
    hotel: 250,
    it: 180,
  };
  
  // Use office as default if building type not specified
  const buildingType = inputs.buildingType || 'office';
  benchmark = benchmarks[buildingType] || benchmarks.office;
  
  compliance = epi <= benchmark;
  
  return {
    epi: parseFloat(epi.toFixed(2)),
    carbonFootprint: parseFloat(carbonFootprint.toFixed(2)),
    benchmark,
    compliance,
    unit: 'kWh/m²/year',
  };
});

// Calculate water efficiency
const calculateWaterEfficiency = asyncHandler(async (inputs) => {
  const { waterConsumption, occupancy, rainwaterHarvestingCapacity = 0, period = 'yearly' } = inputs;
  
  // Validate inputs
  if (!waterConsumption || !occupancy) {
    throw new Error('Water consumption and occupancy are required');
  }
  
  // Calculate water consumption per capita per day
  let perCapitaConsumption = waterConsumption / occupancy;
  
  // Adjust based on period
  if (period === 'yearly') {
    perCapitaConsumption = perCapitaConsumption / 365; // Convert to daily
  } else if (period === 'quarterly') {
    perCapitaConsumption = perCapitaConsumption / 90; // Convert to daily
  }
  
  // Calculate water savings percentage from rainwater harvesting
  const waterSavings = rainwaterHarvestingCapacity > 0 
    ? (rainwaterHarvestingCapacity / waterConsumption) * 100 
    : 0;
  
  // Determine compliance based on national norms
  let compliance = false;
  let benchmark = null;
  
  // Benchmark: 135 liters per capita per day (as per CPHEEO manual)
  benchmark = 135;
  compliance = perCapitaConsumption <= benchmark;
  
  return {
    perCapitaConsumption: parseFloat(perCapitaConsumption.toFixed(2)),
    waterSavings: parseFloat(waterSavings.toFixed(2)),
    benchmark,
    compliance,
    unit: 'liters per capita per day',
  };
});

// Calculate waste diversion
const calculateWasteDiversion = asyncHandler(async (inputs) => {
  const { totalWaste, recycledWaste, period = 'yearly' } = inputs;
  
  // Validate inputs
  if (!totalWaste) {
    throw new Error('Total waste is required');
  }
  
  // Calculate waste diversion rate
  // Waste diversion rate = (Recycled Waste / Total Waste) × 100
  const wasteDiversionRate = recycledWaste ? (recycledWaste / totalWaste) * 100 : 0;
  
  // Determine compliance based on best practices
  let compliance = false;
  let benchmark = null;
  
  // Benchmark: 75% waste diversion rate (as per GRIHA)
  benchmark = 75;
  compliance = wasteDiversionRate >= benchmark;
  
  return {
    wasteDiversionRate: parseFloat(wasteDiversionRate.toFixed(2)),
    benchmark,
    compliance,
    unit: 'percentage',
  };
});

// Create calculation
const createCalculation = asyncHandler(async (type, inputs, projectId, greenProjectId, calculatedBy) => {
  let results;
  
  switch (type) {
    case 'energy':
      results = await calculateEnergyPerformance(inputs);
      break;
    case 'water':
      results = await calculateWaterEfficiency(inputs);
      break;
    case 'waste':
      results = await calculateWasteDiversion(inputs);
      break;
    default:
      throw new Error(`Unsupported calculation type: ${type}`);
  }
  
  const calculation = await Calculation.create({
    type,
    name: `${type.charAt(0).toUpperCase() + type.slice(1)} Calculation`,
    inputs,
    results,
    projectId,
    greenProjectId,
    calculatedBy,
  });
  
  return calculation;
});

// Update calculation
const updateCalculation = asyncHandler(async (id, inputs) => {
  const calculation = await Calculation.findById(id);
  
  if (!calculation) {
    throw new Error('Calculation not found');
  }
  
  let results;
  
  switch (calculation.type) {
    case 'energy':
      results = await calculateEnergyPerformance(inputs);
      break;
    case 'water':
      results = await calculateWaterEfficiency(inputs);
      break;
    case 'waste':
      results = await calculateWasteDiversion(inputs);
      break;
    default:
      throw new Error(`Unsupported calculation type: ${calculation.type}`);
  }
  
  calculation.inputs = inputs;
  calculation.results = results;
  
  await calculation.save();
  
  return calculation;
});

module.exports = {
  calculateEnergyPerformance,
  calculateWaterEfficiency,
  calculateWasteDiversion,
  createCalculation,
  updateCalculation,
};