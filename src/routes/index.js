const { Router } = require('express');
const authRoutes = require('./auth');
const carRoutes = require('./cars');
const reservationRoutes = require('./reservations');
const paymentRoutes = require('./payments');
const reportRoutes = require('./reports');

const router = Router();

router.get('/', (req, res) => {
  res.json({ message: 'Car Rental API v1' });
});

router.use('/auth', authRoutes);
router.use('/cars', carRoutes);
router.use('/reservations', reservationRoutes);
router.use('/payments', paymentRoutes);
router.use('/reports', reportRoutes);

module.exports = router;

