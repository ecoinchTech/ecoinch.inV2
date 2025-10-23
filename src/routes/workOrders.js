// src/routes/workOrders.js (Updated)

const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const WorkOrder = require('../models/WorkOrder');
const Building = require('../models/Building');
const User = require('../models/User');
const AMCContract = require('../models/AMCContract');
const InventoryItem = require('../models/InventoryItem');
const MarketplaceAssignment = require('../models/MarketplaceAssignment');
const { createWorkOrderSchema, updateWorkOrderSchema, addPhotoSchema, addPartsUsedSchema } = require('../validators/workOrder');
const validate = require('../middleware/validate');
const notificationService = require('../services/notificationService');

const router = express.Router();

// Get all work orders
router.get('/', protect, asyncHandler(async (req, res) => {
  const { buildingId, assignedTo, status } = req.query;
  
  // Build query
  const query = {};
  
  // If not super admin, only show work orders from the same organization
  if (req.user.role !== 'super_admin') {
    const buildings = await Building.find({ organizationId: req.user.organizationId });
    const buildingIds = buildings.map(b => b._id);
    query.buildingId = { $in: buildingIds };
  }
  
  if (buildingId) query.buildingId = buildingId;
  if (assignedTo) query.assignedTo = assignedTo;
  if (status) query.status = status;
  
  const workOrders = await WorkOrder.find(query)
    .populate('buildingId', 'name')
    .populate('assignedTo', 'name email')
    .populate('assignedBy', 'name email')
    .populate('amcContractId', 'title');
  
  res.status(200).json({
    success: true,
    count: workOrders.length,
    data: workOrders,
  });
}));

// Get work order by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const workOrder = await WorkOrder.findById(req.params.id)
    .populate('buildingId', 'name address')
    .populate('assignedTo', 'name email')
    .populate('assignedBy', 'name email')
    .populate('amcContractId', 'title')
    .populate('partsUsed.inventoryItemId', 'name unit')
    .populate('statusHistory.updatedBy', 'name email');
  
  if (!workOrder) {
    res.status(404);
    throw new Error('Work order not found');
  }
  
  // Check if user has access to this work order
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(workOrder.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to access this work order');
    }
  }
  
  res.status(200).json({
    success: true,
    data: workOrder,
  });
}));

// src/routes/workOrders.js (Updated createWorkOrder function)

