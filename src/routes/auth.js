// src/routes/auth.js

const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize } = require('../middleware/auth');
const authController = require('../controllers/auth');
const validate = require('../middleware/validate');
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

const router = express.Router();

// Create organization (Super Admin only)
router.post('/organizations', 
  protect, 
  authorize('super_admin'), 
  validate(createOrganizationSchema), 
  authController.createOrganization
);

// Register Organization Admin (Super Admin only)
router.post('/register/org-admin', 
  protect, 
  authorize('super_admin'), 
  validate(createOrgAdminSchema), 
  authController.registerOrgAdmin
);

// Register Facility Manager (Organization Admin only)
router.post('/register/facility-manager', 
  protect, 
  authorize('org_admin'), 
  validate(createFacilityManagerSchema), 
  authController.registerFacilityManager
);

// Register marketplace user (independent registration)
router.post('/register/marketplace', 
  validate(registerMarketplaceUserSchema), 
  authController.registerMarketplaceUser
);

// Universal registration (supports both organization-based and marketplace)
router.post('/register', 
  validate(registerUserSchema), 
  authController.register
);

// Login user
router.post('/login', 
  validate(loginSchema), 
  authController.login
);

// Refresh token
router.post('/refresh-token', 
  validate(refreshTokenSchema), 
  authController.refreshToken
);

// Logout user
router.post('/logout', 
  protect, 
  authController.logout
);

// Forgot password
router.post('/forgot-password', 
  validate(forgotPasswordSchema), 
  authController.forgotPassword
);

// Reset password
router.post('/reset-password/:resetToken', 
  validate(resetPasswordSchema), 
  authController.resetPassword
);

// Change password
router.post('/change-password', 
  protect, 
  authController.changePassword
);

module.exports = router;