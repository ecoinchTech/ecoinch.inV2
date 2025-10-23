const z = require('zod');

// Create inventory item validation schema
const createInventoryItemSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Item name must be at least 3 characters'),
    description: z.string().optional(),
    quantity: z.number().int().min(0, 'Quantity cannot be negative'),
    reorderPoint: z.number().int().positive('Reorder point must be positive'),
    unit: z.enum(['pieces', 'liters', 'kg', 'meters', 'boxes', 'sets']),
    category: z.enum(['electrical', 'plumbing', 'hvac', 'carpentry', 'painting', 'cleaning', 'safety', 'tools', 'other']),
    buildingId: z.string().min(1, 'Building ID is required'),
    vendorId: z.string().min(1, 'Vendor ID is required'),
    location: z.string().optional(),
    purchasePrice: z.number().positive('Purchase price must be positive').optional(),
  }),
});

// Update inventory item validation schema
const updateInventoryItemSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Item name must be at least 3 characters').optional(),
    description: z.string().optional(),
    quantity: z.number().int().min(0, 'Quantity cannot be negative').optional(),
    reorderPoint: z.number().int().positive('Reorder point must be positive').optional(),
    unit: z.enum(['pieces', 'liters', 'kg', 'meters', 'boxes', 'sets']).optional(),
    category: z.enum(['electrical', 'plumbing', 'hvac', 'carpentry', 'painting', 'cleaning', 'safety', 'tools', 'other']).optional(),
    vendorId: z.string().min(1, 'Vendor ID is required').optional(),
    location: z.string().optional(),
    purchasePrice: z.number().positive('Purchase price must be positive').optional(),
    isActive: z.boolean().optional(),
  }),
});

module.exports = {
  createInventoryItemSchema,
  updateInventoryItemSchema,
};