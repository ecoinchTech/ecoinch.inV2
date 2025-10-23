const z = require('zod');

// Create calculation validation schema
const createCalculationSchema = z.object({
  body: z.object({
    type: z.enum(['energy', 'water', 'waste', 'indoor_air_quality', 'other']),
    name: z.string().min(3, 'Calculation name must be at least 3 characters'),
    description: z.string().optional(),
    projectId: z.string().optional(),
    greenProjectId: z.string().optional(),
    inputs: z.any(),
    formula: z.string().optional(),
    unit: z.string().optional(),
    benchmark: z.number().optional(),
  }),
});

// Update calculation validation schema
const updateCalculationSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Calculation name must be at least 3 characters').optional(),
    description: z.string().optional(),
    inputs: z.any().optional(),
    formula: z.string().optional(),
    unit: z.string().optional(),
    benchmark: z.number().optional(),
    isActive: z.boolean().optional(),
  }),
});

// Energy calculation validation schema
const energyCalculationSchema = z.object({
  body: z.object({
    buildingArea: z.number().positive('Building area must be positive'),
    occupancy: z.number().int().positive('Occupancy must be positive'),
    energyConsumption: z.number().positive('Energy consumption must be positive'),
    period: z.enum(['monthly', 'quarterly', 'yearly']).default('yearly'),
  }),
});

// Water efficiency calculation validation schema
const waterCalculationSchema = z.object({
  body: z.object({
    waterConsumption: z.number().positive('Water consumption must be positive'),
    occupancy: z.number().int().positive('Occupancy must be positive'),
    rainwaterHarvestingCapacity: z.number().min(0, 'Rainwater harvesting capacity cannot be negative').optional(),
    period: z.enum(['monthly', 'quarterly', 'yearly']).default('yearly'),
  }),
});

// Waste diversion calculation validation schema
const wasteCalculationSchema = z.object({
  body: z.object({
    totalWaste: z.number().positive('Total waste must be positive'),
    recycledWaste: z.number().min(0, 'Recycled waste cannot be negative'),
    period: z.enum(['monthly', 'quarterly', 'yearly']).default('yearly'),
  }),
});

module.exports = {
  createCalculationSchema,
  updateCalculationSchema,
  energyCalculationSchema,
  waterCalculationSchema,
  wasteCalculationSchema,
};