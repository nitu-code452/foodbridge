const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema(
  {
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: String,
    foodType: { type: String, enum: ['veg', 'non-veg', 'bakery', 'raw', 'packaged', 'other'], default: 'veg' },
    meals: { type: Number, required: true, min: 1 }, // approx. number of meals
    weightKg: { type: Number, required: true, min: 0 },
    expiresAt: { type: Date, required: true },
    pickupAddress: { type: String, required: true },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    status: {
      type: String,
      enum: ['available', 'claimed', 'collected', 'expired', 'cancelled'],
      default: 'available',
    },
    claimedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    claimedAt: Date,
    pickupOtp: { type: String, select: false },
    collectedAt: Date,
  },
  { timestamps: true }
);

donationSchema.index({ status: 1, expiresAt: 1 });
donationSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Donation', donationSchema);
