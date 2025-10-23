const mongoose = require('mongoose');

const workOrderSchema = new mongoose.Schema(
{
title: {
type: String,
required: [true, 'Please add a work order title'],
trim: true,
},
description: {
type: String,
required: [true, 'Please add a work order description'],
},
buildingId: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Building',
required: [true, 'Please specify a building'],
},
assignedTo: {
type: mongoose.Schema.Types.ObjectId,
ref: 'User',
},
assignedBy: {
type: mongoose.Schema.Types.ObjectId,
ref: 'User',
required: [true, 'Please specify who assigned this work order'],
},
priority: {
type: String,
enum: ['low', 'medium', 'high', 'emergency'],
default: 'medium',
},
status: {
type: String,
enum: ['open', 'in_progress', 'awaiting_parts', 'completed', 'closed', 'cancelled'],
default: 'open',
},
category: {
type: String,
enum: [
'electrical',
'plumbing',
'hvac',
'carpentry',
'painting',
'cleaning',
'safety',
'general',
],
default: 'general',
},
estimatedDuration: {
type: Number, // in hours
min: [0, 'Duration must be positive'],
},
actualDuration: {
type: Number, // in hours
min: [0, 'Duration must be positive'],
},
scheduledDate: {
type: Date,
},
completedDate: {
type: Date,
},
amcContractId: {
type: mongoose.Schema.Types.ObjectId,
ref: 'AMCContract',
},
location: {
type: String,
},
photos: [
{
url: String,
caption: String,
uploadedBy: {
type: mongoose.Schema.Types.ObjectId,
ref: 'User',
},
uploadedAt: {
type: Date,
default: Date.now,
},
},
],
partsUsed: [
{
inventoryItemId: {
type: mongoose.Schema.Types.ObjectId,
ref: 'InventoryItem',
},
quantity: {
type: Number,
required: [true, 'Please specify quantity used'],
min: [1, 'Quantity must be at least 1'],
},
},
],
cost: {
type: Number,
min: [0, 'Cost must be positive'],
},
statusHistory: [
{
status: {
type: String,
enum: ['open', 'in_progress', 'awaiting_parts', 'completed', 'closed', 'cancelled'],
required: true,
},
updatedBy: {
type: mongoose.Schema.Types.ObjectId,
ref: 'User',
required: true,
},
updatedAt: {
type: Date,
default: Date.now,
},
notes: String,
},
],
tags: [String],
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
workOrderSchema.index({ buildingId: 1, status: 1 });
workOrderSchema.index({ assignedTo: 1, status: 1 });
workOrderSchema.index({ scheduledDate: 1, status: 1 });

module.exports = mongoose.model('WorkOrder', workOrderSchema);
