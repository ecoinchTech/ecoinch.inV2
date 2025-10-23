const z = require('zod');

// Create document validation schema
const createDocumentSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Document name must be at least 3 characters'),
    category: z.enum(['certificate', 'report', 'drawing', 'photo', 'invoice', 'contract', 'specification', 'calculation', 'other']),
    projectId: z.string().optional(),
    greenProjectId: z.string().optional(),
    workOrderId: z.string().optional(),
    version: z.number().int().positive('Version must be a positive number').optional(),
    parentDocument: z.string().optional(),
    tags: z.array(z.string()).optional(),
    description: z.string().optional(),
  }),
});

// Update document validation schema
const updateDocumentSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Document name must be at least 3 characters').optional(),
    category: z.enum(['certificate', 'report', 'drawing', 'photo', 'invoice', 'contract', 'specification', 'calculation', 'other']).optional(),
    tags: z.array(z.string()).optional(),
    description: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

module.exports = {
  createDocumentSchema,
  updateDocumentSchema,
};