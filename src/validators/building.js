const z = require('zod');

// Create building validation schema
const createBuildingSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Building name must be at least 3 characters'),
    address: z.object({
      street: z.string().min(1, 'Street address is required'),
      city: z.string().min(1, 'City is required'),
      state: z.string().min(1, 'State is required'),
      zipCode: z.string().min(1, 'Zip code is required'),
      country: z.string().min(1, 'Country is required'),
    }),
    area: z.number().positive('Area must be a positive number'),
    organizationId: z.string().min(1, 'Organization ID is required'),
    facilityManagerId: z.string().min(1, 'Facility manager ID is required'),
    type: z.enum(['commercial', 'residential', 'industrial', 'mixed']).optional(),
    yearBuilt: z.number().int().min(1800, 'Year built must be a valid year').max(new Date().getFullYear(), 'Year built cannot be in the future').optional(),
    floors: z.number().int().positive('Floors must be a positive number').optional(),
  }),
});

// Update building validation schema
const updateBuildingSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Building name must be at least 3 characters').optional(),
    address: z.object({
      street: z.string().min(1, 'Street address is required'),
      city: z.string().min(1, 'City is required'),
      state: z.string().min(1, 'State is required'),
      zipCode: z.string().min(1, 'Zip code is required'),
      country: z.string().min(1, 'Country is required'),
    }).optional(),
    area: z.number().positive('Area must be a positive number').optional(),
    facilityManagerId: z.string().min(1, 'Facility manager ID is required').optional(),
    type: z.enum(['commercial', 'residential', 'industrial', 'mixed']).optional(),
    yearBuilt: z.number().int().min(1800, 'Year built must be a valid year').max(new Date().getFullYear(), 'Year built cannot be in the future').optional(),
    floors: z.number().int().positive('Floors must be a positive number').optional(),
    isActive: z.boolean().optional(),
  }),
});

module.exports = {
  createBuildingSchema,
  updateBuildingSchema,
};