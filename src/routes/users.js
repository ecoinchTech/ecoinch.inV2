
// src/routes/users.js

const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, canAccessRole } = require('../middleware/auth');
const User = require('../models/User');
const { updateUserSchema, changePasswordSchema } = require('../validators/user');
const validate = require('../middleware/validate');
const mongoose = require('mongoose');

const router = express.Router();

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

// src/routes/users.js (Updated - only the relevant parts)

// Get users by role - accessible based on role hierarchy
router.get('/role/:role', protect, asyncHandler(async (req, res) => {
  const { role } = req.params;
  const { includeMarketplace } = req.query;
  
  // Check if role is valid
  if (!Object.keys(ROLE_HIERARCHY).includes(role)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid role specified'
    });
  }
  
  // Check if user can access this role
  if (!canAccessRole(req.user.role, role)) {
    return res.status(403).json({
      success: false,
      error: `User role ${req.user.role} is not authorized to access users with role ${role}`
    });
  }
  
  console.log('Searching for users with role:', role);
  console.log('Current user role:', req.user.role);
  
  // Extract the organization ID properly
  let userOrgId;
  if (req.user.organizationId && typeof req.user.organizationId === 'object') {
    userOrgId = req.user.organizationId._id.toString();
  } else if (req.user.organizationId) {
    userOrgId = req.user.organizationId.toString();
  } else {
    return res.status(400).json({
      success: false,
      error: 'User organization ID not found'
    });
  }
  
  console.log('Current user organizationId:', userOrgId);
  
  // First, let's see if there are any users with this role at all
  const allUsersWithRole = await User.find({ role })
    .select('-password -passwordResetToken -passwordResetExpires -refreshToken')
    .populate('organizationId', 'name');
  
  console.log('Total users with role', role, ':', allUsersWithRole.length);
  
  // If no users found with this role, return empty result
  if (allUsersWithRole.length === 0) {
    return res.status(200).json({
      success: true,
      count: 0,
      data: [],
      message: `No users found with role: ${role}`
    });
  }
  
  // If user is super admin, return all users with this role
  if (req.user.role === 'super_admin') {
    return res.status(200).json({
      success: true,
      count: allUsersWithRole.length,
      data: allUsersWithRole
    });
  }
  
  // For other roles, filter by organization
  let users = [];
  
  // If includeMarketplace is true, include users from other organizations who are available for marketplace work
  if (includeMarketplace === 'true' && (role === 'field_technician' || role === 'vendor')) {
    // Get users from the same organization
    const orgUsers = allUsersWithRole.filter(user => {
      let userOrgId;
      
      // Extract organization ID from user
      if (user.organizationId && typeof user.organizationId === 'object') {
        userOrgId = user.organizationId._id.toString();
      } else if (user.organizationId) {
        userOrgId = user.organizationId.toString();
      }
      
      return userOrgId === userOrgId;
    });
    
    // Get users available for marketplace work
    let marketplaceUsers = [];
    
    if (role === 'field_technician') {
      const ExternalTechnicianAvailability = require('../models/ExternalTechnicianAvailability');
      const availableTechnicians = await ExternalTechnicianAvailability.find({
        isAvailable: true,
        isActive: true
      }).populate('technicianId', '-password -passwordResetToken -passwordResetExpires -refreshToken')
        .populate('organizationId', 'name');
      
      marketplaceUsers = availableTechnicians.map(tech => ({
        ...tech.technicianId.toObject(),
        organizationId: tech.organizationId,
        hourlyRate: tech.hourlyRate,
        skills: tech.skills,
        serviceArea: tech.serviceArea,
        isMarketplace: true
      }));
    } else if (role === 'vendor') {
      const ExternalVendorAvailability = require('../models/ExternalVendorAvailability');
      const availableVendors = await ExternalVendorAvailability.find({
        isAvailable: true,
        isActive: true
      }).populate('vendorId', '-password -passwordResetToken -passwordResetExpires -refreshToken')
        .populate('organizationId', 'name');
      
      marketplaceUsers = availableVendors.map(vendor => ({
        ...vendor.vendorId.toObject(),
        organizationId: vendor.organizationId,
        services: vendor.services,
        serviceArea: vendor.serviceArea,
        isMarketplace: true
      }));
    }
    
    // Combine organization users and marketplace users
    users = [...orgUsers, ...marketplaceUsers];
  } else {
    // Filter users by organization only
    users = allUsersWithRole.filter(user => {
      let userOrgId;
      
      // Extract organization ID from user
      if (user.organizationId && typeof user.organizationId === 'object') {
        userOrgId = user.organizationId._id.toString();
      } else if (user.organizationId) {
        userOrgId = user.organizationId.toString();
      }
      
      return userOrgId === userOrgId;
    });
  }
  
  console.log('Users found after filtering:', users.length);
  
  // If still no users found, return empty result with more info
  if (users.length === 0) {
    // Log some sample organization IDs from the found users for debugging
    const sampleOrgIds = allUsersWithRole.slice(0, 3).map(user => {
      let userOrgId;
      if (user.organizationId && typeof user.organizationId === 'object') {
        userOrgId = user.organizationId._id.toString();
      } else if (user.organizationId) {
        userOrgId = user.organizationId.toString();
      }
      
      return {
        userName: user.name,
        userOrgId,
        userOrgIdType: typeof user.organizationId
      };
    });
    
    console.log('Sample organization IDs from users:', sampleOrgIds);
    console.log('Current user organizationId:', userOrgId, 'Type:', typeof userOrgId);
    
    return res.status(200).json({
      success: true,
      count: 0,
      data: [],
      message: `No users found with role ${role} in your organization`,
      debug: {
        currentUserOrgId: userOrgId,
        sampleOrgIds
      }
    });
  }
  
  res.status(200).json({
    success: true,
    count: users.length,
    data: users
  });
}));


