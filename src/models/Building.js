const mongoose = require('mongoose');

const buildingSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a building name'],
      trim: true,
    },
    address: {
      street: {
        type: String,
        required: [true, 'Please add a street address'],
      },
      city: {
        type: String,
        required: [true, 'Please add a city'],
      },
      state: {
        type: String,
        required: [true, 'Please add a state'],
      },
      zipCode: {
        type: String,
        required: [true, 'Please add a zip code'],
      },
      country: {
        type: String,
        required: [true, 'Please add a country'],
      },
    },
    area: {
      type: Number,
      required: [true, 'Please add the building area'],
      min: [0, 'Area must be a positive number'],
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Please specify an organization'],
    },
    facilityManagerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    type: {
      type: String,
      enum: ['commercial', 'residential', 'industrial', 'mixed'],
      default: 'commercial',
    },
    yearBuilt: {
      type: Number,
    },
    floors: {
      type: Number,
      min: [1, 'Building must have at least 1 floor'],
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

module.exports = mongoose.model('Building', buildingSchema);