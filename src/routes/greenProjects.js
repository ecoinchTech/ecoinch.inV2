const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const GreenProject = require('../models/GreenProject');
const Project = require('../models/Project');
const User = require('../models/User');
const { createGreenProjectSchema, updateGreenProjectSchema, addChecklistSchema, updateChecklistItemSchema, addCostSchema } = require('../validators/greenProject');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all green projects
router.get('/', protect, asyncHandler(async (req, res) => {
  const { certificationType, status } = req.query;
  
  // Build query
  const query = {};
  
  // If not super admin, only show green projects from the same organization
  if (req.user.role !== 'super_admin') {
    const projects = await Project.find({ organizationId: req.user.organizationId });
    const projectIds = projects.map(p => p._id);
    query.projectId = { $in: projectIds };
  }
  
  if (certificationType) query.certificationType = certificationType;
  if (status) query.status = status;
  
  const greenProjects = await GreenProject.find(query)
    .populate('projectId', 'name type')
    .populate('consultants.userId', 'name email');
  
  res.status(200).json({
    success: true,
    count: greenProjects.length,
    data: greenProjects,
  });
}));

// Get green project by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const greenProject = await GreenProject.findById(req.params.id)
    .populate('projectId', 'name type buildingId')
    .populate('consultants.userId', 'name email')
    .populate('checklists.items.evidence.documentId', 'name url');
  
  if (!greenProject) {
    res.status(404);
    throw new Error('Green project not found');
  }
  
  // Check if user has access to this green project
  if (req.user.role !== 'super_admin') {
    const project = await Project.findById(greenProject.projectId);
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to access this green project');
    }
  }
  
  res.status(200).json({
    success: true,
    data: greenProject,
  });
}));

// Create green project
router.post('/', protect, authorize('super_admin', 'org_admin', 'green_building_consultant'), validate(createGreenProjectSchema), asyncHandler(async (req, res) => {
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
      throw new Error('Not authorized to create green projects for this project');
    }
  }
  
  // Check if consultants exist and belong to the same organization
  if (req.body.consultants && req.body.consultants.length > 0) {
    for (const consultant of req.body.consultants) {
      const user = await User.findById(consultant.userId);
      if (!user) {
        res.status(404);
        throw new Error(`Consultant with ID ${consultant.userId} not found`);
      }
      
      if (req.user.role !== 'super_admin' && user.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error(`Consultant ${user.name} does not belong to your organization`);
      }
    }
  }
  
  const greenProject = await GreenProject.create(req.body);
  
  res.status(201).json({
    success: true,
    data: greenProject,
  });
}));

// Update green project
router.put('/:id', protect, validate(updateGreenProjectSchema), asyncHandler(async (req, res) => {
  let greenProject = await GreenProject.findById(req.params.id);
  
  if (!greenProject) {
    res.status(404);
    throw new Error('Green project not found');
  }
  
  // Check if user has access to update this green project
  if (req.user.role !== 'super_admin') {
    const project = await Project.findById(greenProject.projectId);
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this green project');
    }
  }
  
  greenProject = await GreenProject.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  
  res.status(200).json({
    success: true,
    data: greenProject,
  });
}));

// Delete green project
router.delete('/:id', protect, authorize('super_admin', 'org_admin', 'green_building_consultant'), asyncHandler(async (req, res) => {
  const greenProject = await GreenProject.findById(req.params.id);
  
  if (!greenProject) {
    res.status(404);
    throw new Error('Green project not found');
  }
  
  // Check if user has access to delete this green project
  if (req.user.role !== 'super_admin') {
    const project = await Project.findById(greenProject.projectId);
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this green project');
    }
  }
  
  await greenProject.remove();
  
  res.status(200).json({
    success: true,
    message: 'Green project deleted successfully',
  });
}));

// Add checklist to green project
router.post('/:id/checklists', protect, authorize('super_admin', 'org_admin', 'green_building_consultant'), validate(addChecklistSchema), asyncHandler(async (req, res) => {
  const greenProject = await GreenProject.findById(req.params.id);
  
  if (!greenProject) {
    res.status(404);
    throw new Error('Green project not found');
  }
  
  // Check if user has access to update this green project
  if (req.user.role !== 'super_admin') {
    const project = await Project.findById(greenProject.projectId);
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this green project');
    }
  }
  
  greenProject.checklists.push(req.body);
  await greenProject.save();
  
  res.status(200).json({
    success: true,
    data: greenProject,
  });
}));

// Update checklist item
router.put('/:id/checklists/:checklistIndex/items/:itemIndex', protect, authorize('super_admin', 'org_admin', 'green_building_consultant'), validate(updateChecklistItemSchema), asyncHandler(async (req, res) => {
  const greenProject = await GreenProject.findById(req.params.id);
  
  if (!greenProject) {
    res.status(404);
    throw new Error('Green project not found');
  }
  
  // Check if user has access to update this green project
  if (req.user.role !== 'super_admin') {
    const project = await Project.findById(greenProject.projectId);
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this green project');
    }
  }
  
  const checklistIndex = parseInt(req.params.checklistIndex);
  const itemIndex = parseInt(req.params.itemIndex);
  
  if (checklistIndex < 0 || checklistIndex >= greenProject.checklists.length) {
    res.status(404);
    throw new Error('Checklist not found');
  }
  
  if (itemIndex < 0 || itemIndex >= greenProject.checklists[checklistIndex].items.length) {
    res.status(404);
    throw new Error('Checklist item not found');
  }
  
  // Update checklist item
  greenProject.checklists[checklistIndex].items[itemIndex] = {
    ...greenProject.checklists[checklistIndex].items[itemIndex].toObject(),
    ...req.body,
  };
  
  await greenProject.save();
  
  res.status(200).json({
    success: true,
    data: greenProject,
  });
}));

// Add cost to green project
router.post('/:id/costs', protect, authorize('super_admin', 'org_admin', 'green_building_consultant'), validate(addCostSchema), asyncHandler(async (req, res) => {
  const greenProject = await GreenProject.findById(req.params.id);
  
  if (!greenProject) {
    res.status(404);
    throw new Error('Green project not found');
  }
  
  // Check if user has access to update this green project
  if (req.user.role !== 'super_admin') {
    const project = await Project.findById(greenProject.projectId);
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this green project');
    }
  }
  
  greenProject.costs.push(req.body);
  await greenProject.save();
  
  res.status(200).json({
    success: true,
    data: greenProject,
  });
}));

module.exports = router;