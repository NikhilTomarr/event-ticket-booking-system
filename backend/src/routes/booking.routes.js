const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/booking.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.use(authenticate);

router.get('/me', bookingController.getMyBookings);
router.post('/:id/cancel', bookingController.cancel);

module.exports = router;