// src/models/ExternalTechnicianAvailability.js

const mongoose = require('mongoose');

const externalTechnicianAvailabilitySchema = new mongoose.Schema(
  {
    technicianId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Please specify a technician'],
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
    hourlyRate: {
      type: Number,
      min: [0, 'Hourly rate must be positive'],
    },
    skills: [String],
    availabilitySchedule: {
      monday: { available: Boolean, hours: String },
      tuesday: { available: Boolean, hours: String },
      wednesday: { available: Boolean, hours: String },
      thursday: { available: Boolean, hours: String },
      friday: { available: Boolean, hours: String },
      saturday: { available: Boolean, hours: String },
      sunday: { available: Boolean, hours: String },
    },
    serviceArea: {
      type: String,
      required: [true, 'Please specify service area'],
    },
    maxTravelDistance: {
      type: Number, // in kilometers
      default: 50,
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
externalTechnicianAvailabilitySchema.index({ technicianId: 1, isAvailable: 1 });
externalTechnicianAvailabilitySchema.index({ organizationId: 1, isAvailable: 1 });
externalTechnicianAvailabilitySchema.index({ skills: 1, isAvailable: 1 });

module.exports = mongoose.model('ExternalTechnicianAvailability', externalTechnicianAvailabilitySchema);