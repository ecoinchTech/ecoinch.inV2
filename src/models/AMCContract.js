const mongoose = require('mongoose');

const amcContractSchema = new mongoose.Schema(
{
title: {
type: String,
required: [true, 'Please add a contract title'],
trim: true,
},
description: {
type: String,
required: [true, 'Please add a contract description'],
},
startDate: {
type: Date,
required: [true, 'Please add a start date'],
},
endDate: {
type: Date,
required: [true, 'Please add an end date'],
},
vendorId: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Vendor',
required: [true, 'Please specify a vendor'],
},
buildingId: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Building',
required: [true, 'Please specify a building'],
},
status: {
type: String,
enum: ['active', 'expired', 'pending_renewal'],
default: 'active',
},
reminders: [
{
type: Date,
},
],
slaTerms: {
responseTime: {
type: Number, // in hours
required: [true, 'Please specify response time SLA'],
},
resolutionTime: {
type: Number, // in hours
required: [true, 'Please specify resolution time SLA'],
},
availability: {
type: Number, // percentage
min: [0, 'Availability must be between 0 and 100'],
max: [100, 'Availability must be between 0 and 100'],
},
terms: {
type: String,
},
},
value: {
type: Number,
required: [true, 'Please specify contract value'],
min: [0, 'Contract value must be a positive number'],
},
renewalReminderDays: {
type: Number,
default: 30,
},
isActive: {
type: Boolean,
default: true,
},
},
{
timestamps: true,
}
);

// Index for better query performance
amcContractSchema.index({ buildingId: 1, status: 1 });
amcContractSchema.index({ vendorId: 1, status: 1 });

module.exports = mongoose.model('AMCContract', amcContractSchema);
