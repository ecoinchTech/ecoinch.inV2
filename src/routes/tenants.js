const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const Tenant = require('../models/Tenant');
const Building = require('../models/Building');
const { createTenantSchema, updateTenantSchema } = require('../validators/tenant');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all tenants
router.get('/', protect, asyncHandler(async (req, res) => {
  const { buildingId } = req.query;
  
  // Build query
  const query = {};
  
  // If not super admin, only show tenants from the same organization
  if (req.user.role !== 'super_admin') {
    const buildings = await Building.find({ organizationId: req.user.organizationId });
    const buildingIds = buildings.map(b => b._id);
    query.buildingId = { $in: buildingIds };
  }
  
  if (buildingId) query.buildingId = buildingId;
  
  const tenants = await Tenant.find(query).populate('buildingId', 'name');
  
  res.status(200).json({
    success: true,
    count: tenants.length,
    data: tenants,
  });
}));

// Get tenant by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const tenant = await Tenant.findById(req.params.id).populate('buildingId', 'name address');
  
  if (!tenant) {
    res.status(404);
    throw new Error('Tenant not found');
  }
  
  // Check if user has access to this tenant
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(tenant.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to access this tenant');
    }
  }
  
  res.status(200).json({
    success: true,
    data: tenant,
  });
}));

// Create tenant
router.post('/', protect, authorize('super_admin', 'org_admin', 'facility_manager'), validate(createTenantSchema), asyncHandler(async (req, res) => {
  // Check if building exists and user has access
  const building = await Building.findById(req.body.buildingId);
  if (!building) {
    res.status(404);
    throw new Error('Building not found');
  }
  
  if (req.user.role !== 'super_admin' && building.organizationId.toString() !== req.user.organizationId.toString()) {
    res.status(403);
    throw new Error('Not authorized to create tenants for this building');
  }
  
  const tenant = await Tenant.create(req.body);
  
  res.status(201).json({
    success: true,
    data: tenant,
  });
}));

// Update tenant
router.put('/:id', protect, validate(updateTenantSchema), asyncHandler(async (req, res) => {
  let tenant = await Tenant.findById(req.params.id);
  
  if (!tenant) {
    res.status(404);
    throw new Error('Tenant not found');
  }
  
  // Check if user has access to update this tenant
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(tenant.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this tenant');
    }
  }
  
  tenant = await Tenant.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  
  res.status(200).json({
    success: true,
    data: tenant,
  });
}));

// Delete tenant
router.delete('/:id', protect, authorize('super_admin', 'org_admin', 'facility_manager'), asyncHandler(async (req, res) => {
  const tenant = await Tenant.findById(req.params.id);
  
  if (!tenant) {
    res.status(404);
    throw new Error('Tenant not found');
  }
  
  // Check if user has access to delete this tenant
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(tenant.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this tenant');
    }
  }
  
  await tenant.remove();
  
  res.status(200).json({
    success: true,
    message: 'Tenant deleted successfully',
  });
}));

module.exports = router;