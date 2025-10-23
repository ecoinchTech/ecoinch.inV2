const z = require('zod');

// Organization registration validation schema (for Super Admin)
const createOrganizationSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Organization name must be at least 3 characters'),
    address: z.object({
      street: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      zipCode: z.string().optional(),
      country: z.string().optional(),
    }).optional(),
    contact: z.object({
      phone: z.string().optional(),
      email: z.string().email().optional(),
      website: z.string().url().optional(),
    }).optional(),
    subscriptionPlan: z.enum(['starter', 'professional', 'enterprise']).default('starter'),
  }),
});

// Organization Admin registration validation schema (for Super Admin)
const createOrgAdminSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Name must be at least 3 characters'),
    email: z.string().email('Please enter a valid email'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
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

// Facility Manager registration validation schema (for Organization Admin)
const createFacilityManagerSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Name must be at least 3 characters'),
    email: z.string().email('Please enter a valid email'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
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
      yearsOfExperience: z.number().positive('Years of experience must be positive').optional(),
      qualifications: z.array(z.string()).optional(),
      skills: z.array(z.string()).optional(),
    }).optional(),
  }),
});

// Marketplace user registration validation schema
const registerMarketplaceUserSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Name must be at least 3 characters'),
    email: z.string().email('Please enter a valid email'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.enum(['field_technician', 'green_building_consultant', 'interior_designer', 'vendor']),
    profile: z.object({
      phone: z.string().optional(),
      address: z.object({
        street: z.string().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
        zipCode: z.string().optional(),
        country: z.string().optional(),
      }).optional(),
      yearsOfExperience: z.number().positive('Years of experience must be positive').optional(),
      specializations: z.array(z.string()).optional(),
      certifications: z.array(z.string()).optional(),
      portfolioWebsite: z.string().url('Please enter a valid URL').optional().or(z.literal('')),
      companyName: z.string().min(3, 'Company name must be at least 3 characters').optional(),
      businessType: z.string().min(3, 'Business type must be at least 3 characters').optional(),
      gstNumber: z.string().min(15, 'GST number must be at least 15 characters').optional(),
      qualifications: z.array(z.string()).optional(),
      skills: z.array(z.string()).optional(),
      availability: z.string().min(3, 'Availability must be at least 3 characters').optional(),
      // Marketplace specific fields
      hourlyRate: z.number().positive('Hourly rate must be positive').optional(),
      serviceArea: z.string().min(3, 'Service area must be at least 3 characters').optional(),
      maxTravelDistance: z.number().positive('Max travel distance must be positive').optional(),
      marketplaceProfile: z.object({
        bio: z.string().min(10, 'Bio must be at least 10 characters').optional(),
        experience: z.string().optional(),
        education: z.string().optional(),
        languages: z.array(z.string()).optional(),
        workSamples: z.array(z.string().url()).optional(),
      }).optional(),
    }),
  }),
});

// src/validators/auth.js

// Universal registration validation schema (supports both organization-based and marketplace)
const registerUserSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Name must be at least 3 characters'),
    email: z.string().email('Please enter a valid email'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.enum(['field_technician', 'green_building_consultant', 'interior_designer', 'vendor', 'org_admin', 'facility_manager']),
    organizationId: z.string().optional(),
    profile: z.object({
      phone: z.string().optional(),
      address: z.object({
        street: z.string().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
        zipCode: z.string().optional(),
        country: z.string().optional(),
      }).optional(),
      yearsOfExperience: z.number().positive('Years of experience must be positive').optional(),
      qualifications: z.array(z.string()).optional(),
      skills: z.array(z.string()).optional(),
    }).optional(),
  }),
});

// Login validation schema
const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Please enter a valid email'),
    password: z.string().min(1, 'Password is required'),
  }),
});

// Refresh token validation schema
const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token is required'),
  }),
});

// Forgot password validation schema
const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email('Please enter a valid email'),
  }),
});

// Reset password validation schema
const resetPasswordSchema = z.object({
  body: z.object({
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Confirm password is required'),
  }).refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  }),
});

module.exports = {
  createOrganizationSchema,
  createOrgAdminSchema,
  registerMarketplaceUserSchema,
  createFacilityManagerSchema,
  registerUserSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
};