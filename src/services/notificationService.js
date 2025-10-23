const logger = require('../utils/logger');
const emailService = require('./emailService');
const User = require('../models/User');
const AMCContract = require('../models/AMCContract');
const InventoryItem = require('../models/InventoryItem');
const WorkOrder = require('../models/WorkOrder');
const Invoice = require('../models/Invoice');
const asyncHandler = require('express-async-handler');
const cron = require('node-cron');

// Check and send AMC renewal reminders
const checkAMCRenewalReminders = asyncHandler(async () => {
  logger.info('Checking AMC renewal reminders');
  
  // Get contracts that need renewal reminders
  const today = new Date();
  const reminderDate = new Date(today);
  reminderDate.setDate(today.getDate() + 30); // 30 days from now
  
  const contracts = await AMCContract.find({
    status: 'active',
    endDate: { $lte: reminderDate },
    $or: [
      { reminders: { $size: 0 } },
      { reminders: { $lt: today } }
    ]
  }).populate('buildingId');
  
  for (const contract of contracts) {
    try {
      // Calculate days remaining
      const daysRemaining = Math.ceil((contract.endDate - today) / (1000 * 60 * 60 * 24));
      
      // Get facility manager
      const facilityManager = await User.findById(contract.buildingId.facilityManagerId);
      
      if (facilityManager && facilityManager.isActive) {
        // Send email reminder
        await emailService.sendAMCRenewalReminderEmail(
          facilityManager.email,
          facilityManager.name,
          contract.title,
          contract.endDate,
          daysRemaining
        );
        
        // Update contract reminders
        contract.reminders.push(today);
        await contract.save();
        
        logger.info(`AMC renewal reminder sent for contract ${contract._id}`);
      }
    } catch (error) {
      logger.error(`Error sending AMC renewal reminder for contract ${contract._id}:`, error);
    }
  }
});

// Check and send low stock alerts
const checkLowStockAlerts = asyncHandler(async () => {
  logger.info('Checking low stock alerts');
  
  // Get inventory items below reorder point
  const lowStockItems = await InventoryItem.find({
    quantity: { $lte: '$reorderPoint' },
    isActive: true
  }).populate('buildingId');
  
  for (const item of lowStockItems) {
    try {
      // Get facility manager
      const facilityManager = await User.findById(item.buildingId.facilityManagerId);
      
      if (facilityManager && facilityManager.isActive) {
        // Send email alert
        await emailService.sendLowStockAlertEmail(
          facilityManager.email,
          facilityManager.name,
          item.name,
          item.quantity,
          item.reorderPoint
        );
        
        logger.info(`Low stock alert sent for item ${item._id}`);
      }
    } catch (error) {
      logger.error(`Error sending low stock alert for item ${item._id}:`, error);
    }
  }
});

// Send work order assignment notification
const sendWorkOrderAssignmentNotification = asyncHandler(async (workOrderId) => {
  try {
    const workOrder = await WorkOrder.findById(workOrderId)
      .populate('assignedTo')
      .populate('buildingId');
    
    if (!workOrder || !workOrder.assignedTo || !workOrder.assignedTo.isActive) {
      return;
    }
    
    // Send email notification
    await emailService.sendWorkOrderAssignmentEmail(
      workOrder.assignedTo.email,
      workOrder.assignedTo.name,
      workOrder.title,
      workOrder.priority,
      workOrder.dueDate
    );
    
    logger.info(`Work order assignment notification sent for work order ${workOrderId}`);
  } catch (error) {
    logger.error(`Error sending work order assignment notification for work order ${workOrderId}:`, error);
  }
});

// Send invoice due reminder
const sendInvoiceDueReminder = asyncHandler(async (invoiceId) => {
  try {
    const invoice = await Invoice.findById(invoiceId)
      .populate('tenantId');
    
    if (!invoice || !invoice.tenantId) {
      return;
    }
    
    // Send email reminder
    await emailService.sendInvoiceDueReminderEmail(
      invoice.tenantId.contact.primary.email,
      invoice.tenantId.contact.primary.name,
      invoice.invoiceNumber,
      invoice.dueDate,
      invoice.total
    );
    
    logger.info(`Invoice due reminder sent for invoice ${invoiceId}`);
  } catch (error) {
    logger.error(`Error sending invoice due reminder for invoice ${invoiceId}:`, error);
  }
});

// Schedule all notification checks
const scheduleNotifications = () => {
  // Check AMC renewal reminders daily at 9 AM
  cron.schedule('0 9 * * *', checkAMCRenewalReminders);
  
  // Check low stock alerts daily at 10 AM
  cron.schedule('0 10 * * *', checkLowStockAlerts);
  
  // Check invoice due reminders daily at 11 AM
  cron.schedule('0 11 * * *', async () => {
    logger.info('Checking invoice due reminders');
    
    // Get invoices due in 3 days
    const today = new Date();
    const dueDate = new Date(today);
    dueDate.setDate(today.getDate() + 3);
    
    const invoices = await Invoice.find({
      status: { $in: ['pending', 'partially_paid'] },
      dueDate: { $lte: dueDate }
    });
    
    for (const invoice of invoices) {
      await sendInvoiceDueReminder(invoice._id);
    }
  });
  
  logger.info('Notification jobs scheduled');
};

module.exports = {
  checkAMCRenewalReminders,
  checkLowStockAlerts,
  sendWorkOrderAssignmentNotification,
  sendInvoiceDueReminder,
  scheduleNotifications,
};