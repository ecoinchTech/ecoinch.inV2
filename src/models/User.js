// src/models/User.js

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Add role-specific fields to the User model schema
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please add an email'],
      unique: true,
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please add a valid email',
      ],
    },
    password: {
      type: String,
      required: [true, 'Please add a password'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['super_admin', 'org_admin', 'facility_manager', 'green_building_consultant', 'interior_designer', 'vendor', 'finance_manager', 'field_technician'],
      default: 'facility_manager',
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      // OrganizationId is not required for marketplace users
    },
    isMarketplaceUser: {
      type: Boolean,
      default: false,
    },
    profile: {
      phone: String,
      avatar: String,
      address: {
        street: String,
        city: String,
        state: String,
        zipCode: String,
        country: String,
      },
      // Role-specific profile fields
      yearsOfExperience: Number,
      specializations: [String],
      certifications: [String],
      portfolioWebsite: String,
      companyName: String,
      businessType: String,
      gstNumber: String,
      qualifications: [String],
      skills: [String],
      availability: String,
      // Marketplace specific fields
      hourlyRate: Number,
      serviceArea: String,
      maxTravelDistance: Number,
      marketplaceProfile: {
        bio: String,
        experience: String,
        education: String,
        languages: [String],
        workSamples: [String], // URLs to work samples
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    lastLogin: {
      type: Date,
    },
    passwordResetToken: String,
    passwordResetExpires: Date,
    refreshToken: String,
  },
  {
    timestamps: true,
  }
);

// Encrypt password using bcrypt
userSchema.pre('save', async function (next) {
  // Only run this function if password was actually modified
  if (!this.isModified('password')) {
    return next();
  }

  // Hash the password
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate and hash password token
userSchema.methods.getResetPasswordToken = function () {
  // Generate token
  const resetToken = crypto.randomBytes(20).toString('hex');

  // Hash token and set to resetPasswordToken field
  this.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  // Set expire
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

  return resetToken;
};

module.exports = mongoose.model('User', userSchema);