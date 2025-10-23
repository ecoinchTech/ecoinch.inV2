const z = require('zod');

// Create vendor validation schema
const createVendorSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Vendor name must be at least 3 characters'),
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
    address: z.object({
      street: z.string().min(1, 'Street address is required'),
      city: z.string().min(1, 'City is required'),
      state: z.string().min(1, 'State is required'),
      zipCode: z.string().min(1, 'Zip code is required'),
      country: z.string().min(1, 'Country is required'),
    }),
    category: z.enum(['electrical', 'plumbing', 'hvac', 'carpentry', 'painting', 'cleaning', 'security', 'landscaping', 'elevator', 'fire_safety', 'other']),
    services: z.array(z.string()).optional(),
    organizationId: z.string().min(1, 'Organization ID is required'),
    gstNumber: z.string().optional(),
    panNumber: z.string().optional(),
    bankDetails: z.object({
      accountNumber: z.string().optional(),
      ifscCode: z.string().optional(),
      bankName: z.string().optional(),
      branchName: z.string().optional(),
    }).optional(),
  }),
});

// Update vendor validation schema
const updateVendorSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Vendor name must be at least 3 characters').optional(),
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
    address: z.object({
      street: z.string().min(1, 'Street address is required'),
      city: z.string().min(1, 'City is required'),
      state: z.string().min(1, 'State is required'),
      zipCode: z.string().min(1, 'Zip code is required'),
      country: z.string().min(1, 'Country is required'),
    }).optional(),
    category: z.enum(['electrical', 'plumbing', 'hvac', 'carpentry', 'painting', 'cleaning', 'security', 'landscaping', 'elevator', 'fire_safety', 'other']).optional(),
    services: z.array(z.string()).optional(),
    gstNumber: z.string().optional(),
    panNumber: z.string().optional(),
    bankDetails: z.object({
      accountNumber: z.string().optional(),
      ifscCode: z.string().optional(),
      bankName: z.string().optional(),
      branchName: z.string().optional(),
    }).optional(),
    isActive: z.boolean().optional(),
  }),
});

module.exports = {
  createVendorSchema,
  updateVendorSchema,
};