// Get all users (for debugging)
router.get('/debug/all', protect, asyncHandler(async (req, res) => {
const users = await User.find({})
.select('-password -passwordResetToken -passwordResetExpires -refreshToken')
.populate('organizationId', 'name');

// Group by role
const usersByRole = {};
users.forEach(user => {
if (!usersByRole[user.role]) {
usersByRole[user.role] = [];
}

let userOrgId;
if (user.organizationId && typeof user.organizationId === 'object') {
userOrgId = user.organizationId._id.toString();
} else if (user.organizationId) {
userOrgId = user.organizationId.toString();
}

usersByRole[user.role].push({
id: user._id,
name: user.name,
email: user.email,
role: user.role,
organizationId: userOrgId,
organizationName: user.organizationId?.name
});
});

res.status(200).json({
success: true,
count: users.length,
data: usersByRole,
});
}));

// Get current user info (for debugging)
router.get('/debug/me', protect, asyncHandler(async (req, res) => {
const user = await User.findById(req.user._id)
.select('-password -passwordResetToken -passwordResetExpires -refreshToken')
.populate('organizationId', 'name');

let userOrgId;
if (user.organizationId && typeof user.organizationId === 'object') {
userOrgId = user.organizationId._id.toString();
} else if (user.organizationId) {
userOrgId = user.organizationId.toString();
}

res.status(200).json({
success: true,
data: {
id: user._id,
name: user.name,
email: user.email,
role: user.role,
organizationId: userOrgId,
organizationName: user.organizationId?.name,
organizationIdType: typeof user.organizationId,
organizationIdString: userOrgId
},
});
}));

// Get user by ID - accessible based on role hierarchy
router.get('/:id', protect, asyncHandler(async (req, res) => {
const user = await User.findById(req.params.id)
.select('-password -passwordResetToken -passwordResetExpires -refreshToken')
.populate('organizationId', 'name');

if (!user) {
return res.status(404).json({
success: false,
error: 'User not found'
});
}

// Check if user can access this user's role
if (!canAccessRole(req.user.role, user.role)) {
return res.status(403).json({
success: false,
error: `User role ${req.user.role} is not authorized to access user with role ${user.role}`
});
}

// Extract organization IDs for comparison
let userOrgId;
if (user.organizationId && typeof user.organizationId === 'object') {
userOrgId = user.organizationId._id.toString();
} else if (user.organizationId) {
userOrgId = user.organizationId.toString();
}

let currentUserOrgId;
if (req.user.organizationId && typeof req.user.organizationId === 'object') {
currentUserOrgId = req.user.organizationId._id.toString();
} else if (req.user.organizationId) {
currentUserOrgId = req.user.organizationId.toString();
}

// If not super admin, check if user belongs to the same organization
if (req.user.role !== 'super_admin' && userOrgId !== currentUserOrgId) {
return res.status(403).json({
success: false,
error: 'Not authorized to access this user'
});
}

res.status(200).json({
success: true,
data: user,
});
}));

// Get current user profile
router.get('/profile/me', protect, asyncHandler(async (req, res) => {
const user = await User.findById(req.user._id)
.select('-password -passwordResetToken -passwordResetExpires -refreshToken')
.populate('organizationId', 'name');

res.status(200).json({
success: true,
data: user,
});
}));

