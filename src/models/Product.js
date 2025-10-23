const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a product name'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please add a product description'],
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: [true, 'Please specify a vendor'],
    },
    category: {
      type: String,
      required: [true, 'Please specify product category'],
    },
    subcategory: String,
    specifications: {
      type: mongoose.Schema.Types.Mixed,
    },
    certifications: [
      {
        type: String,
        enum: ['BIS', 'ISO', 'UPC', 'IGBC', 'GRIHA', 'LEED', 'BEE', 'other'],
      },
    ],
    images: [
      {
        url: String,
        caption: String,
        isPrimary: {
          type: Boolean,
          default: false,
        },
      },
    ],
    datasheet: {
      url: String,
      filename: String,
    },
    pricing: {
      unit: {
        type: Number,
        required: [true, 'Please add unit price'],
        min: [0, 'Price must be positive'],
      },
      currency: {
        type: String,
        default: 'INR',
      },
      minimumOrderQuantity: {
        type: Number,
        default: 1,
        min: [1, 'Minimum order quantity must be at least 1'],
      },
      discount: {
        type: Number,
        min: [0, 'Discount must be positive'],
        max: [100, 'Discount cannot exceed 100%'],
      },
    },
    availability: {
      inStock: {
        type: Boolean,
        default: true,
      },
      quantity: {
        type: Number,
        min: [0, 'Quantity must be positive'],
      },
      leadTime: {
        type: Number, // in days
        min: [0, 'Lead time must be positive'],
      },
    },
    tags: [String],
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
productSchema.index({ vendorId: 1, category: 1 });
productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ certifications: 1, isActive: 1 });

module.exports = mongoose.model('Product', productSchema);