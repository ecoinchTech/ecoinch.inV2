// src/models/ExternalVendorAvailability.js

const mongoose = require('mongoose');

const externalVendorAvailabilitySchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: [true, 'Please specify a vendor'],
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Please specify an organization'],
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    services: [String],
    serviceArea: {
      type: String,
      required: [true, 'Please specify service area'],
    },
    maxTravelDistance: {
      type: Number, // in kilometers
      default: 100,
    },
    contractTerms: {
      minContractDuration: Number, // in months
      paymentTerms: String,
      cancellationPolicy: String,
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
externalVendorAvailabilitySchema.index({ vendorId: 1, isAvailable: 1 });
externalVendorAvailabilitySchema.index({ organizationId: 1, isAvailable: 1 });
externalVendorAvailabilitySchema.index({ services: 1, isAvailable: 1 });

module.exports = mongoose.model('ExternalVendorAvailability', externalVendorAvailabilitySchema);