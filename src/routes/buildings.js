const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const Building = require('../models/Building');
const User = require('../models/User');
const { createBuildingSchema, updateBuildingSchema } = require('../validators/building');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all buildings
router.get('/', protect, asyncHandler(async (req, res) => {
  const { organizationId } = req.query;
  
  // Build query
  const query = {};
  
  // If not super admin, only show buildings from the same organization
  if (req.user.role !== 'super_admin') {
    query.organizationId = req.user.organizationId;
  } else if (organizationId) {
    query.organizationId = organizationId;
  }
  
  const buildings = await Building.find(query)
    .populate('organizationId', 'name')
    .populate('facilityManagerId', 'name email');
  
  res.status(200).json({
    success: true,
    count: buildings.length,
    data: buildings,
  });
}));

// Get building by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const building = await Building.findById(req.params.id)
    .populate('organizationId', 'name')
    .populate('facilityManagerId', 'name email');
  
  if (!building) {
    res.status(404);
    throw new Error('Building not found');
  }
  
  // Check if user has access to this building
  if (req.user.role !== 'super_admin' && building.organizationId._id.toString() !== req.user.organizationId.toString()) {
    res.status(403);
    throw new Error('Not authorized to access this building');
  }
  
  res.status(200).json({
    success: true,
    data: building,
  });
}));

// Create building
router.post('/', protect, authorize('super_admin', 'org_admin','facility_manager'), validate(createBuildingSchema), asyncHandler(async (req, res) => {
  // Check if facility manager exists and belongs to the same organization
  const facilityManager = await User.findById(req.body.facilityManagerId);
  if (!facilityManager) {
    res.status(404);
    throw new Error('Facility manager not found');
  }
  
  if (facilityManager.organizationId.toString() !== req.body.organizationId) {
    res.status(400);
    throw new Error('Facility manager does not belong to the specified organization');
  }
  
  const building = await Building.create(req.body);
  
  res.status(201).json({
    success: true,
    data: building,
  });
}));

// Update building
router.put('/:id', protect, validate(updateBuildingSchema), asyncHandler(async (req, res) => {
  let building = await Building.findById(req.params.id);
  
  if (!building) {
    res.status(404);
    throw new Error('Building not found');
  }
  
  // Check if user has access to update this building
  if (req.user.role !== 'super_admin' && building.organizationId.toString() !== req.user.organizationId.toString()) {
    res.status(403);
    throw new Error('Not authorized to update this building');
  }
  
  // If facility manager is being updated, check if they exist and belong to the same organization
  if (req.body.facilityManagerId) {
    const facilityManager = await User.findById(req.body.facilityManagerId);
    if (!facilityManager) {
      res.status(404);
      throw new Error('Facility manager not found');
    }
    
    if (facilityManager.organizationId.toString() !== building.organizationId.toString()) {
      res.status(400);
      throw new Error('Facility manager does not belong to the same organization as the building');
    }
  }
  
  building = await Building.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  
  res.status(200).json({
    success: true,
    data: building,
  });
}));

// Delete building
router.delete('/:id', protect, authorize('super_admin', 'org_admin'), asyncHandler(async (req, res) => {
  // 1️⃣ Find the building first
  const building = await Building.findById(req.params.id);

  if (!building) {
    res.status(404);
    throw new Error('Building not found');
  }

  // 2️⃣ Check if user has access to this building
  if (req.user.role !== 'super_admin' && building.organizationId.toString() !== req.user.organizationId.toString()) {
    res.status(403);
    throw new Error('Not authorized to delete this building');
  }

  // 3️⃣ Delete the building
  await building.deleteOne(); // safe in Mongoose 6+, equivalent to old remove()

  // 4️⃣ Respond success
  res.status(200).json({
    success: true,
    message: 'Building deleted successfully',
  });
}));


module.exports = router;