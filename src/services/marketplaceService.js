// src/services/marketplaceService.js

const ExternalTechnicianAvailability = require('../models/ExternalTechnicianAvailability');
const ExternalVendorAvailability = require('../models/ExternalVendorAvailability');
const MarketplaceAssignment = require('../models/MarketplaceAssignment');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');

// Get available technicians for external work
const getAvailableTechnicians = asyncHandler(async (filters = {}) => {
  const { skills, serviceArea, maxDistance } = filters;
  
  const query = { isAvailable: true, isActive: true };
  
  if (skills && skills.length > 0) {
    query.skills = { $in: skills };
  }
  
  if (serviceArea) {
    query.serviceArea = { $regex: serviceArea, $options: 'i' };
  }
  
  if (maxDistance) {
    query.maxTravelDistance = { $gte: maxDistance };
  }
  
  const technicians = await ExternalTechnicianAvailability.find(query)
    .populate('technicianId', 'name email profile')
    .populate('organizationId', 'name');
  
  return technicians;
});

// Get available vendors for external contracts
const getAvailableVendors = asyncHandler(async (filters = {}) => {
  const { services, serviceArea, maxDistance } = filters;
  
  const query = { isAvailable: true, isActive: true };
  
  if (services && services.length > 0) {
    query.services = { $in: services };
  }
  
  if (serviceArea) {
    query.serviceArea = { $regex: serviceArea, $options: 'i' };
  }
  
  if (maxDistance) {
    query.maxTravelDistance = { $gte: maxDistance };
  }
  
  const vendors = await ExternalVendorAvailability.find(query)
    .populate('vendorId', 'name contact category')
    .populate('organizationId', 'name');
  
  return vendors;
});

// Create marketplace assignment for work order
const createWorkOrderAssignment = asyncHandler(async (workOrderId, technicianId, hiringOrgId, proposedRate, notes) => {
  // Check if technician is available for external work
  const technicianAvailability = await ExternalTechnicianAvailability.findOne({
    technicianId,
    isAvailable: true,
    isActive: true
  });
  
  if (!technicianAvailability) {
    const error = new Error('Technician is not available for external work');
    error.statusCode = 400;
    throw error;
  }
  
  // Get technician details
  const technician = await User.findById(technicianId);
  
  // Create marketplace assignment
  const assignment = await MarketplaceAssignment.create({
    assignmentType: 'work_order',
    assignedEntityId: workOrderId,
    technicianId,
    hiringOrganizationId: hiringOrgId,
    providerOrganizationId: technician.organizationId,
    proposedRate,
    notes,
    status: 'pending'
  });
  
  return assignment;
});

// Create marketplace assignment for AMC contract
const createAMCContractAssignment = asyncHandler(async (contractId, vendorId, hiringOrgId, proposedRate, notes) => {
  // Check if vendor is available for external work
  const vendorAvailability = await ExternalVendorAvailability.findOne({
    vendorId,
    isAvailable: true,
    isActive: true
  });
  
  if (!vendorAvailability) {
    const error = new Error('Vendor is not available for external work');
    error.statusCode = 400;
    throw error;
  }
  
  // Get vendor details
  const vendor = await Vendor.findById(vendorId);
  
  // Create marketplace assignment
  const assignment = await MarketplaceAssignment.create({
    assignmentType: 'amc_contract',
    assignedEntityId: contractId,
    vendorId,
    hiringOrganizationId: hiringOrgId,
    providerOrganizationId: vendor.organizationId,
    proposedRate,
    notes,
    status: 'pending'
  });
  
  return assignment;
});

// Update assignment status
const updateAssignmentStatus = asyncHandler(async (assignmentId, status, agreedRate, rejectionReason) => {
  const assignment = await MarketplaceAssignment.findById(assignmentId);
  
  if (!assignment) {
    const error = new Error('Assignment not found');
    error.statusCode = 404;
    throw error;
  }
  
  assignment.status = status;
  
  if (agreedRate) {
    assignment.agreedRate = agreedRate;
  }
  
  if (rejectionReason) {
    assignment.rejectionReason = rejectionReason;
  }
  
  await assignment.save();
  
  return assignment;
});

// Get assignments for hiring organization
const getHiringOrganizationAssignments = asyncHandler(async (organizationId, status) => {
  const query = { hiringOrganizationId: organizationId };
  
  if (status) {
    query.status = status;
  }
  
  const assignments = await MarketplaceAssignment.find(query)
    .populate('technicianId', 'name email')
    .populate('vendorId', 'name contact')
    .populate('providerOrganizationId', 'name');
  
  return assignments;
});

// Get assignments for provider organization
const getProviderOrganizationAssignments = asyncHandler(async (organizationId, status) => {
  const query = { providerOrganizationId: organizationId };
  
  if (status) {
    query.status = status;
  }
  
  const assignments = await MarketplaceAssignment.find(query)
    .populate('hiringOrganizationId', 'name')
    .populate({
      path: 'assignedEntityId',
      populate: {
        path: 'buildingId',
        select: 'name'
      }
    });
  
  return assignments;
});

// Rate and review assignment
const rateAndReviewAssignment = asyncHandler(async (assignmentId, rating, review) => {
  const assignment = await MarketplaceAssignment.findById(assignmentId);
  
  if (!assignment) {
    const error = new Error('Assignment not found');
    error.statusCode = 404;
    throw error;
  }
  
  if (assignment.status !== 'completed') {
    const error = new Error('Can only rate completed assignments');
    error.statusCode = 400;
    throw error;
  }
  
  assignment.rating = rating;
  assignment.review = review;
  
  await assignment.save();
  
  // Update technician or vendor rating
  if (assignment.technicianId) {
    // Update technician rating logic here
  } else if (assignment.vendorId) {
    // Update vendor rating logic here
  }
  
  return assignment;
});

module.exports = {
  getAvailableTechnicians,
  getAvailableVendors,
  createWorkOrderAssignment,
  createAMCContractAssignment,
  updateAssignmentStatus,
  getHiringOrganizationAssignments,
  getProviderOrganizationAssignments,
  rateAndReviewAssignment,
};