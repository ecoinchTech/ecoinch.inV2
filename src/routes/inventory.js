const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const InventoryItem = require('../models/InventoryItem');
const Building = require('../models/Building');
const Vendor = require('../models/Vendor');
const { createInventoryItemSchema, updateInventoryItemSchema } = require('../validators/inventory');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all inventory items
router.get('/', protect, asyncHandler(async (req, res) => {
  const { buildingId, belowReorderPoint } = req.query;
  
  // Build query
  const query = {};
  
  // If not super admin, only show items from the same organization
  if (req.user.role !== 'super_admin') {
    const buildings = await Building.find({ organizationId: req.user.organizationId });
    const buildingIds = buildings.map(b => b._id);
    query.buildingId = { $in: buildingIds };
  }
  
  if (buildingId) query.buildingId = buildingId;
  if (belowReorderPoint === 'true') {
    query.quantity = { $lte: '$reorderPoint' };
  }
  
  const items = await InventoryItem.find(query)
    .populate('buildingId', 'name')
    .populate('vendorId', 'name');
  
  res.status(200).json({
    success: true,
    count: items.length,
    data: items,
  });
}));

// Get inventory item by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const item = await InventoryItem.findById(req.params.id)
    .populate('buildingId', 'name')
    .populate('vendorId', 'name');
  
  if (!item) {
    res.status(404);
    throw new Error('Inventory item not found');
  }
  
  // Check if user has access to this item
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(item.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to access this item');
    }
  }
  
  res.status(200).json({
    success: true,
    data: item,
  });
}));

// Create inventory item
router.post('/', protect, authorize('super_admin', 'org_admin', 'facility_manager'), validate(createInventoryItemSchema), asyncHandler(async (req, res) => {
  // Check if building exists and user has access
  const building = await Building.findById(req.body.buildingId);
  if (!building) {
    res.status(404);
    throw new Error('Building not found');
  }
  
  if (req.user.role !== 'super_admin' && building.organizationId.toString() !== req.user.organizationId.toString()) {
    res.status(403);
    throw new Error('Not authorized to create inventory items for this building');
  }
  
  // Check if vendor exists and belongs to the same organization
  if (req.body.vendorId) {
    const vendor = await Vendor.findById(req.body.vendorId);
    if (!vendor) {
      res.status(404);
      throw new Error('Vendor not found');
    }
    
    if (req.user.role !== 'super_admin' && vendor.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Vendor does not belong to your organization');
    }
  }
  
  const item = await InventoryItem.create(req.body);
  
  res.status(201).json({
    success: true,
    data: item,
  });
}));

// Update inventory item
router.put('/:id', protect, validate(updateInventoryItemSchema), asyncHandler(async (req, res) => {
  let item = await InventoryItem.findById(req.params.id);
  
  if (!item) {
    res.status(404);
    throw new Error('Inventory item not found');
  }
  
  // Check if user has access to update this item
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(item.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this item');
    }
  }
  
  // If vendor is being updated, check if they exist and belong to the same organization
  if (req.body.vendorId) {
    const vendor = await Vendor.findById(req.body.vendorId);
    if (!vendor) {
      res.status(404);
      throw new Error('Vendor not found');
    }
    
    if (req.user.role !== 'super_admin' && vendor.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Vendor does not belong to your organization');
    }
  }
  
  item = await InventoryItem.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  
  res.status(200).json({
    success: true,
    data: item,
  });
}));

// Delete inventory item
router.delete('/:id', protect, authorize('super_admin', 'org_admin', 'facility_manager'), asyncHandler(async (req, res) => {
  const item = await InventoryItem.findById(req.params.id);
  
  if (!item) {
    res.status(404);
    throw new Error('Inventory item not found');
  }
  
  // Check if user has access to delete this item
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(item.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this item');
    }
  }
  
  await item.remove();
  
  res.status(200).json({
    success: true,
    message: 'Inventory item deleted successfully',
  });
}));

module.exports = router;