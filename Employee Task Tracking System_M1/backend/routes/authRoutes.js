const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'supersecret123';

// ✅ NEW: Check if a manager ID exists (used during employee registration)
router.get('/check-manager', async (req, res) => {
  try {
    const { managerId } = req.query;
    if (!managerId) return res.status(400).json({ exists: false, message: 'managerId is required' });

    const manager = await User.findOne({ 
      employeeId: managerId, 
      role: { $in: ['manager', 'admin'] } 
    });
    
    res.json({ 
      exists: !!manager, 
      managerName: manager ? manager.name : null,
      companyName: manager ? manager.companyName : null
    });
  } catch (error) {
    res.status(500).json({ exists: false, message: error.message });
  }
});

// Register User
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, companyName, employeeId, managerId, department } = req.body;
    
    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }
    
    // For managers: validate employeeId uniqueness if provided
    if ((role === 'manager' || role === 'admin') && employeeId) {
      const empIdExists = await User.findOne({ employeeId });
      if (empIdExists) {
        return res.status(400).json({ message: 'This Manager ID is already taken. Please choose another.' });
      }
    }

    // For employees: validate that the provided managerId actually exists
    if (role === 'employee') {
      if (!managerId) {
        return res.status(400).json({ message: 'Manager ID is required for employee registration' });
      }
      const managerExists = await User.findOne({ 
        employeeId: managerId, 
        role: { $in: ['manager', 'admin'] } 
      });
      if (!managerExists) {
        return res.status(400).json({ message: 'No manager found with this Manager ID' });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name, email, password: hashedPassword, role, companyName,
      department: department || undefined,
      // Manager gets their own employeeId as their unique identifier
      employeeId: (role === 'manager' || role === 'admin') ? (employeeId || undefined) : undefined,
      // Employee links to their manager via managerId
      managerId: role === 'employee' ? managerId : undefined,
    });

    const token = jwt.sign(
      { id: user._id, role: user.role, employeeId: user.employeeId, companyName: user.companyName },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.status(201).json({
      _id: user._id, name: user.name, email: user.email, role: user.role,
      employeeId: user.employeeId, managerId: user.managerId, companyName: user.companyName, token
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Login User
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (user && (await bcrypt.compare(password, user.password))) {
      const token = jwt.sign(
        { id: user._id, role: user.role, employeeId: user.employeeId, companyName: user.companyName },
        JWT_SECRET,
        { expiresIn: '30d' }
      );
      res.json({
        _id: user._id, name: user.name, email: user.email, role: user.role,
        employeeId: user.employeeId, managerId: user.managerId, companyName: user.companyName, token
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
