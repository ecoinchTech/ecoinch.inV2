// src/middleware/auth.js

const { verifyToken } = require('../config/jwt');
const User = require('../models/User');
const asyncHandler = require('express-async-handler');

// Role hierarchy - higher number means higher privilege
const ROLE_HIERARCHY = {
  'field_technician': 1,
  'interior_designer': 2,
  'green_building_consultant': 3,
  'finance_manager': 4,
  'vendor': 5,
  'facility_manager': 6,
  'org_admin': 7,
  'super_admin': 8
};

// Protect routes - JWT Authentication
const protect = asyncHandler(async (req, res, next) => {
  let token;

  // Get token from header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  // Check if token exists
  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Not authorized, no token'
    });
  }

  // Verify token
  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({
      success: false,
      error: 'Not authorized, token failed'
    });
  }

  // Get user from token
  const user = await User.findById(decoded.id).select('-password');
  if (!user) {
    return res.status(401).json({
      success: false,
      error: 'Not authorized, user not found'
    });
  }

  // Check if user is active
  if (!user.isActive) {
    return res.status(401).json({
      success: false,
      error: 'Account is disabled'
    });
  }

  req.user = user;
  next();
});

// Role-based authorization
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `User role ${req.user.role} is not authorized to access this route`
      });
    }
    next();
  };
};


// src/middleware/auth.js

// Check if this function exists and is updated
const canAccessRole = (userRole, targetRole) => {
  // Super admin can access everyone
  if (userRole === 'super_admin') {
    return true;
  }
  
  // No one can access super admin except super admin themselves
  if (targetRole === 'super_admin') {
    return false;
  }
  
  // Org admin can access everyone except super admin
  if (userRole === 'org_admin') {
    return true;
  }
  
  // Facility manager can create users with lower or equal privilege
  if (userRole === 'facility_manager') {
    return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[targetRole];
  }
  
  // Other roles can only access users with equal or lower privilege
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[targetRole];
};

// Role-based access check
const roleAccess = (targetRole) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized'
      });
    }

    if (!canAccessRole(req.user.role, targetRole)) {
      return res.status(403).json({
        success: false,
        error: `User role ${req.user.role} is not authorized to access users with role ${targetRole}`
      });
    }
    next();
  };
};

// Organization access check
const organizationAccess = asyncHandler(async (req, res, next) => {
  // If user is super admin, allow access
  if (req.user.role === 'super_admin') {
    return next();
  }

  // Check if user has access to the organization
  if (req.user.organizationId && req.params.organizationId) {
    if (req.user.organizationId.toString() !== req.params.organizationId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this organization'
      });
    }
  }
  
  if (req.user.organizationId && req.body.organizationId) {
    if (req.user.organizationId.toString() !== req.body.organizationId) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this organization'
      });
    }
  }
  
  next();
});

// Marketplace access check
const marketplaceAccess = asyncHandler(async (req, res, next) => {
  // Super admin and org_admin can access marketplace
  if (req.user.role === 'super_admin' || req.user.role === 'org_admin') {
    return next();
  }
  
  // Marketplace users can access their own data
  if (req.user.isMarketplaceUser) {
    return next();
  }
  
  return res.status(403).json({
    success: false,
    error: 'Not authorized to access marketplace'
  });
});

module.exports = {
  protect,
  authorize,
  roleAccess,
  organizationAccess,
  marketplaceAccess,
  canAccessRole,
  ROLE_HIERARCHY
};