const router = require('express').Router();
const User = require('../models/User');
const Donation = require('../models/Donation');
const { protect, allow } = require('../middleware/auth');
const { distanceKm } = require('../utils/geo');

router.use(protect);

// GET /api/ngos/match/:donationId?radiusKm=10
// Returns NGOs nearest to a donation's pickup point, so donors/admins can see who can collect it.
router.get('/match/:donationId', allow(['donor', 'admin']), async (req, res) => {
  const donation = await Donation.findById(req.params.donationId);
  if (!donation) return res.status(404).json({ message: 'Donation not found' });
  if (req.user.role === 'donor' && !donation.donor.equals(req.user._id)) {
    return res.status(403).json({ message: 'Not your donation' });
  }

  const radius = Number(req.query.radiusKm) || 10;
  const ngos = await User.find({ role: 'ngo', isActive: true, 'location.lat': { $ne: null } })
    .select('name organisation phone city location')
    .lean();

  const matches = ngos
    .map((n) => ({ ...n, distanceKm: Number(distanceKm(donation.location, n.location).toFixed(2)) }))
    .filter((n) => n.distanceKm <= radius)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  res.json({ donationId: donation._id, radiusKm: radius, matches });
});

module.exports = router;
