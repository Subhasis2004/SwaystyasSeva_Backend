const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Not authenticated.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Access denied. Admin only.' });
  }
  next();
};

const requirePatient = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Not authenticated.' });
  }
  if (req.user.role !== 'patient') {
    return res.status(403).json({ success: false, error: 'Access denied. Patient only.' });
  }
  next();
};

// Admin can access any patient, patient can only access their own
const requireOwnerOrAdmin = (paramName = 'patientId') => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Not authenticated.' });
    }
    if (req.user.role === 'admin') return next();
    const paramValue = req.params[paramName];
    if (req.user.patientId && req.user.patientId === paramValue) return next();
    return res.status(403).json({ success: false, error: 'Access denied. You can only access your own data.' });
  };
};

module.exports = { requireAdmin, requirePatient, requireOwnerOrAdmin };
