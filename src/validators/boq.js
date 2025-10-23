const z = require('zod');

// Create BOQ validation schema
const createBOQSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'BOQ name must be at least 3 characters'),
    projectId: z.string().min(1, 'Project ID is required'),
    items: z.array(z.object({
      category: z.string().min(1, 'Item category is required'),
      description: z.string().min(1, 'Item description is required'),
      quantity: z.number().positive('Quantity must be positive'),
      unit: z.string().min(1, 'Unit is required'),
      rate: z.number().positive('Rate must be positive'),
      materialId: z.string().optional(),
      specifications: z.string().optional(),
      notes: z.string().optional(),
    })).min(1, 'At least one item is required'),
    currency: z.string().default('INR'),
    notes: z.string().optional(),
  }),
});

// Update BOQ validation schema
const updateBOQSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'BOQ name must be at least 3 characters').optional(),
    items: z.array(z.object({
      category: z.string().min(1, 'Item category is required'),
      description: z.string().min(1, 'Item description is required'),
      quantity: z.number().positive('Quantity must be positive'),
      unit: z.string().min(1, 'Unit is required'),
      rate: z.number().positive('Rate must be positive'),
      materialId: z.string().optional(),
      specifications: z.string().optional(),
      notes: z.string().optional(),
    })).optional(),
    currency: z.string().optional(),
    status: z.enum(['draft', 'approved', 'sent_for_procurement', 'ordered', 'cancelled']).optional(),
    notes: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

module.exports = {
  createBOQSchema,
  updateBOQSchema,
};