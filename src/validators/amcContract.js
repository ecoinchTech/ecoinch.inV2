const z = require('zod');

// Create AMC contract validation schema
const createAMCContractSchema = z.object({
  body: z.object({
    title: z.string().min(3, 'Title must be at least 3 characters'),
    description: z.string().min(1, 'Description is required'),
    startDate: z.preprocess((val) => val instanceof Date ? val : new Date(val), z.date()),
    endDate: z.preprocess((val) => val instanceof Date ? val : new Date(val), z.date()),
    vendorId: z.string().min(1, 'Vendor ID is required'),
    buildingId: z.string().min(1, 'Building ID is required'),
    slaTerms: z.object({
      responseTime: z.number().positive('Response time must be a positive number'),
      resolutionTime: z.number().positive('Resolution time must be a positive number'),
      availability: z.number().min(0, 'Availability must be between 0 and 100').max(100, 'Availability must be between 0 and 100'),
      terms: z.string().optional(),
    }),
    value: z.number().positive('Contract value must be a positive number'),
    renewalReminderDays: z.number().int().positive('Renewal reminder days must be a positive number').optional(),
  }).refine((data) => data.endDate > data.startDate, {
    message: 'End date must be after start date',
    path: ['endDate'],
  }),
});


// Update AMC contract validation schema
const updateAMCContractSchema = z.object({
  body: z.object({
    title: z.string().min(3, 'Title must be at least 3 characters').optional(),
    description: z.string().min(1, 'Description is required').optional(),
    endDate: z.preprocess((val) => val instanceof Date ? val : new Date(val), z.date()),
    slaTerms: z.object({
      responseTime: z.number().positive('Response time must be a positive number'),
      resolutionTime: z.number().positive('Resolution time must be a positive number'),
      availability: z.number().min(0, 'Availability must be between 0 and 100').max(100, 'Availability must be between 0 and 100'),
      terms: z.string().optional(),
    }).optional(),
    value: z.number().positive('Contract value must be a positive number').optional(),
    renewalReminderDays: z.number().int().positive('Renewal reminder days must be a positive number').optional(),
    status: z.enum(['active', 'expired', 'pending_renewal']).optional(),
  }),
});

module.exports = {
  createAMCContractSchema,
  updateAMCContractSchema,
};