const Activity = require('../models/Activity');

// Fire-and-forget: activity logging should never break the main request
module.exports = (req, type, message) => {
  Activity.create({
    schoolId: req.user.schoolId,
    type,
    message,
    actor: req.user.name,
  }).catch(() => {});
};
