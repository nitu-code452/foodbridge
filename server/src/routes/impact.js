const router = require('express').Router();
const Donation = require('../models/Donation');
const { protect } = require('../middleware/auth');

// Approximate emission factor: ~2.5 kg CO2e avoided per kg of food not sent to landfill.
// Kept as a constant so it can be tuned.
const CO2_PER_KG_FOOD = 2.5;

// GET /api/impact - platform-wide impact (public)
// GET /api/impact/me - impact of the logged-in donor or NGO
async function summarise(match) {
  const [totals] = await Donation.aggregate([
    { $match: { ...match, status: 'collected' } },
    { $group: { _id: null, meals: { $sum: '$meals' }, kg: { $sum: '$weightKg' }, donations: { $sum: 1 } } },
  ]);
  const monthly = await Donation.aggregate([
    { $match: { ...match, status: 'collected' } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$collectedAt' } },
        meals: { $sum: '$meals' },
        kg: { $sum: '$weightKg' },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  const byStatus = await Donation.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }]);

  const kg = totals ? totals.kg : 0;
  return {
    mealsServed: totals ? totals.meals : 0,
    foodRescuedKg: Number(kg.toFixed(1)),
    co2AvoidedKg: Number((kg * CO2_PER_KG_FOOD).toFixed(1)),
    donationsCollected: totals ? totals.donations : 0,
    byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
    monthly: monthly.map((m) => ({ month: m._id, meals: m.meals, kg: m.kg })),
  };
}

router.get('/', async (req, res) => res.json(await summarise({})));

router.get('/me', protect, async (req, res) => {
  const match = req.user.role === 'ngo' ? { claimedBy: req.user._id } : req.user.role === 'donor' ? { donor: req.user._id } : {};
  res.json(await summarise(match));
});

module.exports = router;
