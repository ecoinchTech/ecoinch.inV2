// src/routes/amcContracts.js (Updated)

const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const AMCContract = require('../models/AMCContract');
const Building = require('../models/Building');
const Vendor = require('../models/Vendor');
const MarketplaceAssignment = require('../models/MarketplaceAssignment');
const { createAMCContractSchema, updateAMCContractSchema } = require('../validators/amcContract');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all AMC contracts
router.get('/', protect, asyncHandler(async (req, res) => {
  const { buildingId, vendorId, status } = req.query;

  // Build query
  const query = {};

  // If not super admin, only show contracts from the same organization
  if (req.user.role !== 'super_admin') {
    const buildings = await Building.find({ organizationId: req.user.organizationId });
    const buildingIds = buildings.map(b => b._id);
    query.buildingId = { $in: buildingIds };
  }

  if (buildingId) query.buildingId = buildingId;
  if (vendorId) query.vendorId = vendorId;
  if (status) query.status = status;

  const contracts = await AMCContract.find(query)
    .populate('buildingId', 'name')
    .populate('vendorId', 'name contact');

  res.status(200).json({
    success: true,
    count: contracts.length,
    data: contracts,
  });
}));

// Get AMC contract by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const contract = await AMCContract.findById(req.params.id)
    .populate('buildingId', 'name address')
    .populate('vendorId', 'name contact');

  if (!contract) {
    res.status(404);
    throw new Error('AMC contract not found');
  }

  // Check if user has access to this contract
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(contract.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to access this contract');
    }
  }

  res.status(200).json({
    success: true,
    data: contract,
  });
}));

// Create AMC contract
router.post('/', protect, authorize('super_admin', 'org_admin', 'facility_manager'), validate(createAMCContractSchema), asyncHandler(async (req, res) => {
  try {
    const { title, description, startDate, endDate, vendorId, buildingId, slaTerms, value } = req.body;
    
    // Check if building exists and user has access
    const building = await Building.findById(buildingId);
    if (!building) {
      return res.status(404).json({
        success: false,
        error: 'Building not found'
      });
    }
    
    // Check if user has access to this building
    if (req.user.role !== 'super_admin') {
      let buildingOrgId;
      if (building.organizationId && typeof building.organizationId === 'object') {
        buildingOrgId = building.organizationId.toString();
      } else {
        buildingOrgId = building.organizationId.toString();
      }
      
      let currentUserOrgId;
      if (req.user.organizationId && typeof req.user.organizationId === 'object') {
        currentUserOrgId = req.user.organizationId.toString();
      } else {
        currentUserOrgId = req.user.organizationId.toString();
      }
      
      if (buildingOrgId !== currentUserOrgId) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to create contracts for this building'
        });
      }
    }
    
    // Check if vendor exists
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({
        success: console.log("Vendor not found with ID: " + vendorId),
        error: 'Vendor not found'
      });
    }
    
    // Extract organization IDs for comparison
    let buildingOrgId;
    if (building.organizationId && typeof building.organizationId === 'object') {
      buildingOrgId = building.organizationId.toString();
    } else {
      buildingOrgId = building.organizationId.toString();
    }
    
    let vendorOrgId;
    if (vendor.organizationId && typeof vendor.organizationId === 'object') {
      vendorOrgId = vendor.organizationId.toString();
    } else {
      vendorOrgId = vendor.organizationId.toString();
    }
    
    let currentUserOrgId;
    if (req.user.organizationId && typeof req.user.organizationId === 'object') {
      currentUserOrgId = req.user.organizationId.toString();
    } else {
      currentUserOrgId = req.user.organizationId.toString();
    }
    
    // Check if vendor belongs to the same organization
    if (req.user.role !== 'super_admin' && vendorOrgId !== currentUserOrgId) {
      // Check if this is a marketplace assignment
      const marketplaceAssignment = await MarketplaceAssignment.findOne({
        assignmentType: 'amc_contract',
        assignedEntityId: null, // Will be set after contract creation
        vendorId: vendorId,
        hiringOrganizationId: currentUserOrgId,
        providerOrganizationId: vendorOrgId,
        status: 'accepted'
      });
      
      if (!marketplaceAssignment) {
        return res.status(403).json({
          success: false,
          error: 'Vendor does not belong to your organization and no marketplace assignment exists'
        });
      }
    }
    
    // Create AMC contract
    const contract = await AMCContract.create({
      title,
      description,
      startDate,
      endDate,
      vendorId,
      buildingId,
      slaTerms,
      value,
    });
    
    // If this is a marketplace assignment, update the assignment with the contract ID
    if (req.user.role !== 'super_admin' && vendorOrgId !== currentUserOrgId) {
      const marketplaceAssignment = await MarketplaceAssignment.findOne({
        assignmentType: 'amc_contract',
        vendorId,
        hiringOrganizationId: currentUserOrgId,
        providerOrganizationId: vendorOrgId,
        status: 'accepted'
      });
      
      if (marketplaceAssignment) {
        marketplaceAssignment.assignedEntityId = contract._id;
        await marketplaceAssignment.save();
      }
    }
    
    res.status(201).json({
      success: true,
      data: contract,
    });
  } catch (error) {
    console.error('Error creating AMC contract:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }

}));

// Update AMC contract
router.put('/:id', protect, validate(updateAMCContractSchema), asyncHandler(async (req, res) => {
  let contract = await AMCContract.findById(req.params.id);

  if (!contract) {
    res.status(404);
    throw new Error('AMC contract not found');
  }

  // Check if user has access to update this contract
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(contract.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this contract');
    }
  }

  contract = await AMCContract.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    data: contract,
  });
}));

// Delete AMC contract
router.delete('/:id', protect, authorize('super_admin', 'org_admin', 'facility_manager'), asyncHandler(async (req, res) => {
  const contract = await AMCContract.findById(req.params.id);

  if (!contract) {
    res.status(404);
    throw new Error('AMC contract not found');
  }

  // Check if user has access to delete this contract
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(contract.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this contract');
    }
  }

  await contract.remove();

  res.status(200).json({
    success: true,
    message: 'AMC contract deleted successfully',
  });
}));

module.exports = router;