// Create work order
router.post('/', protect, authorize('super_admin', 'org_admin', 'facility_manager'), validate(createWorkOrderSchema), asyncHandler(async (req, res) => {
  try {
    const { title, description, buildingId, assignedTo, priority, category, estimatedDuration, scheduledDate, amcContractId, location, tags, status } = req.body;
    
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
          error: 'Not authorized to create work orders for this building'
        });
      }
    }
    
    // Check if assigned user exists
    if (assignedTo) {
      const assignedUser = await User.findById(assignedTo);
      if (!assignedUser) {
        return res.status(404).json({
          success: false,
          error: 'Assigned user not found'
        });
      }
      
      // Extract organization IDs for comparison
      let assignedUserOrgId;
      if (assignedUser.organizationId && typeof assignedUser.organizationId === 'object') {
        assignedUserOrgId = assignedUser.organizationId.toString();
      } else {
        assignedUserOrgId = assignedUser.organizationId.toString();
      }
      
      let currentUserOrgId;
      if (req.user.organizationId && typeof req.user.organizationId === 'object') {
        // For marketplace users, organizationId will be null
        currentUserOrgId = req.user.organizationId ? req.user.organizationId.toString() : null;
      } else {
        currentUserOrgId = req.user.organizationId.toString();
      }
      
      // Check if assigned user belongs to the same organization
      if (assignedUserOrgId !== currentUserOrgId && !assignedUser.isMarketplaceUser) {
        // Check if this is a marketplace assignment
        const marketplaceAssignment = await MarketplaceAssignment.findOne({
          assignmentType: 'work_order',
          assignedEntityId: null, // Will be set after work order creation
          technicianId: assignedTo,
          hiringOrganizationId: currentUserOrgId,
          providerOrganizationId: assignedUserOrgId,
          status: 'accepted'
        });
        
        if (!marketplaceAssignment) {
          return res.status(403).json({
            success: false,
            error: 'Assigned user does not belong to your organization and no marketplace assignment exists'
          });
        }
      }
    }
    
    // Check if AMC contract exists and belongs to the same building
    if (amcContractId) {
      const amcContract = await AMCContract.findById(amcContractId);
      if (!amcContract) {
        return res.status(404).json({
          success: false,
          error: 'AMC contract not found'
        });
      }
      
      if (amcContract.buildingId.toString() !== buildingId) {
        return res.status(400).json({
          success: false,
          error: 'AMC contract does not belong to this building'
        });
      }
    }
    
    // Set assignedBy to current user
    req.body.assignedBy = req.user._id;
    
    // Create work order
    const workOrder = await WorkOrder.create(req.body);
    
    // If this is a marketplace assignment, update the assignment with the work order ID
    if (assignedUserOrgId !== currentUserOrgId && !assignedUser.isMarketplaceUser) {
      const marketplaceAssignment = await MarketplaceAssignment.findOne({
        assignmentType: 'work_order',
        technicianId: assignedTo,
        hiringOrganizationId: currentUserOrgId,
        providerOrganizationId: assignedUserOrgId,
        status: 'accepted'
      });
      
      if (marketplaceAssignment) {
        marketplaceAssignment.assignedEntityId = workOrder._id;
        await marketplaceAssignment.save();
      }
    }
    
    // Send notification if assigned to someone
    if (req.body.assignedTo) {
      await notificationService.sendWorkOrderAssignmentNotification(workOrder._id);
    }
    
    res.status(201).json({
      success: true,
      data: workOrder,
    });
  } catch (error) {
    console.error('Error creating work order:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}));

// Update work order
router.put('/:id', protect, validate(updateWorkOrderSchema), asyncHandler(async (req, res) => {
  let workOrder = await WorkOrder.findById(req.params.id);
  
  if (!workOrder) {
    res.status(404);
    throw new Error('Work order not found');
  }
  
  // Check if user has access to update this work order
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(workOrder.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this work order');
    }
  }
  
  // If assigned user is being updated, check if they exist
  if (req.body.assignedTo) {
    const assignedUser = await User.findById(req.body.assignedTo);
    if (!assignedUser) {
      res.status(404);
      throw new Error('Assigned user not found');
    }
    
    // Extract organization IDs for comparison
    let buildingOrgId;
    if (building.organizationId && typeof building.organizationId === 'object') {
      buildingOrgId = building.organizationId._id.toString();
    } else if (building.organizationId) {
      buildingOrgId = building.organizationId.toString();
    }
    
    let currentUserOrgId;
    if (req.user.organizationId && typeof req.user.organizationId === 'object') {
      currentUserOrgId = req.user.organizationId._id.toString();
    } else if (req.user.organizationId) {
      currentUserOrgId = req.user.organizationId.toString();
    }
    
    let assignedUserOrgId;
    if (assignedUser.organizationId && typeof assignedUser.organizationId === 'object') {
      assignedUserOrgId = assignedUser.organizationId._id.toString();
    } else if (assignedUser.organizationId) {
      assignedUserOrgId = assignedUser.organizationId.toString();
    }
    
    // Check if assigned user belongs to the same organization
    if (req.user.role !== 'super_admin' && assignedUserOrgId !== currentUserOrgId) {
      // Check if this is a marketplace assignment
      const marketplaceAssignment = await MarketplaceAssignment.findOne({
        assignmentType: 'work_order',
        technicianId: req.body.assignedTo,
        hiringOrganizationId: currentUserOrgId,
        providerOrganizationId: assignedUserOrgId,
        status: 'accepted'
      });
      
      if (!marketplaceAssignment) {
        res.status(403);
        throw new Error('Assigned user does not belong to your organization and no marketplace assignment exists');
      }
    }
  }
  
  // If status is being changed, add to status history
  if (req.body.status && req.body.status !== workOrder.status) {
    req.body.statusHistory = [
      ...workOrder.statusHistory,
      {
        status: req.body.status,
        updatedBy: req.user._id,
        notes: req.body.statusNotes,
      }
    ];
    
    // If status is being changed to completed, set completedDate
    if (req.body.status === 'completed' && workOrder.status !== 'completed') {
      req.body.completedDate = new Date();
    }
  }
  
  workOrder = await WorkOrder.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  
  // Send notification if assigned to someone new
  if (req.body.assignedTo && req.body.assignedTo !== workOrder.assignedTo?.toString()) {
    await notificationService.sendWorkOrderAssignmentNotification(workOrder._id);
  }
  
  res.status(200).json({
    success: true,
    data: workOrder,
  });
}));

// Delete work order
router.delete('/:id', protect, authorize('super_admin', 'org_admin', 'facility_manager'), asyncHandler(async (req, res) => {
  const workOrder = await WorkOrder.findById(req.params.id);
  
  if (!workOrder) {
    res.status(404);
    throw new Error('Work order not found');
  }
  
  // Check if user has access to delete this work order
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(workOrder.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this work order');
    }
  }
  
  await workOrder.remove();
  
  res.status(200).json({
    success: true,
    message: 'Work order deleted successfully',
  });
}));

// Add photo to work order
router.post('/:id/photos', protect, validate(addPhotoSchema), asyncHandler(async (req, res) => {
  const workOrder = await WorkOrder.findById(req.params.id);
  
  if (!workOrder) {
    res.status(404);
    throw new Error('Work order not found');
  }
  
  // Check if user has access to update this work order
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(workOrder.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this work order');
    }
  }
  
  workOrder.photos.push({
    ...req.body,
    uploadedBy: req.user._id,
  });
  
  await workOrder.save();
  
  res.status(200).json({
    success: true,
    data: workOrder,
  });
}));

// Add parts used to work order
router.post('/:id/parts-used', protect, authorize('super_admin', 'org_admin', 'facility_manager'), validate(addPartsUsedSchema), asyncHandler(async (req, res) => {
  const workOrder = await WorkOrder.findById(req.params.id);
  
  if (!workOrder) {
    res.status(404);
    throw new Error('Work order not found');
  }
  
  // Check if user has access to update this work order
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(workOrder.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this work order');
    }
  }
  
  // Check if inventory item exists and belongs to the same building
  const inventoryItem = await InventoryItem.findById(req.body.inventoryItemId);
  if (!inventoryItem) {
    res.status(404);
    throw new Error('Inventory item not found');
  }
  
  if (inventoryItem.buildingId.toString() !== workOrder.buildingId.toString()) {
    res.status(400);
    throw new Error('Inventory item does not belong to this building');
  }
  
  // Check if there is enough quantity
  if (inventoryItem.quantity < req.body.quantity) {
    res.status(400);
    throw new Error('Not enough inventory quantity');
  }
  
  // Add parts used
  workOrder.partsUsed.push(req.body);
  
  // Update inventory quantity
  inventoryItem.quantity -= req.body.quantity;
  await inventoryItem.save();
  
  await workOrder.save();
  
  res.status(200).json({
    success: true,
    data: workOrder,
  });
}));

module.exports = router;