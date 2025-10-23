const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const Product = require('../models/Product');
const Vendor = require('../models/Vendor');
const { createProductSchema, updateProductSchema } = require('../validators/product');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all products
router.get('/', protect, asyncHandler(async (req, res) => {
  const { vendorId, category, certification } = req.query;
  
  // Build query
  const query = { isActive: true };
  
  // If not super admin, only show products from vendors in the same organization
  if (req.user.role !== 'super_admin') {
    const vendors = await Vendor.find({ organizationId: req.user.organizationId });
    const vendorIds = vendors.map(v => v._id);
    query.vendorId = { $in: vendorIds };
  }
  
  if (vendorId) query.vendorId = vendorId;
  if (category) query.category = category;
  if (certification) query.certifications = certification;
  
  const products = await Product.find(query).populate('vendorId', 'name');
  
  res.status(200).json({
    success: true,
    count: products.length,
    data: products,
  });
}));

// Get product by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate('vendorId', 'name contact');
  
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  
  // Check if user has access to this product
  if (req.user.role !== 'super_admin') {
    const vendor = await Vendor.findById(product.vendorId);
    if (vendor.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to access this product');
    }
  }
  
  res.status(200).json({
    success: true,
    data: product,
  });
}));

// Create product
router.post('/', protect, authorize('super_admin', 'org_admin', 'facility_manager'), validate(createProductSchema), asyncHandler(async (req, res) => {
  // Check if vendor exists and user has access
  const vendor = await Vendor.findById(req.body.vendorId);
  if (!vendor) {
    res.status(404);
    throw new Error('Vendor not found');
  }
  
  if (req.user.role !== 'super_admin' && vendor.organizationId.toString() !== req.user.organizationId.toString()) {
    res.status(403);
    throw new Error('Not authorized to create products for this vendor');
  }
  
  const product = await Product.create(req.body);
  
  res.status(201).json({
    success: true,
    data: product,
  });
}));

// Update product
router.put('/:id', protect, validate(updateProductSchema), asyncHandler(async (req, res) => {
  let product = await Product.findById(req.params.id);
  
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  
  // Check if user has access to update this product
  if (req.user.role !== 'super_admin') {
    const vendor = await Vendor.findById(product.vendorId);
    if (vendor.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this product');
    }
  }
  
  product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  
  res.status(200).json({
    success: true,
    data: product,
  });
}));

// Delete product
router.delete('/:id', protect, authorize('super_admin', 'org_admin', 'facility_manager'), asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  
  // Check if user has access to delete this product
  if (req.user.role !== 'super_admin') {
    const vendor = await Vendor.findById(product.vendorId);
    if (vendor.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this product');
    }
  }
  
  await product.remove();
  
  res.status(200).json({
    success: true,
    message: 'Product deleted successfully',
  });
}));

module.exports = router;