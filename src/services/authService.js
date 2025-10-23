// src/services/authService.js

const User = require('../models/User');
const Organization = require('../models/Organization');
const { generateToken, generateRefreshToken, verifyToken } = require('../config/jwt');
const asyncHandler = require('express-async-handler');
const logger = require('../utils/logger');
const emailService = require('../services/emailService');

// Create organization (Super Admin only)
const createOrganization = asyncHandler(async (name, address, contact, subscriptionPlan, createdBy) => {
  // Check if organization already exists
  const organizationExists = await Organization.findOne({ name });
  if (organizationExists) {
    const error = new Error('Organization with this name already exists');
    error.statusCode = 400;
    throw error;
  }

  // Create organization
  const organization = await Organization.create({
    name,
    address: address || {},
    contact: contact || {},
    subscriptionPlan: subscriptionPlan || 'starter',
    createdBy,
  });

  logger.info(`Organization created: ${organization.name} by ${createdBy}`);

  return organization;
});

// Register Organization Admin (Super Admin only)
const registerOrgAdmin = asyncHandler(async (name, email, password, organizationId, profile) => {
  // Check if user already exists
  const userExists = await User.findOne({ email });
  if (userExists) {
    const error = new Error('User already exists');
    error.statusCode = 400;
    throw error;
  }

  // Check if organization exists
  const organization = await Organization.findById(organizationId);
  if (!organization) {
    const error = new Error('Organization not found');
    error.statusCode = 404;
    throw error;
  }

  // Create user
  const user = await User.create({
    name,
    email,
    password,
    role: 'org_admin',
    organizationId,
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

  logger.info(`Organization Admin created: ${user.email} for organization: ${organization.name}`);

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
      profile: user.profile,
    },
    token,
    refreshToken,
  };
});

// Register Facility Manager (Organization Admin only)
const registerFacilityManager = asyncHandler(async (name, email, password, organizationId, profile) => {
  // Check if user already exists
  const userExists = await User.findOne({ email });
  if (userExists) {
    const error = new Error('User already exists');
    error.statusCode = 400;
    throw error;
  }

  // Check if organization exists
  const organization = await Organization.findById(organizationId);
  if (!organization) {
    const error = new Error('Organization not found');
    error.statusCode = 404;
    throw error;
  }

  // Create user
  const user = await User.create({
    name,
    email,
    password,
    role: 'facility_manager',
    organizationId,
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

  logger.info(`Facility Manager created: ${user.email} for organization: ${organization.name}`);

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
      profile: user.profile,
    },
    token,
    refreshToken,
  };
});

// Register marketplace user (independent registration)
const registerMarketplaceUser = asyncHandler(async (name, email, password, role, profile) => {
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

// Register regular user (Organization Admin only)
const registerUser = asyncHandler(async (name, email, password, role, organizationId, profile) => {
  // Check if user already exists
  const userExists = await User.findOne({ email });
  if (userExists) {
    const error = new Error('User already exists');
    error.statusCode = 400;
    throw error;
  }

  // Check if organization exists
  const organization = await Organization.findById(organizationId);
  if (!organization) {
    const error = new Error('Organization not found');
    error.statusCode = 404;
    throw error;
  }

  // Create user
  const user = await User.create({
    name,
    email,
    password,
    role,
    organizationId,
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

  logger.info(`User created: ${user.email} with role: ${role} for organization: ${organization.name}`);

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
      profile: user.profile,
    },
    token,
    refreshToken,
  };
});

// Login user
const login = asyncHandler(async (email, password) => {
  // Check if user exists
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    const error = new Error('Invalid credentials');
    error.statusCode = 401;
    throw error;
  }

  // Check if password matches
  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    const error = new Error('Invalid credentials');
    error.statusCode = 401;
    throw error;
  }

  // Check if user is active
  if (!user.isActive) {
    const error = new Error('Account is disabled');
    error.statusCode = 401;
    throw error;
  }

  // Update last login
  user.lastLogin = new Date();
  await user.save();

  // Generate tokens
  const token = generateToken({ id: user._id });
  const refreshToken = generateRefreshToken({ id: user._id });

  // Save refresh token to user
  user.refreshToken = refreshToken;
  await user.save();

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
      isMarketplaceUser: user.isMarketplaceUser,
    },
    token,
    refreshToken,
  };
});

