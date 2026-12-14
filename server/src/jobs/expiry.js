const Donation = require('../models/Donation');

// Every minute, mark donations whose expiry time has passed as expired
function startExpiryJob() {
  const run = async () => {
    try {
      const { modifiedCount } = await Donation.updateMany(
        { status: { $in: ['available', 'claimed'] }, expiresAt: { $lte: new Date() } },
        { $set: { status: 'expired' } }
      );
      if (modifiedCount) console.log(`[expiry] marked ${modifiedCount} donation(s) as expired`);
    } catch (err) {
      console.error('[expiry] job failed:', err.message);
    }
  };
  run();
  return setInterval(run, 60 * 1000);
}

module.exports = startExpiryJob;
