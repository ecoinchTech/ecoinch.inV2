const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

// Create transporter
const createTransporter = () => {
  return nodemailer.createTransporter({
    service: process.env.EMAIL_SERVICE,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

// Send welcome email
const sendWelcomeEmail = async (email, name) => {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to: email,
    subject: 'Welcome to Building Management Platform',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Welcome to Building Management Platform!</h2>
        <p>Hello ${name},</p>
        <p>Thank you for registering with our platform. We're excited to have you on board.</p>
        <p>With our platform, you can manage buildings, maintenance contracts, inventory, projects, and much more.</p>
        <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
        <p>Best regards,<br>The Building Management Platform Team</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

// Send password reset email
const sendPasswordResetEmail = async (email, name, resetUrl) => {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to: email,
    subject: 'Password Reset Request',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Password Reset Request</h2>
        <p>Hello ${name},</p>
        <p>You requested a password reset for your account. Please click the button below to reset your password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">Reset Password</a>
        </div>
        <p>This link will expire in 10 minutes. If you didn't request this, please ignore this email.</p>
        <p>Best regards,<br>The Building Management Platform Team</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

// Send password reset confirmation email
const sendPasswordResetConfirmationEmail = async (email, name) => {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to: email,
    subject: 'Password Reset Successful',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Password Reset Successful</h2>
        <p>Hello ${name},</p>
        <p>Your password has been successfully reset. You can now log in with your new password.</p>
        <p>If you didn't initiate this request, please contact our support team immediately.</p>
        <p>Best regards,<br>The Building Management Platform Team</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

// Send password change confirmation email
const sendPasswordChangeConfirmationEmail = async (email, name) => {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to: email,
    subject: 'Password Changed Successfully',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Password Changed Successfully</h2>
        <p>Hello ${name},</p>
        <p>Your password has been successfully changed. You can now log in with your new password.</p>
        <p>If you didn't initiate this request, please contact our support team immediately.</p>
        <p>Best regards,<br>The Building Management Platform Team</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

// Send AMC renewal reminder email
const sendAMCRenewalReminderEmail = async (email, name, contractTitle, renewalDate, daysRemaining) => {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to: email,
    subject: `AMC Contract Renewal Reminder: ${contractTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>AMC Contract Renewal Reminder</h2>
        <p>Hello ${name},</p>
        <p>This is a reminder that your AMC contract <strong>${contractTitle}</strong> is due for renewal in <strong>${daysRemaining} days</strong> on <strong>${renewalDate.toLocaleDateString()}</strong>.</p>
        <p>Please take the necessary action to renew the contract to avoid any service interruption.</p>
        <p>Best regards,<br>The Building Management Platform Team</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

// Send low stock alert email
const sendLowStockAlertEmail = async (email, name, itemName, currentQuantity, reorderPoint) => {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to: email,
    subject: `Low Stock Alert: ${itemName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Low Stock Alert</h2>
        <p>Hello ${name},</p>
        <p>This is to inform you that the inventory item <strong>${itemName}</strong> is running low on stock.</p>
        <p>Current quantity: <strong>${currentQuantity}</strong></p>
        <p>Reorder point: <strong>${reorderPoint}</strong></p>
        <p>Please take the necessary action to restock this item.</p>
        <p>Best regards,<br>The Building Management Platform Team</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

// Send work order assignment email
const sendWorkOrderAssignmentEmail = async (email, name, workOrderTitle, priority, dueDate) => {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to: email,
    subject: `New Work Order Assigned: ${workOrderTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>New Work Order Assigned</h2>
        <p>Hello ${name},</p>
        <p>A new work order has been assigned to you:</p>
        <p><strong>Title:</strong> ${workOrderTitle}</p>
        <p><strong>Priority:</strong> ${priority}</p>
        <p><strong>Due Date:</strong> ${dueDate.toLocaleDateString()}</p>
        <p>Please log in to the platform to view the details and take necessary action.</p>
        <p>Best regards,<br>The Building Management Platform Team</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

// Send invoice due reminder email
const sendInvoiceDueReminderEmail = async (email, name, invoiceNumber, dueDate, amount) => {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to: email,
    subject: `Invoice Due Reminder: ${invoiceNumber}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Invoice Due Reminder</h2>
        <p>Hello ${name},</p>
        <p>This is a reminder that your invoice <strong>${invoiceNumber}</strong> is due on <strong>${dueDate.toLocaleDateString()}</strong>.</p>
        <p><strong>Amount Due:</strong> ${amount}</p>
        <p>Please make the payment before the due date to avoid any late fees.</p>
        <p>Best regards,<br>The Building Management Platform Team</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

module.exports = {
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendPasswordResetConfirmationEmail,
  sendPasswordChangeConfirmationEmail,
  sendAMCRenewalReminderEmail,
  sendLowStockAlertEmail,
  sendWorkOrderAssignmentEmail,
  sendInvoiceDueReminderEmail,
};