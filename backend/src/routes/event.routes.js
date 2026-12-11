const express = require('express');
const router = express.Router();
const eventController = require('../controllers/event.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

// Sabhi event routes protected hain (login zaroori hai)
router.use(authenticate);

// IMPORTANT /search ko /:id wale routes se pehle rakhna zaroori hai
router.get('/search', eventController.search);
router.get('/', eventController.getAllUpcoming);

// Admin-only routes
router.post('/', authorize('admin'), eventController.create);
router.put('/:id', authorize('admin'), eventController.update);
router.delete('/:id', authorize('admin'), eventController.remove);

module.exports = router;