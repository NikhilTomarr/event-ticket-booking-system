const express = require('express');
const router = express.Router();
const eventController = require('../controllers/event.controller');
const bookingController = require('../controllers/booking.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

// Sabhi event routes protected hain
router.use(authenticate);

// IMPORTANT /search ko /:id wale routes se pehle rakhna zaroori hai
router.get('/search', eventController.search);
router.get('/', eventController.getAllUpcoming);

// Booking & Seats routes
router.post('/:id/book', bookingController.book);
router.post('/:id/add-seats', authorize('admin'), bookingController.addSeats);

// Admin-only CRUD routes
router.post('/', authorize('admin'), eventController.create);
router.put('/:id', authorize('admin'), eventController.update);
router.delete('/:id', authorize('admin'), eventController.remove);

module.exports = router;