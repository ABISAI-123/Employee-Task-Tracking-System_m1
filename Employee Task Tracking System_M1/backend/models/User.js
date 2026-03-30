const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['employee', 'manager', 'admin'], default: 'employee' },
  companyName: { type: String },
  employeeId: { type: String, unique: true, sparse: true },
  managerId: { type: String }, // For employees to link to their manager
  department: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
