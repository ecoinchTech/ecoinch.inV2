const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const Calculation = require('../models/Calculation');
const Project = require('../models/Project');
const GreenProject = require('../models/GreenProject');
const { createCalculationSchema, updateCalculationSchema, energyCalculationSchema, waterCalculationSchema, wasteCalculationSchema } = require('../validators/calculation');
const validate = require('../middleware/validate');
const calculationService = require('../services/calculationService');

const router = express.Router();

// Get all calculations
router.get('/', protect, asyncHandler(async (req, res) => {
  const { projectId, greenProjectId, type } = req.query;
  
  // Build query
  const query = {};
  
  // If not super admin, only show calculations from projects in the same organization
  if (req.user.role !== 'super_admin') {
    if (projectId) {
      const project = await Project.findById(projectId);
      if (!project) {
        res.status(404);
        throw new Error('Project not found');
      }
      
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to access calculations from this project');
      }
    } else if (greenProjectId) {
      const greenProject = await GreenProject.findById(greenProjectId);
      if (!greenProject) {
        res.status(404);
        throw new Error('Green project not found');
      }
      
      const project = await Project.findById(greenProject.projectId);
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to access calculations from this green project');
      }
    } else {
      const projects = await Project.find({ organizationId: req.user.organizationId });
      const projectIds = projects.map(p => p._id);
      const greenProjects = await GreenProject.find({ projectId: { $in: projectIds } });
      const greenProjectIds = greenProjects.map(gp => gp._id);
      
      query.$or = [
        { projectId: { $in: projectIds } },
        { greenProjectId: { $in: greenProjectIds } },
      ];
    }
  }
  
  if (projectId) query.projectId = projectId;
  if (greenProjectId) query.greenProjectId = greenProjectId;
  if (type) query.type = type;
  
  const calculations = await Calculation.find(query)
    .populate('projectId', 'name')
    .populate('greenProjectId', 'certificationType')
    .populate('calculatedBy', 'name email');
  
  res.status(200).json({
    success: true,
    count: calculations.length,
    data: calculations,
  });
}));

// Get calculation by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const calculation = await Calculation.findById(req.params.id)
    .populate('projectId', 'name')
    .populate('greenProjectId', 'certificationType')
    .populate('calculatedBy', 'name email');
  
  if (!calculation) {
    res.status(404);
    throw new Error('Calculation not found');
  }
  
  // Check if user has access to this calculation
  if (req.user.role !== 'super_admin') {
    if (calculation.projectId) {
      const project = await Project.findById(calculation.projectId);
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to access this calculation');
      }
    } else if (calculation.greenProjectId) {
      const greenProject = await GreenProject.findById(calculation.greenProjectId);
      const project = await Project.findById(greenProject.projectId);
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to access this calculation');
      }
    }
  }
  
  res.status(200).json({
    success: true,
    data: calculation,
  });
}));

// Create calculation
router.post('/', protect, authorize('super_admin', 'org_admin', 'green_building_consultant'), validate(createCalculationSchema), asyncHandler(async (req, res) => {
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
        throw new Error('Not authorized to create calculations for this project');
      }
    }
  }
  
  // Check if green project exists and user has access
  if (req.body.greenProjectId) {
    const greenProject = await GreenProject.findById(req.body.greenProjectId);
    if (!greenProject) {
      res.status(404);
      throw new Error('Green project not found');
    }
    
    if (req.user.role !== 'super_admin') {
      const project = await Project.findById(greenProject.projectId);
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to create calculations for this green project');
      }
    }
  }
  
  req.body.calculatedBy = req.user._id;
  
  const calculation = await calculationService.createCalculation(
    req.body.type,
    req.body.inputs,
    req.body.projectId,
    req.body.greenProjectId,
    req.body.calculatedBy
  );
  
  res.status(201).json({
    success: true,
    data: calculation,
  });
}));

// Update calculation
router.put('/:id', protect, validate(updateCalculationSchema), asyncHandler(async (req, res) => {
  const calculation = await calculationService.updateCalculation(req.params.id, req.body.inputs);
  
  res.status(200).json({
    success: true,
    data: calculation,
  });
}));

// Delete calculation
router.delete('/:id', protect, authorize('super_admin', 'org_admin', 'green_building_consultant'), asyncHandler(async (req, res) => {
  const calculation = await Calculation.findById(req.params.id);
  
  if (!calculation) {
    res.status(404);
    throw new Error('Calculation not found');
  }
  
  // Check if user has access to delete this calculation
  if (req.user.role !== 'super_admin') {
    if (calculation.projectId) {
      const project = await Project.findById(calculation.projectId);
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to delete this calculation');
      }
    } else if (calculation.greenProjectId) {
      const greenProject = await GreenProject.findById(calculation.greenProjectId);
      const project = await Project.findById(greenProject.projectId);
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to delete this calculation');
      }
    }
  }
  
  await calculation.remove();
  
  res.status(200).json({
    success: true,
    message: 'Calculation deleted successfully',
  });
}));

// Calculate energy performance
router.post('/energy', protect, authorize('super_admin', 'org_admin', 'green_building_consultant'), validate(energyCalculationSchema), asyncHandler(async (req, res) => {
  const results = await calculationService.calculateEnergyPerformance(req.body);
  
  res.status(200).json({
    success: true,
    data: results,
  });
}));

// Calculate water efficiency
router.post('/water', protect, authorize('super_admin', 'org_admin', 'green_building_consultant'), validate(waterCalculationSchema), asyncHandler(async (req, res) => {
  const results = await calculationService.calculateWaterEfficiency(req.body);
  
  res.status(200).json({
    success: true,
    data: results,
  });
}));

// Calculate waste diversion
router.post('/waste', protect, authorize('super_admin', 'org_admin', 'green_building_consultant'), validate(wasteCalculationSchema), asyncHandler(async (req, res) => {
  const results = await calculationService.calculateWasteDiversion(req.body);
  
  res.status(200).json({
    success: true,
    data: results,
  });
}));

module.exports = router;