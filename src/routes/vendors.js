
const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const Vendor = require('../models/Vendor');
const { createVendorSchema, updateVendorSchema } = require('../validators/vendor');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all vendors
router.get('/', protect, asyncHandler(async (req, res) => {
const { category } = req.query;

// Build query
const query = {};

// If not super admin, only show vendors from the same organization
if (req.user.role !== 'super_admin') {
query.organizationId = req.user.organizationId;
}

if (category) query.category = category;

const vendors = await Vendor.find(query);

res.status(200).json({
success: true,
count: vendors.length,
data: vendors,
});
}));

// Get vendor by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
const vendor = await Vendor.findById(req.params.id);

if (!vendor) {
res.status(404);
throw new Error('Vendor not found');
}

// Check if user has access to this vendor
if (req.user.role !== 'super_admin' && vendor.organizationId.toString() !== req.user.organizationId.toString()) {
res.status(403);
throw new Error('Not authorized to access this vendor');
}

res.status(200).json({
success: true,
data: vendor,
});
}));

// Create vendor
router.post('/', protect, authorize('super_admin', 'org_admin', 'facility_manager'), validate(createVendorSchema), asyncHandler(async (req, res) => {
// Set organization ID from current user if not super admin
if (req.user.role !== 'super_admin') {
req.body.organizationId = req.user.organizationId;
}

const vendor = await Vendor.create(req.body);

res.status(201).json({
success: true,
data: vendor,
});
}));

// Update vendor
router.put('/:id', protect, validate(updateVendorSchema), asyncHandler(async (req, res) => {
let vendor = await Vendor.findById(req.params.id);

if (!vendor) {
res.status(404);
throw new Error('Vendor not found');
}

// Check if user has access to update this vendor
if (req.user.role !== 'super_admin' && vendor.organizationId.toString() !== req.user.organizationId.toString()) {
res.status(403);
throw new Error('Not authorized to update this vendor');
}

vendor = await Vendor.findByIdAndUpdate(req.params.id, req.body, {
new: true,
runValidators: true,
});

res.status(200).json({
success: true,
data: vendor,
});
}));

// Delete vendor
router.delete('/:id', protect, authorize('super_admin', 'org_admin', 'facility_manager'), asyncHandler(async (req, res) => {
const vendor = await Vendor.findById(req.params.id);

if (!vendor) {
res.status(404);
throw new Error('Vendor not found');
}

// Check if user has access to delete this vendor
if (req.user.role !== 'super_admin' && vendor.organizationId.toString() !== req.user.organizationId.toString()) {
res.status(403);
throw new Error('Not authorized to delete this vendor');
}

await vendor.remove();

res.status(200).json({
success: true,
message: 'Vendor deleted successfully',
});
}));

module.exports = router;

