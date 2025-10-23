const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const Project = require('../models/Project');
const Building = require('../models/Building');
const User = require('../models/User');
const { createProjectSchema, updateProjectSchema } = require('../validators/project');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all projects
router.get('/', protect, asyncHandler(async (req, res) => {
  const { buildingId, type, status } = req.query;
  
  // Build query
  const query = {};
  
  // If not super admin, only show projects from the same organization
  if (req.user.role !== 'super_admin') {
    const buildings = await Building.find({ organizationId: req.user.organizationId });
    const buildingIds = buildings.map(b => b._id);
    query.buildingId = { $in: buildingIds };
  }
  
  if (buildingId) query.buildingId = buildingId;
  if (type) query.type = type;
  if (status) query.status = status;
  
  const projects = await Project.find(query)
    .populate('buildingId', 'name')
    .populate('managerId', 'name email')
    .populate('team.userId', 'name email');
  
  res.status(200).json({
    success: true,
    count: projects.length,
    data: projects,
  });
}));

// Get project by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id)
    .populate('buildingId', 'name address')
    .populate('managerId', 'name email')
    .populate('team.userId', 'name email');
  
  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }
  
  // Check if user has access to this project
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to access this project');
    }
  }
  
  res.status(200).json({
    success: true,
    data: project,
  });
}));

// Create project
router.post('/', protect, authorize('super_admin', 'org_admin', 'facility_manager'), validate(createProjectSchema), asyncHandler(async (req, res) => {
  // Check if building exists and user has access
  const building = await Building.findById(req.body.buildingId);
  if (!building) {
    res.status(404);
    throw new Error('Building not found');
  }
  
  if (req.user.role !== 'super_admin' && building.organizationId.toString() !== req.user.organizationId.toString()) {
    res.status(403);
    throw new Error('Not authorized to create projects for this building');
  }
  
  // Check if manager exists and belongs to the same organization
  const manager = await User.findById(req.body.managerId);
  if (!manager) {
    res.status(404);
    throw new Error('Manager not found');
  }
  
  if (req.user.role !== 'super_admin' && manager.organizationId.toString() !== req.user.organizationId.toString()) {
    res.status(403);
    throw new Error('Manager does not belong to your organization');
  }
  
  const project = await Project.create(req.body);
  
  res.status(201).json({
    success: true,
    data: project,
  });
}));

// Update project
router.put('/:id', protect, validate(updateProjectSchema), asyncHandler(async (req, res) => {
  let project = await Project.findById(req.params.id);
  
  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }
  
  // Check if user has access to update this project
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this project');
    }
  }
  
  // If manager is being updated, check if they exist and belong to the same organization
  if (req.body.managerId) {
    const manager = await User.findById(req.body.managerId);
    if (!manager) {
      res.status(404);
      throw new Error('Manager not found');
    }
    
    if (req.user.role !== 'super_admin' && manager.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Manager does not belong to your organization');
    }
  }
  
  project = await Project.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  
  res.status(200).json({
    success: true,
    data: project,
  });
}));

// Delete project
router.delete('/:id', protect, authorize('super_admin', 'org_admin', 'facility_manager'), asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  
  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }
  
  // Check if user has access to delete this project
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this project');
    }
  }
  
  await project.remove();
  
  res.status(200).json({
    success: true,
    message: 'Project deleted successfully',
  });
}));

module.exports = router;