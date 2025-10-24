const mongoose = require('mongoose');

const boqSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a BOQ name'],
      trim: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Please specify a project'],
    },
    items: [
      {
        category: {
          type: String,
          required: [true, 'Please add item category'],
        },
        description: {
          type: String,
          required: [true, 'Please add item description'],
        },
        quantity: {
          type: Number,
          required: [true, 'Please add item quantity'],
          min: [0, 'Quantity must be positive'],
        },
        unit: {
          type: String,
          required: [true, 'Please add item unit'],
        },
        rate: {
          type: Number,
          required: [true, 'Please add item rate'],
          min: [0, 'Rate must be positive'],
        },
        amount: {
          type: Number,
          required: [true, 'Please add item amount'],
          min: [0, 'Amount must be positive'],
        },
        materialId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Material',
          // Make it optional by removing required property
        },
        specifications: {
          type: String,
          // Make it optional by removing required property
        },
        notes: {
          type: String,
          // Make it optional by removing required property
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
    currency: {
      type: String,
      default: 'INR',
    },
    status: {
      type: String,
      enum: ['draft', 'approved', 'sent_for_procurement', 'ordered', 'cancelled'],
      default: 'draft',
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedDate: {
      type: Date,
    },
    version: {
      type: Number,
      default: 1,
    },
    parentBOQ: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BOQ',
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
boqSchema.index({ projectId: 1, status: 1 });

module.exports = mongoose.model('BOQ', boqSchema);