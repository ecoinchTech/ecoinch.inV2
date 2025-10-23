const z = require('zod');

// Create invoice validation schema
const createInvoiceSchema = z.object({
  body: z.object({
    tenantId: z.string().min(1, 'Tenant ID is required'),
    billingPeriod: z.object({
      startDate: z.coerce.date(),  // ✅ convert from string
      endDate: z.coerce.date(),    // ✅ convert from string
    }),
    items: z.array(z.object({
      description: z.string().min(1, 'Item description is required'),
      amount: z.number().positive('Amount must be positive'),
      type: z.enum(['rent', 'maintenance', 'utilities', 'other']),
      quantity: z.number().int().positive('Quantity must be at least 1'),
    })).min(1, 'At least one item is required'),
    dueDate: z.coerce.date(),  // ✅ convert from string
    isRecurring: z.boolean().optional(),
    recurringFrequency: z.enum(['monthly', 'quarterly', 'yearly']).optional(),
    parentInvoice: z.string().optional(),
    notes: z.string().optional(),
  }).refine((data) => data.billingPeriod.endDate > data.billingPeriod.startDate, {
    message: 'Billing end date must be after start date',
    path: ['billingPeriod.endDate'],
  }),
});


// Update invoice validation schema
const updateInvoiceSchema = z.object({
  body: z.object({
    items: z.array(z.object({
      description: z.string().min(1, 'Item description is required'),
      amount: z.number().positive('Amount must be positive'),
      type: z.enum(['rent', 'maintenance', 'utilities', 'other']),
      quantity: z.number().int().positive('Quantity must be at least 1'),
    })).optional(),
    dueDate: z.coerce.date().optional(),
    status: z.enum(['draft', 'pending', 'partially_paid', 'paid', 'overdue', 'cancelled']).optional(),
    notes: z.string().optional(),
  }),
});

// Add payment validation schema
const addPaymentSchema = z.object({
  body: z.object({
    amount: z.number().positive('Payment amount must be positive'),
    method: z.enum(['cash', 'check', 'bank_transfer', 'online', 'other']),
    reference: z.string().optional(),
    notes: z.string().optional(),
  }),
});

module.exports = {
  createInvoiceSchema,
  updateInvoiceSchema,
  addPaymentSchema,
};