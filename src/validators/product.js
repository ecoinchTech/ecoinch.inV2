const z = require('zod');

// Create product validation schema
const createProductSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Product name must be at least 3 characters'),
    description: z.string().min(1, 'Description is required'),
    vendorId: z.string().min(1, 'Vendor ID is required'),
    category: z.string().min(1, 'Category is required'),
    subcategory: z.string().optional(),
    specifications: z.any().optional(),
    certifications: z.array(z.enum(['BIS', 'ISO', 'UPC', 'IGBC', 'GRIHA', 'LEED', 'BEE', 'other'])).optional(),
    pricing: z.object({
      unit: z.number().positive('Unit price must be positive'),
      currency: z.string().default('INR'),
      minimumOrderQuantity: z.number().int().positive('Minimum order quantity must be at least 1').default(1),
      discount: z.number().min(0, 'Discount must be positive').max(100, 'Discount cannot exceed 100%').optional(),
    }),
    availability: z.object({
      inStock: z.boolean().default(true),
      quantity: z.number().min(0, 'Quantity cannot be negative').optional(),
      leadTime: z.number().int().min(0, 'Lead time must be positive').optional(),
    }).optional(),
    tags: z.array(z.string()).optional(),
  }),
});

// Update product validation schema
const updateProductSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Product name must be at least 3 characters').optional(),
    description: z.string().min(1, 'Description is required').optional(),
    category: z.string().min(1, 'Category is required').optional(),
    subcategory: z.string().optional(),
    specifications: z.any().optional(),
    certifications: z.array(z.enum(['BIS', 'ISO', 'UPC', 'IGBC', 'GRIHA', 'LEED', 'BEE', 'other'])).optional(),
    pricing: z.object({
      unit: z.number().positive('Unit price must be positive'),
      currency: z.string().default('INR'),
      minimumOrderQuantity: z.number().int().positive('Minimum order quantity must be at least 1').default(1),
      discount: z.number().min(0, 'Discount must be positive').max(100, 'Discount cannot exceed 100%').optional(),
    }).optional(),
    availability: z.object({
      inStock: z.boolean().default(true),
      quantity: z.number().min(0, 'Quantity cannot be negative').optional(),
      leadTime: z.number().int().min(0, 'Lead time must be positive').optional(),
    }).optional(),
    tags: z.array(z.string()).optional(),
    isActive: z.boolean().optional(),
  }),
});

module.exports = {
  createProductSchema,
  updateProductSchema,
};