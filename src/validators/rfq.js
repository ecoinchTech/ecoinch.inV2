const z = require('zod');

// Create RFQ validation schema
const createRFQSchema = z.object({
  body: z.object({
    title: z.string().min(3, 'RFQ title must be at least 3 characters'),
    description: z.string().min(1, 'Description is required'),
    projectId: z.string().optional(),
    boqId: z.string().optional(),
    organizationId: z.string().min(1, 'Organization ID is required'),
    deadline: z.coerce.date(),
    items: z.array(z.object({
      description: z.string().min(1, 'Item description is required'),
      quantity: z.number().positive('Quantity must be positive'),
      unit: z.string().min(1, 'Unit is required'),
      specifications: z.string().optional(),
      category: z.string().optional(),
    })).min(1, 'At least one item is required'),
    vendors: z.array(z.string()).min(1, 'At least one vendor is required'),
    evaluationCriteria: z.object({
      price: z.number().min(0, 'Weight must be between 0 and 100').max(100, 'Weight must be between 0 and 100'),
      quality: z.number().min(0, 'Weight must be between 0 and 100').max(100, 'Weight must be between 0 and 100'),
      delivery: z.number().min(0, 'Weight must be between 0 and 100').max(100, 'Weight must be between 0 and 100'),
      other: z.number().min(0, 'Weight must be between 0 and 100').max(100, 'Weight must be between 0 and 100'),
    }).optional(),
    terms: z.string().optional(),
  }),
});

// Update RFQ validation schema
const updateRFQSchema = z.object({
  body: z.object({
    title: z.string().min(3, 'RFQ title must be at least 3 characters').optional(),
    description: z.string().min(1, 'Description is required').optional(),
    deadline: z.date().optional(),
    items: z.array(z.object({
      description: z.string().min(1, 'Item description is required'),
      quantity: z.number().positive('Quantity must be positive'),
      unit: z.string().min(1, 'Unit is required'),
      specifications: z.string().optional(),
      category: z.string().optional(),
    })).optional(),
    vendors: z.array(z.string()).optional(),
    evaluationCriteria: z.object({
      price: z.number().min(0, 'Weight must be between 0 and 100').max(100, 'Weight must be between 0 and 100'),
      quality: z.number().min(0, 'Weight must be between 0 and 100').max(100, 'Weight must be between 0 and 100'),
      delivery: z.number().min(0, 'Weight must be between 0 and 100').max(100, 'Weight must be between 0 and 100'),
      other: z.number().min(0, 'Weight must be between 0 and 100').max(100, 'Weight must be between 0 and 100'),
    }).optional(),
    terms: z.string().optional(),
    status: z.enum(['draft', 'published', 'closed', 'cancelled']).optional(),
    isActive: z.boolean().optional(),
  }),
});

module.exports = {
  createRFQSchema,
  updateRFQSchema,
};