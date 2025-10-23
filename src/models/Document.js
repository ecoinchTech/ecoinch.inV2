const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a document name'],
      trim: true,
    },
    key: {
      type: String,
      required: [true, 'Please add a document key'],
      unique: true,
    },
    originalName: {
      type: String,
      required: [true, 'Please add original file name'],
    },
    mimetype: {
      type: String,
      required: [true, 'Please add file mimetype'],
    },
    size: {
      type: Number,
      required: [true, 'Please add file size'],
    },
    url: {
      type: String,
      required: [true, 'Please add file URL'],
    },
    category: {
      type: String,
      enum: [
        'certificate',
        'report',
        'drawing',
        'photo',
        'invoice',
        'contract',
        'specification',
        'calculation',
        'other',
      ],
      default: 'other',
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
    },
    greenProjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GreenProject',
    },
    workOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkOrder',
    },
    version: {
      type: Number,
      default: 1,
    },
    parentDocument: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Please specify who uploaded this document'],
    },
    tags: [String],
    description: String,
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
documentSchema.index({ projectId: 1, category: 1 });
documentSchema.index({ greenProjectId: 1, category: 1 });
documentSchema.index({ uploadedBy: 1, category: 1 });

module.exports = mongoose.model('Document', documentSchema);