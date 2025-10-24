// src/controllers/auth.js

const asyncHandler = require('express-async-handler');
const authService = require('../services/authService');
const { 
  createOrganizationSchema, 
  createOrgAdminSchema, 
  createFacilityManagerSchema,
  registerMarketplaceUserSchema,
  registerUserSchema,
  loginSchema, 
  refreshTokenSchema, 
  forgotPasswordSchema, 
  resetPasswordSchema 
} = require('../validators/auth');
const validate = require('../middleware/validate');
const { generateToken, generateRefreshToken } = require('../config/jwt');
const User = require('../models/User');
const Organization = require('../models/Organization');
const logger = require('../utils/logger');
const emailService = require('../services/emailService');

// Create organization (Super Admin only)
const createOrganization = asyncHandler(async (req, res) => {
  const { name, address, contact, subscriptionPlan } = req.body;
  
  const organization = await authService.createOrganization(
    name, 
    address, 
    contact, 
    subscriptionPlan, 
    req.user._id
  );
  
  res.status(201).json({
    success: true,
    data: organization,
  });
});

// Register Organization Admin (Super Admin only)
const registerOrgAdmin = asyncHandler(async (req, res) => {
  const { name, email, password, organizationId, profile } = req.body;
  
  const result = await authService.registerOrgAdmin(
    name, 
    email, 
    password, 
    organizationId, 
    profile
  );
  
  res.status(201).json({
    success: true,
    data: result,
  });
});

// Register Facility Manager (Organization Admin only)
const registerFacilityManager = asyncHandler(async (req, res) => {
  const { name, email, password, organizationId, profile } = req.body;
  
  const result = await authService.registerFacilityManager(
    name, 
    email, 
    password, 
    organizationId, 
    profile
  );
  
  res.status(201).json({
    success: true,
    data: result,
  });
});


// src/controllers/auth.js (Updated registerMarketplaceUser function)

// Register marketplace user (independent registration)


const registerMarketplaceUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, profile } = req.body;
  
  // Check if user already exists
  const userExists = await User.findOne({ email });
  if (userExists) {
    const error = new Error('User already exists');
    error.statusCode = 400;
    throw error;
  }

  // Create user without organization
  const user = await User.create({
    name,
    email,
    password,
    role,
    isMarketplaceUser: true,
    profile,
  });

  // Generate tokens
  const token = generateToken({ id: user._id });
  const refreshToken = generateRefreshToken({ id: user._id });

  // Save refresh token to user
  user.refreshToken = refreshToken;
  await user.save();

  // Send welcome email
  try {
    await emailService.sendWelcomeEmail(user.email, user.name);
  } catch (error) {
    logger.error('Failed to send welcome email:', error);
  }

  logger.info(`Marketplace user created: ${user.email} with role: ${role}`);

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isMarketplaceUser: true,
      profile: user.profile,
    },
    token,
    refreshToken,
  };
});

// Universal registration (supports both organization-based and marketplace)
// src/controllers/auth.js (Updated register function)

// Register user (supports both organization-based and marketplace)
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, organizationName, ...additionalFields } = req.body;
  
  // Check if user already exists
  const userExists = await User.findOne({ email });
  if (userExists) {
    const error = new Error('User already exists');
    error.statusCode = 6;
    throw error;
  }

  let user;
  
  // Check if this is a marketplace registration (no organizationName provided)
  if (!organizationName && ['field_technician', 'green_building_consultant', 'interior_designer', 'vendor'].includes(role)) {
    // Create marketplace user
    user = await User.create({
      name,
      email,
      password,
      role,
      isMarketplaceUser: true,
      profile: {
        phone: additionalFields.phone || '',
        address: additionalFields.address || {},
        yearsOfExperience: additionalFields.yearsOfExperience || 0,
        specializations: additionalFields.specializations || [],
        certifications: additionalFields.certifications || [],
        portfolioWebsite: additionalFields.portfolioWebsite || '',
        companyName: additionalFields.companyName || '',
        businessType: additionalFields.businessType || '',
        gstNumber: additionalFields.gstNumber || '',
        qualifications: additionalFields.qualifications || [],
        skills: additionalFields.skills || [],
        availability: additionalFields.availability || '',
        // Marketplace specific fields
        hourlyRate: additionalFields.hourlyRate || 0,
        serviceArea: additionalFields.serviceArea || '',
        maxTravelDistance: additionalFields.maxTravelDistance || 50,
        marketplaceProfile: additionalFields.marketplaceProfile || {},
      },
    });
  } else {
    // Create organization first
    const organization = await Organization.create({
      name: organizationName,
      address: {
        street: "Default Address",
        city: "Default City",
        state: "Default State",
        zipCode: "000000",
        country: "Default Country"
      },
    });

    // Create user with organization
    user = await User.create({
      name,
      email,
      password,
      role,
      organizationId: organization._id,
      isMarketplaceUser: false,
      profile: {
        phone: additionalFields.phone || '',
        address: additionalFields.address || {},
        yearsOfExperience: additionalFields.yearsOfExperience || 0,
        specializations: additionalFields.specializations || [],
        certifications: additionalFields.certifications || [],
        portfolioWebsite: additionalFields.portfolioWebsite || '',
        companyName: additionalFields.companyName || '',
        businessType: additionalFields.businessType || '',
        gstNumber: additionalFields.gstNumber || '',
        qualifications: additionalFields.qualifications || [],
        skills: additionalFields.skills || [],
        availability: additionalFields.availability || '',
      },
    });
  }

  // Generate tokens
  const token = generateToken({ id: user._id });
  const refreshToken = generateRefreshToken({ id: user._id });

  // Save refresh token to user
  user.refreshToken = refreshToken;
  await user.save();

  // Send welcome email
  try {
    await emailService.sendWelcomeEmail(user.email, user.name);
  } catch (error) {
    logger.error('Failed to send welcome email:', error);
  }

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
      isMarketplaceUser: user.isMarketplaceUser || false,
      profile: user.profile,
    },
    token,
    refreshToken,
  };
});

// Login user
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login(email, password);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

// Refresh token
const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  const result = await authService.refreshToken(refreshToken);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

// Logout user
const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.user._id);
  
  res.status(200).json({
    success: true,
    message: 'originalRegister: false',
    message: 'Logged out successfully',
  });
});

// Forgot password
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const result = await authService.forgotPassword(email);
  
  res.status(200).json({
    success: true,
    message: result.message,
  });
});

// Reset password
const resetPassword = asyncHandler(async (req, res) => {
  const { resetToken } = req.params;
  const { password } = req.body;
  const result = await authService.resetPassword(resetToken, password);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

// Change password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const result = await authService.changePassword(req.user._id, currentPassword, newPassword);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

module.exports = {
  createOrganization,
  registerOrgAdmin,
  registerFacilityManager,
  registerMarketplaceUser,
  register,
  login,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
};