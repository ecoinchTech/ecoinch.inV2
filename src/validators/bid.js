const z = require('zod');

// Create bid validation schema
const createBidSchema = z.object({
  body: z.object({
    rfqId: z.string().min(1, 'RFQ ID is required'),
    amount: z.number().positive('Bid amount must be positive'),
    currency: z.string().default('INR'),
    validityPeriod: z.number().int().positive('Validity period must be at least 1 day'),
    items: z.array(z.object({
      description: z.string().min(1, 'Item description is required'),
      quantity: z.number().positive('Quantity must be positive'),
      unit: z.string().min(1, 'Unit is required'),
      rate: z.number().positive('Rate must be positive'),
      specifications: z.string().optional(),
    })).min(1, 'At least one item is required'),
    technicalProposal: z.string().optional(),
    deliveryTimeline: z.number().int().positive('Delivery timeline must be at least 1 day'),
    terms: z.string().optional(),
  }),
});

// Update bid validation schema
const updateBidSchema = z.object({
  body: z.object({
    amount: z.number().positive('Bid amount must be positive').optional(),
    currency: z.string().optional(),
    validityPeriod: z.number().int().positive('Validity period must be at least 1 day').optional(),
    items: z.array(z.object({
      description: z.string().min(1, 'Item description is required'),
      quantity: z.number().positive('Quantity must be positive'),
      unit: z.string().min(1, 'Unit is required'),
      rate: z.number().positive('Rate must be positive'),
      specifications: z.string().optional(),
    })).optional(),
    technicalProposal: z.string().optional(),
    deliveryTimeline: z.number().int().positive('Delivery timeline must be at least 1 day').optional(),
    terms: z.string().optional(),
    status: z.enum(['draft', 'submitted', 'under_evaluation', 'selected', 'rejected', 'withdrawn']).optional(),
    isActive: z.boolean().optional(),
  }),
});

// Evaluate bid validation schema
const evaluateBidSchema = z.object({
  body: z.object({
    score: z.number().min(0, 'Score must be between 0 and 100').max(100, 'Score must be between 0 and 100'),
    priceScore: z.number().min(0, 'Score must be between 0 and 100').max(100, 'Score must be between 0 and 100'),
    qualityScore: z.number().min(0, 'Score must be between 0 and 100').max(100, 'Score must be between 0 and 100'),
    deliveryScore: z.number().min(0, 'Score must be between 0 and 100').max(100, 'Score must be between 0 and 100'),
    notes: z.string().optional(),
  }),
});

module.exports = {
  createBidSchema,
  updateBidSchema,
  evaluateBidSchema,
};