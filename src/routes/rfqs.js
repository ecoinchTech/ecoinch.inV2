const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const RFQ = require('../models/RFQ');
const Project = require('../models/Project');
const BOQ = require('../models/BOQ');
const Vendor = require('../models/Vendor');
const { createRFQSchema, updateRFQSchema } = require('../validators/rfq');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all RFQs
router.get('/', protect, asyncHandler(async (req, res) => {
  const { projectId, status } = req.query;
  
  // Build query
  const query = {};
  
  // If not super admin, only show RFQs from the same organization
  if (req.user.role !== 'super_admin') {
    query.organizationId = req.user.organizationId;
  }
  
  if (projectId) query.projectId = projectId;
  if (status) query.status = status;
  
  const rfqs = await RFQ.find(query)
    .populate('projectId', 'name')
    .populate('boqId', 'name')
    .populate('vendors', 'name contact');
  
  res.status(200).json({
    success: true,
    count: rfqs.length,
    data: rfqs,
  });
}));

// Get RFQ by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const rfq = await RFQ.findById(req.params.id)
    .populate('projectId', 'name')
    .populate('boqId', 'name')
    .populate('vendors', 'name contact');
  
  if (!rfq) {
    res.status(404);
    throw new Error('RFQ not found');
  }
  
  // Check if user has access to this RFQ
  if (req.user.role !== 'super_admin' && rfq.organizationId.toString() !== req.user.organizationId.toString()) {
    res.status(403);
    throw new Error('Not authorized to access this RFQ');
  }
  
  res.status(200).json({
    success: true,
    data: rfq,
  });
}));

// Create RFQ
router.post('/', protect, authorize('super_admin', 'org_admin', 'interior_designer'), validate(createRFQSchema), asyncHandler(async (req, res) => {
  // Set organization ID from current user if not super admin
  if (req.user.role !== 'super_admin') {
    req.body.organizationId = req.user.organizationId;
  }
  
  // Check if project exists and user has access
  if (req.body.projectId) {
    const project = await Project.findById(req.body.projectId);
    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }
    
    if (req.user.role !== 'super_admin') {
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to create RFQs for this project');
      }
    }
  }
  
  // Check if BOQ exists and user has access
  if (req.body.boqId) {
    const boq = await BOQ.findById(req.body.boqId);
    if (!boq) {
      res.status(404);
      throw new Error('BOQ not found');
    }
    
    if (req.user.role !== 'super_admin') {
      const project = await Project.findById(boq.projectId);
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to create RFQs for this BOQ');
      }
    }
  }
  
  // Check if vendors exist and belong to the same organization
  if (req.body.vendors && req.body.vendors.length > 0) {
    for (const vendorId of req.body.vendors) {
      const vendor = await Vendor.findById(vendorId);
      if (!vendor) {
        res.status(404);
        throw new Error(`Vendor with ID ${vendorId} not found`);
      }
      
      if (req.user.role !== 'super_admin' && vendor.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error(`Vendor ${vendor.name} does not belong to your organization`);
      }
    }
  }
  
  // Set createdBy to current user
  req.body.createdBy = req.user._id;
  
  const rfq = await RFQ.create(req.body);
  
  res.status(201).json({
    success: true,
    data: rfq,
  });
}));

// Update RFQ
router.put('/:id', protect, validate(updateRFQSchema), asyncHandler(async (req, res) => {
  let rfq = await RFQ.findById(req.params.id);
  
  if (!rfq) {
    res.status(404);
    throw new Error('RFQ not found');
  }
  
  // Check if user has access to update this RFQ
  if (req.user.role !== 'super_admin' && rfq.organizationId.toString() !== req.user.organizationId.toString()) {
    res.status(403);
    throw new Error('Not authorized to update this RFQ');
  }
  
  // If vendors are being updated, check if they exist and belong to the same organization
  if (req.body.vendors && req.body.vendors.length > 0) {
    for (const vendorId of req.body.vendors) {
      const vendor = await Vendor.findById(vendorId);
      if (!vendor) {
        res.status(404);
        throw new Error(`Vendor with ID ${vendorId} not found`);
      }
      
      if (req.user.role !== 'super_admin' && vendor.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error(`Vendor ${vendor.name} does not belong to your organization`);
      }
    }
  }
  
  rfq = await RFQ.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  
  res.status(200).json({
    success: true,
    data: rfq,
  });
}));

// Delete RFQ
router.delete('/:id', protect, authorize('super_admin', 'org_admin', 'interior_designer'), asyncHandler(async (req, res) => {
  const rfq = await RFQ.findById(req.params.id);
  
  if (!rfq) {
    res.status(404);
    throw new Error('RFQ not found');
  }
  
  // Check if user has access to delete this RFQ
  if (req.user.role !== 'super_admin' && rfq.organizationId.toString() !== req.user.organizationId.toString()) {
    res.status(403);
    throw new Error('Not authorized to delete this RFQ');
  }
  
  await rfq.remove();
  
  res.status(200).json({
    success: true,
    message: 'RFQ deleted successfully',
  });
}));

module.exports = router;