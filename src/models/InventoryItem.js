const mongoose = require('mongoose');

const inventoryItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add an item name'],
      trim: true,
    },
    description: {
      type: String,
    },
    quantity: {
      type: Number,
      required: [true, 'Please add quantity'],
      min: [0, 'Quantity cannot be negative'],
      default: 0,
    },
    reorderPoint: {
      type: Number,
      required: [true, 'Please add reorder point'],
      min: [0, 'Reorder point must be positive'],
    },
    unit: {
      type: String,
      required: [true, 'Please specify unit'],
      enum: ['pieces', 'liters', 'kg', 'meters', 'boxes', 'sets'],
    },
    category: {
      type: String,
      required: [true, 'Please specify category'],
      enum: [
        'electrical',
        'plumbing',
        'hvac',
        'carpentry',
        'painting',
        'cleaning',
        'safety',
        'tools',
        'other',
      ],
    },
    buildingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Building',
      required: [true, 'Please specify a building'],
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
    },
    location: {
      type: String,
    },
    purchasePrice: {
      type: Number,
      min: [0, 'Price must be positive'],
    },
    lastRestockDate: {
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
inventoryItemSchema.index({ buildingId: 1, category: 1 });
inventoryItemSchema.index({ buildingId: 1, quantity: 1 });

module.exports = mongoose.model('InventoryItem', inventoryItemSchema);