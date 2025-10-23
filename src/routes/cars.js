const { Router } = require('express');
const { requireAdmin, authenticate } = require('../middleware/auth');
const carsCtrl = require('../controllers/carsController');

const router = Router();

router.get('/', carsCtrl.list);
router.get('/available', carsCtrl.available);
router.get('/:id', carsCtrl.get);

router.post('/', authenticate, requireAdmin, carsCtrl.create);
router.put('/:id', authenticate, requireAdmin, carsCtrl.update);
router.delete('/:id', authenticate, requireAdmin, carsCtrl.remove);
router.post('/:id/images', authenticate, requireAdmin, carsCtrl.addImage);

module.exports = router;
