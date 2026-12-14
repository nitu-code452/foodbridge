const router = require('express').Router();
const User = require('../models/User');
const Donation = require('../models/Donation');
const { protect, allow } = require('../middleware/auth');

router.use(protect, allow(['admin']));

// GET /api/admin/users?role=ngo
router.get('/users', async (req, res) => {
  const filter = req.query.role ? { role: req.query.role } : {};
  res.json(await User.find(filter).sort({ createdAt: -1 }));
});

// PATCH /api/admin/users/:id/toggle - enable / disable an account
router.patch('/users/:id/toggle', async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (user.role === 'admin') return res.status(400).json({ message: 'Cannot disable an admin' });
  user.isActive = !user.isActive;
  await user.save();
  res.json(user);
});

// GET /api/admin/donations?status=claimed
router.get('/donations', async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  res.json(
    await Donation.find(filter)
      .populate('donor', 'name organisation')
      .populate('claimedBy', 'name organisation')
      .sort({ createdAt: -1 })
      .limit(200)
  );
});

module.exports = router;
