const z = require('zod');

// Create user validation schema
const createUserSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Name must be at least 3 characters'),
    email: z.string().email('Please enter a valid email'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.enum(['super_admin', 'org_admin', 'facility_manager', 'green_building_consultant', 'interior_designer', 'vendor', 'finance_manager', 'field_technician']),
    organizationId: z.string().min(1, 'Organization ID is required'),
    profile: z.object({
      phone: z.string().optional(),
      address: z.object({
        street: z.string().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
        zipCode: z.string().optional(),
        country: z.string().optional(),
      }).optional(),
    }).optional(),
  }),
});

// Update user validation schema
const updateUserSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Name must be at least 3 characters').optional(),
    email: z.string().email('Please enter a valid email').optional(),
    role: z.enum(['super_admin', 'org_admin', 'facility_manager', 'green_building_consultant', 'interior_designer', 'vendor', 'finance_manager', 'field_technician']).optional(),
    profile: z.object({
      phone: z.string().optional(),
      address: z.object({
        street: z.string().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
        zipCode: z.string().optional(),
        country: z.string().optional(),
      }).optional(),
    }).optional(),
    isActive: z.boolean().optional(),
  }),
});

// Change password validation schema
const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Confirm password is required'),
  }).refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  }),
});

module.exports = {
  createUserSchema,
  updateUserSchema,
  changePasswordSchema,
};