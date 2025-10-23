// src/routes/marketplace.js

const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize } = require('../middleware/auth');
const marketplaceService = require('../services/marketplaceService');
const ExternalTechnicianAvailability = require('../models/ExternalTechnicianAvailability');
const ExternalVendorAvailability = require('../models/ExternalVendorAvailability');

const router = express.Router();

// Get available technicians for external work
router.get('/technicians', protect, asyncHandler(async (req, res) => {
  const { skills, serviceArea, maxDistance } = req.query;
  
  const filters = {};
  
  if (skills) {
    filters.skills = Array.isArray(skills) ? skills : [skills];
  }
  
  if (serviceArea) {
    filters.serviceArea = serviceArea;
  }
  
  if (maxDistance) {
    filters.maxDistance = parseInt(maxDistance);
  }
  
  const technicians = await marketplaceService.getAvailableTechnicians(filters);
  
  res.status(200).json({
    success: true,
    count: technicians.length,
    data: technicians,
  });
}));

// Get available vendors for external contracts
router.get('/vendors', protect, asyncHandler(async (req, res) => {
  const { services, serviceArea, maxDistance } = req.query;
  
  const filters = {};
  
  if (services) {
    filters.services = Array.isArray(services) ? services : [services];
  }
  
  if (serviceArea) {
    filters.serviceArea = serviceArea;
  }
  
  if (maxDistance) {
    filters.maxDistance = parseInt(maxDistance);
  }
  
  const vendors = await marketplaceService.getAvailableVendors(filters);
  
  res.status(200).json({
    success: true,
    count: vendors.length,
    data: vendors,
  });
}));

// Create marketplace assignment for work order
router.post('/assignments/work-order', protect, authorize('super_admin', 'org_admin', 'facility_manager'), asyncHandler(async (req, res) => {
  const { workOrderId, technicianId, proposedRate, notes } = req.body;
  
  // Extract organization ID properly
  let organizationId;
  if (req.user.organizationId && typeof req.user.organizationId === 'object') {
    organizationId = req.user.organizationId._id.toString();
  } else if (req.user.organizationId) {
    organizationId = req.user.organizationId.toString();
  }
  
  const assignment = await marketplaceService.createWorkOrderAssignment(
    workOrderId,
    technicianId,
    organizationId,
    proposedRate,
    notes
  );
  
  res.status(201).json({
    success: true,
    data: assignment,
  });
}));

// Create marketplace assignment for AMC contract
router.post('/assignments/amc-contract', protect, authorize('super_admin', 'org_admin', 'facility_manager'), asyncHandler(async (req, res) => {
  const { contractId, vendorId, proposedRate, notes } = req.body;
  
  // Extract organization ID properly
  let organizationId;
  if (req.user.organizationId && typeof req.user.organizationId === 'object') {
    organizationId = req.user.organizationId._id.toString();
  } else if (req.user.organizationId) {
    organizationId = req.user.organizationId.toString();
  }
  
  const assignment = await marketplaceService.createAMCContractAssignment(
    contractId,
    vendorId,
    organizationId,
    proposedRate,
    notes
  );
  
  res.status(201).json({
    success: true,
    data: assignment,
  });
}));

// Update assignment status
router.put('/assignments/:id/status', protect, asyncHandler(async (req, res) => {
  const { status, agreedRate, rejectionReason } = req.body;
  
  const assignment = await marketplaceService.updateAssignmentStatus(
    req.params.id,
    status,
    agreedRate,
    rejectionReason
  );
  
  res.status(200).json({
    success: true,
    data: assignment,
  });
}));

// Get assignments for hiring organization
router.get('/assignments/hiring', protect, asyncHandler(async (req, res) => {
  const { status } = req.query;
  
  // Extract organization ID properly
  let organizationId;
  if (req.user.organizationId && typeof req.user.organizationId === 'object') {
    organizationId = req.user.organizationId._id.toString();
  } else if (req.user.organizationId) {
    organizationId = req.user.organizationId.toString();
  }
  
  const assignments = await marketplaceService.getHiringOrganizationAssignments(
    organizationId,
    status
  );
  
  res.status(200).json({
    success: true,
    count: assignments.length,
    data: assignments,
  });
}));

