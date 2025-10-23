const { Router } = require('express');
const { authenticate, requireAdmin } = require('../middleware/auth');
const ctrl = require('../controllers/reportsController');

const router = Router();

router.get('/revenue', authenticate, requireAdmin, ctrl.revenue);
router.get('/status-counts', authenticate, requireAdmin, ctrl.statusCounts);
router.get('/utilization', authenticate, requireAdmin, ctrl.utilization);

module.exports = router;
