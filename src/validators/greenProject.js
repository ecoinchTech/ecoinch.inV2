const z = require('zod');

// Create green project validation schema
const createGreenProjectSchema = z.object({
  body: z.object({
    projectId: z.string().min(1, 'Project ID is required'),
    certificationType: z.enum(['IGBC', 'GRIHA', 'LEED', 'BEE']),
    targetRating: z.string().optional(),
    consultants: z.array(z.object({
      userId: z.string().min(1, 'User ID is required'),
      role: z.enum(['lead_consultant', 'energy_consultant', 'water_consultant', 'waste_consultant', 'other']),
      scope: z.string().optional(),
    })).optional(),
  }),
});

// Update green project validation schema
const updateGreenProjectSchema = z.object({
  body: z.object({
    status: z.enum(['draft', 'submitted', 'under_review', 'approved', 'rejected', 'certified']).optional(),
    submissionDate: z.date().optional(),
    referenceNumber: z.string().optional(),
    achievedRating: z.string().optional(),
    score: z.number().min(0, 'Score must be between 0 and 100').max(100, 'Score must be between 0 and 100').optional(),
  }),
});

// Add checklist validation schema
const addChecklistSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Checklist name must be at least 3 characters'),
    description: z.string().optional(),
    items: z.array(z.object({
      name: z.string().min(3, 'Item name must be at least 3 characters'),
      description: z.string().optional(),
      status: z.enum(['not_started', 'in_progress', 'completed', 'not_applicable']).optional(),
      points: z.number().min(0, 'Points must be positive').optional(),
    })).optional(),
  }),
});

// Update checklist item validation schema
const updateChecklistItemSchema = z.object({
  body: z.object({
    status: z.enum(['not_started', 'in_progress', 'completed', 'not_applicable']),
  }),
});

// Add cost validation schema
const addCostSchema = z.object({
  body: z.object({
    type: z.enum(['registration', 'certification', 'consultant', 'other']),
    amount: z.number().positive('Amount must be positive'),
    description: z.string().optional(),
    paymentStatus: z.enum(['pending', 'paid', 'overdue']).optional(),
  }),
});

module.exports = {
  createGreenProjectSchema,
  updateGreenProjectSchema,
  addChecklistSchema,
  updateChecklistItemSchema,
  addCostSchema,
};