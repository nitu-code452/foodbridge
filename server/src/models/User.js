const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['donor', 'ngo', 'admin'], default: 'donor' },
    // donors: restaurant / hostel / caterer name; NGOs: organisation name
    organisation: { type: String, trim: true },
    phone: String,
    city: String,
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