// Refresh token
const refreshToken = asyncHandler(async (refreshToken) => {
  // Verify refresh token
  const decoded = verifyToken(refreshToken);
  if (!decoded) {
    const error = new Error('Invalid refresh token');
    error.statusCode = 401;
    throw error;
  }

  // Get user from token
  const user = await User.findById(decoded.id);
  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 401;
    throw error;
  }

  // Check if refresh token matches
  if (user.refreshToken !== refreshToken) {
    const error = new Error('Invalid refresh token');
    error.statusCode = 401;
    throw error;
  }

  // Check if user is active
  if (!user.isActive) {
    const error = new Error('Account is disabled');
    error.statusCode = 401;
    throw error;
  }

  // Generate new tokens
  const token = generateToken({ id: user._id });
  const newRefreshToken = generateRefreshToken({ id: user._id });

  // Save new refresh token to user
  user.refreshToken = newRefreshToken;
  await user.save();

  return {
    token,
    refreshToken: newRefreshToken,
  };
});

// Logout user
const logout = asyncHandler(async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  // Clear refresh token
  user.refreshToken = null;
  await user.save();

  return { success: true };
});

// Forgot password
const forgotPassword = asyncHandler(async (email) => {
  const user = await User.findOne({ email });
  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  // Generate reset token
  const resetToken = user.getResetPasswordToken();
  await user.save();

  // Create reset URL
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

  // Send email
  try {
    await emailService.sendPasswordResetEmail(user.email, user.name, resetUrl);
  } catch (error) {
    logger.error('Failed to send password reset email:', error);
    
    // Clear reset token
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    
    const err = new Error('Email could not be sent');
    err.statusCode = 500;
    throw err;
  }

  return { success: true, message: 'Password reset email sent' };
});

// Reset password
const resetPassword = asyncHandler(async (resetToken, password) => {
  // Hash token
  const resetPasswordToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  // Find user by token
  const user = await User.findOne({
    resetPasswordToken,
    passwordResetExpires: { $gt: Date.now() },
  });

  if (!user) {
    const error = new Error('Invalid or expired token');
    error.statusCode = 400;
    throw error;
  }

  // Set new password
  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  // Generate new tokens
  const token = generateToken({ id: user._id });
  const refreshToken = generateRefreshToken({ id: user._id });

  // Save refresh token to user
  user.refreshToken = refreshToken;
  await user.save();

  // Send password reset confirmation email
  try {
    await emailService.sendPasswordResetConfirmationEmail(user.email, user.name);
  } catch (error) {
    logger.error('Failed to send password reset confirmation email:', error);
  }

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
    },
    token,
    refreshToken,
  };
});

// Change password
const changePassword = asyncHandler(async (userId, currentPassword, newPassword) => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  // Check if current password matches
  const isMatch = await user.matchPassword(currentPassword);
  if (!isMatch) {
    const error = new Error('Current password is incorrect');
    error.statusCode = 401;
    throw error;
  }

  // Set new password
  user.password = newPassword;
  await user.save();

  // Generate new tokens
  const token = generateToken({ id: user._id });
  const refreshToken = generateRefreshToken({ id: user._id });

  // Save refresh token to user
  user.refreshToken = refreshToken;
  await user.save();

  // Send password change confirmation email
  try {
    await emailService.sendPasswordChangeConfirmationEmail(user.email, user.name);
  } catch (error) {
    logger.error('Failed to send password change confirmation email:', error);
  }

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
    },
    token,
    refreshToken,
  };
});

module.exports = {
  createOrganization,
  registerOrgAdmin,
  registerFacilityManager,
  registerMarketplaceUser,
  registerUser,
  login,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
};