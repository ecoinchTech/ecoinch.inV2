const z = require('zod');

// Create project validation schema
const createProjectSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Project name must be at least 3 characters'),
    description: z.string().min(1, 'Description is required'),
    type: z.enum(['maintenance', 'renovation', 'upgradation', 'other']),
    buildingId: z.string().min(1, 'Building ID is required'),
    startDate: z.preprocess((val) => val instanceof Date ? val : new Date(val), z.date()),
    endDate: z.preprocess((val) => val instanceof Date ? val : new Date(val), z.date()),
    budget: z.number().positive('Budget must be a positive number'),
    managerId: z.string().min(1, 'Manager ID is required'),
    priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
    tags: z.array(z.string()).optional(),
  }).refine((data) => data.endDate > data.startDate, {
    message: 'End date must be after start date',
    path: ['endDate'],
  }),
});

// Update project validation schema
const updateProjectSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Project name must be at least 3 characters').optional(),
    description: z.string().min(1, 'Description is required').optional(),
    endDate: z.preprocess((val) => val instanceof Date ? val : new Date(val), z.date()), budget: z.number().positive('Budget must be a positive number').optional(),
    spent: z.number().min(0, 'Spent amount cannot be negative').optional(),
    status: z.enum(['planning', 'in_progress', 'completed', 'on_hold', 'cancelled']).optional(),
    managerId: z.string().min(1, 'Manager ID is required').optional(),
    priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
    tags: z.array(z.string()).optional(),
    isActive: z.boolean().optional(),
  }),
});

module.exports = {
  createProjectSchema,
  updateProjectSchema,
};