// Update current user profile
router.put('/profile/me', protect, validate(updateUserSchema), asyncHandler(async (req, res) => {
// Users cannot change their own role
if (req.body.role) {
return res.status(403).json({
success: false,
error: 'Not authorized to change your own role'
});
}

const user = await User.findByIdAndUpdate(
req.user._id,
req.body,
{
new: true,
runValidators: true,
}
).select('-password -passwordResetToken -passwordResetExpires -refreshToken')
.populate('organizationId', 'name');

res.status(200).json({
success: true,
data: user,
});
}));

// Update user by ID - accessible based on role hierarchy
router.put('/:id', protect, validate(updateUserSchema), asyncHandler(async (req, res) => {
const targetUser = await User.findById(req.params.id);

if (!targetUser) {
return res.status(404).json({
success: false,
error: 'User not found'
});
}

// Check if user can access this user's role
if (!canAccessRole(req.user.role, targetUser.role)) {
return res.status(403).json({
success: false,
error: `User role ${req.user.role} is not authorized to update user with role ${targetUser.role}`
});
}

// Extract organization IDs for comparison
let targetUserOrgId;
if (targetUser.organizationId && typeof targetUser.organizationId === 'object') {
targetUserOrgId = targetUser.organizationId._id.toString();
} else if (targetUser.organizationId) {
targetUserOrgId = targetUser.organizationId.toString();
}

let currentUserOrgId;
if (req.user.organizationId && typeof req.user.organizationId === 'object') {
currentUserOrgId = req.user.organizationId._id.toString();
} else if (req.user.organizationId) {
currentUserOrgId = req.user.organizationId.toString();
}

// If not super admin, check if user belongs to the same organization
if (req.user.role !== 'super_admin' && targetUserOrgId !== currentUserOrgId) {
return res.status(403).json({
success: false,
error: 'Not authorized to update this user'
});
}

// Only super admin and org admin can change roles
if (req.body.role && req.user.role !== 'super_admin' && req.user.role !== 'org_admin') {
return res.status(403).json({
success: false,
error: 'Not authorized to change user role'
});
}

// Check if the new role is accessible
if (req.body.role && !canAccessRole(req.user.role, req.body.role)) {
return res.status(403).json({
success: false,
error: `User role ${req.user.role} is not authorized to assign role ${req.body.role}`
});
}

const updatedUser = await User.findByIdAndUpdate(
req.params.id,
req.body,
{
new: true,
runValidators: true,
}
).select('-password -passwordResetToken -passwordResetExpires -refreshToken')
.populate('organizationId', 'name');

res.status(200).json({
success: true,
data: updatedUser,
});
}));

// Delete user by ID - accessible based on role hierarchy
router.delete('/:id', protect, asyncHandler(async (req, res) => {
const targetUser = await User.findById(req.params.id);

if (!targetUser) {
return res.status(404).json({
success: false,
error: 'User not found'
});
}

// Cannot delete self
if (req.user._id.toString() === targetUser._id.toString()) {
return res.status(400).json({
success: false,
error: 'Cannot delete your own account'
});
}

// Check if user can access this user's role
if (!canAccessRole(req.user.role, targetUser.role)) {
return res.status(403).json({
success: false,
error: `User role ${req.user.role} is not authorized to delete user with role ${targetUser.role}`
});
}

// Extract organization IDs for comparison
let targetUserOrgId;
if (targetUser.organizationId && typeof targetUser.organizationId === 'object') {
targetUserOrgId = targetUser.organizationId._id.toString();
} else if (targetUser.organizationId) {
targetUserOrgId = targetUser.organizationId.toString();
}

let currentUserOrgId;
if (req.user.organizationId && typeof req.user.organizationId === 'object') {
currentUserOrgId = req.user.organizationId._id.toString();
} else if (req.user.organizationId) {
currentUserOrgId = req.user.organizationId.toString();
}

// If not super admin, check if user belongs to the same organization
if (req.user.role !== 'super_admin' && targetUserOrgId !== currentUserOrgId) {
return res.status(403).json({
success: false,
error: 'Not authorized to delete this user'
});
}

await User.findByIdAndDelete(req.params.id);

res.status(200).json({
success: true,
message: 'User deleted successfully'
});
}));

// Change password
router.post('/change-password', protect, validate(changePasswordSchema), asyncHandler(async (req, res) => {
const { currentPassword, newPassword } = req.body;
const authService = require('../services/authService');
const result = await authService.changePassword(req.user._id, currentPassword, newPassword);

res.status(200).json({
success: true,
data: result,
});
}));

module.exports = router;