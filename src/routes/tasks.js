const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const { createTaskSchema, updateTaskSchema } = require('../validators/task');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all tasks
router.get('/', protect, asyncHandler(async (req, res) => {
  const { projectId, assignedTo, status } = req.query;
  
  // Build query
  const query = {};
  
  // If not super admin, only show tasks from projects in the same organization
  if (req.user.role !== 'super_admin') {
    const projects = await Project.find({ organizationId: req.user.organizationId });
    const projectIds = projects.map(p => p._id);
    query.projectId = { $in: projectIds };
  }
  
  if (projectId) query.projectId = projectId;
  if (assignedTo) query.assignedTo = assignedTo;
  if (status) query.status = status;
  
  const tasks = await Task.find(query)
    .populate('projectId', 'name')
    .populate('assignedTo', 'name email')
    .populate('assignedBy', 'name email')
    .populate('dependencies', 'title');
  
  res.status(200).json({
    success: true,
    count: tasks.length,
    data: tasks,
  });
}));

// Get task by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id)
    .populate('projectId', 'name')
    .populate('assignedTo', 'name email')
    .populate('assignedBy', 'name email')
    .populate('dependencies', 'title')
    .populate('comments.user', 'name email');
  
  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }
  
  // Check if user has access to this task
  if (req.user.role !== 'super_admin') {
    const project = await Project.findById(task.projectId);
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to access this task');
    }
  }
  
  res.status(200).json({
    success: true,
    data: task,
  });
}));

// Create task
router.post('/', protect, authorize('super_admin', 'org_admin', 'facility_manager'), validate(createTaskSchema), asyncHandler(async (req, res) => {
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
      throw new Error('Not authorized to create tasks for this project');
    }
  }
  
  // Check if assigned user exists and belongs to the same organization
  if (req.body.assignedTo) {
    const assignedUser = await User.findById(req.body.assignedTo);
    if (!assignedUser) {
      res.status(404);
      throw new Error('Assigned user not found');
    }
    
    if (req.user.role !== 'super_admin' && assignedUser.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Assigned user does not belong to your organization');
    }
  }
  
  // Set assignedBy to current user
  req.body.assignedBy = req.user._id;
  
  const task = await Task.create(req.body);
  
  res.status(201).json({
    success: true,
    data: task,
  });
}));

// Update task
router.put('/:id', protect, validate(updateTaskSchema), asyncHandler(async (req, res) => {
  let task = await Task.findById(req.params.id);
  
  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }
  
  // Check if user has access to update this task
  if (req.user.role !== 'super_admin') {
    const project = await Project.findById(task.projectId);
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this task');
    }
  }
  
  // If assigned user is being updated, check if they exist and belong to the same organization
  if (req.body.assignedTo) {
    const assignedUser = await User.findById(req.body.assignedTo);
    if (!assignedUser) {
      res.status(404);
      throw new Error('Assigned user not found');
    }
    
    if (req.user.role !== 'super_admin' && assignedUser.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Assigned user does not belong to your organization');
    }
  }
  
  // If status is being changed to completed, set completedDate
  if (req.body.status === 'completed' && task.status !== 'completed') {
    req.body.completedDate = new Date();
  }
  
  task = await Task.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  
  res.status(200).json({
    success: true,
    data: task,
  });
}));

// Delete task
router.delete('/:id', protect, authorize('super_admin', 'org_admin', 'facility_manager'), asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  
  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }
  
  // Check if user has access to delete this task
  if (req.user.role !== 'super_admin') {
    const project = await Project.findById(task.projectId);
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this task');
    }
  }
  
  await task.remove();
  
  res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
  });
}));

// Add comment to task
router.post('/:id/comments', protect, asyncHandler(async (req, res) => {
  const { text } = req.body;
  
  if (!text) {
    res.status(400);
    throw new Error('Comment text is required');
  }
  
  const task = await Task.findById(req.params.id);
  
  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }
  
  // Check if user has access to this task
  if (req.user.role !== 'super_admin') {
    const project = await Project.findById(task.projectId);
    const building = await Building.findById(project.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to comment on this task');
    }
  }
  
  task.comments.push({
    text,
    user: req.user._id,
  });
  
  await task.save();
  
  res.status(200).json({
    success: true,
    data: task,
  });
}));

module.exports = router;