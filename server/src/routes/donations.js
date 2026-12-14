const router = require('express').Router();
const crypto = require('crypto');
const Donation = require('../models/Donation');
const { protect, allow } = require('../middleware/auth');
const { distanceKm } = require('../utils/geo');

router.use(protect);

const EXPIRY_ALERT_HOURS = 3;
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/donations  - search & filter available food (NGOs / admin)
// query: q, foodType, status, minMeals, lat, lng, radiusKm
router.get('/', async (req, res) => {
  const { q, foodType, status = 'available', minMeals, lat, lng, radiusKm } = req.query;
  const filter = {};
  if (status !== 'all') filter.status = status;
  if (foodType) filter.foodType = foodType;
  if (minMeals) filter.meals = { $gte: Number(minMeals) };
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { pickupAddress: rx }];
  }
  if (status === 'available') filter.expiresAt = { $gt: new Date() };

  let donations = await Donation.find(filter).populate('donor', 'name organisation phone city').sort({ expiresAt: 1 }).lean();

  const origin = lat && lng ? { lat: Number(lat), lng: Number(lng) } : req.user.location;
  if (origin && origin.lat != null) {
    donations = donations.map((d) => ({ ...d, distanceKm: Number(distanceKm(origin, d.location).toFixed(2)) }));
    if (radiusKm) donations = donations.filter((d) => d.distanceKm <= Number(radiusKm));
    donations.sort((a, b) => a.distanceKm - b.distanceKm);
  }
  res.json(donations);
});

// GET /api/donations/mine - donor's listings or NGO's claimed donations
router.get('/mine', async (req, res) => {
  if (req.user.role === 'donor') {
    const list = await Donation.find({ donor: req.user._id })
      .select('+pickupOtp')
      .populate('claimedBy', 'name organisation phone')
      .sort({ createdAt: -1 });
    return res.json(list);
  }
  const list = await Donation.find({ claimedBy: req.user._id }).populate('donor', 'name organisation phone').sort({ claimedAt: -1 });
  res.json(list);
});

// GET /api/donations/alerts - donor's listings close to expiry that nobody has claimed yet
router.get('/alerts', allow(['donor']), async (req, res) => {
  const soon = new Date(Date.now() + EXPIRY_ALERT_HOURS * 60 * 60 * 1000);
  const list = await Donation.find({
    donor: req.user._id,
    status: 'available',
    expiresAt: { $gt: new Date(), $lte: soon },
  }).sort({ expiresAt: 1 });
  res.json(
    list.map((d) => ({
      id: d._id,
      title: d.title,
      expiresAt: d.expiresAt,
      minutesLeft: Math.round((d.expiresAt - Date.now()) / 60000),
      message: `"${d.title}" expires in ${Math.round((d.expiresAt - Date.now()) / 60000)} min and is still unclaimed`,
    }))
  );
});

// POST /api/donations - donor lists surplus food
router.post('/', allow(['donor']), async (req, res) => {
  try {
    const { title, description, foodType, meals, weightKg, expiresAt, pickupAddress, location } = req.body;
    if (new Date(expiresAt) <= new Date()) return res.status(400).json({ message: 'Expiry time must be in the future' });
    const donation = await Donation.create({
      donor: req.user._id,
      title,
      description,
      foodType,
      meals,
      weightKg,
      expiresAt,
      pickupAddress,
      location: location && location.lat != null ? location : req.user.location,
    });
    res.status(201).json(donation);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST /api/donations/:id/claim - NGO claims a donation, a 6-digit pickup OTP is generated for the donor
router.post('/:id/claim', allow(['ngo']), async (req, res) => {
  const otp = crypto.randomInt(100000, 1000000).toString();
  // atomic update so two NGOs can't claim the same food
  const donation = await Donation.findOneAndUpdate(
    { _id: req.params.id, status: 'available', expiresAt: { $gt: new Date() } },
    { status: 'claimed', claimedBy: req.user._id, claimedAt: new Date(), pickupOtp: otp },
    { new: true }
  );
  if (!donation) return res.status(409).json({ message: 'Donation is no longer available' });
  res.json({ message: 'Claimed. Ask the donor for the pickup OTP when you collect the food.', donation });
});

// POST /api/donations/:id/verify-pickup - NGO enters OTP given by donor at pickup
router.post('/:id/verify-pickup', allow(['ngo']), async (req, res) => {
  const donation = await Donation.findOne({ _id: req.params.id, claimedBy: req.user._id }).select('+pickupOtp');
  if (!donation) return res.status(404).json({ message: 'Donation not found' });
  if (donation.status !== 'claimed') return res.status(400).json({ message: `Donation is ${donation.status}` });
  if (String(req.body.otp) !== donation.pickupOtp) return res.status(400).json({ message: 'Incorrect OTP' });

  donation.status = 'collected';
  donation.collectedAt = new Date();
  donation.pickupOtp = undefined;
  await donation.save();
  res.json({ message: 'Pickup verified', donation });
});

// POST /api/donations/:id/release - NGO gives up a claim
router.post('/:id/release', allow(['ngo']), async (req, res) => {
  const donation = await Donation.findOneAndUpdate(
    { _id: req.params.id, claimedBy: req.user._id, status: 'claimed' },
    { status: 'available', $unset: { claimedBy: 1, claimedAt: 1, pickupOtp: 1 } },
    { new: true }
  );
  if (!donation) return res.status(404).json({ message: 'Nothing to release' });
  res.json(donation);
});

// DELETE /api/donations/:id - donor cancels an unclaimed listing (admin can cancel any)
router.delete('/:id', allow(['donor', 'admin']), async (req, res) => {
  const filter = { _id: req.params.id, status: 'available' };
  if (req.user.role === 'donor') filter.donor = req.user._id;
  const donation = await Donation.findOneAndUpdate(filter, { status: 'cancelled' }, { new: true });
  if (!donation) return res.status(404).json({ message: 'Only unclaimed listings can be cancelled' });
  res.json(donation);
});

module.exports = router;
