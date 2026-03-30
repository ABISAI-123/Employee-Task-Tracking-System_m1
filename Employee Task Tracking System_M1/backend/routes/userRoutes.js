const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const User = require('../models/User');

const router = express.Router();

// Get users:
//   - Manager: returns only employees who registered with THIS manager's employeeId
//   - No dummy data — only real registered users
router.get('/', protect, async (req, res) => {
  try {
    let users;
    if (req.user.role === 'admin' || req.user.role === 'manager') {
      if (!req.user.employeeId) {
        // Manager without an employeeId set — return empty list
        users = [];
      } else {
        // Only return employees whose managerId matches this manager's employeeId
        users = await User.find({ 
          role: 'employee',
          managerId: req.user.employeeId 
        }).select('-password');
      }
    } else {
      return res.status(403).json({ message: 'Not authorized as admin or manager' });
    }
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
