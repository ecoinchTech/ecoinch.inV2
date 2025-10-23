
const mongoose = require('mongoose');

const vendorSchema = new mongoose.Schema(
{
name: {
type: String,
required: [true, 'Please add a vendor name'],
trim: true,
},
contact: {
primary: {
name: {
type: String,
required: [true, 'Please add primary contact name'],
},
email: {
type: String,
required: [true, 'Please add primary contact email'],
lowercase: true,
match: [
/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
'Please add a valid email',
],
},
phone: {
type: String,
required: [true, 'Please add primary contact phone'],
},
},
secondary: {
name: String,
email: {
type: String,
lowercase: true,
match: [
/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
'Please add a valid email',
],
},
phone: String,
},
},
address: {
street: {
type: String,
required: [true, 'Please add a street address'],
},
city: {
type: String,
required: [true, 'Please add a city'],
},
state: {
type: String,
required: [true, 'Please add a state'],
},
zipCode: {
type: String,
required: [true, 'Please add a zip code'],
},
country: {
type: String,
required: [true, 'Please add a country'],
},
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
'security',
'landscaping',
'elevator',
'fire_safety',
'other',
],
required: [true, 'Please specify vendor category'],
},
services: [String],
organizationId: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Organization',
required: [true, 'Please specify an organization'],
},
gstNumber: String,
panNumber: String,
bankDetails: {
accountNumber: String,
ifscCode: String,
bankName: String,
branchName: String,
},
rating: {
type: Number,
min: [0, 'Rating must be between 0 and 5'],
max: [5, 'Rating must be between 0 and 5'],
default: 0,
},
performance: {
onTimeDelivery: {
type: Number,
min: [0, 'Must be between 0 and 100'],
max: [100, 'Must be between 0 and 100'],
},
quality: {
type: Number,
min: [0, 'Must be between 0 and 100'],
max: [100, 'Must be between 0 and 100'],
},
responsiveness: {
type: Number,
min: [0, 'Must be between 0 and 100'],
max: [100, 'Must be between 0 and 100'],
},
},
contracts: [
{
type: mongoose.Schema.Types.ObjectId,
ref: 'AMCContract',
},
],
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
vendorSchema.index({ organizationId: 1, category: 1 });
vendorSchema.index({ organizationId: 1, isActive: 1 });

module.exports = mongoose.model('Vendor', vendorSchema);

