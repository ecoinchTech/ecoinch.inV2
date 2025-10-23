const z = require('zod');

// Helper to handle date validation (accepts both Date objects and date strings)
const dateSchema = z.union([
  z.date(),
  z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: "Invalid date format"
  })
]).transform((val) => {
  return val instanceof Date ? val : new Date(val);
});

// Or simpler alternative:
const dateSchemaSimple = z.union([
  z.date(),
  z.string().min(1, "Date is required")
]).transform((val) => new Date(val));

// Create work order validation schema
const createWorkOrderSchema = z.object({
  body: z.object({
    title: z.string().min(3, 'Work order title must be at least 3 characters'),
    description: z.string().min(1, 'Description is required'),
    buildingId: z.string().min(1, 'Building ID is required'),
    assignedTo: z.string().min(1, 'Assigned to ID is required'),
    priority: z.enum(['low', 'medium', 'high', 'emergency']).optional().default('medium'),
    category: z.enum(['electrical', 'plumbing', 'hvac', 'carpentry', 'painting', 'cleaning', 'safety', 'general']).optional().default('general'),
    estimatedDuration: z.number().positive('Duration must be positive').optional(),
    scheduledDate: dateSchemaSimple,
    amcContractId: z.string().optional(),
    location: z.string().optional(),
    tags: z.array(z.string()).optional().default([]),
  }),
});

// Update work order validation schema
const updateWorkOrderSchema = z.object({
  body: z.object({
    title: z.string().min(3, 'Work order title must be at least 3 characters').optional(),
    description: z.string().min(1, 'Description is required').optional(),
    assignedTo: z.string().min(1, 'Assigned to ID is required').optional(),
    priority: z.enum(['low', 'medium', 'high', 'emergency']).optional(),
    status: z.enum(['open', 'in_progress', 'awaiting_parts', 'completed', 'closed', 'cancelled']).optional(),
    category: z.enum(['electrical', 'plumbing', 'hvac', 'carpentry', 'painting', 'cleaning', 'safety', 'general']).optional(),
    estimatedDuration: z.number().positive('Duration must be positive').optional(),
    actualDuration: z.number().positive('Duration must be positive').optional(),
    scheduledDate: dateSchemaSimple.optional(),
    completedDate: dateSchemaSimple.optional(),
    location: z.string().optional(),
    cost: z.number().min(0, 'Cost cannot be negative').optional(),
    tags: z.array(z.string()).optional(),
    isActive: z.boolean().optional(),
  }),
});


// Add photo validation schema
const addPhotoSchema = z.object({
  body: z.object({
    url: z.string().min(1, 'Photo URL is required'),
    caption: z.string().optional(),
  }),
});

// Add parts used validation schema
const addPartsUsedSchema = z.object({
  body: z.object({
    inventoryItemId: z.string().min(1, 'Inventory item ID is required'),
    quantity: z.number().int().positive('Quantity must be at least 1'),
  }),
});

module.exports = {
  createWorkOrderSchema,
  updateWorkOrderSchema,
  addPhotoSchema,
  addPartsUsedSchema,
};