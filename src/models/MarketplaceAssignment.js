// src/models/MarketplaceAssignment.js

const mongoose = require('mongoose');

const marketplaceAssignmentSchema = new mongoose.Schema(
  {
    assignmentType: {
      type: String,
      enum: ['work_order', 'amc_contract'],
      required: [true, 'Please specify assignment type'],
    },
    assignedEntityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, 'Please specify assigned entity ID'],
    },
    technicianId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
    },
    hiringOrganizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Please specify hiring organization'],
    },
    providerOrganizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Please specify provider organization'],
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'completed', 'cancelled'],
      default: 'pending',
    },
    proposedRate: {
      type: Number,
      min: [0, 'Rate must be positive'],
    },
    agreedRate: {
      type: Number,
      min: [0, 'Rate must be positive'],
    },
    startDate: {
      type: Date,
    },
    endDate: {
      type: Date,
    },
    notes: {
      type: String,
    },
    rejectionReason: {
      type: String,
    },
    rating: {
      type: Number,
      min: [0, 'Rating must be between 0 and 5'],
      max: [5, 'Rating must be between 0 and 5'],
    },
    review: {
      type: String,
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
marketplaceAssignmentSchema.index({ assignmentType: 1, status: 1 });
marketplaceAssignmentSchema.index({ hiringOrganizationId: 1, status: 1 });
marketplaceAssignmentSchema.index({ providerOrganizationId: 1, status: 1 });
marketplaceAssignmentSchema.index({ technicianId: 1, status: 1 });
marketplaceAssignmentSchema.index({ vendorId: 1, status: 1 });

module.exports = mongoose.model('MarketplaceAssignment', marketplaceAssignmentSchema);