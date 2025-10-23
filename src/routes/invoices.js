const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect, authorize, organizationAccess } = require('../middleware/auth');
const Invoice = require('../models/Invoice');
const Tenant = require('../models/Tenant');
const Building = require('../models/Building');
const { createInvoiceSchema, updateInvoiceSchema, addPaymentSchema } = require('../validators/invoice');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all invoices
router.get('/', protect, asyncHandler(async (req, res) => {
  const { tenantId, status } = req.query;
  
  // Build query
  const query = {};
  
  // If not super admin, only show invoices from the same organization
  if (req.user.role !== 'super_admin') {
    const buildings = await Building.find({ organizationId: req.user.organizationId });
    const buildingIds = buildings.map(b => b._id);
    query.buildingId = { $in: buildingIds };
  }
  
  if (tenantId) query.tenantId = tenantId;
  if (status) query.status = status;
  
  const invoices = await Invoice.find(query)
    .populate('tenantId', 'name contact')
    .populate('buildingId', 'name');
  
  res.status(200).json({
    success: true,
    count: invoices.length,
    data: invoices,
  });
}));

// Get invoice by ID
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id)
    .populate('tenantId', 'name contact address')
    .populate('buildingId', 'name address');
  
  if (!invoice) {
    res.status(404);
    throw new Error('Invoice not found');
  }
  
  // Check if user has access to this invoice
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(invoice.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to access this invoice');
    }
  }
  
  res.status(200).json({
    success: true,
    data: invoice,
  });
}));

// Create invoice
router.post('/', protect, authorize('super_admin', 'org_admin', 'finance_manager'), validate(createInvoiceSchema), asyncHandler(async (req, res) => {
  // Check if tenant exists and user has access
  const tenant = await Tenant.findById(req.body.tenantId);
  if (!tenant) {
    res.status(404);
    throw new Error('Tenant not found');
  }
  
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(tenant.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to create invoices for this tenant');
    }
  }
  
  // Calculate subtotal and total
  const subtotal = req.body.items.reduce((sum, item) => sum + (item.amount * item.quantity), 0);
  const tax = req.body.tax || 0;
  const total = subtotal + tax;
  
  // Generate invoice number
  const invoiceCount = await Invoice.countDocuments();
  const invoiceNumber = `INV-${String(invoiceCount + 1).padStart(6, '0')}`;
  
  // Set building ID from tenant
  req.body.buildingId = tenant.buildingId;
  req.body.subtotal = subtotal;
  req.body.tax = tax;
  req.body.total = total;
  req.body.invoiceNumber = invoiceNumber;
  
  const invoice = await Invoice.create(req.body);
  
  res.status(201).json({
    success: true,
    data: invoice,
  });
}));

// Update invoice
router.put('/:id', protect, validate(updateInvoiceSchema), asyncHandler(async (req, res) => {
  let invoice = await Invoice.findById(req.params.id);
  
  if (!invoice) {
    res.status(404);
    throw new Error('Invoice not found');
  }
  
  // Check if user has access to update this invoice
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(invoice.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this invoice');
    }
  }
  
  // If items are being updated, recalculate subtotal and total
  if (req.body.items) {
    const subtotal = req.body.items.reduce((sum, item) => sum + (item.amount * item.quantity), 0);
    const tax = req.body.tax || invoice.tax || 0;
    const total = subtotal + tax;
    
    req.body.subtotal = subtotal;
    req.body.tax = tax;
    req.body.total = total;
  }
  
  invoice = await Invoice.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  
  res.status(200).json({
    success: true,
    data: invoice,
  });
}));

// Delete invoice
router.delete('/:id', protect, authorize('super_admin', 'org_admin', 'finance_manager'), asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  
  if (!invoice) {
    res.status(404);
    throw new Error('Invoice not found');
  }
  
  // Check if user has access to delete this invoice
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(invoice.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this invoice');
    }
  }
  
  await invoice.remove();
  
  res.status(200).json({
    success: true,
    message: 'Invoice deleted successfully',
  });
}));

// Add payment to invoice
router.post('/:id/payments', protect, authorize('super_admin', 'org_admin', 'finance_manager'), validate(addPaymentSchema), asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  
  if (!invoice) {
    res.status(404);
    throw new Error('Invoice not found');
  }
  
  // Check if user has access to update this invoice
  if (req.user.role !== 'super_admin') {
    const building = await Building.findById(invoice.buildingId);
    if (building.organizationId.toString() !== req.user.organizationId.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this invoice');
    }
  }
  
  // Add payment
  invoice.payments.push(req.body);
  
  // Calculate total payments
  const totalPayments = invoice.payments.reduce((sum, payment) => sum + payment.amount, 0);
  
  // Update status based on payments
  if (totalPayments >= invoice.total) {
    invoice.status = 'paid';
  } else if (totalPayments > 0) {
    invoice.status = 'partially_paid';
  }
  
  await invoice.save();
  
  res.status(200).json({
    success: true,
    data: invoice,
  });
}));

module.exports = router;