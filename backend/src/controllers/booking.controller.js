const bookingService = require('../services/booking.service');

function book(req, res) {
  try {
    const db = req.app.get('db');
    const booking = bookingService.bookTickets(db, {
      userId: req.user.id,
      eventId: Number(req.params.id),
      tickets: req.body.tickets
    });
    res.status(201).json({ message: 'Tickets booked successfully', booking });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

function addSeats(req, res) {
  try {
    const db = req.app.get('db');
    const event = bookingService.addSeats(db, {
      eventId: Number(req.params.id),
      seats: req.body.seats
    });
    res.status(200).json({ message: 'Seats added successfully', event });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

function getMyBookings(req, res) {
  try {
    const db = req.app.get('db');
    const bookings = bookingService.getUserBookings(db, req.user.id);
    res.status(200).json({ bookings });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

function cancel(req, res) {
  try {
    const db = req.app.get('db');
    const booking = bookingService.cancelBooking(db, {
      bookingId: Number(req.params.id),
      userId: req.user.id
    });
    res.status(200).json({ message: 'Booking cancelled successfully', booking });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

module.exports = { book, addSeats, getMyBookings, cancel };