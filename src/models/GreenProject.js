const mongoose = require('mongoose');

const greenProjectSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Please specify a project'],
    },
    certificationType: {
      type: String,
      enum: ['IGBC', 'GRIHA', 'LEED', 'BEE'],
      required: [true, 'Please specify certification type'],
    },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'certified'],
      default: 'draft',
    },
    submissionDate: {
      type: Date,
    },
    referenceNumber: String,
    targetRating: {
      type: String,
    },
    achievedRating: {
      type: String,
    },
    score: {
      type: Number,
      min: [0, 'Score must be between 0 and 100'],
      max: [100, 'Score must be between 0 and 100'],
    },
    consultants: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        role: {
          type: String,
          enum: ['lead_consultant', 'energy_consultant', 'water_consultant', 'waste_consultant', 'other'],
        },
        scope: String,
        status: {
          type: String,
          enum: ['invited', 'accepted', 'declined', 'active', 'completed'],
          default: 'invited',
        },
      },
    ],
    checklists: [
      {
        name: {
          type: String,
          required: [true, 'Please add checklist name'],
        },
        description: String,
        items: [
          {
            name: {
              type: String,
              required: [true, 'Please add checklist item name'],
            },
            description: String,
            status: {
              type: String,
              enum: ['not_started', 'in_progress', 'completed', 'not_applicable'],
              default: 'not_started',
            },
            points: {
              type: Number,
              min: [0, 'Points must be positive'],
            },
            evidence: [
              {
                documentId: {
                  type: mongoose.Schema.Types.ObjectId,
                  ref: 'Document',
                },
                notes: String,
              },
            ],
          },
        ],
      },
    ],
    calculations: [
      {
        type: {
          type: String,
          enum: ['energy', 'water', 'waste', 'indoor_air_quality', 'other'],
        },
        inputs: mongoose.Schema.Types.Mixed,
        results: mongoose.Schema.Types.Mixed,
        date: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    narratives: [
      {
        title: String,
        content: String,
        templateId: String,
        date: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    costs: [
      {
        type: {
          type: String,
          enum: ['registration', 'certification', 'consultant', 'other'],
        },
        amount: {
          type: Number,
          min: [0, 'Amount must be positive'],
        },
        date: {
          type: Date,
          default: Date.now,
        },
        description: String,
        paymentStatus: {
          type: String,
          enum: ['pending', 'paid', 'overdue'],
          default: 'pending',
        },
      },
    ],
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
greenProjectSchema.index({ projectId: 1, certificationType: 1 });
greenProjectSchema.index({ certificationType: 1, status: 1 });

module.exports = mongoose.model('GreenProject', greenProjectSchema);