const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const BOQ = require('../models/BOQ');
const Project = require('../models/Project');
const Building = require('../models/Building');
const { createBOQSchema, updateBOQSchema } = require('../validators/boq');
const validate = require('../middleware/validate');
const reportService = require('../services/reportService');
const fs = require('fs').promises;
const path = require('path');

const router = express.Router();

// Get all BOQs
router.get('/', protect, asyncHandler(async (req, res) => {
  const { projectId } = req.query;
  
  // Build query
  const query = {};
  
  // If not super admin, only show BOQs from projects in the same organization
  if (req.user.role !== 'super_admin') {
    const projects = await Project.find({ organizationId: req.user.organizationId });
    const projectIds = projects.map(p => p._id);
    query.projectId = { $in: projectIds };
  }
  
  if (projectId) query.projectId = projectId;
  
  const boqs = await BOQ.find(query).populate('projectId', 'name type');
  
  res.status(200).json({
    success: true,
    count: boqs.length,
    data: boqs,
  });
}));

// Get BOQ by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const boq = await BOQ.findById(req.params.id).populate('projectId', 'name type');
  
  if (!boq) {
    res.status(404);
    throw new Error('BOQ not found');
  }
  
  // Check if user has access to this BOQ
  if (req.user.role !== 'super_admin') {
    const project = await Project.findById(boq.projectId);
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to access this BOQ');
    }
  }
  
  res.status(200).json({
    success: true,
    data: boq,
  });
}));

// In your RFQ controller file (e.g., routes/rfqs.js)

// Create RFQ
router.post('/', protect, authorize('super_admin', 'org_admin', 'interior_designer'), validate(createBOQSchema), asyncHandler(async (req, res) => {
  // Check if project exists and user has access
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

  // FIX: Explicitly convert the deadline string to a Date object
  const rfqData = {
    ...req.body,
    deadline: new Date(req.body.deadline),
  };
  
  const rfq = await RFQ.create(rfqData);
  
  res.status(201).json({
    success: true,
    data: rfq,
  });
}));

// Update RFQ
router.put('/:id', protect, validate(updateBOQSchema), asyncHandler(async (req, res) => {
  let rfq = await RFQ.findById(req.params.id);
  
  if (!rfq) {
    res.status(404);
    throw new Error('RFQ not found');
  }
  
  // Check if user has access to update this RFQ
  if (req.user.role !== 'super_admin') {
    const project = await Project.findById(rfq.projectId);
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this RFQ');
    }
  }

  // FIX: Explicitly convert the deadline string to a Date object if it's being updated
  const updateData = {
    ...req.body,
  };

  if (req.body.deadline) {
    updateData.deadline = new Date(req.body.deadline);
  }
  
  rfq = await RFQ.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true,
  });
  
  res.status(200).json({
    success: true,
    data: rfq,
  });
}));


// Delete BOQ
router.delete('/:id', protect, authorize('super_admin', 'org_admin', 'interior_designer'), asyncHandler(async (req, res) => {
  const boq = await BOQ.findById(req.params.id);
  
  if (!boq) {
    res.status(404);
    throw new Error('BOQ not found');
  }
  
  // Check if user has access to delete this BOQ
  if (req.user.role !== 'super_admin') {
    const project = await Project.findById(boq.projectId);
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this BOQ');
    }
  }
  
  await boq.remove();
  
  res.status(200).json({
    success: true,
    message: 'BOQ deleted successfully',
  });
}));

// Export BOQ to Excel
router.get('/:id/export', protect, asyncHandler(async (req, res) => {
  const boq = await BOQ.findById(req.params.id).populate('projectId', 'name');
  
  if (!boq) {
    res.status(404);
    throw new Error('BOQ not found');
  }
  
  // Check if user has access to this BOQ
  if (req.user.role !== 'super_admin') {
    const project = await Project.findById(boq.projectId);
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to export this BOQ');
    }
  }
  
  // Prepare data for Excel export
  const data = {
    title: `BOQ - ${boq.name}`,
    headers: ['Category', 'Description', 'Quantity', 'Unit', 'Rate', 'Amount'],
    rows: boq.items.map(item => [
      item.category,
      item.description,
      item.quantity,
      item.unit,
      item.rate,
      item.amount,
    ]),
  };
  
  // Generate Excel file
  const filename = `boq_${boq._id}_${new Date().toISOString().split('T')[0]}.xlsx`;
  const filePath = await reportService.generateExcelReport(data, filename);
  
  // Send file
  res.download(filePath, filename, async (err) => {
    if (err) {
      logger.error('Error downloading BOQ Excel file:', err);
    }
    
    // Delete the file after sending
    try {
      await fs.unlink(filePath);
    } catch (unlinkErr) {
      logger.error('Error deleting temporary BOQ Excel file:', unlinkErr);
    }
  });
}));

module.exports = router;