const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const Bid = require('../models/Bid');
const RFQ = require('../models/RFQ');
const User = require('../models/User');
const { createBidSchema, updateBidSchema, evaluateBidSchema } = require('../validators/bid');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all bids
router.get('/', protect, asyncHandler(async (req, res) => {
  const { rfqId, vendorId, status } = req.query;

  // Build query
  const query = {};

  // If not super admin and not vendor, only show bids from RFQs in the same organization
  if (req.user.role !== 'super_admin' && req.user.role !== 'vendor') {
    const rfqs = await RFQ.find({ organizationId: req.user.organizationId });
    const rfqIds = rfqs.map(r => r._id);
    query.rfqId = { $in: rfqIds };
  }

  // If vendor, only show bids from that vendor
  if (req.user.role === 'vendor') {
    query.vendorId = req.user._id;
  }

  if (rfqId) query.rfqId = rfqId;
  if (vendorId) query.vendorId = vendorId;
  if (status) query.status = status;

  const bids = await Bid.find(query)
    .populate('rfqId', 'title deadline')
    .populate('vendorId', 'name contact');

  res.status(200).json({
    success: true,
    count: bids.length,
    data: bids,
  });
}));

// Get bid by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const bid = await Bid.findById(req.params.id)
    .populate('rfqId', 'title deadline organizationId')
    .populate('vendorId', 'name contact');

  if (!bid) {
    res.status(404);
    throw new Error('Bid not found');
  }

  // Check if user has access to this bid
  if (req.user.role !== 'super_admin') {
    if (req.user.role === 'vendor') {
      // Vendors can only access their own bids
      if (bid.vendorId.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to access this bid');
      }
    } else {
      // Others can only access bids from their organization
      if (bid.rfqId.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to access this bid');
      }
    }
  }

  res.status(200).json({
    success: true,
    data: bid,
  });
}));

// Create bid
router.post('/', protect, authorize('super_admin', 'org_admin', 'interior_designer', 'vendor'), validate(createBidSchema), asyncHandler(async (req, res) => {
  // Check if RFQ exists
  const rfq = await RFQ.findById(req.body.rfqId);
  if (!rfq) {
    res.status(404);
    throw new Error('RFQ not found');
  }

  // Check if RFQ is still open for bids
  if (rfq.deadline < new Date()) {
    res.status(400);
    throw new Error('RFQ deadline has passed');
  }

  // If user is a vendor, check if they are invited to this RFQ
  if (req.user.role === 'vendor') {
    if (!rfq.vendors.includes(req.user._id)) {
      res.status(403);
      throw new Error('You are not invited to bid on this RFQ');
    }

    // Set vendor ID to current user
    req.body.vendorId = req.user._id;
  } else {
    // If not vendor, check if vendor exists and belongs to the same organization
    const vendor = await User.findById(req.body.vendorId);
    if (!vendor) {
      res.status(404);
      throw new Error('Vendor not found');
    }

    if (req.user.role !== 'super_admin') {
      if (!vendor.organizationId) {
        res.status(400);
        throw new Error('Vendor organization not set');
      }

      if (vendor.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Vendor does not belong to your organization');
      }
    }
  }

  // Check if vendor has already submitted a bid for this RFQ
  const existingBid = await Bid.findOne({
    rfqId: req.body.rfqId,
    vendorId: req.body.vendorId,
    status: { $ne: 'withdrawn' },
  });

  if (existingBid) {
    res.status(400);
    throw new Error('Vendor has already submitted a bid for this RFQ');
  }

  // Calculate amounts
  const items = req.body.items.map(item => ({
    ...item,
    amount: item.quantity * item.rate,
  }));

  const bid = await Bid.create({
    ...req.body,
    items,
    submittedBy: req.user._id,
    submittedAt: new Date(),
    status: 'submitted',
  });

  res.status(201).json({
    success: true,
    data: bid,
  });
}));

// Update bid
router.put('/:id', protect, validate(updateBidSchema), asyncHandler(async (req, res) => {
  let bid = await Bid.findById(req.params.id);

  if (!bid) {
    res.status(404);
    throw new Error('Bid not found');
  }

  // Check if user has access to update this bid
  if (req.user.role !== 'super_admin') {
    if (req.user.role === 'vendor') {
      // Vendors can only update their own bids
      if (bid.vendorId.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to update this bid');
      }
    } else {
      // Others can only update bids from their organization
      const rfq = await RFQ.findById(bid.rfqId);
      if (rfq.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to update this bid');
      }
    }
  }

  // If items are being updated, recalculate amounts
  if (req.body.items) {
    const items = req.body.items.map(item => ({
      ...item,
      amount: item.quantity * item.rate,
    }));

    req.body.items = items;
  }

  bid = await Bid.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    data: bid,
  });
}));

// Delete bid
router.delete('/:id', protect, asyncHandler(async (req, res) => {
  const bid = await Bid.findById(req.params.id);

  if (!bid) {
    res.status(404);
    throw new Error('Bid not found');
  }

  // Check if user has access to delete this bid
  if (req.user.role !== 'super_admin') {
    if (req.user.role === 'vendor') {
      // Vendors can only delete their own bids
      if (bid.vendorId.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to delete this bid');
      }
    } else {
      // Others can only delete bids from their organization
      const rfq = await RFQ.findById(bid.rfqId);
      if (rfq.organizationId.toString() !== req.user.organizationId.toString()) {
        res.status(403);
        throw new Error('Not authorized to delete this bid');
      }
    }
  }

  await bid.remove();

  res.status(200).json({
    success: true,
    message: 'Bid deleted successfully',
  });
}));

// Evaluate bid
router.put('/:id/evaluate', protect, authorize('super_admin', 'org_admin', 'interior_designer'), validate(evaluateBidSchema), asyncHandler(async (req, res) => {
  const bid = await Bid.findById(req.params.id);

  if (!bid) {
    res.status(404);
    throw new Error('Bid not found');
  }

  // Check if user has access to evaluate this bid
  const rfq = await RFQ.findById(bid.rfqId);
  if (req.user.role !== 'super_admin' && rfq.organizationId.toString() !== req.user.organizationId.toString()) {
    res.status(403);
    throw new Error('Not authorized to evaluate this bid');
  }

  // Update bid with evaluation
  bid.evaluation = req.body;
  bid.status = 'under_evaluation';

  await bid.save();

  res.status(200).json({
    success: true,
    data: bid,
  });
}));

// Select bid
router.put('/:id/select', protect, authorize('super_admin', 'org_admin', 'interior_designer'), asyncHandler(async (req, res) => {
  const bid = await Bid.findById(req.params.id);

  if (!bid) {
    res.status(404);
    throw new Error('Bid not found');
  }

  // Check if user has access to select this bid
  const rfq = await RFQ.findById(bid.rfqId);
  if (req.user.role !== 'super_admin' && rfq.organizationId.toString() !== req.user.organizationId.toString()) {
    res.status(403);
    throw new Error('Not authorized to select this bid');
  }

  // Update bid status to selected
  bid.status = 'selected';

  // Mark other bids for this RFQ as rejected
  await Bid.updateMany(
    { rfqId: bid.rfqId, _id: { $ne: bid._id } },
    { status: 'rejected' }
  );

  // Update RFQ status to closed
  rfq.status = 'closed';
  await rfq.save();

  await bid.save();

  res.status(200).json({
    success: true,
    data: bid,
  });
}));

module.exports = router;