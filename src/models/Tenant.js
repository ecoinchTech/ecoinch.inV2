const mongoose = require('mongoose');

const tenantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a tenant name'],
      trim: true,
    },
    contact: {
      primary: {
        name: {
          type: String,
          required: [true, 'Please add primary contact name'],
        },
        email: {
          type: String,
          required: [true, 'Please add primary contact email'],
          lowercase: true,
          match: [
            /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
            'Please add a valid email',
          ],
        },
        phone: {
          type: String,
          required: [true, 'Please add primary contact phone'],
        },
      },
      secondary: {
        name: String,
        email: {
          type: String,
          lowercase: true,
          match: [
            /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
            'Please add a valid email',
          ],
        },
        phone: String,
      },
    },
    buildingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Building',
      required: [true, 'Please specify a building'],
    },
    unit: {
      type: String,
      required: [true, 'Please specify unit number'],
    },
    area: {
      type: Number,
      required: [true, 'Please specify area'],
      min: [0, 'Area must be positive'],
    },
    leaseDetails: {
      startDate: {
        type: Date,
        required: [true, 'Please add lease start date'],
      },
      endDate: {
        type: Date,
        required: [true, 'Please add lease end date'],
      },
      rent: {
        type: Number,
        required: [true, 'Please add rent amount'],
        min: [0, 'Rent must be positive'],
      },
      deposit: {
        type: Number,
        min: [0, 'Deposit must be positive'],
      },
      billingCycle: {
        type: String,
        enum: ['monthly', 'quarterly', 'yearly'],
        default: 'monthly',
      },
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
tenantSchema.index({ buildingId: 1, isActive: 1 });
tenantSchema.index({ 'leaseDetails.endDate': 1 });

module.exports = mongoose.model('Tenant', tenantSchema);