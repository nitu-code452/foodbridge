// Creates an admin account: npm run seed:admin -- admin@foodbridge.org yourpassword
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

(async () => {
  const [email = 'admin@foodbridge.org', password = 'admin123'] = process.argv.slice(2);
  await mongoose.connect(process.env.MONGO_URI);
  await User.findOneAndUpdate(
    { email },
    { name: 'Admin', email, password: await bcrypt.hash(password, 10), role: 'admin', isActive: true },
    { upsert: true }
  );
  console.log(`Admin ready: ${email}`);
  await mongoose.disconnect();
})();
