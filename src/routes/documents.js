const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const Document = require('../models/Document');
const Project = require('../models/Project');
const GreenProject = require('../models/GreenProject');
const WorkOrder = require('../models/WorkOrder');
const { uploadToS3 } = require('../middleware/upload');
const { createDocumentSchema, updateDocumentSchema } = require('../validators/document');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all documents
router.get('/', protect, asyncHandler(async (req, res) => {
  const { projectId, greenProjectId, category } = req.query;
  
  // Build query
  const query = {};
  
  // If not super admin, only show documents from projects in the same organization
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
        throw new Error('Not authorized to access documents from this project');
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
        throw new Error('Not authorized to access documents from this green project');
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
  if (category) query.category = category;
  
  const documents = await Document.find(query)
    .populate('projectId', 'name')
    .populate('greenProjectId', 'certificationType')
    .populate('uploadedBy', 'name email');
  
  res.status(200).json({
    success: true,
    count: documents.length,
    data: documents,
  });
}));

// Get document by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const document = await Document.findById(req.params.id)
    .populate('projectId', 'name')
    .populate('greenProjectId', 'certificationType')
    .populate('uploadedBy', 'name email');
  
  if (!document) {
    res.status(404);
    throw new Error('Document not found');
  }
  
  // Check if user has access to this document
  if (req.user.role !== 'super_admin') {
    if (document.projectId) {
      const project = await Project.findById(document.projectId);
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to access this document');
      }
    } else if (document.greenProjectId) {
      const greenProject = await GreenProject.findById(document.greenProjectId);
      const project = await Project.findById(greenProject.projectId);
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to access this document');
      }
    } else if (document.workOrderId) {
      const workOrder = await WorkOrder.findById(document.workOrderId);
      const building = await Building.findById(workOrder.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to access this document');
      }
    }
  }
  
  res.status(200).json({
    success: true,
    data: document,
  });
}));

// Upload document
router.post('/', protect, validate(createDocumentSchema), asyncHandler(async (req, res) => {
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
        throw new Error('Not authorized to upload documents for this project');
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
        throw new Error('Not authorized to upload documents for this green project');
      }
    }
  }
  
  // Check if work order exists and user has access
  if (req.body.workOrderId) {
    const workOrder = await WorkOrder.findById(req.body.workOrderId);
    if (!workOrder) {
      res.status(404);
      throw new Error('Work order not found');
    }
    
    if (req.user.role !== 'super_admin') {
      const building = await Building.findById(workOrder.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to upload documents for this work order');
      }
    }
  }
  
  // Handle file upload
  if (!req.file) {
    res.status(400);
    throw new Error('Please upload a file');
  }
  
  // Upload file to S3
  const folder = req.body.projectId ? 'projects' : 
                req.body.greenProjectId ? 'green-projects' : 
                req.body.workOrderId ? 'work-orders' : 'general';
  
  const fileData = await uploadToS3(req.file, folder);
  
  // Create document
  const document = await Document.create({
    name: req.body.name,
    key: fileData.key,
    originalName: fileData.originalName,
    mimetype: fileData.mimetype,
    size: fileData.size,
    url: fileData.url,
    category: req.body.category,
    projectId: req.body.projectId,
    greenProjectId: req.body.greenProjectId,
    workOrderId: req.body.workOrderId,
    version: req.body.version,
    parentDocument: req.body.parentDocument,
    uploadedBy: req.user._id,
    tags: req.body.tags,
    description: req.body.description,
  });
  
  res.status(201).json({
    success: true,
    data: document,
  });
}));

// Update document
router.put('/:id', protect, validate(updateDocumentSchema), asyncHandler(async (req, res) => {
  let document = await Document.findById(req.params.id);
  
  if (!document) {
    res.status(404);
    throw new Error('Document not found');
  }
  
  // Check if user has access to update this document
  if (req.user.role !== 'super_admin') {
    if (document.projectId) {
      const project = await Project.findById(document.projectId);
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to update this document');
      }
    } else if (document.greenProjectId) {
      const greenProject = await GreenProject.findById(document.greenProjectId);
      const project = await Project.findById(greenProject.projectId);
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to update this document');
      }
    } else if (document.workOrderId) {
      const workOrder = await WorkOrder.findById(document.workOrderId);
      const building = await Building.findById(workOrder.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to update this document');
      }
    }
  }
  
  // If file is being updated, handle upload
  if (req.file) {
    const folder = document.projectId ? 'projects' : 
                  document.greenProjectId ? 'green-projects' : 
                  document.workOrderId ? 'work-orders' : 'general';
    
    const fileData = await uploadToS3(req.file, folder);
    
    req.body.key = fileData.key;
    req.body.originalName = fileData.originalName;
    req.body.mimetype = fileData.mimetype;
    req.body.size = fileData.size;
    req.body.url = fileData.url;
    
    // Increment version
    req.body.version = document.version + 1;
  }
  
  document = await Document.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  
  res.status(200).json({
    success: true,
    data: document,
  });
}));

// Delete document
router.delete('/:id', protect, asyncHandler(async (req, res) => {
  const document = await Document.findById(req.params.id);
  
  if (!document) {
    res.status(404);
    throw new Error('Document not found');
  }
  
  // Check if user has access to delete this document
  if (req.user.role !== 'super_admin') {
    if (document.projectId) {
      const project = await Project.findById(document.projectId);
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to delete this document');
      }
    } else if (document.greenProjectId) {
      const greenProject = await GreenProject.findById(document.greenProjectId);
      const project = await Project.findById(greenProject.projectId);
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to delete this document');
      }
    } else if (document.workOrderId) {
      const workOrder = await WorkOrder.findById(document.workOrderId);
      const building = await Building.findById(workOrder.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to delete this document');
      }
    }
  }
  
  await document.remove();
  
  res.status(200).json({
    success: true,
    message: 'Document deleted successfully',
  });
}));

// Download document
router.get('/:id/download', protect, asyncHandler(async (req, res) => {
  const document = await Document.findById(req.params.id);
  
  if (!document) {
    res.status(404);
    throw new Error('Document not found');
  }
  
  // Check if user has access to download this document
  if (req.user.role !== 'super_admin') {
    if (document.projectId) {
      const project = await Project.findById(document.projectId);
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to download this document');
      }
    } else if (document.greenProjectId) {
      const greenProject = await GreenProject.findById(document.greenProjectId);
      const project = await Project.findById(greenProject.projectId);
      const building = await Building.findById(project.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to download this document');
      }
    } else if (document.workOrderId) {
      const workOrder = await WorkOrder.findById(document.workOrderId);
      const building = await Building.findById(workOrder.buildingId);
      if (building.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to download this document');
      }
    }
  }
  
  // Redirect to the document URL
  res.redirect(document.url);
}));

module.exports = router;