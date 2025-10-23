const { Router } = require('express');
const { authenticate, requireAdmin } = require('../middleware/auth');
const ctrl = require('../controllers/reservationsController');

const router = Router();

router.get('/', authenticate, ctrl.list);
router.get('/price', ctrl.price);
router.get('/:id', authenticate, ctrl.get);
router.post('/', authenticate, ctrl.create);

router.post('/:id/confirm', authenticate, requireAdmin, ctrl.confirm);
router.post('/:id/cancel', authenticate, ctrl.cancel);
router.post('/:id/pickup', authenticate, requireAdmin, ctrl.pickup);
router.post('/:id/return', authenticate, requireAdmin, ctrl.returned);

module.exports = router;
