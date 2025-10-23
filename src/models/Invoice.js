const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: [true, 'Please add an invoice number'],
      unique: true,
      trim: true,
    },
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: [true, 'Please specify a tenant'],
    },
    buildingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Building',
      required: [true, 'Please specify a building'],
    },
    billingPeriod: {
      startDate: {
        type: Date,
        required: [true, 'Please add billing start date'],
      },
      endDate: {
        type: Date,
        required: [true, 'Please add billing end date'],
      },
    },
    items: [
      {
        description: {
          type: String,
          required: [true, 'Please add item description'],
        },
        amount: {
          type: Number,
          required: [true, 'Please add item amount'],
          min: [0, 'Amount must be positive'],
        },
        type: {
          type: String,
          enum: ['rent', 'maintenance', 'utilities', 'other'],
          default: 'other',
        },
        quantity: {
          type: Number,
          default: 1,
          min: [1, 'Quantity must be at least 1'],
        },
      },
    ],
    subtotal: {
      type: Number,
      required: [true, 'Please add subtotal'],
      min: [0, 'Subtotal must be positive'],
    },
    tax: {
      type: Number,
      default: 0,
      min: [0, 'Tax must be positive'],
    },
    total: {
      type: Number,
      required: [true, 'Please add total'],
      min: [0, 'Total must be positive'],
    },
    dueDate: {
      type: Date,
      required: [true, 'Please add due date'],
    },
    status: {
      type: String,
      enum: ['draft', 'pending', 'partially_paid', 'paid', 'overdue', 'cancelled'],
      default: 'pending',
    },
    payments: [
      {
        amount: {
          type: Number,
          required: [true, 'Please add payment amount'],
          min: [0, 'Payment must be positive'],
        },
        date: {
          type: Date,
          default: Date.now,
        },
        method: {
          type: String,
          enum: ['cash', 'check', 'bank_transfer', 'online', 'other'],
          required: [true, 'Please specify payment method'],
        },
        reference: String,
        notes: String,
      },
    ],
    isRecurring: {
      type: Boolean,
      default: false,
    },
    recurringFrequency: {
      type: String,
      enum: ['monthly', 'quarterly', 'yearly'],
    },
    parentInvoice: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Invoice',
    },
    notes: String,
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for better query performance
invoiceSchema.index({ tenantId: 1, status: 1 });
invoiceSchema.index({ buildingId: 1, status: 1 });
invoiceSchema.index({ dueDate: 1, status: 1 });

module.exports = mongoose.model('Invoice', invoiceSchema);