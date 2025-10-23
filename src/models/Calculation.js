const mongoose = require('mongoose');

const calculationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['energy', 'water', 'waste', 'indoor_air_quality', 'other'],
      required: [true, 'Please specify calculation type'],
    },
    name: {
      type: String,
      required: [true, 'Please add a calculation name'],
      trim: true,
    },
    description: String,
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
    },
    greenProjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GreenProject',
    },
    inputs: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, 'Please add calculation inputs'],
    },
    results: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, 'Please add calculation results'],
    },
    formula: String,
    unit: String,
    benchmark: {
      type: Number,
    },
    compliance: {
      type: Boolean,
    },
    calculatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Please specify who performed this calculation'],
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
calculationSchema.index({ projectId: 1, type: 1 });
calculationSchema.index({ greenProjectId: 1, type: 1 });

module.exports = mongoose.model('Calculation', calculationSchema);