const { Router } = require('express');
const { authenticate, requireAdmin } = require('../middleware/auth');
const ctrl = require('../controllers/paymentsController');

const router = Router();

router.get('/', authenticate, requireAdmin, ctrl.list);
router.post('/', authenticate, ctrl.create);

module.exports = router;
