const mongoose = require('mongoose');

const rfqSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please add an RFQ title'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please add an RFQ description'],
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
    },
    boqId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BOQ',
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Please specify an organization'],
    },
    deadline: {
      type: Date,
      required: [true, 'Please add a deadline'],
    },
    items: [
      {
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
        specifications: String,
        category: String,
      },
    ],
    vendors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vendor',
      },
    ],
    status: {
      type: String,
      enum: ['draft', 'published', 'closed', 'cancelled'],
      default: 'draft',
    },
    evaluationCriteria: {
      price: {
        type: Number,
        min: [0, 'Weight must be between 0 and 100'],
        max: [100, 'Weight must be between 0 and 100'],
      },
      quality: {
        type: Number,
        min: [0, 'Weight must be between 0 and 100'],
        max: [100, 'Weight must be between 0 and 100'],
      },
      delivery: {
        type: Number,
        min: [0, 'Weight must be between 0 and 100'],
        max: [100, 'Weight must be between 0 and 100'],
      },
      other: {
        type: Number,
        min: [0, 'Weight must be between 0 and 100'],
        max: [100, 'Weight must be between 0 and 100'],
      },
    },
    terms: String,
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Please specify who created this RFQ'],
    },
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
rfqSchema.index({ organizationId: 1, status: 1 });
rfqSchema.index({ deadline: 1, status: 1 });

module.exports = mongoose.model('RFQ', rfqSchema);