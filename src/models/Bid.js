const mongoose = require('mongoose');

const bidSchema = new mongoose.Schema(
  {
    rfqId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RFQ',
      required: [true, 'Please specify an RFQ'],
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: [true, 'Please specify a vendor'],
    },
    amount: {
      type: Number,
      required: [true, 'Please add bid amount'],
      min: [0, 'Amount must be positive'],
    },
    currency: {
      type: String,
      default: 'INR',
    },
    validityPeriod: {
      type: Number, // in days
      required: [true, 'Please add validity period'],
      min: [1, 'Validity period must be at least 1 day'],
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
        specifications: String,
      },
    ],
    technicalProposal: {
      type: String,
    },
    deliveryTimeline: {
      type: Number, // in days
      required: [true, 'Please add delivery timeline'],
      min: [1, 'Delivery timeline must be at least 1 day'],
    },
    terms: String,
    attachments: [
      {
        url: String,
        filename: String,
        mimetype: String,
      },
    ],
    status: {
      type: String,
      enum: ['draft', 'submitted', 'under_evaluation', 'selected', 'rejected', 'withdrawn'],
      default: 'draft',
    },
    evaluation: {
      score: {
        type: Number,
        min: [0, 'Score must be between 0 and 100'],
        max: [100, 'Score must be between 0 and 100'],
      },
      priceScore: {
        type: Number,
        min: [0, 'Score must be between 0 and 100'],
        max: [100, 'Score must be between 0 and 100'],
      },
      qualityScore: {
        type: Number,
        min: [0, 'Score must be between 0 and 100'],
        max: [100, 'Score must be between 0 and 100'],
      },
      deliveryScore: {
        type: Number,
        min: [0, 'Score must be between 0 and 100'],
        max: [100, 'Score must be between 0 and 100'],
      },
      notes: String,
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    submittedAt: {
      type: Date,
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
bidSchema.index({ rfqId: 1, status: 1 });
bidSchema.index({ vendorId: 1, status: 1 });

module.exports = mongoose.model('Bid', bidSchema);