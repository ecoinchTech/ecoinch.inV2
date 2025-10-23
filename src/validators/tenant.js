const z = require('zod');

// Create tenant validation schema
const createTenantSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Tenant name must be at least 3 characters'),
    contact: z.object({
      primary: z.object({
        name: z.string().min(3, 'Primary contact name must be at least 3 characters'),
        email: z.string().email('Please enter a valid email'),
        phone: z.string().min(1, 'Primary contact phone is required'),
      }),
      secondary: z.object({
        name: z.string().min(3, 'Secondary contact name must be at least 3 characters').optional(),
        email: z.string().email('Please enter a valid email').optional(),
        phone: z.string().min(1, 'Secondary contact phone is required').optional(),
      }).optional(),
    }),
    buildingId: z.string().min(1, 'Building ID is required'),
    unit: z.string().min(1, 'Unit number is required'),
    area: z.number().positive('Area must be a positive number'),
    leaseDetails: z.object({
      startDate: z.preprocess((val) => val instanceof Date ? val : new Date(val), z.date()).optional(),
      endDate: z.preprocess((val) => val instanceof Date ? val : new Date(val), z.date()).optional(),
      rent: z.number().positive('Rent must be a positive number'),
      deposit: z.number().min(0, 'Deposit cannot be negative').optional(),
      billingCycle: z.enum(['monthly', 'quarterly', 'yearly']).optional(),
    }),
  }).refine((data) => data.leaseDetails.endDate > data.leaseDetails.startDate, {
    message: 'Lease end date must be after start date',
    path: ['leaseDetails.endDate'],
  }),
});

// Update tenant validation schema
const updateTenantSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Tenant name must be at least 3 characters').optional(),
    contact: z.object({
      primary: z.object({
        name: z.string().min(3, 'Primary contact name must be at least 3 characters'),
        email: z.string().email('Please enter a valid email'),
        phone: z.string().min(1, 'Primary contact phone is required'),
      }),
      secondary: z.object({
        name: z.string().min(3, 'Secondary contact name must be at least 3 characters').optional(),
        email: z.string().email('Please enter a valid email').optional(),
        phone: z.string().min(1, 'Secondary contact phone is required').optional(),
      }).optional(),
    }).optional(),
    unit: z.string().min(1, 'Unit number is required').optional(),
    area: z.number().positive('Area must be a positive number').optional(),
    leaseDetails: z.object({
      startDate: z.preprocess((val) => val instanceof Date ? val : new Date(val), z.date()).optional(),
      endDate: z.preprocess((val) => val instanceof Date ? val : new Date(val), z.date()).optional(),
      rent: z.number().positive('Rent must be a positive number'),
      deposit: z.number().min(0, 'Deposit cannot be negative').optional(),
      billingCycle: z.enum(['monthly', 'quarterly', 'yearly']).optional(),
    }).optional(),
    isActive: z.boolean().optional(),
  }).refine((data) => {
    if (data.leaseDetails) {
      return data.leaseDetails.endDate > data.leaseDetails.startDate;
    }
    return true;
  }, {
    message: 'Lease end date must be after start date',
    path: ['leaseDetails.endDate'],
  }),
});

module.exports = {
  createTenantSchema,
  updateTenantSchema,
};