// Get assignments for provider organization
router.get('/assignments/provider', protect, asyncHandler(async (req, res) => {
  const { status } = req.query;
  
  // Extract organization ID properly
  let organizationId;
  if (req.user.organizationId && typeof req.user.organizationId === 'object') {
    organizationId = req.user.organizationId._id.toString();
  } else if (req.user.organizationId) {
    organizationId = req.user.organizationId.toString();
  }
  
  const assignments = await marketplaceService.getProviderOrganizationAssignments(
    organizationId,
    status
  );
  
  res.status(200).json({
    success: true,
    count: assignments.length,
    data: assignments,
  });
}));

// Rate and review assignment
router.post('/assignments/:id/review', protect, asyncHandler(async (req, res) => {
  const { rating, review } = req.body;
  
  const assignment = await marketplaceService.rateAndReviewAssignment(
    req.params.id,
    rating,
    review
  );
  
  res.status(200).json({
    success: true,
    data: assignment,
  });
}));

// Register technician for external work
router.post('/technicians/register', protect, authorize('field_technician'), asyncHandler(async (req, res) => {
  // Extract organization ID properly
  let organizationId;
  if (req.user.organizationId && typeof req.user.organizationId === 'object') {
    organizationId = req.user.organizationId._id.toString();
  } else if (req.user.organizationId) {
    organizationId = req.user.organizationId.toString();
  }
  
  const technicianAvailability = await ExternalTechnicianAvailability.create({
    technicianId: req.user._id,
    organizationId,
    ...req.body
  });
  
  res.status(201).json({
    success: true,
    data: technicianAvailability,
  });
}));

// Update technician availability
router.put('/technicians/availability', protect, authorize('field_technician'), asyncHandler(async (req, res) => {
  const technicianAvailability = await ExternalTechnicianAvailability.findOne({
    technicianId: req.user._id
  });
  
  if (!technicianAvailability) {
    return res.status(404).json({
      success: false,
      error: 'Technician availability not found'
    });
  }
  
  Object.assign(technicianAvailability, req.body);
  await technicianAvailability.save();
  
  res.status(200).json({
    success: true,
    data: technicianAvailability,
  });
}));

// Register vendor for external work
router.post('/vendors/register', protect, authorize('vendor'), asyncHandler(async (req, res) => {
  // Extract organization ID properly
  let organizationId;
  if (req.user.organizationId && typeof req.user.organizationId === 'object') {
    organizationId = req.user.organizationId._id.toString();
  } else if (req.user.organizationId) {
    organizationId = req.user.organizationId.toString();
  }
  
  // Get vendor ID from user
  const vendor = await Vendor.findOne({ organizationId });
  
  if (!vendor) {
    return res.status(404).json({
      success: false,
      error: 'Vendor not found for this organization'
    });
  }
  
  const vendorAvailability = await ExternalVendorAvailability.create({
    vendorId: vendor._id,
    organizationId,
    ...req.body
  });
  
  res.status(201).json({
    success: true,
    data: vendorAvailability,
  });
}));

// Update vendor availability
router.put('/vendors/availability', protect, authorize('vendor'), asyncHandler(async (req, res) => {
  // Get vendor ID from user
  const vendor = await Vendor.findOne({ organizationId: req.user.organizationId });
  
  if (!vendor) {
    return res.status(404).json({
      success: false,
      error: 'Vendor not found for this organization'
    });
  }
  
  const vendorAvailability = await ExternalVendorAvailability.findOne({
    vendorId: vendor._id
  });
  
  if (!vendorAvailability) {
    return res.status(404).json({
      success: false,
      error: 'Vendor availability not found'
    });
  }
  
  Object.assign(vendorAvailability, req.body);
  await vendorAvailability.save();
  
  res.status(200).json({
    success: true,
    data: vendorAvailability,
  });
}));

module.exports = router;